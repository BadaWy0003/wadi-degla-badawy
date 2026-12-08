// Stone details shown on each product page of the website: description (English, Arabic and
// translations), other trade names, origin, colour, forms, thicknesses, sizes, uses and
// technical data. Edited in the admin panel; the website reads them at build time
// (GET /api/storage/details) and shows changes after "Publish to website".
//
// Stored in their own collection, product_details (doc id = the product's id in
// materials), so the product list the website loads in the browser (GET /api/storage/all)
// doesn't grow with long texts in 12 languages.

const { db } = require('../start/firebase');
const { col } = require('../start/data-area');
const SiteMeta = require('./site-meta.service');

const detailsCol = () => db.collection(col('product_details'));
const materialsCol = () => db.collection(col('materials'));

const httpError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

const LANGS = ['en', 'ar', 'fr', 'es', 'de', 'it', 'ro', 'ko', 'sq', 'ru', 'ja', 'zh'];
// Written in the admin panel; the other 10 languages are translations of the English text.
const EDITED_LANGS = ['en', 'ar'];
const FORMS = ['slabs', 'tiles', 'blocks'];
const USES = ['flooring', 'wallCladding', 'exteriorCladding', 'staircases', 'windowSills', 'countertops', 'landscaping'];
// abrasionResistance (Ha) and modulusOfRupture (MPa) added 2026-11-23 (owner: spec sheet like the
// usual stone test reports)
const TECH = ['density', 'waterAbsorption', 'compressiveStrength', 'flexuralStrength', 'abrasionResistance', 'modulusOfRupture'];

// Floor traffic the stone is rated for (the Export Council test sheet, 2026-11-24): heavy =
// busy public floors (granites), light = homes, offices, hotel rooms (marbles, limestones).
// medium (owner, 2026-11-27): between the two, e.g. Galala and Sunny Light ("light compared to
// granite but not that light"): hotel lobbies, shops, restaurants.
const TRAFFIC = ['heavy', 'medium', 'light'];

const ProductDetailsService = { LANGS, FORMS, USES, TECH, TRAFFIC };

const text = (v) => String(v ?? '').trim();
const pick = (obj, keys) => Object.fromEntries(keys.map((k) => [k, text(obj?.[k])]));

const COLOUR_ID = /^[a-z0-9-]{1,60}$/;
const filterColoursOf = (body, before) => {
  if (!Array.isArray(body.filterColours)) return Array.isArray(before.filterColours) ? { filterColours: before.filterColours } : {};
  return { filterColours: [...new Set(body.filterColours.map(String))].filter((c) => COLOUR_ID.test(c)).slice(0, 2) };
};

const filterOriginsOf = (body, before) => {
  if (!Array.isArray(body.filterOrigins)) return Array.isArray(before.filterOrigins) ? { filterOrigins: before.filterOrigins } : {};
  return { filterOrigins: [...new Set(body.filterOrigins.map((c) => String(c).toUpperCase()))].filter((c) => /^[A-Z]{2}$/.test(c)).slice(0, 2) };
};

