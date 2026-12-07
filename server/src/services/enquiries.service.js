// Enquiries inbox: every message sent through the website's contact form and sample-request
// form is saved in Firestore `enquiries` (col('enquiries')) before the email is sent, so a lead
// is never lost when the email fails. The admin panel lists them (ADMIN/SUPER_ADMIN), with a
// status (new / replied / won / lost / spam) and a private note.
//
// An attached file is kept privately in Storage under enquiries/<id>/ (no public link); the
// admin panel downloads it through the server.

const { db, bucket } = require('../start/firebase');
const { col, storagePath } = require('../start/data-area');

const STATUSES = ['new', 'replied', 'won', 'lost', 'spam'];
const KINDS = ['contact', 'sample', 'quote'];
const MAX_ITEMS = 20;
const LIST_LIMIT = 1000;

const enquiriesCol = () => db.collection(col('enquiries'));
const httpError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

const clean = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

// The forms send small HTML snippets: turn them into plain text for the inbox.
const htmlToText = (html) =>
  String(html || '')
    .replace(/<\s*(br|\/p|\/li)\s*\/?>/gi, '\n')
    .replace(/<\s*li\s*>/gi, '• ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

// Older website versions only send "<p><strong>Phone:</strong> …</p>" lines: read them too.
const LABELS = {
  'company/project': 'company',
  phone: 'phone',
  whatsapp: 'whatsapp',
  country: 'country',
  address: 'address',
  'port of destination': 'port',
  product: 'product',
  finish: 'finish',
};
const readLabelled = (html) => {
  const out = {};
  for (const m of String(html || '').matchAll(/(?:<strong>)?\s*([A-Za-z/ ]+?):\s*(?:<\/strong>)?\s*(?:<strong>)?([^<]*)/g)) {
    const key = LABELS[m[1].trim().toLowerCase()];
    const value = m[2].trim();
    if (key && value && value !== 'undefined' && !out[key]) out[key] = value.slice(0, 200);
  }
  return out;
};

// Quantity units and shipping terms the quote list offers (2026-11-25); anything else is dropped.
const UNITS = ['m²', 'sq ft', 'containers', 'pieces'];
const INCOTERMS = ['FOB', 'CFR', 'CIF', 'EXW'];

// A quote request's stones (the website's quote list): [{ name, finish, size, thickness, quantity,
// unit }], sent as a
// JSON string (multipart form) or an array. Anything else is dropped; at most 20 stones.
const readItems = (raw) => {
  let list = raw;
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, MAX_ITEMS)
    .map((i) => ({
      name: clean(i?.name, 100),
      finish: clean(i?.finish, 80),
      size: clean(i?.size, 60),
      thickness: clean(i?.thickness, 20),
      quantity: clean(i?.quantity, 60),
      unit: UNITS.includes(i?.unit) ? i.unit : '',
    }))
    .filter((i) => i.name);
};

