// "Topic" pages: one page per main search topic ("Egyptian marble", "Egyptian granite"…).
// Each has text from translations (topics.<key>.*), the live list of stones for that topic
// (from the admin panel, at build time), projects that used those stones, questions and
// answers, and links to related pages. Rendered by src/components/Topic/TopicPage.js.
//
// To add a page: add an entry here, its texts under topics.<key> in all 12 translation
// files, a wrapper app/[lang]/<slug>/page.js (copy an existing one), and the path to
// STATIC_PAGES in app/sitemap.js.

import { sitePhoto } from './site-content';

// the stones compared in "Galala vs Sunny vs Sinai Pearl"
// Egyptian vs Italian marble guide: our best-known Egyptian stones and the Italian marbles.
const ITALIAN_MARBLES = /^(calacatta italy|calacatta viola|arabescato|botticino classico)$/i;
const MARBLE_COMPARE =
  /^(galala|galala extra|sunny light|beige sinai pearl|creamy white pearl|calacatta italy|calacatta viola|arabescato|botticino classico)$/i;
// Hotels and pools guide: the stones of our hotel and resort projects (Viva by Wyndham...).
const HOTEL_STONES =
  /^(galala|sunny light|fantazia sunny|beige sinai pearl|creamy white pearl|melly grey|black aswan|new halayeb)$/i;
// the stones our clients order most for kitchen worktops (countertops guide, 2026-12-08)
const COUNTERTOP_STONES =
  /^(black aswan|red aswan|halayeb|gandolla|karnak grey|brown qusair|star galaxy|kashmir white|labrador blue pearl|calacatta italy|arabescato|nero marquina)$/i;
const COMPARE_STONES = /^(galala|sunny|fantazia sunny|(beige|dark) sinai pearl)\b/i;

