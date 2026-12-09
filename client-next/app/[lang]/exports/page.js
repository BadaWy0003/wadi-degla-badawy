import { t, buildAlternates, buildSocial } from '../../../src/util/meta';
import Exports from '../../../src/components/Exports/Exports';
import { withTexts } from '../../../src/util/page-texts';

export async function generateMetadata(props) {
  const params = await props.params;
  const { lang } = params;
  const title = t(lang, 'exports.pageTitle', 'Exports | Wadi Degla');
  const description = t(lang, 'exports.metaDescription', '');
  return {
    title,
    description,
    alternates: buildAlternates('/exports', lang),
    ...buildSocial({ title, description, path: '/exports', lang }),
  };
}

function ExportsPage() {
  return <Exports />;
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(ExportsPage, 'exports');