// Where the visitor came from (the website's src/util/visit-source.js), sent as a JSON
// string: { channel, detail, campaign, landing, at }. Unknown or broken values are dropped.
const CHANNELS = ['search', 'ai', 'social', 'email', 'ads', 'campaign', 'website', 'direct'];
const readSource = (raw) => {
  let v = raw;
  if (typeof raw === 'string') {
    try {
      v = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!v || typeof v !== 'object' || !CHANNELS.includes(v.channel)) return null;
  const at = Number(v.at);
  return {
    channel: v.channel,
    detail: clean(v.detail, 80),
    campaign: clean(v.campaign, 80),
    landing: clean(v.landing, 200),
    at: Number.isFinite(at) && at > 0 ? at : null,
  };
};

// The enquiry as stored, from the form's body (already checked by the email route).
const fromForm = (body, { name, email, message, extraFields, subject }) => {
  const parsed = { ...readLabelled(extraFields), ...readLabelled(message) };
  const pick = (k, max = 200) => clean(body[k], max) || parsed[k] || '';
  let kind = clean(body.kind, 20);
  if (!KINDS.includes(kind)) kind = /sample/i.test(subject) ? 'sample' : 'contact';
  let items = kind === 'quote' ? readItems(body.items) : [];
  // a sample request's size, thickness and pieces (website form, 2026-12-07): kept as one stone
  // line, so the admin panel shows them in its stones table (like a chat sample request)
  if (kind === 'sample' && (body.size || body.thickness || body.quantity)) {
    const qty = Math.min(5, Math.max(1, parseInt(body.quantity, 10) || 1));
    items = readItems([
      {
        name: body.product,
        finish: body.finish,
        size: body.size,
        thickness: body.thickness,
        quantity: String(qty),
        unit: 'pieces',
      },
    ]);
  }
  if (kind === 'quote' && !items.length) kind = 'contact'; // nothing chosen: a plain message
  return {
    kind,
    status: 'new',
    name,
    email,
    phone: pick('phone', 40),
    whatsapp: pick('whatsapp', 40),
    company: pick('company'),
    country: pick('country', 80),
    address: pick('address', 300),
    port: pick('port'),
    product: items.length ? items.map((i) => i.name).join(', ').slice(0, 200) : pick('product'),
    finish: pick('finish', 80),
    // a sample request's message is only the visitor's own notes (the rest repeats the fields)
    message: kind === 'sample' ? clean(body.notes, 1000) : htmlToText(message).slice(0, 5000),
    page: clean(body.page, 300),
    lang: clean(body.lang, 5),
    source: readSource(body.source),
    items,
    // shipping terms asked once for the whole quote request ('' = not sure yet)
    incoterm: kind === 'quote' && INCOTERMS.includes(body.incoterm) ? body.incoterm : '',
    note: '',
    attachment: null,
    emailSent: null,
    createdAt: Date.now(),
  };
};

const EnquiriesService = {};

// Saves the enquiry (and its file) and returns its id; the email is sent afterwards.
EnquiriesService.save = async (body, fields, file) => {
  const ref = enquiriesCol().doc();
  const doc = fromForm(body, fields);
  if (file) {
    const fileName = String(file.originalname || 'attachment')
      .replace(/[^\w.\- ]+/g, '_')
      .slice(-100);
    const path = storagePath(`enquiries/${ref.id}/${fileName}`);
    await bucket.file(path).save(file.buffer, { contentType: file.mimetype, resumable: false });
    doc.attachment = { path, name: fileName, size: file.size, type: file.mimetype };
  }
  await ref.set(doc);
  return ref.id;
};

// A request the website's chat assistant collected and the visitor confirmed (chat.route.js,
// 2026-11-27): a quote or sample request marked `via: 'chat'`, with the conversation as its
// message so sales sees the context. `lead` is already cleaned (ChatService.cleanLead).
EnquiriesService.saveChat = async ({ lead, transcript, lang, page, source }) => {
  const ref = enquiriesCol().doc();
  const items = lead.items.map((i) => ({
    name: clean(i.stone, 100),
    finish: clean(i.finish, 80),
    size: clean([i.form, i.size].filter(Boolean).join(' '), 60),
    thickness: clean(i.thickness, 20),
    quantity: clean(i.quantity, 60),
    unit: '',
  }));
  const conversation = (transcript || [])
    .map((m) => `${m.role === 'user' ? 'Visitor' : 'Assistant'}: ${clean(m.content, 1500)}`)
    .join('\n\n')
    .slice(-6000);
  const doc = {
    kind: lead.type === 'sample' ? 'sample' : 'quote',
    via: 'chat',
    status: 'new',
    name: lead.name,
    email: lead.email || '',
    phone: '',
    whatsapp: lead.whatsapp || '',
    company: lead.company || '',
    country: '',
    address: lead.address || '',
    port: lead.destination || '',
    product: items.map((i) => i.name).join(', ').slice(0, 200),
    finish: items[0]?.finish || '',
    projectType: lead.projectType || '',
    message: [lead.notes ? `Notes: ${lead.notes}` : '', conversation].filter(Boolean).join('\n\n'),
    page: clean(page, 300),
    lang: clean(lang, 5),
    source: readSource(source),
    items,
    incoterm: '',
    note: '',
    attachment: null,
    emailSent: null,
    createdAt: Date.now(),
  };
  await ref.set(doc);
  return { id: ref.id, doc };
};

EnquiriesService.markEmail = async (id, sent) => {
  if (id) await enquiriesCol().doc(id).set({ emailSent: sent }, { merge: true });
};

// Admin: newest first (the last 1000).
EnquiriesService.list = async () => {
  const snap = await enquiriesCol().orderBy('createdAt', 'desc').limit(LIST_LIMIT).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// Admin: how many are new (for the menu badge).
EnquiriesService.countNew = async () => {
  const snap = await enquiriesCol().where('status', '==', 'new').count().get();
  return snap.data().count;
};

EnquiriesService.update = async (id, { status, note }, by) => {
  const ref = enquiriesCol().doc(id);
  const doc = await ref.get();
  if (!doc.exists) throw httpError(404, 'This enquiry no longer exists.');
  const change = { updatedAt: Date.now(), updatedBy: by || null };
  if (status !== undefined) change.status = status;
  if (note !== undefined) change.note = note;
  await ref.set(change, { merge: true });
  return { id, ...doc.data(), ...change };
};

// Admin: the attached file (streamed by the route).
EnquiriesService.attachment = async (id) => {
  const doc = await enquiriesCol().doc(id).get();
  const a = doc.exists ? doc.data().attachment : null;
  if (!a?.path) throw httpError(404, 'This enquiry has no file.');
  return { file: bucket.file(a.path), name: a.name, type: a.type };
};

EnquiriesService.STATUSES = STATUSES;
module.exports = EnquiriesService;
