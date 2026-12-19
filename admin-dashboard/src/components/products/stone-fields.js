// Shared lists for the Stones page and the stone editor (redesign step 2, 2026-11-24).

// The website shows these categories (client-next/src/util/product-types.js). Any other
// category is saved, but the stone appears nowhere on the website.
export const CATEGORIES = ['Egyptian Marble', 'Egyptian Limestone', 'Egyptian Granite', 'Imported Marble', 'Imported Granite'];

// Finish photos (a close-up of the stone's surface). The saved value is the English name
// the website translates (client-next/src/util/finishes.js).
export const FINISHES = ['Polished', 'Honed', 'Antique', 'Brushed', 'Bush Hammered', 'Flamed', 'Leather', 'Rough', 'Sand blasted', 'Split Face', 'Tumbled Edges'];

// Room photos are stored as finishes with these names (the website's Visualizer and the
// stone page's "See it in a space" use them).
export const ROOMS = [
  {
    value: 'indoorMockup',
    label: 'Room photo – interior',
    hint: '1920 × 810: floor on the left, wall on the right',
  },
  {
    value: 'outdoorMockup',
    label: 'Room photo – exterior',
    hint: '1920 × 810: tower on the left, façade on the right',
  },
];
export const ROOM_VALUES = ['indoorMockup', 'outdoorMockup', 'mockup'];
export const isRoom = name => ROOM_VALUES.includes(name);

// Friendly name of a saved finish
export const finishLabel = name =>
  ({ indoorMockup: 'Room photo – interior', outdoorMockup: 'Room photo – exterior', mockup: 'Room photo (old)' })[name] || name;

export const FORMS = [
  ['slabs', 'Slabs'],
  ['tiles', 'Tiles (cut to size)'],
  ['blocks', 'Blocks'],
];
export const USES = [
  ['flooring', 'Flooring'],
  ['wallCladding', 'Wall cladding'],
  ['exteriorCladding', 'Exterior cladding / facades'],
  ['staircases', 'Staircases'],
  ['windowSills', 'Window sills'],
  ['countertops', 'Countertops'],
  ['landscaping', 'Landscaping / outdoor paving'],
];
export const TECH = [
  ['density', 'Density', 'kg/m³'],
  ['waterAbsorption', 'Water absorption', '%'],
  ['compressiveStrength', 'Compressive strength', 'MPa'],
  ['flexuralStrength', 'Flexural strength', 'MPa'],
  ['abrasionResistance', 'Abrasion resistance', 'Ha'],
  ['modulusOfRupture', 'Modulus of rupture', 'MPa'],
];
// Floor traffic the stone is rated for (server: product-details.service.js TRAFFIC)
export const TRAFFIC = [
  ['', 'Not set'],
  ['heavy', 'Heavy traffic (busy public floors)'],
  ['medium', 'Medium traffic (hotel lobbies, shops, restaurants)'],
  ['light', 'Light traffic (homes, offices, hotel rooms)'],
];
export const OTHER_LANGS = ['fr', 'es', 'de', 'it', 'ro', 'ko', 'sq', 'ru', 'ja', 'zh'];

// The products page filter's colour buttons: the client's list (Website → Stone colours) when
// saved, else these (same as the website's client-next/src/util/stone-facets.js COLOURS, with
// the same words for guessing a stone's colours from its colour text).
export const DEFAULT_COLOURS = [
  { id: 'white', name: 'White', swatch: '#efece6', words: ['white'] },
  { id: 'beige', name: 'Beige & cream', swatch: '#d9c6a3', words: ['beige', 'cream', 'honey', 'amber'] },
  { id: 'grey', name: 'Grey', swatch: '#9a9892', words: ['grey', 'gray', 'silver'] },
  { id: 'black', name: 'Black & dark', swatch: '#1f1e1c', words: ['black'] },
  { id: 'brown', name: 'Brown', swatch: '#7a5638', words: ['brown'] },
  { id: 'red', name: 'Red', swatch: '#a9473f', words: ['red', 'burgundy'] },
  { id: 'pink', name: 'Pink', swatch: '#d98c9a', words: ['pink', 'rose', 'purple'] },
  { id: 'gold', name: 'Gold & yellow', swatch: '#c9a24a', words: ['gold', 'yellow'] },
  { id: 'green', name: 'Green', swatch: '#4f6b4a', words: ['green'] },
  { id: 'blue', name: 'Blue', swatch: '#4a6fa5', words: ['blue'] },
];
export const MAX_FILTER_COLOURS = 2;
export const guessColours = text => {
  const all = String(text || '').toLowerCase();
  const find = t => DEFAULT_COLOURS.filter(c => c.words.some(w => new RegExp(`\\b${w}`).test(t))).map(c => c.id);
  const main = find(all.split(/\swith\s/)[0]);
  return main.length ? main : find(all);
};

