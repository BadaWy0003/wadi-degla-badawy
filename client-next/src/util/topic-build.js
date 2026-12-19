// Build-time data and metadata for the topic pages (see src/util/topic-pages.js).
import { buildAlternates, buildSocial } from './meta';
import { ORG_ID, WEBSITE_ID } from './schema-ids';
import { topicText } from './topic-content';
import { TOPIC_PAGES } from './topic-pages';
import { getProducts, getProductDetailsMap } from './product-slugs';
import { getProjects } from './projects-data';

const BASE = 'https://www.wadidegla-eg.com';

export function topicMetadata(lang, key) {
  const page = TOPIC_PAGES[key];
  const title = topicText(lang, `${key}.pageTitle`);
  const description = topicText(lang, `${key}.metaDescription`);
  return {
    title,
    description,
    // a guide written in some languages only: the other copies show English and are noindex
    ...(page.langs && !page.langs.includes(lang) ? { robots: { index: false, follow: true } } : {}),
    alternates: buildAlternates(`/${page.slug}`, lang, page.langs),
    // Shared links show the page's cover photo.
    ...buildSocial({ title, description, path: `/${page.slug}`, lang, image: page.hero }),
  };
}

const cardFinish = (p) =>
  p.finishes?.find((f) => f.finish === 'Honed') || p.finishes?.find((f) => f.finish === 'Polished');

// The stones of this topic (card data only: name, category, Honed/Polished photo) and up to
// 8 projects that used one of them.
// The order finishes are shown in on a guide's finish grid (others follow as stored).
const FINISH_ORDER = [
  'Polished',
  'Honed',
  'Brushed',
  'Leather',
  'Antique',
  'Sand blasted',
  'Bush Hammered',
  'Flamed',
  'Rough',
  'Split Face',
  'Tumbled Edges',
];

// A guide's finish grid: one stone (`page.swatches`: id or name) in every finish it has a photo of.
async function swatchData(page) {
  if (!page.swatches) return null;
  const all = (await getProducts()) || [];
  // the stone's id (guides from the admin panel) or name
  const p = all.find((x) => x.id === page.swatches || String(x.name).trim() === page.swatches);
  if (!p) return null;
  const rank = (f) => (FINISH_ORDER.includes(f) ? FINISH_ORDER.indexOf(f) : 99);
  const finishes = (p.finishes || [])
    .filter((f) => f.link && !/mockup/i.test(f.finish))
    .sort((a, b) => rank(a.finish) - rank(b.finish))
    .map(({ finish, link, thumb, mini, tint }) => ({ finish, link, thumb, mini, tint }));
  return finishes.length ? { name: String(p.name).trim(), type: p.type, finishes } : null;
}

export async function topicData(lang, key) {
  const page = TOPIC_PAGES[key];
  const swatches = await swatchData(page);
  if (!page.products) return { products: [], alsoProducts: [], projects: [], swatches };
  const [all, projects] = await Promise.all([getProducts(), getProjects(lang)]);
  const cards = (test) =>
    test
      ? (all || [])
          .filter(test)
          .filter(cardFinish)
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((p) => ({ id: p.id, name: p.name, type: p.type, finishes: [cardFinish(p)] }))
      : [];
  const products = cards(page.products);
  const alsoProducts = cards(page.alsoProducts); // second group, e.g. limestones on Egyptian marble
  const ids = new Set([...products, ...alsoProducts].map((p) => p.id));
  // `projectIds`: those projects first, in that order, then the others that used the stones
  const first = page.projectIds || [];
  const used = projects
    .filter((p) => first.includes(String(p.id)) || p.materials.some((m) => ids.has(m.id)))
    .sort((a, b) => {
      const rank = (p) => (first.includes(String(p.id)) ? first.indexOf(String(p.id)) : first.length);
      return rank(a) - rank(b);
    })
    .slice(0, 8)
    .map(({ id, name, city, country, thumbnail }) => ({ id, name, city, country, thumbnail }));
  // comparison table of a stone guide: the topic's stones with their colour, origin and lab
  // values from the stone details (admin panel), strongest first
  let table = [];
  if (page.table) {
    const details = (await getProductDetailsMap()) || {};
    table = (all || [])
      .filter(page.products)
      .map((p) => {
        const d = details[p.id] || {};
        const tech = d.tech || {};
        return {
          name: String(p.name).trim(),
          colour: d.colour?.[lang] || d.colour?.en || '',
          origin: d.origin?.[lang] || d.origin?.en || '',
          density: tech.density ?? null,
          water: tech.waterAbsorption ?? null,
          compressive: tech.compressiveStrength ?? null,
          flexural: tech.flexuralStrength ?? null,
        };
      })
      .sort((a, b) => (b.compressive || 0) - (a.compressive || 0));
  }
  return { products, alsoProducts, projects: used, table, swatches };
}

// JSON-LD of a topic page: the page itself (published by the company, part of the website: both
// point to the site-wide nodes in RootHtml.js by @id) and its breadcrumb Home > (Products >)
// Topic, for Google's breadcrumb display.
export function topicBreadcrumb(lang, key) {
  const page = TOPIC_PAGES[key];
  const items = [{ name: topicText(lang, 'common.breadcrumbHome'), item: `${BASE}/${lang}/` }];
  if (page.guide) {
    items.push({
      name: topicText(lang, 'common.breadcrumbGuides'),
      item: `${BASE}/${lang}/guides/`,
    });
  } else if (page.products) {
    items.push({
      name: topicText(lang, 'common.breadcrumbProducts'),
      item: `${BASE}/${lang}/products/`,
    });
  }
  items.push({ name: topicText(lang, `${key}.heading`), item: `${BASE}/${lang}/${page.slug}/` });
  const url = `${BASE}/${lang}/${page.slug}/`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': url,
        url,
        name: topicText(lang, `${key}.pageTitle`),
        inLanguage: lang,
        isPartOf: { '@id': WEBSITE_ID },
        publisher: { '@id': ORG_ID },
        breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      ...(page.guide
        ? [
            {
              '@type': 'Article',
              '@id': `${url}#article`,
              headline: topicText(lang, `${key}.heading`),
              description: topicText(lang, `${key}.metaDescription`),
              inLanguage: lang,
              image: page.hero.startsWith('http') ? page.hero : `${BASE}${page.hero}`,
              datePublished: page.published,
              author: { '@id': ORG_ID },
              publisher: { '@id': ORG_ID },
              mainEntityOfPage: { '@id': url },
            },
          ]
        : []),
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: items.map((x, i) => ({ '@type': 'ListItem', position: i + 1, ...x })),
      },
    ],
  };
}
