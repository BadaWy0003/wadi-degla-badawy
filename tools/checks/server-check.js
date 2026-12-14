#!/usr/bin/env node
/**
 * Server smoke check: loads the REAL route files (server/src/start/routes.js) with a fake,
 * empty Firestore/Storage and a fake login, then calls the main addresses and compares each
 * answer with what it should be. Nothing touches the real database, email or Storage.
 *
 * It catches the mistakes that a mocked API misses: a route file that fails to load, a
 * wrong path, a missing require, the wrong role on an admin page, a crash on empty data.
 * Add a line to CHECKS when you add a route.
 *
 * Usage (from the repository root, after `npm ci` in server/):
 *   node tools/checks/server-check.js
 * Exit code 1 when an answer is not the expected one.
 */
const path = require('path');
const Module = require('module');

const SERVER = path.resolve(__dirname, '../../server');
const SRC = path.join(SERVER, 'src');
const NM = path.join(SERVER, 'node_modules');

// ---- fake, empty Firestore + Storage ----
const emptySnap = { docs: [], empty: true, size: 0, exists: false, data: () => undefined, forEach: () => {} };
const query = () => ({
  get: async () => emptySnap,
  where: query,
  orderBy: query,
  limit: query,
  offset: query,
  count: () => ({ get: async () => ({ data: () => ({ count: 0 }) }) }),
});
const docRef = (id = 'fake') => ({
  id,
  get: async () => ({ id, exists: false, data: () => undefined, ref: docRef(id) }),
  set: async () => {},
  update: async () => {},
  delete: async () => {},
  collection: () => collection(),
});
const collection = () => ({ ...query(), doc: docRef, add: async () => docRef('new') });
const db = {
  collection,
  collectionGroup: collection,
  listCollections: async () => [],
  batch: () => ({ set() {}, update() {}, delete() {}, commit: async () => {} }),
  runTransaction: async (fn) => fn({ get: async () => emptySnap, set() {}, update() {}, delete() {} }),
};
const bucket = { name: 'fake-bucket', file: () => ({ save: async () => {}, delete: async () => {}, makePublic: async () => {}, exists: async () => [false] }), getFiles: async () => [[]] };
class Firestore {
  collection(n) { return collection(n); }
}

// ---- fake login: the role comes from the x-role header ("none" = not logged in) ----
const auth = (kind) => (req, res, next) => {
  const role = req.headers['x-role'];
  if (!role || role === 'none') return res.status(401).json({ message: 'Unauthorized' });
  req.user = kind === 'admin' ? { id: 'a1', email: 'admin@test', role } : { id: 'c1', email: 'customer@test' };
  return next();
};

const stubs = {
  [path.join(SRC, 'start/firebase.js')]: { db, bucket },
  [path.join(SRC, 'middlewares/authenticate.middleware.js')]: { adminAuth: auth('admin'), customerAuth: auth('customer') },
  [require.resolve(path.join(NM, '@google-cloud/firestore'))]: { Firestore },
  [require.resolve(path.join(NM, 'nodemailer'))]: { createTransport: () => ({ sendMail: async () => ({}) }) },
};
const load = Module._load;
Module._load = function stubbed(request, parent, ...rest) {
  const file = Module._resolveFilename(request, parent, ...rest);
  return stubs[file] || load.call(this, request, parent, ...rest);
};
process.env.FIREBASE_STORAGE_BUCKET = process.env.FIREBASE_STORAGE_BUCKET || 'fake-bucket';
const realFetch = globalThis.fetch; // kept for this script's own requests
global.fetch = async () => ({ ok: false, status: 503, json: async () => ({}) }); // no outside calls (GitHub, website)

