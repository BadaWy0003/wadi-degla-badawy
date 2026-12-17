import { SITE_URL, uploadSitePhotos } from './news';

// Stone guides (articles under /guides/<address>/ on the website), 2026-12-12.
// Server: /api/guides/admin/* (ADMIN and SUPER_ADMIN), stone pages' guides /api/guides/admin/stones/*.

export const guideUrl = slug => `${SITE_URL}/en/guides/${slug}/`;

export const uploadGuidePhotos = (files, onProgress) => uploadSitePhotos('/api/guides/admin/photos', files, onProgress);

// The website's own designed cards on the Stone Guides page (2026-12-15), used while a guide has
// no card photo of its own (same list as DEFAULT_GUIDE_CARDS in client-next/src/util/topic-pages.js).
export const DEFAULT_CARDS = {
  countertopGuide: '/Assets/Media/Guides/countertops-card.webp',
  hotelStone: '/Assets/Media/Guides/hotels-card-2.webp',
  marbleCompare: '/Assets/Media/Guides/marble-compare-card.webp',
  finishGuide: '/Assets/Media/Guides/honed-polished-card.webp',
  limestoneCompare: '/Assets/Media/Guides/limestone-compare-card.webp',
  graniteTypes: '/Assets/Media/Guides/granite-types-card.webp',
};
export const cardPhoto = g => g?.card || DEFAULT_CARDS[g?.id] || g?.hero || '';

export const CATEGORIES = ['Egyptian Marble', 'Egyptian Limestone', 'Egyptian Granite', 'Imported Marble', 'Imported Granite'];

// The 12 website languages; English and Arabic are written in the panel, the other 10 are
// translated by the "Translate" button (free Groq account).
export const OTHER_LANGS = ['fr', 'es', 'de', 'it', 'ro', 'ko', 'sq', 'ru', 'ja', 'zh'];
export const LANG_NAMES = {
  fr: 'French',
  es: 'Spanish',
  de: 'German',
  it: 'Italian',
  ro: 'Romanian',
  ko: 'Korean',
  sq: 'Albanian',
  ru: 'Russian',
  ja: 'Japanese',
  zh: 'Chinese',
};

// Other website pages a guide can link to at its end ("Related pages"), besides the other guides.
export const PAGE_LINKS = [
  ['buyGuide', 'How to buy marble from Egypt'],
  ['egyptianMarble', 'Egyptian marble'],
  ['egyptianLimestone', 'Egyptian limestone'],
  ['galalaMarble', 'Galala limestone'],
  ['egyptianGranite', 'Egyptian granite'],
  ['importedMarble', 'Imported marble'],
  ['importedGranite', 'Imported granite'],
  ['products', 'All products'],
  ['projects', 'Projects'],
  ['visualizer', 'Visualizer'],
  ['quarries', 'Quarries & factories'],
  ['exports', 'Exports'],
  ['packing', 'Packing'],
  ['machinery', 'Machinery'],
  ['history', 'History'],
  ['kerbstone', 'Kerbstones'],
  ['cobbles', 'Cobbles'],
  ['patterns', 'Patterns & pavers'],
  ['stoneCreations', 'Stone creations'],
  ['contact', 'Contact'],
];

// Which languages a guide is written in (English + Arabic + translated ones).
export const writtenLangs = texts =>
  Object.keys(texts || {}).filter(l => texts[l] && (texts[l].heading || texts[l].lead || (texts[l].sections || []).length));

// The server removes the translations as soon as the English changes, so the ones it still has
// are up to date.
export const translationsUpToDate = doc => !!doc?.translatedFrom && OTHER_LANGS.every(l => doc?.texts?.[l]);

// A translation job that says "running" for more than an hour was stopped (server restart).
export const isRunning = tr => tr?.status === 'running' && Date.now() - Date.parse(tr.at || 0) < 60 * 60 * 1000;

export const translationLabel = doc => {
  const tr = doc?.translation;
  if (isRunning(tr)) return { color: 'info', text: `Translating… ${tr.done?.length || 0} / ${tr.total || 10}` };
  if (tr?.status === 'failed') return { color: 'error', text: `Translation stopped: ${tr.error || 'unknown error'}` };
  const done = OTHER_LANGS.filter(l => doc?.texts?.[l]);
  if (translationsUpToDate(doc)) return { color: 'success', text: 'Translated into all 12 languages' };
  if (done.length) return { color: 'warning', text: `${done.length} of 10 other languages translated. Press Translate to finish.` };
  return { color: 'warning', text: 'Other 10 languages: not translated yet (they show nothing / English until translated)' };
};