const clean = (body, before = {}) => {
  // Description: English and Arabic come from the form. The translations stay only while
  // the English text they were made from is unchanged; if English changes, they are
  // dropped (those languages then show the generated text until re-translated).
  const description = pick(body.description, EDITED_LANGS);
  const translationsGiven = LANGS.some((l) => !EDITED_LANGS.includes(l) && text(body.description?.[l]));
  const sameEnglish = text(before.description?.en) === description.en;
  for (const l of LANGS) {
    if (EDITED_LANGS.includes(l)) continue;
    description[l] = translationsGiven ? text(body.description?.[l]) : sameEnglish ? text(before.description?.[l]) : '';
  }
  const tech = {};
  for (const k of TECH) {
    const v = body.tech?.[k];
    tech[k] = v === '' || v === null || v === undefined ? null : Number(v);
  }
  return {
    description,
    // duplicates ignored whatever the capital letters ("Galala Beige" = "galala beige")
    otherNames: (body.otherNames || [])
      .map(text)
      .filter(Boolean)
      .filter((n, i, all) => all.findIndex((m) => m.toLowerCase() === n.toLowerCase()) === i),
    origin: pick(body.origin, EDITED_LANGS),
    colour: pick(body.colour, EDITED_LANGS),
    forms: FORMS.filter((f) => (body.forms || []).includes(f)),
    thicknesses: text(body.thicknesses),
    sizes: text(body.sizes),
    uses: USES.filter((u) => (body.uses || []).includes(u)),
    traffic: TRAFFIC.includes(body.traffic) ? body.traffic : '',
    // the products page filter's colours (ids of the "stoneColours" list, 1-2, 2026-12-07);
    // not sent (older panel) = keep the saved ones; never saved = the website guesses them
    // from the colour text
    ...filterColoursOf(body, before),
    // the filter's origin countries (2-letter codes, 1-2, 2026-12-07), same rules
    ...filterOriginsOf(body, before),
    tech,
  };
};

const getProduct = async (id) => {
  const doc = await materialsCol().doc(String(id)).get();
  if (!doc.exists || doc.data().type === 'Gallery') throw httpError(404, 'Product not found');
  return { id: doc.id, ...doc.data() };
};

// Public, for the website build: { <productId>: details } for visible products only.
ProductDetailsService.listPublic = async () => {
  const [details, materials] = await Promise.all([detailsCol().get(), materialsCol().get()]);
  // When each visible stone was last changed (name/photos), for the sitemap's <lastmod>.
  const stoneChangedAt = new Map(
    materials.docs
      .filter((d) => d.data().hidden !== true && d.data().type !== 'Gallery')
      .map((d) => [d.id, Number(d.data().updatedAt) || 0]),
  );
  const out = {};
  for (const d of details.docs) {
    if (!stoneChangedAt.has(d.id)) continue;
    const { updatedAt, updatedBy, ...rest } = d.data();
    // updatedAt = the newest change of the details or the stone itself (ms), or left out.
    const changed = Math.max(Number(updatedAt) || 0, stoneChangedAt.get(d.id));
    out[d.id] = changed ? { ...rest, updatedAt: changed } : rest;
  }
  return out;
};

ProductDetailsService.get = async (id) => {
  await getProduct(id);
  const doc = await detailsCol().doc(String(id)).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : { id: String(id) };
};

ProductDetailsService.save = async (id, body, by) => {
  const product = await getProduct(id);
  const beforeDoc = await detailsCol().doc(product.id).get();
  const data = { ...clean(body, beforeDoc.exists ? beforeDoc.data() : {}), updatedAt: Date.now(), updatedBy: by || null };
  await detailsCol().doc(product.id).set(data);
  await SiteMeta.markChanged(by);
  return { id: product.id, ...data };
};

// One-time import of the details the client filled in a spreadsheet
// (server/src/data/stone-details-import.json: English description + translations, other
// names, origin, colour, uses). Fills only products that have no details yet, so it never
// overwrites edits made in the admin panel; products that no longer exist are skipped.
ProductDetailsService.importExisting = async (by) => {
  const entries = require('../data/stone-details-import.json');
  const [details, materials] = await Promise.all([detailsCol().get(), materialsCol().get()]);
  const existing = new Set(details.docs.map((d) => d.id));
  const products = new Set(materials.docs.filter((d) => d.data().type !== 'Gallery').map((d) => d.id));
  const now = Date.now();
  const result = { imported: 0, skippedExisting: 0, skippedMissing: 0 };
  const batch = db.batch();
  for (const entry of entries) {
    if (!products.has(entry.id)) {
      result.skippedMissing += 1;
      continue;
    }
    if (existing.has(entry.id)) {
      result.skippedExisting += 1;
      continue;
    }
    batch.set(detailsCol().doc(entry.id), {
      ...clean(entry),
      updatedAt: now,
      updatedBy: by || null,
      importedFrom: 'spreadsheet',
    });
    result.imported += 1;
  }
  if (result.imported) {
    await batch.commit();
    await SiteMeta.markChanged(by);
  }
  return result;
};

