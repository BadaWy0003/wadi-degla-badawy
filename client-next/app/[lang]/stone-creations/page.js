import { t, buildAlternates, buildSocial } from '../../../src/components/../util/meta';
import StoneCreation from '../../../src/components/StoneCreation/StoneCreation';
import { withTexts } from '../../../src/util/page-texts';

export async function generateMetadata(props) {
  const params = await props.params;
  const { lang } = params;
  const title = t(lang, 'stoneCreation.pageTitle', 'StoneCreation | Wadi Degla');
  const description = t(lang, 'stoneCreation.metaDescription', '');
  return {
    title,
    description,
    alternates: buildAlternates('/stone-creations', lang),
    ...buildSocial({ title, description, path: '/stone-creations', lang }),
  };
}

async function StoneCreationPage(props) {
  const params = await props.params;
  return <StoneCreation />;
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(StoneCreationPage, 'stone-creations');
