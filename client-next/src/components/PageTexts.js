'use client';
import { addPageMessages } from '../../i18n';

// Registers the texts of the page being shown (from withTexts(), src/util/page-texts.js)
// before the page renders, on the server and in the browser.
export default function PageTexts({ lang, messages, children }) {
  addPageMessages(lang, messages);
  return children;
}