// One-time job (run at server start until it has run once, site_meta/news.techSheetImportAt):
// the technical data of the client's test sheet (Export Council / Marble and Granite Testing
// Lab, 2026-11-24; server/src/data/stone-tech-import.json, names matched with the owner).
// Fills only the technical values that are still empty and the floor traffic when not set,
// and adds the sheet's other names to "Also known as" (max 10, no duplicates). Never changes
// anything else, so edits made in the admin panel stay.
// One-time job (owner, 2026-11-27, flag site_meta/news.mediumTrafficAt): Galala and Sunny Light
// go from "light" to the new "medium" floor traffic (only while they are still "light").
const MEDIUM_TRAFFIC_IDS = ['udebzfORbldW9VdMn0BH', 't9yOcRidgp4tnqMTmmdQ'];
ProductDetailsService.setMediumTraffic = async () => {
  const meta = await SiteMeta.get();
  if (meta.mediumTrafficAt) return;
  let updated = 0;
  for (const id of MEDIUM_TRAFFIC_IDS) {
    const ref = detailsCol().doc(id);
    const doc = await ref.get();
    if (!doc.exists || doc.data().traffic !== 'light') continue;
    await ref.set({ traffic: 'medium', updatedAt: Date.now(), updatedBy: 'medium traffic' }, { merge: true });
    updated += 1;
  }
  await SiteMeta.set({ mediumTrafficAt: Date.now() });
  if (updated) await SiteMeta.markChanged('medium traffic');
  console.log(`[stone-details] medium traffic set on ${updated} stones`);
};

// One-time job (owner, 2026-11-30, flag site_meta/news.limestoneMediumAt): every Egyptian
// limestone goes from "light" to "medium" floor traffic (only while it is still "light").
ProductDetailsService.setLimestoneMedium = async () => {
  const meta = await SiteMeta.get();
  if (meta.limestoneMediumAt) return;
  const products = await materialsCol().get();
  let updated = 0;
  for (const product of products.docs) {
    if (String(product.data().type || '').trim() !== 'Egyptian Limestone') continue;
    const ref = detailsCol().doc(product.id);
    const doc = await ref.get();
    if (!doc.exists || doc.data().traffic !== 'light') continue;
    await ref.set({ traffic: 'medium', updatedAt: Date.now(), updatedBy: 'limestone medium traffic' }, { merge: true });
    updated += 1;
  }
  await SiteMeta.set({ limestoneMediumAt: Date.now() });
  if (updated) await SiteMeta.markChanged('limestone medium traffic');
  console.log(`[stone-details] limestone medium traffic set on ${updated} stones`);
};

// One-time job (owner, 2026-12-08, flag site_meta/news.marbleThicknessAt): every marble and
// limestone (Egyptian Marble, Egyptian Limestone, Imported Marble, and the one-off "Egyptian
// Emperador"/"Egyptian Onyx" categories) gets the thicknesses "1.2–8" (cm); granites keep "1–8".
const MARBLE_TYPES = ['Egyptian Marble', 'Egyptian Limestone', 'Imported Marble', 'Egyptian Emperador', 'Egyptian Onyx'];
ProductDetailsService.setMarbleThickness = async () => {
  const meta = await SiteMeta.get();
  if (meta.marbleThicknessAt) return;
  const products = await materialsCol().get();
  let updated = 0;
  for (const product of products.docs) {
    if (!MARBLE_TYPES.includes(String(product.data().type || '').trim())) continue;
    const ref = detailsCol().doc(product.id);
    const doc = await ref.get();
    if (doc.exists && doc.data().thicknesses === '1.2–8') continue;
    await ref.set({ thicknesses: '1.2–8', updatedAt: Date.now(), updatedBy: 'marble thickness' }, { merge: true });
    updated += 1;
  }
  await SiteMeta.set({ marbleThicknessAt: Date.now() });
  if (updated) await SiteMeta.markChanged('marble and limestone thickness');
  console.log(`[stone-details] thickness 1.2–8 set on ${updated} marble/limestone stones`);
};

