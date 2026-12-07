// Stone finder (Products page, 2026-11-20): turns a stone's details from the admin panel
// (Website details: colour, origin, uses; free text in English) into simple filter values.
// Plain module: used at build time by app/[lang]/products/page.js.

// The colour buttons (2026-12-07): the client's list (admin panel → Website → Stone colours)
// when saved, else these. Each stone's colours are picked in the admin panel (Stones → the
// stone → Specifications & uses, saved as filterColours); a stone never saved there gets its
// colours guessed from the words of its main colour text (before "with"), with `words`.
export const COLOURS = [
  { id: 'white', swatch: '#efece6', words: ['white'] },
  { id: 'beige', swatch: '#d9c6a3', words: ['beige', 'cream', 'honey', 'amber'] },
  { id: 'grey', swatch: '#9a9892', words: ['grey', 'gray', 'silver'] },
  { id: 'black', swatch: '#1f1e1c', words: ['black'] },
  { id: 'brown', swatch: '#7a5638', words: ['brown'] },
  { id: 'red', swatch: '#a9473f', words: ['red', 'burgundy'] },
  { id: 'pink', swatch: '#d98c9a', words: ['pink', 'rose', 'purple'] },
  { id: 'gold', swatch: '#c9a24a', words: ['gold', 'yellow'] },
  { id: 'green', swatch: '#4f6b4a', words: ['green'] },
  { id: 'blue', swatch: '#4a6fa5', words: ['blue'] },
];

// [{ id, name, nameAr, swatch }] in the order shown: the client's list, else the defaults
// (English/Arabic names from the translation files, given by the caller).
export function colourList(saved, nameOf) {
  if (Array.isArray(saved) && saved.length)
    return saved.map((c) => ({ id: c.id, name: c.name, nameAr: c.nameAr || '', swatch: c.swatch }));
  return COLOURS.map((c) => ({ id: c.id, ...nameOf(c.id), swatch: c.swatch }));
}

// Same order as the stone page (product-seo.js); names are productDetails.use_<id>.
export const USES = [
  'flooring',
  'wallCladding',
  'exteriorCladding',
  'staircases',
  'windowSills',
  'countertops',
  'landscaping',
];

// Country names in the origin text -> ISO codes (shown with Intl.DisplayNames).
const COUNTRIES = {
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

// A guess from the colour text, for stones whose colours were never picked in the panel.
export function stoneColours(colourText) {
  const all = String(colourText || '').toLowerCase();
  const find = (text) =>
    COLOURS.filter((c) => c.words.some((w) => new RegExp(`\\b${w}`).test(text))).map((c) => c.id);
  // the main colour first; when it names none ("Dark with silver-blue crystals"), the whole text
  const main = find(all.split(/\swith\s/)[0]);
  return main.length ? main : find(all);
}

export function stoneOrigins(originText, category) {
  const text = String(originText || '').toLowerCase();
  const found = Object.keys(COUNTRIES)
    .filter((name) => new RegExp(`\\b${name}\\b`).test(text))
    .map((name) => COUNTRIES[name]);
  if (!found.length && /^Egyptian/.test(category || '')) found.push('EG');
  return found;
}

// { colours, uses, origins } for one stone (empty lists when nothing was written).
export function stoneFacets(details, category) {
  return {
    colours: Array.isArray(details?.filterColours)
      ? details.filterColours
      : stoneColours(details?.colour?.en),
    uses: USES.filter((u) => details?.uses?.includes(u)),
    // picked in the admin panel (filterOrigins, 2026-12-07), else guessed from the origin text
    origins: Array.isArray(details?.filterOrigins)
      ? details.filterOrigins
      : stoneOrigins(details?.origin?.en, category),
  };
}
