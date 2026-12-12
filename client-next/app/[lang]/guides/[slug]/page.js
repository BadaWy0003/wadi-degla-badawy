import TopicPage from '../../../../src/components/Topic/TopicPage';
import { topicMetadata, topicData, topicBreadcrumb } from '../../../../src/util/topic-build';
import { TOPIC_PAGES, GUIDE_KEYS } from '../../../../src/util/topic-pages';
import { SUPPORTED_LANGS } from '../../../../src/util/supported-langs';
import { withTexts } from '../../../../src/util/page-texts';

// Every stone guide (article) from the admin panel (Guides menu, 2026-12-12): one page per
// guide per language at /<lang>/guides/<slug>/. Texts and settings: src/util/topic-pages.js
// and topic-content.js; layout: src/components/Topic/TopicPage.js.
const EMPTY_SLUG = 'no-guides'; // a static export needs at least one page

const keyOf = (slug) => GUIDE_KEYS.find((key) => TOPIC_PAGES[key].slug === `guides/${slug}`);

export async function generateStaticParams() {
  const slugs = GUIDE_KEYS.map((key) => TOPIC_PAGES[key].slug.replace(/^guides\//, ''));
  const list = slugs.length ? slugs : [EMPTY_SLUG];
  return SUPPORTED_LANGS.flatMap((lang) => list.map((slug) => ({ lang, slug })));
}

export async function generateMetadata(props) {
  const params = await props.params;
  const key = keyOf(params.slug);
  if (!key) return { robots: { index: false, follow: true } };
  return topicMetadata(params.lang, key);
}

async function Page(props) {
  const params = await props.params;
  const { lang } = params;
  const key = keyOf(params.slug);
  if (!key) return null;
  const { products, projects, table, swatches } = await topicData(lang, key);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(topicBreadcrumb(lang, key)) }}
      />
      <TopicPage
        lang={lang}
        topicKey={key}
        products={products}
        projects={projects}
        table={table}
        swatches={swatches}
      />
    </>
  );
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(Page, 'guides/[slug]');
