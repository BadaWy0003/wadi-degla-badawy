// Enquiry follow-up (2026-11-21):
// 1. An automatic "we received your request" email to the visitor, in the website language
//    they used (12 languages), with WhatsApp and the opening hours. To keep it from being
//    used to send spam to other people, it never repeats what the visitor typed (no message,
//    no stone names): only a cleaned first name and the request type.
// 2. A daily email to the company inbox (ZOHO_EMAIL, where the enquiries arrive) listing the
//    enquiries still "New" after 2 days, once a day after 9:00 Cairo time. Two server
//    machines can't both send it: the day is claimed in site_meta/news (`followupDigestOn`).
// Never from staging.

const nodemailer = require('nodemailer');
const { T, EDITABLE, daysText, timeText } = require('./followup-texts');
const { db } = require('../start/firebase');
const { col, IS_STAGING } = require('../start/data-area');

const ADMIN_URL = 'https://admin.wadidegla-eg.com/enquiries';
const SITE = 'https://www.wadidegla-eg.com';
const DEFAULTS = {
  whatsappUrl: 'https://wa.me/message/LAQ57AMNJ5ZON1?src=qr',
  mainPhone: '+20 10 6726 0314',
  openDays: ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'],
  openHour: 9,
  closeHour: 17,
};
const OLDER_THAN_MS = 2 * 24 * 3600 * 1000;

let transporter;
const mailer = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: 'smtp.zoho.com',
      port: 465,
      secure: true,
      auth: { user: process.env.ZOHO_EMAIL, pass: process.env.ZOHO_PASSWORD },
    });
  }
  return transporter;
};
const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// Company phone / WhatsApp, with the client's admin-panel changes (block `company`).
async function contact() {
  try {
    const doc = await db.collection(col('site_content')).doc('company').get();
    return { ...DEFAULTS, ...(doc.exists ? doc.data()?.data || {} : {}) };
  } catch {
    return DEFAULTS;
  }
}

// The email's texts in one language, with the client's changes (admin panel → Website →
// Automatic reply email, block `autoReply`): English and Arabic as written there; the other 10
// languages keep their own text while the English is the original one, else the new English.
async function textsFor(lang) {
  const own = T[lang] || T.en;
  let saved = {};
  try {
    const doc = await db.collection(col('site_content')).doc('autoReply').get();
    saved = (doc.exists && doc.data()?.data) || {};
  } catch {
    saved = {};
  }
  const out = { ...own };
  for (const k of EDITABLE) {
    const v = saved[k];
    if (!v || !v.en) continue;
    if (lang === 'en') out[k] = v.en;
    else if (lang === 'ar') out[k] = v.ar || (v.en === T.en[k] ? own[k] : v.en);
    else out[k] = v.en === T.en[k] ? own[k] : v.en;
  }
  return out;
}

