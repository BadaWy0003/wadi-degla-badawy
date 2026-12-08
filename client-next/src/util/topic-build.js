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
export async function topicData(lang, key) {
  const page = TOPIC_PAGES[key];
  if (!page.products) return { products: [], alsoProducts: [], projects: [] };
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
  const used = projects
    .filter((p) => p.materials.some((m) => ids.has(m.id)))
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
  return { products, alsoProducts, projects: used, table };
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
              image: `${BASE}${page.hero}`,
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
