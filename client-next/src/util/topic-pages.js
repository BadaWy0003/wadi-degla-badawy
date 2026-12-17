// "Topic" pages: one page per main search topic ("Egyptian marble", "Egyptian granite"…).
// Each has text from translations (topics.<key>.*), the live list of stones for that topic
// (from the admin panel, at build time), projects that used those stones, questions and
// answers, and links to related pages. Rendered by src/components/Topic/TopicPage.js.
//
// Stone guides (articles) are added in the admin panel (Guides), not here. To add another
// topic page: an entry here, its texts under <key> in content/topics/<lang>.json, a wrapper
// app/[lang]/<slug>/page.js (copy an existing one), and the path to STATIC_PAGES in
// app/sitemap.js.

import { sitePhoto } from './site-content';
import { photoUrl } from './product-types';
import { SUPPORTED_LANGS } from './supported-langs';
import GUIDES from '@site-content/guides.json';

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

// Stone guides (articles under /guides/, 2026-12-08), managed in the admin panel since
// 2026-12-12 (Guides menu; server GET /api/guides, fetched before each build by
// scripts/fetch-guides.js): their address, header photo, stones, comparison table, finish grid,
// projects and related links come from there; their texts are merged in topic-content.js.
// `langs`: the languages a guide is written in (the other copies show English and are noindex).
export const GUIDE_KEYS = [];
const DEFAULT_GUIDE_HERO = '/Assets/Media/Hero/guides-hero.webp';
// The cards on the Stone Guides page (owner, 2026-12-15: the client didn't like the header photos
// cut down to a card): designed pictures made from our own stone photos. A card photo uploaded in
// the admin panel (guide → Page settings → Card photo) replaces them; a new guide without one
// shows its header photo.
export const DEFAULT_GUIDE_CARDS = {
  countertopGuide: '/Assets/Media/Guides/countertops-card.webp',
  hotelStone: '/Assets/Media/Guides/hotels-card-2.webp',
  marbleCompare: '/Assets/Media/Guides/marble-compare-card.webp',
  finishGuide: '/Assets/Media/Guides/honed-polished-card.webp',
  limestoneCompare: '/Assets/Media/Guides/limestone-compare-card.webp',
  graniteTypes: '/Assets/Media/Guides/granite-types-card.webp',
};
for (const g of GUIDES || []) {
  if (!g?.key || !g.slug || !g.texts?.en) continue;
  const written = SUPPORTED_LANGS.filter((l) => l === 'en' || g.texts[l]?.heading);
  const ids = new Set(g.stones?.ids || []);
  TOPIC_PAGES[g.key] = {
    slug: `guides/${g.slug}`,
    hero: photoUrl(g.hero) || DEFAULT_GUIDE_HERO,
    card: photoUrl(g.card) || DEFAULT_GUIDE_CARDS[g.key] || photoUrl(g.hero) || DEFAULT_GUIDE_HERO,
    products:
      g.stones?.mode === 'category'
        ? (p) => p.type === g.stones.category
        : g.stones?.mode === 'list' && ids.size
          ? (p) => ids.has(p.id)
          : null,
    table: Boolean(g.table),
    swatches: g.swatchStoneId || null,
    projectIds: g.projectIds?.length ? g.projectIds : undefined,
    guide: true,
    published: g.published,
    updatedAt: g.updatedAt || null,
    related: g.related || [],
    // the stone pages that link to this guide (admin panel: the guide's Page settings)
    linkStones: new Set(g.linkStones || []),
    linkCategories: new Set(g.linkCategories || []),
    linkDefault: Boolean(g.linkDefault),
    ...(written.length < SUPPORTED_LANGS.length ? { langs: written } : {}),
  };
  GUIDE_KEYS.push(g.key);
}

// The designed card pictures of the 7 older stone guide pages on the Stone Guides page
// (2026-12-16, owner; made from our own stone photos like DEFAULT_GUIDE_CARDS).
export const TOPIC_CARDS = {
  egyptianMarble: '/Assets/Media/Guides/egyptian-marble-card.webp',
  egyptianLimestone: '/Assets/Media/Guides/egyptian-limestone-card.webp',
  egyptianGranite: '/Assets/Media/Guides/egyptian-granite-card.webp',
  galalaMarble: '/Assets/Media/Guides/galala-card.webp',
  importedMarble: '/Assets/Media/Guides/imported-marble-card.webp',
  importedGranite: '/Assets/Media/Guides/imported-granite-card.webp',
  buyGuide: '/Assets/Media/Guides/buy-guide-card.webp',
};

// The header photo the client set in the admin panel (Website → each stone guide →
// "Header photo"), else the website's own; `defaultHero` keeps the original. The same for
// the card photo of those pages ("Card photo"; `defaultCard` = the designed card).
for (const [key, page] of Object.entries(TOPIC_PAGES)) {
  page.defaultHero = page.hero;
  page.hero = sitePhoto(`topic_${key}`, 'heroPhoto', page.hero);
  if (!page.guide && TOPIC_CARDS[key]) {
    page.defaultCard = TOPIC_CARDS[key];
    page.card = sitePhoto(`topic_${key}`, 'cardPhoto', TOPIC_CARDS[key]);
  }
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
  ...GUIDE_KEYS,
  'buyGuide',
  'egyptianMarble',
  'egyptianLimestone',
  'egyptianGranite',
  'galalaMarble',
  'importedMarble',
  'importedGranite',
];
export const guideInLang = (key, lang) =>
  Boolean(TOPIC_PAGES[key]) && (!TOPIC_PAGES[key].langs || TOPIC_PAGES[key].langs.includes(lang));

// The stone guide linked from a stone's page, chosen in the admin panel (each guide's Page
// settings → "Link from these stone pages"): a guide that names the stone, else one that names
// its category, else the guide linked from "every other stone page"; null: no link.
const guidePages = () => GUIDE_KEYS.map((key) => [key, TOPIC_PAGES[key]]);
export const stoneGuide = (product) =>
  (guidePages().find(([, g]) => g.linkStones.has(product.id)) ||
    guidePages().find(([, g]) => g.linkCategories.has(product.type)) ||
    guidePages().find(([, g]) => g.linkDefault) ||
    [null])[0];
