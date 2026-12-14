// Time-based one-time codes (TOTP, RFC 6238), the 6-digit codes of Google Authenticator and
// similar apps: SHA-1, 30-second steps, 6 digits. Built on Node's crypto (no extra package).
const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEP = 30;

const base32Encode = (buf) => {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
};

const base32Decode = (text) => {
  const clean = String(text)
    .toUpperCase()
    .replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of clean) {
    value = (value << 5) | ALPHABET.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
};

// A new random secret (160 bits), as the base32 text the apps use.
const newSecret = () => base32Encode(crypto.randomBytes(20));

const codeAt = (secret, step) => {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const hmac = crypto.createHmac('sha1', base32Decode(secret)).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 15;
  const num = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1000000;
  return String(num).padStart(6, '0');
};

const stepNow = (ms = Date.now()) => Math.floor(ms / 1000 / STEP);

// The step a code belongs to (now, or one step before/after for a phone clock a little off),
// or null when the code is wrong. The caller refuses a step already used.
const matchStep = (secret, code, ms = Date.now()) => {
  const c = String(code || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(c)) return null;
  const now = stepNow(ms);
  for (const step of [now, now - 1, now + 1]) {
    const expected = codeAt(secret, step);
    if (crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(c))) return step;
  }
  return null;
};

// The link the QR code holds: the app shows "Wadi Degla Admin (<name>)".
const otpauthUri = (secret, account) => {
  const issuer = 'Wadi Degla Admin';
  return `otpauth://totp/${encodeURIComponent(`${issuer}:${account}`)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=${STEP}`;
};

module.exports = { newSecret, codeAt, stepNow, matchStep, otpauthUri, base32Encode, base32Decode };
