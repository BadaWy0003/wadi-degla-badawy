import { t, buildAlternates, buildSocial } from '../../../src/util/meta';
import { getGalleryItems } from '../../../src/util/product-slugs';
import Gallery from '../../../src/components/Gallery/Gallery';
import { withTexts } from '../../../src/util/page-texts';

export async function generateMetadata(props) {
  const params = await props.params;
  const { lang } = params;
  const title = t(lang, 'gallery.pageTitle', 'Gallery | Wadi Degla');
  const description = t(lang, 'gallery.metaDescription', '');
  return {
    title,
    description,
    alternates: buildAlternates('/gallery', lang),
    ...buildSocial({ title, description, path: '/gallery', lang }),
  };
}

// Gallery photos are fetched at build time so they are in the static HTML (Google Images);
// Gallery refreshes them in the browser.
async function GalleryPage() {
  const items = await getGalleryItems();
  return <Gallery initialItems={items} />;
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(GalleryPage, 'gallery');
