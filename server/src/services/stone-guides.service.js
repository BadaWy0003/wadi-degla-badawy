// The long "Stone guide" section of a stone page (origin, look, lab results, uses, sizes,
// installing, care, similar stones, ordering, a text per finish and an FAQ), edited in the
// admin panel (Stones → the stone → "Stone guide", owner 2026-12-12; before, it lived in the
// website's code). Firestore `stone_guides`, doc id = the stone's id in `materials`:
//   texts  { en: { deepTitle, lead, sections: [{id, title, text}], finishesIntro,
//            finishes: { '<English finish name>': text }, faq: [{q, a}] }, ar: {...}, fr: {...} … }
//   translatedFrom, translation   as for guides (guides.service.js)
// A stone shows its guide only in the languages it is written in. The website reads
// GET /api/stone-guides at build time (a change shows after "Publish to website").

const { db } = require('../start/firebase');
const { col } = require('../start/data-area');
const SiteMeta = require('./site-meta.service');
const { keepArticleTranslations, sameJson } = require('../utils/translations');

const guidesCol = () => db.collection(col('stone_guides'));
const httpError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const sectionId = (title, used) => {
  let id =
    String(title || 'section')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'section';
  let n = 2;
  const base = id;
  while (used.has(id)) id = `${base}-${n++}`;
  used.add(id);
  return id;
};

// English sections get an id (the "On this page" links); the other languages reuse the English
// ids in the same order, so a link works in every language.
const cleanTexts = (t = {}, ids = null) => {
  const out = {};
  for (const k of ['deepTitle', 'lead', 'finishesIntro']) if (str(t[k])) out[k] = str(t[k]);
  const used = new Set();
  out.sections = (t.sections || [])
    .map((s) => ({ title: str(s.title), text: str(s.text), id: str(s.id) }))
    .filter((s) => s.title || s.text)
    .map((s, i) => ({
      id: ids ? ids[i] || sectionId(s.title, used) : s.id && !used.has(s.id) ? (used.add(s.id), s.id) : sectionId(s.title, used),
      title: s.title,
      text: s.text,
    }));
  out.finishes = {};
  for (const [name, text] of Object.entries(t.finishes || {})) if (str(name) && str(text)) out.finishes[str(name)] = str(text);
  out.faq = (t.faq || []).map((f) => ({ q: str(f.q), a: str(f.a) })).filter((f) => f.q || f.a);
  return out;
};
const filled = (t) => Boolean(t && (t.lead || (t.sections || []).length));

const StoneGuidesService = {};

// Public: every visible stone's guide (the website build), { productId: { texts, updatedAt } }.
StoneGuidesService.listPublic = async () => {
  const [snap, hidden] = await Promise.all([
    guidesCol().get(),
    db.collection(col('materials')).where('hidden', '==', true).get(),
  ]);
  const hiddenIds = new Set(hidden.docs.map((d) => d.id));
  const out = {};
  for (const d of snap.docs) {
    if (hiddenIds.has(d.id)) continue;
    const g = d.data();
    if (!filled(g.texts?.en)) continue;
    out[d.id] = { texts: g.texts, updatedAt: g.updatedAt || null };
  }
  return out;
};

StoneGuidesService.get = async (productId) => {
  const doc = await guidesCol().doc(String(productId)).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : { id: String(productId), texts: {} };
};

StoneGuidesService.save = async (productId, body, by) => {
  const product = await db.collection(col('materials')).doc(String(productId)).get();
  if (!product.exists) throw httpError(404, 'Stone not found');
  const before = await StoneGuidesService.get(productId);
  const en = cleanTexts(body.texts?.en);
  const nextTexts = { en };
  if (filled(body.texts?.ar))
    nextTexts.ar = cleanTexts(
      body.texts.ar,
      en.sections.map((s) => s.id),
    );
  // compared in the same clean form, so a save without changes keeps the translations
  const from = before.translatedFrom ? cleanTexts(before.translatedFrom) : null;
  const { texts, translatedFrom } = keepArticleTranslations(nextTexts, { ...before, translatedFrom: from });
  const data = { texts, translatedFrom, updatedAt: Date.now(), updatedBy: by || null };
  // mergeFields: `texts` is replaced as a whole (a plain merge would keep dropped languages)
  await guidesCol()
    .doc(String(productId))
    .set(data, { mergeFields: ['texts', 'translatedFrom', 'updatedAt', 'updatedBy'] });
  // the stone page shows the new guide after the next publish
  await SiteMeta.markChanged(by);
  return { id: String(productId), ...before, ...data };
};

StoneGuidesService.saveTranslations = async (productId, translations, from) => {
  const g = await StoneGuidesService.get(productId);
  if (!sameJson(g.texts?.en, from)) return false;
  const ids = (from.sections || []).map((s) => s.id);
  const fixed = {};
  for (const [lang, t] of Object.entries(translations)) {
    fixed[lang] = { ...t, sections: (t.sections || []).map((s, i) => ({ ...s, id: ids[i] || s.id })) };
  }
  await guidesCol()
    .doc(String(productId))
    .set({ texts: { ...g.texts, ...fixed }, translatedFrom: from, updatedAt: Date.now() }, { merge: true });
  return true;
};
StoneGuidesService.setTranslation = async (productId, translation) =>
  guidesCol().doc(String(productId)).set({ translation }, { merge: true });

// One-time (2026-12-12): the 15 stone guides that were written in the website's code, unchanged.
StoneGuidesService.importExisting = async () => {
  const meta = await SiteMeta.get();
  if (meta.stoneGuidesImportAt) return;
  const { stoneGuides } = require('../data/stone-guides-import-2026-12-12.json');
  const updatedAt = Date.parse('2026-12-09T12:00:00Z');
  let added = 0;
  for (const [id, g] of Object.entries(stoneGuides)) {
    const ref = guidesCol().doc(id);
    // eslint-disable-next-line no-await-in-loop
    if ((await ref.get()).exists) continue;
    // eslint-disable-next-line no-await-in-loop
    await ref.set({ texts: g.texts, translatedFrom: g.texts.en, updatedAt, updatedBy: 'import' });
    added += 1;
  }
  await SiteMeta.set({ stoneGuidesImportAt: Date.now() });
  console.log('[stone-guides] imported', added, 'stone guides');
};

module.exports = StoneGuidesService;