// The filter's origin countries, guessed from the origin text like the website does
// (client-next/src/util/stone-facets.js COUNTRIES); Egyptian categories count as Egypt.
export const MAX_FILTER_ORIGINS = 2;
const ORIGIN_WORDS = {
  egypt: 'EG',
  italy: 'IT',
  spain: 'ES',
  turkey: 'TR',
  iran: 'IR',
  china: 'CN',
  india: 'IN',
  greece: 'GR',
  norway: 'NO',
  finland: 'FI',
  brazil: 'BR',
  portugal: 'PT',
  oman: 'OM',
  pakistan: 'PK',
  vietnam: 'VN',
};
export const guessOrigins = (text, type) => {
  const t = String(text || '').toLowerCase();
  const found = Object.keys(ORIGIN_WORDS)
    .filter(w => new RegExp(`\\b${w}\\b`).test(t))
    .map(w => ORIGIN_WORDS[w]);
  if (!found.length && /^Egyptian/.test(String(type || '').trim())) found.push('EG');
  return found;
};

export const EMPTY_DETAILS = {
  description: { en: '', ar: '' },
  otherNames: [],
  origin: { en: '', ar: '' },
  colour: { en: '', ar: '' },
  forms: [],
  thicknesses: '',
  sizes: '',
  filterColours: [],
  filterOrigins: [],
  uses: [],
  traffic: '',
  tech: Object.fromEntries(TECH.map(([k]) => [k, ''])),
};

export const detailsFromServer = (d, type) => ({
  description: { en: d?.description?.en || '', ar: d?.description?.ar || '' },
  otherNames: d?.otherNames || [],
  origin: { en: d?.origin?.en || '', ar: d?.origin?.ar || '' },
  colour: { en: d?.colour?.en || '', ar: d?.colour?.ar || '' },
  forms: d?.forms || [],
  thicknesses: d?.thicknesses || '',
  sizes: d?.sizes || '',
  uses: d?.uses || [],
  traffic: d?.traffic || '',
  // never picked: start from what the website's filter shows now (its guess from the colour text)
  filterColours: Array.isArray(d?.filterColours) ? d.filterColours : guessColours(d?.colour?.en),
  filterOrigins: Array.isArray(d?.filterOrigins) ? d.filterOrigins : guessOrigins(d?.origin?.en, type),
  tech: Object.fromEntries(TECH.map(([k]) => [k, d?.tech?.[k] ?? ''])),
});

// The stone's main photo for the list: Polished, else Honed, else the first finish photo
export const mainPhoto = stone => {
  const f = stone.finishes || [];
  const pick = f.find(x => x.finish === 'Polished') || f.find(x => x.finish === 'Honed') || f.find(x => !isRoom(x.finish));
  return pick ? pick.mini || pick.thumb || pick.link : '';
};

// Same as the website's product address (client-next/src/util/product-slugs.js)
export const stoneSlug = name =>
  String(name)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');

// What is still missing for a stone, shown on the Stones list ("details" = its website
// details, only known for stones visible on the website)
export const missingOf = (stone, details) => {
  const f = (stone.finishes || []).map(x => x.finish);
  const out = [];
  if (!f.includes('Polished') && !f.includes('Honed')) out.push('No Polished/Honed photo');
  if (!f.some(x => x === 'indoorMockup' || x === 'mockup')) out.push('No room photo');
  if (details !== undefined) {
    if (!details?.description?.en) out.push('No description');
    else if (!details?.description?.ar) out.push('No Arabic description');
  }
  return out;
};
