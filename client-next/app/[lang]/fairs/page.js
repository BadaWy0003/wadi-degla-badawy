import { t, listText, buildAlternates, buildSocial } from '../../../src/util/meta';
import Fairs from '../../../src/components/Fairs/Fairs';
import { FAIRS, FAQ_KEYS, fairLabels } from '../../../src/components/Fairs/FairsData';
import RelatedPages from '../../../src/components/RelatedPages/RelatedPages';
import { withTexts } from '../../../src/util/page-texts';

export async function generateMetadata(props) {
  const params = await props.params;
  const { lang } = params;
  const title = t(lang, 'fairs.pageTitle', 'Fairs & Exhibitions | Wadi Degla');
  const description = t(lang, 'fairs.metaDescription', '');
  return {
    title,
    description,
    alternates: buildAlternates('/fairs', lang),
    ...buildSocial({
      title,
      description,
      path: '/fairs',
      lang,
      image: '/Assets/Media/Fairs/marble-izmir.webp',
    }),
  };
}

async function FairsPage(props) {
  const params = await props.params;
  const { lang } = params;
  // each fair's text in this language (admin-panel text or the translation file's)
  const texts = Object.fromEntries(
    FAIRS.map((f) => [f.id, listText(f.text, lang, `fairs.items.${f.id}`)]),
  );
  // each fair's place and date in this language, made here (see fairLabels)
  const labels = fairLabels(FAIRS, lang);
  // the questions & answers shown on the page, for Google
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_KEYS.map((k) => ({
      '@type': 'Question',
      name: t(lang, `fairs.faq${k}Q`),
      acceptedAnswer: { '@type': 'Answer', text: t(lang, `fairs.faq${k}A`) },
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }}
      />
      <Fairs texts={texts} labels={labels}>
        <RelatedPages lang={lang} page="fairs" />
      </Fairs>
    </>
  );
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(FairsPage, 'fairs');