// Only letters, spaces and . - ' (no links or symbols), first 40 characters.
const cleanName = (name) =>
  String(name || '')
    .replace(/[^\p{L}\p{M} .'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);

const FollowUp = {};

// After a saved enquiry. Never throws.
FollowUp.autoReply = async ({ to, name, lang, kind }) => {
  if (IS_STAGING || !process.env.ZOHO_EMAIL || !to) return false;
  const t = await textsFor(lang);
  const first = cleanName(name).split(' ')[0];
  const what = t[kind] || t.contact;
  const c = await contact();
  const hours = t.hours
    .replace('{days}', daysText(T[lang] ? lang : 'en', Array.isArray(c.openDays) ? c.openDays : DEFAULTS.openDays))
    .replace('{from}', timeText(lang, Number.isFinite(Number(c.openHour)) && c.openHour !== null ? Number(c.openHour) : DEFAULTS.openHour))
    .replace('{to}', timeText(lang, Number.isFinite(Number(c.closeHour)) && c.closeHour !== null ? Number(c.closeHour) : DEFAULTS.closeHour));
  const rtl = lang === 'ar';
  const lines = [first ? t.hello.replace('{name}', first) : t.helloAnon, t.got.replace('{what}', what), hours, t.wa];
  const html = `<div dir="${rtl ? 'rtl' : 'ltr'}" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#222">
${lines.map((l) => `<p>${esc(l)}</p>`).join('\n')}
<p><a href="${esc(c.whatsappUrl)}">WhatsApp</a> · ${esc(c.mainPhone)} · <a href="${SITE}/${T[lang] ? lang : 'en'}/">wadidegla-eg.com</a></p>
<p>${esc(t.bye)}<br>${esc(t.team)}</p>
<p style="color:#888;font-size:12px">${esc(t.auto)}</p></div>`;
  const text = [...lines, `${c.whatsappUrl}  ·  ${c.mainPhone}`, '', t.bye, t.team, '', t.auto].join('\n');
  try {
    await mailer().sendMail({
      from: `"Wadi Degla" <${process.env.ZOHO_EMAIL}>`,
      to,
      replyTo: process.env.ZOHO_EMAIL,
      subject: t.subject,
      text,
      html,
      headers: { 'Auto-Submitted': 'auto-replied' },
    });
    return true;
  } catch (e) {
    console.error('[followup] auto-reply not sent:', e.message);
    return false;
  }
};

const KIND = { contact: 'Contact form', sample: 'Sample request', quote: 'Quote request' };
const cairoNow = () => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
};

// The enquiries still "New" after 2 days (oldest first).
FollowUp.waiting = async () => {
  const snap = await db.collection(col('enquiries')).where('status', '==', 'new').limit(500).get();
  const limit = Date.now() - OLDER_THAN_MS;
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((e) => e.createdAt && e.createdAt < limit)
    .sort((a, b) => a.createdAt - b.createdAt);
};

FollowUp.digestText = (list) => {
  const fmt = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Cairo' });
  const days = (ms) => Math.floor((Date.now() - ms) / (24 * 3600 * 1000));
  return [
    `${list.length} website ${list.length === 1 ? 'enquiry is' : 'enquiries are'} still marked "New" after 2 days or more:`,
    '',
    ...list.map(
      (e) =>
        `- ${fmt(e.createdAt)} (${days(e.createdAt)} days) · ${KIND[e.kind] || 'Enquiry'} · ${e.name || ''}${e.company ? ` (${e.company})` : ''}${e.country ? ` · ${e.country}` : ''} · ${e.email || ''}`,
    ),
    '',
    `Answer them, then mark each one Replied / Won / Lost / Spam in the admin panel: ${ADMIN_URL}`,
    '',
    '(Automatic daily reminder from the Wadi Degla website. It stops when nothing is waiting.)',
  ].join('\n');
};

// Checks every 30 minutes; sends at most one reminder per Cairo day, after 9:00.
async function maybeSendDigest() {
  const { day, hour } = cairoNow();
  if (hour < 9) return;
  const metaRef = db.collection(col('site_meta')).doc('news');
  const claimed = await db.runTransaction(async (tx) => {
    const snap = await tx.get(metaRef);
    if (snap.exists && snap.data()?.followupDigestOn === day) return false;
    tx.set(metaRef, { followupDigestOn: day }, { merge: true });
    return true;
  });
  if (!claimed) return;
  const list = await FollowUp.waiting();
  if (!list.length) return;
  await mailer().sendMail({
    from: `"Wadi Degla Website" <${process.env.ZOHO_EMAIL}>`,
    to: process.env.ZOHO_EMAIL,
    subject: `[Reminder] ${list.length} website ${list.length === 1 ? 'enquiry' : 'enquiries'} waiting for an answer`,
    text: FollowUp.digestText(list),
  });
  console.log(`[followup] daily reminder sent (${list.length} waiting)`);
}

FollowUp.startDailyReminder = () => {
  if (IS_STAGING || !process.env.ZOHO_EMAIL) return;
  const run = () => maybeSendDigest().catch((e) => console.error('[followup] reminder failed:', e.message));
  setTimeout(run, 3 * 60 * 1000).unref();
  setInterval(run, 30 * 60 * 1000).unref();
};

FollowUp.TEXTS = T;
FollowUp.sendDigestNow = maybeSendDigest; // for tests
module.exports = FollowUp;