export const TOPIC_PAGES = {
  egyptianMarble: {
    slug: 'egyptian-marble',
    // Strips of our own stones' photos, made by tools/make-topic-heroes.js (also the next three).
    hero: '/Assets/Media/Hero/egyptian-marble-hero.webp',
    products: (p) => p.type === 'Egyptian Marble',
    // Galala, Sunny, Triesta… are limestone (category "Egyptian Limestone" since 2026-11-12), but
    // the trade and buyers call them Egyptian marble: listed in a second group under their own
    // heading (`<key>.alsoTitle`), with a link to their page (owner's choice, 2026-11-12).
    alsoProducts: (p) => p.type === 'Egyptian Limestone',
    alsoLink: 'egyptianLimestone',
    related: ['egyptianLimestone', 'galalaMarble', 'egyptianGranite', 'importedMarble', 'buyGuide'],
  },
  egyptianLimestone: {
    slug: 'egyptian-limestone',
    hero: '/Assets/Media/Hero/egyptian-limestone-hero.webp',
    products: (p) => p.type === 'Egyptian Limestone',
    related: ['limestoneCompare', 'egyptianMarble', 'galalaMarble', 'egyptianGranite', 'buyGuide'],
  },
  egyptianGranite: {
    slug: 'egyptian-granite',
    hero: '/Assets/Media/Hero/egyptian-granite-hero.webp',
    products: (p) => p.type === 'Egyptian Granite',
    related: [
      'graniteTypes',
      'egyptianMarble',
      'importedGranite',
      'kerbstone',
      'cobbles',
      'buyGuide',
    ],
  },
  importedMarble: {
    slug: 'imported-marble',
    hero: '/Assets/Media/Hero/imported-marble-hero.webp',
    products: (p) => p.type === 'Imported Marble',
    related: ['egyptianMarble', 'importedGranite', 'buyGuide'],
  },
  importedGranite: {
    slug: 'imported-granite',
    hero: '/Assets/Media/Hero/imported-granite-hero.webp',
    products: (p) => p.type === 'Imported Granite',
    related: ['egyptianGranite', 'importedMarble', 'buyGuide'],
  },
  galalaMarble: {
    slug: 'galala-marble',
    hero: '/Assets/Media/Hero/quarries-home.webp',
    products: (p) => /^galala/i.test(String(p.name).trim()),
    related: ['limestoneCompare', 'egyptianMarble', 'quarries', 'history', 'buyGuide'],
  },
  // Stone guides (articles, 2026-12-08): their own address under /guides/, a "Stone guides"
  // breadcrumb, and an optional comparison table built from the stones' live data (`table`).
  graniteTypes: {
    slug: 'guides/egyptian-granite-types',
    hero: '/Assets/Media/Hero/egyptian-granite-hero.webp',
    products: (p) => p.type === 'Egyptian Granite',
    table: true,
    guide: true,
    published: '2026-12-08',
    related: ['egyptianGranite', 'kerbstone', 'cobbles', 'buyGuide'],
  },
  limestoneCompare: {
    slug: 'guides/galala-vs-sunny-vs-sinai-pearl',
    hero: '/Assets/Media/Hero/egyptian-limestone-hero.webp',
    products: (p) => p.type === 'Egyptian Limestone' && COMPARE_STONES.test(String(p.name).trim()),
    table: true,
    guide: true,
    published: '2026-12-08',
    related: ['egyptianLimestone', 'galalaMarble', 'quarries', 'buyGuide'],
  },
  finishGuide: {
    slug: 'guides/honed-vs-polished',
    hero: '/Assets/Media/Hero/finishes-hero.webp', // Galala in 5 finishes (make-topic-heroes.js)
    products: null,
    // one stone shown in every finish it has, live from the admin panel
    swatches: 'Galala',
    guide: true,
    published: '2026-12-08',
    related: ['limestoneCompare', 'graniteTypes', 'egyptianMarble', 'buyGuide'],
  },
  marbleCompare: {
    slug: 'guides/egyptian-vs-italian-marble',
    // Galala, Calacatta Italy, Sunny Light, Arabescato, Botticino (make-topic-heroes.js)
    hero: '/Assets/Media/Hero/marble-compare-hero.webp',
    products: (p) => MARBLE_COMPARE.test(String(p.name).trim()),
    // projects that used Egyptian and Italian stone together first
    projectIds: ['12', '11', '10', '16'],
    table: true,
    guide: true,
    published: '2026-12-08',
    related: ['egyptianLimestone', 'importedMarble', 'limestoneCompare', 'buyGuide'],
  },
  hotelStone: {
    slug: 'guides/natural-stone-for-hotels-and-pools',
    hero: '/Assets/Media/Hero/hotels-hero.webp', // Viva Tangerine by Wyndham, our project
    products: (p) => HOTEL_STONES.test(String(p.name).trim()),
    // the hotel and resort projects first, in this order
    projectIds: ['1', '2', '15', '14', '13'],
    guide: true,
    published: '2026-12-08',
    related: ['finishGuide', 'limestoneCompare', 'graniteTypes', 'projects', 'buyGuide'],
  },
  countertopGuide: {
    slug: 'guides/granite-vs-marble-countertops',
    // Black Aswan, Kashmir White, Red Aswan, Star Galaxy, Calacatta Italy (make-topic-heroes.js)
    hero: '/Assets/Media/Hero/countertops-hero.webp',
    products: (p) => COUNTERTOP_STONES.test(String(p.name).trim()),
    // projects whose stones include countertop granites and marbles first
    projectIds: ['1', '12', '10'],
    table: true,
    guide: true,
    langs: ['en', 'ar'],
    published: '2026-12-08',
    related: ['graniteTypes', 'marbleCompare', 'finishGuide', 'egyptianGranite', 'buyGuide'],
  },
  buyGuide: {
    slug: 'buy-marble-from-egypt',
    hero: '/Assets/Media/Hero/buy-guide-hero.webp', // the client's loading-yard photo (2026-11-15)
    // one photo per ordering step (steps in content/topics), shown beside each step
    stepPhotos: [
      '/Assets/Media/visualizer-home.webp',
      '/Assets/Media/products-hero-1.webp',
      '/Assets/Media/about-expertise.webp',
      '/Assets/Media/Machinery/polishing-line.webp',
      '/Assets/Media/Packing/packing1.webp',
      '/Assets/Media/Exports/exports28.webp',
    ],
    products: null, // no stone list: links to the category pages instead
    related: [
      'egyptianMarble',
      'egyptianLimestone',
      'egyptianGranite',
      'importedMarble',
      'importedGranite',
      'packing',
      'exports',
    ],
  },
};

