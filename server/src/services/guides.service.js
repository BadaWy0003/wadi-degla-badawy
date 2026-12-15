// Stone guides (articles under /guides/<slug>/ on the website), managed in the admin panel
// (owner, 2026-12-12: the client adds, edits, hides and deletes them; before, they lived in the
// website's code). Firestore `guides`, one doc per guide (doc id = its key, also used by the
// website to link guides together):
//   slug        the web address after /guides/ (fixed once created: Google knows it)
//   order       position on the Stone Guides page
//   hidden      hidden guides are not on the website (a guide must be hidden before deletion)
//   published   'YYYY-MM-DD' (the article's date for Google)
//   hero        header photo (website photo path or our Storage link)
//   card        the photo of its card on the Stone Guides page (2026-12-15; empty = the website's
//               own designed card for the 6 first guides, else the header photo)
//   stones      { mode: 'category' | 'list' | 'none', category, ids }: the stones listed
//   table       comparison table of those stones' lab data
//   swatchStoneId  one stone shown in every finish (finish grid), or null
//   projectIds  these projects first in the projects strip
//   related     keys of other guides / pages linked at the end
//   linkStones, linkCategories, linkDefault   the stone pages that link to this guide: these
//               stones, the stones of these categories, or every stone no other guide claims
//               (a stone page links to one guide: stone match first, then category, then default)
//   texts       { en: { pageTitle, metaDescription, heading, intro, sections: [{title, text}],
//                 faq: [{q, a}], tableTitle, tableNote, swatchesTitle, swatchesText, swatchesLink },
//                 ar: {...}, fr: {...} … }
//   translatedFrom  the English texts the other 10 languages were translated from
//   translation  { status: 'running' | 'done' | 'failed', done: [langs], error, at }
// The website reads GET /api/guides at build time (a change shows after "Publish to website").
// One-time import (2026-12-12): the 6 guides written in the website's code, unchanged.

const { db } = require('../start/firebase');
const { col } = require('../start/data-area');
const StorageService = require('./storage.service');
const SiteMeta = require('./site-meta.service');
const { keepArticleTranslations, sameJson } = require('../utils/translations');

const guidesCol = () => db.collection(col('guides'));
const httpError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

const CATEGORIES = ['Egyptian Marble', 'Egyptian Limestone', 'Egyptian Granite', 'Imported Marble', 'Imported Granite'];
// Addresses the website already uses under /guides/ (the Stone Guides page itself).
const RESERVED = new Set(['guides', 'index']);

const isAllowedPhoto = (link) =>
  link === '' || StorageService.isOwnStorageUrl(link) || /^\/Assets\/Media\/[A-Za-z0-9._\-/]+$/.test(link);

const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
    .replace(/-+$/g, '');

const docs = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);

// Section/question lists: only filled entries are kept.
const cleanTexts = (t = {}) => {
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const out = {};
  for (const k of [
    'pageTitle',
    'metaDescription',
    'heading',
    'intro',
    'tableTitle',
    'tableNote',
    'swatchesTitle',
    'swatchesText',
    'swatchesLink',
  ]) {
    if (str(t[k])) out[k] = str(t[k]);
  }
  out.sections = (t.sections || []).map((s) => ({ title: str(s.title), text: str(s.text) })).filter((s) => s.title || s.text);
  out.faq = (t.faq || []).map((f) => ({ q: str(f.q), a: str(f.a) })).filter((f) => f.q || f.a);
  return out;
};
const hasArabic = (t) => Boolean(t && (t.heading || t.intro || (t.sections || []).length));

const cleanSettings = (body) => {
  const stones = body.stones || { mode: 'none' };
  if (stones.mode === 'category' && !CATEGORIES.includes(stones.category))
    throw httpError(400, 'Please choose a stone category.');
  for (const k of ['hero', 'card'])
    if (body[k] !== undefined && !isAllowedPhoto(body[k] || ''))
      throw httpError(400, 'Photos must be uploaded through the admin panel.');
  return {
    hero: body.hero || '',
    card: body.card || '',
    stones:
      stones.mode === 'category'
        ? { mode: 'category', category: stones.category }
        : stones.mode === 'list'
          ? { mode: 'list', ids: [...new Set(stones.ids || [])] }
          : { mode: 'none' },
    table: Boolean(body.table),
    swatchStoneId: body.swatchStoneId || null,
    projectIds: [...new Set((body.projectIds || []).map(String))],
    related: [...new Set(body.related || [])],
    linkStones: [...new Set(body.linkStones || [])],
    linkCategories: [...new Set((body.linkCategories || []).filter((c) => CATEGORIES.includes(c)))],
    linkDefault: Boolean(body.linkDefault),
    published: body.published || new Date().toISOString().slice(0, 10),
  };
};

