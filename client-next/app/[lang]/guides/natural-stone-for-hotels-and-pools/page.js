import TopicPage from '../../../../src/components/Topic/TopicPage';
import { topicMetadata, topicData, topicBreadcrumb } from '../../../../src/util/topic-build';
import { withTexts } from '../../../../src/util/page-texts';

// Stone guide (article): texts in content/topics/<lang>.json, layout in src/components/Topic/.
const KEY = 'hotelStone';

export async function generateMetadata(props) {
  const params = await props.params;
  return topicMetadata(params.lang, KEY);
}

async function Page(props) {
  const params = await props.params;
  const { lang } = params;
  const { products, projects, table, swatches } = await topicData(lang, KEY);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(topicBreadcrumb(lang, KEY)) }}
      />
      <TopicPage
        lang={lang}
        topicKey={KEY}
        products={products}
        projects={projects}
        table={table}
        swatches={swatches}
      />
    </>
  );
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(Page, 'guides/natural-stone-for-hotels-and-pools');