// The header photo the client set in the admin panel (Website → each stone guide →
// "Header photo"), else the website's own; `defaultHero` keeps the original.
for (const [key, page] of Object.entries(TOPIC_PAGES)) {
  page.defaultHero = page.hero;
  page.hero = sitePhoto(`topic_${key}`, 'heroPhoto', page.hero);
  // the buying guide's step photos (Website → Buying guide → "Step N: photo")
  if (page.stepPhotos) {
    page.defaultStepPhotos = page.stepPhotos;
    page.stepPhotos = page.stepPhotos.map((src, i) =>
      sitePhoto(`topic_${key}`, `stepPhoto${i + 1}`, src),
    );
  }
}

// Other pages a topic page or a RelatedPages block can link to (path + translation key of its name).
export const OTHER_LINKS = {
  kerbstone: { path: '/kerbstone', label: 'navigation.kerbstone' },
  cobbles: { path: '/cobbles', label: 'navigation.cobbles' },
  quarries: { path: '/quarries', label: 'navigation.quarries' },
  history: { path: '/history', label: 'navigation.history' },
  packing: { path: '/packing', label: 'navigation.packing' },
  exports: { path: '/exports', label: 'navigation.exports' },
  machinery: { path: '/machinery', label: 'navigation.machinery' },
  patterns: { path: '/patterns', label: 'navigation.patterns' },
  stoneCreations: { path: '/stone-creations', label: 'navigation.stoneCreations' },
  products: { path: '/products', label: 'navigation.viewAllProducts' },
  projects: { path: '/projects', label: 'navigation.projects' },
  visualizer: { path: '/visualizer', label: 'navigation.materialVisualizer' },
  contact: { path: '/contact', label: 'navigation.contact' },
};

// Firestore category -> its topic page (used by the products list and product pages).
export const CATEGORY_TOPIC = {
  'Egyptian Marble': 'egyptian-marble',
  'Egyptian Limestone': 'egyptian-limestone',
  'Egyptian Granite': 'egyptian-granite',
  'Imported Marble': 'imported-marble',
  'Imported Granite': 'imported-granite',
};

// The Stone Guides page (/guides/, 2026-12-08): every guide, newest articles first. A guide with
// `langs` is only listed (and indexed) in those languages.
export const GUIDE_ORDER = [
  'countertopGuide',
  'hotelStone',
  'marbleCompare',
  'finishGuide',
  'limestoneCompare',
  'graniteTypes',
  'buyGuide',
  'egyptianMarble',
  'egyptianLimestone',
  'egyptianGranite',
  'galalaMarble',
  'importedMarble',
  'importedGranite',
];
export const guideInLang = (key, lang) =>
  !TOPIC_PAGES[key].langs || TOPIC_PAGES[key].langs.includes(lang);

// The stone guide linked from a stone's page: the comparison it is part of, else its
// category's own article (Italian marbles: Egyptian vs Italian; imported granites: the
// countertops guide), else the finishes guide.
const CATEGORY_GUIDE = { 'Egyptian Granite': 'graniteTypes', 'Imported Granite': 'countertopGuide' };
export const stoneGuide = (product) =>
  product.type === 'Egyptian Limestone' && COMPARE_STONES.test(String(product.name).trim())
    ? 'limestoneCompare'
    : ITALIAN_MARBLES.test(String(product.name).trim())
      ? 'marbleCompare'
      : CATEGORY_GUIDE[product.type] || 'finishGuide';
