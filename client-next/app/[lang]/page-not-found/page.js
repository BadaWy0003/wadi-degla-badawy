import NotFound404 from '../../../src/components/404/NotFound404';
import { withTexts } from '../../../src/util/page-texts';

// Error page: kept out of Google.
export const metadata = { robots: { index: false, follow: true } };

function NotFoundPage() {
  return <NotFound404 />;
}

// only the texts this page uses are sent with it (scripts/page-texts.js)
export default withTexts(NotFoundPage, 'page-not-found');