// [method, address, role ('none' = logged out), expected status]
const CHECKS = [
  // public
  ['GET', '/api/index', 'none', 200], // health address for the uptime monitor (no database reads)
  ['GET', '/api/storage/all', 'none', 200],
  ['GET', '/api/storage/details', 'none', 200],
  ['GET', '/api/news', 'none', 200],
  ['GET', '/api/projects', 'none', 200],
  ['GET', '/api/content', 'none', 200],
  ['POST', '/api/auth/admin/login/code', 'none', 400], // second login step (2026-12-14): no body
  ['POST', '/api/auth/admin/login/setup', 'none', 400],
  ['DELETE', '/api/admin/x/mfa', 'ADMIN', 403], // Owner only
  ['GET', '/api/guides', 'none', 200], // stone guides (2026-12-12)
  ['GET', '/api/guides/stones', 'none', 200],
  ['GET', '/api/guides/admin/all', 'none', 401],
  ['GET', '/api/guides/admin/all', 'MODERATOR', 403],
  ['GET', '/api/guides/admin/all', 'ADMIN', 200],
  ['GET', '/api/guides/admin/stones/abc', 'MODERATOR', 200],
  ['PUT', '/api/guides/admin/stones/abc', 'none', 401],
  ['GET', '/api/guides/admin/nope', 'ADMIN', 404],
  ['GET', '/api/order/my-invoices', 'none', 404], // removed 2026-11-20
  ['GET', '/api/storage/spec-sheet/unknown-stone?lang=ar', 'none', 404], // spec sheet PDF (2026-11-20)
  ['GET', '/api/storage/spec-sheet/bad!id', 'none', 400],
  ['GET', '/api/storage/catalogue?lang=ar', 'none', 404], // stone catalogue PDF (2026-11-21): 404 while there are no stones
  // admin pages: refused when logged out
  ['GET', '/api/overview/admin', 'none', 401],
  ['GET', '/api/enquiries/admin', 'none', 401],
  ['GET', '/api/storage/admin/all', 'none', 401],
  // moderators: products yes, the rest no
  ['GET', '/api/overview/admin', 'MODERATOR', 200],
  ['GET', '/api/storage/admin/all', 'MODERATOR', 200],
  ['GET', '/api/enquiries/admin', 'MODERATOR', 403],
  ['GET', '/api/news/admin/all', 'MODERATOR', 403],
  ['GET', '/api/projects/admin/all', 'MODERATOR', 403],
  ['GET', '/api/content/admin/blocks', 'MODERATOR', 403],
  // admins
  ['GET', '/api/overview/admin', 'ADMIN', 200],
  ['GET', '/api/enquiries/admin', 'ADMIN', 200],
  ['GET', '/api/enquiries/admin/count-new', 'ADMIN', 200],
  ['GET', '/api/news/admin/all', 'ADMIN', 200],
  ['GET', '/api/projects/admin/all', 'ADMIN', 200],
  ['GET', '/api/content/admin/blocks', 'ADMIN', 200],
  ['GET', '/api/content/admin/blocks/stonePage', 'ADMIN', 200],
  ['GET', '/api/content/admin/blocks/nope!', 'ADMIN', 400],
  // the stone filter's colour list (2026-12-07): a colour needs a name and a #rrggbb dot
  ['PUT', '/api/content/admin/blocks/stoneColours', 'ADMIN', 400, { texts: {}, data: { colours: [{ id: 'purple', name: 'Purple', swatch: 'purple' }] } }],
  ['PUT', '/api/content/admin/blocks/stoneColours', 'ADMIN', 200, { texts: {}, data: { colours: [{ id: 'purple', name: 'Purple', nameAr: 'بنفسجي', swatch: '#7b4f9e' }] } }],
  // PDF upload for the company profile / catalogue (2026-11-25): admins only; no file -> 400
  ['POST', '/api/content/admin/files', 'MODERATOR', 403],
  ['POST', '/api/content/admin/files', 'ADMIN', 400],
  ['GET', '/api/publish', 'ADMIN', 200],
  ['PUT', '/api/enquiries/admin/abc', 'ADMIN', 400, { status: 'deleted' }],
  ['PUT', '/api/enquiries/admin/abc', 'ADMIN', 404, { status: 'won' }],
  // website forms: a bot (honeypot filled) gets a quiet success, a bad email a 400
  ['POST', '/api/send-email', 'none', 200, { name: 'Bot', email: 'b@b.co', message: 'x', website: 'http://spam' }],
  ['POST', '/api/send-email', 'none', 400, { name: 'A', email: 'not-an-email', message: 'x' }],
  // a quote request from the website's quote list (2026-11-20)
  ['POST', '/api/send-email', 'none', 200, { name: 'Q', email: 'q@test.co', message: '', kind: 'quote', items: [{ name: 'Galala', finish: 'Polished', quantity: '1 container' }] }],
  ['POST', '/api/send-email', 'none', 200, { name: 'Q2', email: 'q2@test.co', message: '', kind: 'quote', incoterm: 'CIF', items: [{ name: 'Galala', finish: 'Honed', size: '60×60 cm', thickness: '3 cm', quantity: '500', unit: 'm²' }] }],
  // website chat assistant (2026-11-27): no GROQ_API_KEY here, so a valid question gets 503 (WhatsApp)
  ['GET', '/api/chat/status', 'none', 200],
  ['POST', '/api/chat', 'none', 400, { messages: [{ role: 'assistant', content: 'Hello' }] }],
  ['POST', '/api/chat', 'none', 400, { messages: [{ role: 'user', content: 'x'.repeat(1001) }] }],
  ['POST', '/api/chat', 'none', 400, { messages: [{ role: 'user', content: 'Hi' }], lang: 'xx' }],
  ['POST', '/api/chat', 'none', 200, { messages: [{ role: 'user', content: 'Hi' }], website: 'http://spam' }],
  ['POST', '/api/chat', 'none', 503, { messages: [{ role: 'user', content: 'Do you have white marble?' }], lang: 'en', page: '/en/' }],
  // a request confirmed in the chat: saved + emailed; refused without a name and email/WhatsApp
  ['POST', '/api/chat/lead', 'none', 400, { lead: { type: 'quote', name: 'Omar', items: [{ stone: 'Galala' }] } }],
  ['POST', '/api/chat/lead', 'none', 200, { lead: { type: 'quote', name: 'Omar', email: 'omar@test.co', items: [{ stone: 'Galala', finish: 'Honed' }] }, transcript: [{ role: 'user', content: 'Galala please' }], lang: 'en', page: '/en/' }],
  ['POST', '/api/chat/lead', 'none', 200, { lead: { type: 'sample', name: 'Bot', whatsapp: '+201234567890' }, website: 'http://spam' }],
  // the chat's on/off switch in the admin panel (ADMIN only)
  ['GET', '/api/chat/admin', 'none', 401],
  ['GET', '/api/chat/admin', 'MODERATOR', 403],
  ['GET', '/api/chat/admin', 'ADMIN', 200],
  ['PUT', '/api/chat/admin', 'ADMIN', 400, { enabled: 'maybe' }],
  ['PUT', '/api/chat/admin', 'ADMIN', 200, { enabled: true }],
];

const express = require(path.join(NM, 'express'));
const app = express();
app.use(express.json());
require(path.join(SRC, 'start/routes.js'))(app);

const server = app.listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  let failed = 0;
  for (const [method, url, role, expected, body] of CHECKS) {
    let status;
    try {
      const res = await realFetch(base + url, {
        method,
        headers: { 'x-role': role, ...(body ? { 'content-type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      status = res.status;
    } catch (e) {
      status = `error ${e.message}`;
    }
    const ok = status === expected;
    if (!ok) failed += 1;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${method.padEnd(4)} ${url} as ${role}: ${status}${ok ? '' : ` (expected ${expected})`}`);
  }
  console.log(`RESULT: ${failed ? `${failed} of ${CHECKS.length} failed` : `all ${CHECKS.length} as expected`}`);
  server.close();
  process.exit(failed ? 1 : 0);
});
