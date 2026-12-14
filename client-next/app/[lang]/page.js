import { t, buildAlternates, buildSocial, listText } from '../../src/util/meta';
import { siteData } from '../../src/util/site-content';
import { fillFacts } from '../../src/util/site-text';
import {
  FEATURED_DEFAULT_NAMES,
  FEATURED_IDS,
  HERO_CHANGED,
  HOME_PHOTOS,
} from '../../src/components/Home/homeData';
import Home from '../../src/components/Home/Home';
import HeroPreload from '../../src/components/HeroPreload';
import { getProducts, productSlug } from '../../src/util/product-slugs';
import { withTexts } from '../../src/util/page-texts';

// Stones of the home "showroom" (chosen in the admin panel, else the website's own list), read
// at build time so their names, photos and links are in the static HTML.
async function featuredStones() {
  const all = (await getProducts()) || [];
  const chosen = FEATURED_IDS
    ? FEATURED_IDS.map((id) => all.find((p) => String(p.id) === String(id)))
    : FEATURED_DEFAULT_NAMES.map((name) => all.find((p) => String(p.name).trim() === name));
  return chosen
    .filter(Boolean)
    .map((p) => {
      // the Honed photo (owner, 2026-11-27), else Polished, else any stone photo (not a room)
      const is = (name) => (x) => String(x?.finish || '').trim().toLowerCase() === name;
      const f =
        p.finishes?.find(is('honed')) ||
        p.finishes?.find(is('polished')) ||
        p.finishes?.find((x) => x?.link && !/mockup/i.test(x.finish || ''));
      return f?.link
        ? { name: p.name.trim(), type: p.type, slug: productSlug(p.name), img: f.thumb || f.link, tint: f.tint || null }
        : null;
    })
    .filter(Boolean);
}

// The home page's questions in the page's language: the client's list (admin panel → Website →
// Home page → Questions) or the website's own 5. The website's own items (ids q1…q5) keep their
// 12-language translations while their English is unchanged; new ones show their English in the
// other 10 languages, Arabic when written.
const homeFaqs = (lang) => {
  const own = [1, 2, 3, 4, 5].map((n) => ({ id: `q${n}`, n }));
  const saved = siteData('home').faq;
  const items = Array.isArray(saved) ? saved : own;
  const pick = (v, key) => {
    if (key) return fillFacts(listText(v, lang, key), lang);
    return fillFacts(lang === 'ar' && v?.ar ? v.ar : v?.en || '', lang);
  };
  return items.map((item) => {
    const n = /^q(\d)$/.exec(item.id || '')?.[1];
    const qKey = n ? `home.faqQ${n}` : null;
    const aKey = n ? `home.faqA${n}` : null;
    return {
      q: pick(item.q, qKey),
      a: pick(item.a, aKey),
    };
  });
};

// FAQPage data = the questions and answers shown on the page, in the page's language (Google
// wants them to match).
const faqSchema = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
});

export async function generateMetadata(props) {
  const params = await props.params;
  const { lang } = params;
  const pageTitle = t(lang, 'home.pageTitle', 'Wadi Degla | Egyptian Natural Stone');
  const description = t(lang, 'home.metaDescription', '');
  return {
    title: pageTitle,
    description,
    alternates: buildAlternates('', lang),
    ...buildSocial({ title: pageTitle, description, path: '', lang }),
  };
}

async function HomePage(props) {
  const params = await props.params;
  const { lang } = params;
  const featured = await featuredStones();
  const faqs = homeFaqs(lang);
  return (
    <>
      {HERO_CHANGED ? (
        <HeroPreload src={HOME_PHOTOS.heroDesktop.src} phone={HOME_PHOTOS.heroPhone.src} />
      ) : (
        <HeroPreload page="home" />
      )}
      {/* Plain <script>, not next/script: next/script here made every page load the home page's code */}
      <script
        id="faq-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema(faqs)) }}
      />
      <Home featured={featured} faqs={faqs} />
    </>
  );
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(HomePage, 'home');
