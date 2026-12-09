import { t, buildAlternates, buildSocial } from '../../../src/components/../util/meta';
import Patterns from '../../../src/components/Patterns/Patterns';
import RelatedPages from '../../../src/components/RelatedPages/RelatedPages';
import { withTexts } from '../../../src/util/page-texts';

export async function generateMetadata(props) {
  const params = await props.params;
  const { lang } = params;
  const title = t(lang, 'patterns.pageTitle', 'Patterns | Wadi Degla');
  const description = t(lang, 'patterns.metaDescription', '');
  return {
    title,
    description,
    alternates: buildAlternates('/patterns', lang),
    ...buildSocial({ title, description, path: '/patterns', lang }),
  };
}

async function PatternsPage(props) {
  const params = await props.params;
  return (
    <Patterns>
      <RelatedPages lang={params.lang} page="patterns" />
    </Patterns>
  );
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(PatternsPage, 'patterns');