// One-time job (owner, 2026-11-29, flag site_meta/news.importedTechAt): the technical data of
// the imported stones from the client's "Imported Marble & Granite Technical Data Sheets" (v4,
// published reference values per stone; server/src/data/imported-tech-2026-11-29.json, by
// product id). Ranges were entered at their weaker end (owner). Writes the sheet's values (also
// replacing the wrong values Emperador Light/Medium had, copied from Dark Sinai Pearl, whose
// abrasion and modulus of rupture the sheet doesn't give, so they are cleared), adds the sheet's
// other names and fills an empty origin.
ProductDetailsService.importImportedTech = async () => {
  const meta = await SiteMeta.get();
  if (meta.importedTechAt) return;
  const entries = require('../data/imported-tech-2026-11-29.json');
  const batch = db.batch();
  let updated = 0;
  for (const entry of entries) {
    const ref = detailsCol().doc(entry.id);
    const [doc, product] = await Promise.all([ref.get(), materialsCol().doc(entry.id).get()]);
    if (!product.exists) continue;
    const before = doc.exists ? doc.data() : {};
    const update = { updatedAt: Date.now(), updatedBy: 'imported stones data sheet' };
    if (entry.tech) {
      const tech = { ...Object.fromEntries(TECH.map((k) => [k, null])), ...(before.tech || {}) };
      for (const [k, v] of Object.entries(entry.tech)) if (TECH.includes(k)) tech[k] = v;
      update.tech = tech;
    }
    if (entry.otherNames) {
      const names = [...(before.otherNames || [])];
      for (const n of entry.otherNames) {
        if (names.length < 10 && !names.some((m) => m.toLowerCase() === n.toLowerCase())) names.push(n);
      }
      update.otherNames = names;
    }
    if (entry.origin && !String(before.origin?.en || '').trim()) update.origin = entry.origin;
    batch.set(ref, update, { merge: true });
    updated += 1;
  }
  await batch.commit();
  await SiteMeta.set({ importedTechAt: Date.now() });
  await SiteMeta.markChanged('imported stones data sheet');
  console.log(`[stone-details] imported stones data sheet: ${updated} stones`);
};

ProductDetailsService.importTechSheet = async () => {
  const meta = await SiteMeta.get();
  if (meta.techSheetImportAt) return;
  const entries = require('../data/stone-tech-import.json');
  const batch = db.batch();
  let updated = 0;
  for (const entry of entries) {
    const ref = detailsCol().doc(entry.id);
    const [doc, product] = await Promise.all([ref.get(), materialsCol().doc(entry.id).get()]);
    if (!product.exists) continue;
    const before = doc.exists ? doc.data() : {};
    const tech = { ...Object.fromEntries(TECH.map((k) => [k, null])), ...(before.tech || {}) };
    for (const [k, v] of Object.entries(entry.tech)) if (TECH.includes(k) && (tech[k] === null || tech[k] === undefined)) tech[k] = v;
    const names = [...(before.otherNames || [])];
    for (const n of entry.otherNames || []) {
      if (names.length < 10 && !names.some((m) => m.toLowerCase() === n.toLowerCase()) && n.toLowerCase() !== String(product.data().name).trim().toLowerCase()) names.push(n);
    }
    batch.set(ref, { tech, otherNames: names, traffic: before.traffic || entry.traffic, updatedAt: Date.now(), updatedBy: 'test sheet import' }, { merge: true });
    updated += 1;
  }
  await batch.commit();
  await SiteMeta.set({ techSheetImportAt: Date.now() });
  await SiteMeta.markChanged('test sheet import');
  console.log(`[stone-details] test sheet imported into ${updated} stones`);
};

// Called when a product is deleted for good.
ProductDetailsService.remove = async (id) => {
  await detailsCol().doc(String(id)).delete();
};

module.exports = ProductDetailsService;
