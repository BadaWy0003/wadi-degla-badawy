import { t, buildAlternates, buildSocial } from '../../../src/util/meta';
import Machinery from '../../../src/components/Machinery/Machinery';
import RelatedPages from '../../../src/components/RelatedPages/RelatedPages';
import { withTexts } from '../../../src/util/page-texts';

export async function generateMetadata(props) {
  const params = await props.params;
  const { lang } = params;
  const title = t(lang, 'machinery.pageTitle', 'Machinery | Wadi Degla');
  const description = t(lang, 'machinery.metaDescription', '');
  return {
    title,
    description,
    alternates: buildAlternates('/machinery', lang),
    ...buildSocial({ title, description, path: '/machinery', lang }),
  };
}

async function MachineryPage(props) {
  const params = await props.params;
  return (
    <Machinery>
      <RelatedPages lang={params.lang} page="machinery" />
    </Machinery>
  );
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(MachineryPage, 'machinery');
