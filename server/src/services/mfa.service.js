// The admin panel's second login step (owner, 2026-12-14): after the password, a 6-digit code
// from Google Authenticator (or a similar app). Required for every admin user: an admin
// without it sets it up at the next login (scan a QR code, type one code) and gets 10 backup
// codes, each usable once, for a lost phone.
//
// Kept in its own collection `admin_mfa/<adminId>`, never in `admins`, so nothing that lists
// or returns admin users can show it:
//   secret     the app's secret, encrypted (AES-256-GCM, key made from SECRET_KEY)
//   pending    a secret being set up (encrypted), until its first code is typed
//   enabledAt  when the second step was turned on
//   backup     SHA-256 hashes of the unused backup codes
//   lastStep   the last 30-second step a code was used for (a code can't be used twice)
// Lost phone and no backup codes: the Owner resets it on the Users page, or on the server:
// node /app/scripts/admin-access.js reset-2fa <email>.

const crypto = require('crypto');
const QRCode = require('qrcode');
const jwt = require('jsonwebtoken');
const { db } = require('../start/firebase');
const { col } = require('../start/data-area');
const totp = require('../utils/totp');

const mfaCol = () => db.collection(col('admin_mfa'));
const httpError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

// ---------- encryption of the secret ----------
const key = () => crypto.createHash('sha256').update(`${process.env.SECRET_KEY}:admin-mfa`).digest();
const seal = (text) => {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString('base64')).join('.');
};
const open = (sealed) => {
  const [iv, tag, data] = String(sealed)
    .split('.')
    .map((s) => Buffer.from(s, 'base64'));
  const d = crypto.createDecipheriv('aes-256-gcm', key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString('utf8');
};

// ---------- the short "password OK, now the code" ticket ----------
// Signed with its own key, so it can never be used as a login token.
const ticketKey = () => `${process.env.SECRET_KEY}:admin-mfa-ticket`;
const ticketFor = (adminId) => jwt.sign({ id: adminId, purpose: 'admin-mfa' }, ticketKey(), { expiresIn: '10m' });
const adminIdOf = (ticket) => {
  try {
    const t = jwt.verify(String(ticket || ''), ticketKey());
    if (t.purpose !== 'admin-mfa' || !t.id) throw new Error('bad ticket');
    return t.id;
  } catch {
    throw httpError(401, 'The login took too long. Please enter your email and password again.');
  }
};

// ---------- backup codes ----------
const hash = (code) =>
  crypto
    .createHash('sha256')
    .update(
      String(code)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, ''),
    )
    .digest('hex');
const newBackupCodes = () =>
  Array.from({ length: 10 }, () => {
    const raw = crypto.randomBytes(5).toString('hex'); // 10 characters
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });

const MfaService = {};

const read = async (adminId) => {
  const doc = await mfaCol().doc(String(adminId)).get();
  return doc.exists ? doc.data() : {};
};

MfaService.isEnabled = async (adminId) => Boolean((await read(adminId)).enabledAt);
MfaService.ticketFor = ticketFor;
MfaService.adminIdOf = adminIdOf;

// A new secret to scan (kept as `pending` until its first code is typed).
MfaService.startSetup = async (admin) => {
  const secret = totp.newSecret();
  await mfaCol()
    .doc(String(admin.id))
    .set({ pending: seal(secret), pendingAt: Date.now() }, { merge: true });
  const uri = totp.otpauthUri(secret, admin.email || admin.username || 'admin');
  const qr = await QRCode.toDataURL(uri, { margin: 1, width: 240, errorCorrectionLevel: 'M' });
  return { qr, key: secret.replace(/(.{4})/g, '$1 ').trim() };
};

// The first code from the app: turns the second step on and returns the 10 backup codes.
MfaService.finishSetup = async (adminId, code) => {
  const m = await read(adminId);
  if (m.enabledAt) throw httpError(409, 'The second login step is already set up.');
  if (!m.pending) throw httpError(400, 'Please start again with your email and password.');
  const secret = open(m.pending);
  const step = totp.matchStep(secret, code);
  if (step === null) throw httpError(401, 'Wrong code. Type the 6 digits the app shows now.');
  const codes = newBackupCodes();
  await mfaCol()
    .doc(String(adminId))
    .set({ secret: seal(secret), enabledAt: Date.now(), backup: codes.map(hash), lastStep: step });
  return codes;
};

// A code from the app, or one backup code (used up).
MfaService.check = async (adminId, code) => {
  const m = await read(adminId);
  if (!m.enabledAt || !m.secret) throw httpError(401, 'Please start again with your email and password.');
  const ref = mfaCol().doc(String(adminId));
  const step = totp.matchStep(open(m.secret), code);
  if (step !== null) {
    if (m.lastStep && step <= m.lastStep) throw httpError(401, 'This code was just used. Wait for the next one.');
    await ref.update({ lastStep: step });
    return { usedBackup: false };
  }
  const h = hash(code);
  const backup = m.backup || [];
  if (String(code).replace(/[^a-z0-9]/gi, '').length === 10 && backup.includes(h)) {
    await ref.update({ backup: backup.filter((x) => x !== h) });
    return { usedBackup: true, backupLeft: backup.length - 1 };
  }
  throw httpError(401, 'Wrong code. Type the 6 digits the app shows now, or a backup code.');
};

// Owner (Users page) or the server script: the user sets it up again at the next login.
MfaService.reset = async (adminId) => {
  await mfaCol().doc(String(adminId)).delete();
};

// For the Users page: who has it on.
MfaService.enabledIds = async () => {
  const snap = await mfaCol().get();
  return new Set(snap.docs.filter((d) => d.data().enabledAt).map((d) => d.id));
};

// One-time when the second step went live (2026-12-14): every admin is logged out, so each
// one sets it up at the next login (sessions made before had no second step). Flag
// site_meta/news.mfaRolloutAt.
MfaService.rollout = async () => {
  const SiteMeta = require('./site-meta.service'); // eslint-disable-line global-require
  const meta = await SiteMeta.get();
  if (meta.mfaRolloutAt) return;
  const now = Date.now();
  const admins = await db.collection(col('admins')).get();
  await Promise.all(admins.docs.map((d) => d.ref.update({ sessionsValidAfter: now })));
  await SiteMeta.set({ mfaRolloutAt: now });
  console.log('[mfa] second login step live: logged out', admins.size, 'admins');
};

module.exports = MfaService;