// Only one guide is linked from "every other stone page".
const clearOtherDefaults = async (id) => {
  const snap = await guidesCol().where('linkDefault', '==', true).get();
  await Promise.all(snap.docs.filter((d) => d.id !== id).map((d) => d.ref.update({ linkDefault: false })));
};

const GuidesService = {};

// Public list for the website build: visible guides, in page order.
GuidesService.listPublic = async () =>
  docs(await guidesCol().get())
    .filter((g) => g.hidden !== true)
    .sort(byOrder)
    .map(({ id, slug, order, published, hero, card, stones, table, swatchStoneId, projectIds, related, linkStones, linkCategories, linkDefault, texts, updatedAt }) => ({
      key: id,
      slug,
      order,
      published,
      hero,
      card: card || '',
      stones,
      table: Boolean(table),
      swatchStoneId: swatchStoneId || null,
      projectIds: projectIds || [],
      related: related || [],
      linkStones: linkStones || [],
      linkCategories: linkCategories || [],
      linkDefault: Boolean(linkDefault),
      texts,
      updatedAt: updatedAt || null,
    }));

GuidesService.listAll = async () => docs(await guidesCol().get()).sort(byOrder);

GuidesService.get = async (id) => {
  const doc = await guidesCol().doc(String(id)).get();
  if (!doc.exists) throw httpError(404, 'Guide not found');
  return { id: doc.id, ...doc.data() };
};

const checkTexts = (texts) => {
  const en = texts?.en || {};
  if (!en.heading || !en.pageTitle || !en.metaDescription || !en.intro)
    throw httpError(400, 'English needs a title, Google title, Google description and introduction.');
};

GuidesService.create = async (body, by) => {
  const all = docs(await guidesCol().get());
  const slug = slugify(body.slug || body.texts?.en?.heading);
  if (!slug || RESERVED.has(slug)) throw httpError(400, 'Please give the guide a web address.');
  if (all.some((g) => g.slug === slug)) throw httpError(409, 'Another guide already uses this web address.');
  const texts = { en: cleanTexts(body.texts?.en) };
  if (hasArabic(body.texts?.ar)) texts.ar = cleanTexts(body.texts.ar);
  checkTexts(texts);
  const now = Date.now();
  const id = `g-${slug}`.slice(0, 80);
  const data = {
    slug,
    ...cleanSettings(body),
    texts,
    translatedFrom: null,
    hidden: Boolean(body.hidden),
    order: all.reduce((min, g) => Math.min(min, g.order ?? 0), 0) - 1, // newest first
    createdAt: now,
    updatedAt: now,
    updatedBy: by || null,
  };
  if ((await guidesCol().doc(id).get()).exists) throw httpError(409, 'Another guide already uses this web address.');
  if (data.linkDefault) await clearOtherDefaults(id);
  await guidesCol().doc(id).set(data);
  await SiteMeta.markChanged(by);
  return { id, ...data };
};

GuidesService.update = async (id, body, by) => {
  const before = await GuidesService.get(id);
  const nextTexts = { en: cleanTexts(body.texts?.en) };
  if (hasArabic(body.texts?.ar)) nextTexts.ar = cleanTexts(body.texts.ar);
  checkTexts(nextTexts);
  // compared in the same clean form, so a save without changes keeps the translations
  const from = before.translatedFrom ? cleanTexts(before.translatedFrom) : null;
  const { texts, translatedFrom } = keepArticleTranslations(nextTexts, { ...before, translatedFrom: from });
  const data = { ...cleanSettings(body), texts, translatedFrom, updatedAt: Date.now(), updatedBy: by || null };
  if (data.linkDefault) await clearOtherDefaults(before.id);
  // update() replaces each field as a whole (a merge would keep dropped languages and stone ids)
  await guidesCol().doc(before.id).update(data);
  // the header photo that was replaced: delete it from Storage (website photos are never deleted)
  if (before.hero && before.hero !== data.hero) await StorageService.deleteStorageFiles([before.hero]);
  if (before.card && before.card !== data.card) await StorageService.deleteStorageFiles([before.card]);
  await SiteMeta.markChanged(by);
  return { ...before, ...data };
};

