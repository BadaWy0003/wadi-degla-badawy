import GuidesHub, { GUIDES_HERO } from '../../../src/components/Topic/GuidesHub';
import { buildAlternates, buildSocial } from '../../../src/util/meta';
import { topicText } from '../../../src/util/topic-content';
import { withTexts } from '../../../src/util/page-texts';

// Stone Guides page: every stone guide (src/util/topic-pages.js GUIDE_ORDER).
export async function generateMetadata(props) {
  const params = await props.params;
  const { lang } = params;
  const title = topicText(lang, 'common.guidesPageTitle');
  const description = topicText(lang, 'common.guidesMetaDescription');
  return {
    title,
    description,
    alternates: buildAlternates('/guides', lang),
    ...buildSocial({ title, description, path: '/guides', lang, image: GUIDES_HERO }),
  };
}

async function Page(props) {
  const params = await props.params;
  return <GuidesHub lang={params.lang} />;
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(Page, 'guides');
