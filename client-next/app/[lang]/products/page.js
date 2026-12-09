import { t, buildAlternates, buildSocial } from '../../../src/util/meta';
import { getProducts, getProductDetailsMap, productSlug } from '../../../src/util/product-slugs';
import { stoneFacets, colourList } from '../../../src/util/stone-facets';
import { siteData } from '../../../src/util/site-content';
import Products from '../../../src/components/Products/Products';
import { withTexts } from '../../../src/util/page-texts';

const BASE = 'https://www.wadidegla-eg.com';

// Built from the live product list (it used to be a hand-written copy that had drifted:
// 88 entries, one pointing to a page that doesn't exist, six products missing).
function buildItemListSchema(lang, products) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Wadi Degla Natural Stone Products — Egyptian Marble, Granite & Limestone',
    description:
      'Complete catalog of Egyptian marble, Egyptian granite, Egyptian limestone, imported marble, and imported granite available as slabs, tiles, and blocks from Wadi Degla.',
    url: `${BASE}/${lang}/products/`,
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.name,
      description: `${p.name} — premium ${String(p.type).toLowerCase()} available as slabs, tiles, and blocks. Exported worldwide by Wadi Degla, Egyptian natural stone supplier.`,
      url: `${BASE}/${lang}/products/${productSlug(p.name)}/`,
    })),
  };
}

export async function generateMetadata(props) {
  const params = await props.params;
  const { lang } = params;
  const title = t(lang, 'products.pageTitle', 'Egyptian Marble & Granite | Wadi Degla');
  const description = t(lang, 'products.metaDescription', '');
  return {
    title,
    description,
    alternates: buildAlternates('/products', lang),
    ...buildSocial({ title, description, path: '/products', lang }),
  };
}

// The product list is fetched at build time so the product cards (names, photos, links to
// each product page) are in the static HTML. Products refreshes it in the browser.
async function ProductsPage(props) {
  const params = await props.params;
  const lang = params?.lang || 'en';
  const products = (await getProducts()) || [];
  const details = await getProductDetailsMap();
  // Only what a card shows (its Honed or Polished photo, and how many finishes it has): the
  // full list with every finish is ~75 KB and would be embedded twice in each page's HTML.
  // The browser refresh loads it all.
  const ROOM = ['indoorMockup', 'mockup', 'outdoorMockup', 'mockupOutdoor'];
  const cards = products.map(({ id, name, type, finishes = [] }) => ({
    id,
    name,
    type,
    finishCount: finishes.filter((f) => !ROOM.includes(f.finish)).length,
    finishes: finishes.filter((f) => f.finish === 'Honed' || f.finish === 'Polished'),
    // the stone finder's colour / use / origin (from the stone details)
    facets: stoneFacets(details[id], type),
  }));
  // The finder's origin countries, named and ordered here at build time (Egypt first): the
  // browser's own country names and sort order can differ from the build's (Chrome has no
  // Albanian names; Arabic/Chinese browsers sort differently), which made React redraw the page.
  let regionName = (code) => code;
  try {
    const names = new Intl.DisplayNames([lang], { type: 'region' });
    regionName = (code) => names.of(code) || code;
  } catch {
    // keep the codes
  }
  const regions = [...new Set(cards.flatMap((c) => c.facets?.origins || []))]
    .map((code) => ({ code, name: regionName(code) }))
    .sort((a, b) =>
      a.code === 'EG' ? -1 : b.code === 'EG' ? 1 : a.name.localeCompare(b.name, lang),
    );
  // The finder's colour buttons (the client's list from the admin panel, else the website's),
  // named here in the page's language: English and Arabic as written in the panel; the other
  // languages keep their translation while the English name is the original one.
  const colours = colourList(siteData('stoneColours').colours, (id) => ({
    name: t('en', `products.colour_${id}`, id),
    nameAr: t('ar', `products.colour_${id}`, ''),
  })).map((c) => {
    const key = `products.colour_${c.id}`;
    const original = t('en', key, '');
    let label = c.name;
    if (lang === 'ar' && c.nameAr) label = c.nameAr;
    else if (lang !== 'en' && original && c.name === original) label = t(lang, key, c.name);
    return { id: c.id, label, swatch: c.swatch };
  });
  return (
    <>
      {products.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildItemListSchema(lang, products)) }}
        />
      )}
      <Products initialProducts={cards} regions={regions} colours={colours} />
    </>
  );
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(ProductsPage, 'products');