GuidesService.setHidden = async (id, hidden, by) => {
  const g = await GuidesService.get(id);
  await guidesCol()
    .doc(g.id)
    .update({ hidden, updatedAt: Date.now(), updatedBy: by || null });
  await SiteMeta.markChanged(by);
  return { id: g.id, hidden };
};

GuidesService.move = async (id, direction, by) => {
  const list = docs(await guidesCol().get()).sort(byOrder);
  const i = list.findIndex((g) => g.id === String(id));
  const j = direction === 'up' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return { id, moved: false };
  [list[i], list[j]] = [list[j], list[i]];
  const batch = db.batch();
  list.forEach((g, order) => batch.update(guidesCol().doc(g.id), { order }));
  await batch.commit();
  await SiteMeta.markChanged(by);
  return { id, moved: true };
};

GuidesService.remove = async (id, by) => {
  const g = await GuidesService.get(id);
  if (g.hidden !== true) throw httpError(409, 'Hide the guide first. Only hidden guides can be deleted permanently.');
  await guidesCol().doc(g.id).delete();
  if (g.hero) await StorageService.deleteStorageFiles([g.hero]);
  if (g.card) await StorageService.deleteStorageFiles([g.card]);
  await SiteMeta.markChanged(by);
  return { id: g.id };
};

GuidesService.uploadPhotos = async (files) => Promise.all((files || []).map((f) => StorageService.uploadPhoto(f, 'Guides')));

// Saves the translations made by translate.service.js (all 10 languages at once).
GuidesService.saveTranslations = async (id, translations, from) => {
  const g = await GuidesService.get(id);
  if (!sameJson(g.texts?.en, from)) return false; // English changed meanwhile
  await guidesCol()
    .doc(g.id)
    .set({ texts: { ...g.texts, ...translations }, translatedFrom: from, updatedAt: Date.now() }, { merge: true });
  return true;
};
GuidesService.setTranslation = async (id, translation) => guidesCol().doc(String(id)).set({ translation }, { merge: true });

// One-time (2026-12-12): the 6 guides that were written in the website's code, unchanged, so
// the client can edit them in the admin panel. Their English counts as translated (the other
// 10 languages were translated by hand). Flag site_meta/news.guidesImportAt.
GuidesService.importExisting = async () => {
  const meta = await SiteMeta.get();
  if (meta.guidesImportAt) return;
  const { guides } = require('../data/guides-import-2026-12-12.json');
  const updatedAt = Date.parse('2026-12-08T12:00:00Z');
  let added = 0;
  for (const g of guides) {
    const ref = guidesCol().doc(g.key);
    // eslint-disable-next-line no-await-in-loop
    if ((await ref.get()).exists) continue;
    const { key, ...data } = g;
    // eslint-disable-next-line no-await-in-loop
    await ref.set({
      ...data,
      hidden: false,
      translatedFrom: data.texts.en,
      createdAt: updatedAt,
      updatedAt,
      updatedBy: 'import',
    });
    added += 1;
  }
  await SiteMeta.set({ guidesImportAt: Date.now() });
  console.log('[guides] imported', added, 'guides');
};

// One-time (2026-12-12): which stone pages link to which guide, until now a rule in the
// website's code (the 7 Galala/Sunny/Sinai Pearl stones -> limestoneCompare, the 4 Italian
// marbles -> marbleCompare, Egyptian granites -> graniteTypes, imported granites ->
// countertopGuide, every other stone -> finishGuide). Flag site_meta/news.guideLinksAt.
GuidesService.importLinks = async () => {
  const meta = await SiteMeta.get();
  if (meta.guideLinksAt) return;
  const links = require('../data/guide-links-2026-12-12.json');
  let n = 0;
  for (const [id, set] of Object.entries(links)) {
    const ref = guidesCol().doc(id);
    // eslint-disable-next-line no-await-in-loop
    if (!(await ref.get()).exists) continue;
    // eslint-disable-next-line no-await-in-loop
    await ref.update({ linkStones: [], linkCategories: [], linkDefault: false, ...set });
    n += 1;
  }
  await SiteMeta.set({ guideLinksAt: Date.now() });
  console.log('[guides] stone page links set on', n, 'guides');
};

module.exports = GuidesService;
