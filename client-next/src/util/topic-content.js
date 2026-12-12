// Texts of the topic pages (src/util/topic-pages.js), one JSON file per language in
// client-next/content/topics/, plus the stone guides' texts from the admin panel. Read only at build time, by the topic pages' server
// components: they are NOT part of translations/*.json, which are sent to the browser on
// every page (thousands of words of topic text would make every page heavier).
// A text missing in a language falls back to English.

import { t } from './meta';
import { TOPIC_PREFIX, applySiteTexts, fillFactsDeep } from './site-text';
import { SUPPORTED_LANGS } from './supported-langs';
import en from '../../content/topics/en.json';
import ar from '../../content/topics/ar.json';
import fr from '../../content/topics/fr.json';
import es from '../../content/topics/es.json';
import de from '../../content/topics/de.json';
import it from '../../content/topics/it.json';
import ro from '../../content/topics/ro.json';
import ko from '../../content/topics/ko.json';
import sq from '../../content/topics/sq.json';
import ru from '../../content/topics/ru.json';
import ja from '../../content/topics/ja.json';
import zh from '../../content/topics/zh.json';
import GUIDES from '@site-content/guides.json';
import { siteData } from './site-content';

const FILES = { en, ar, fr, es, de, it, ro, ko, sq, ru, ja, zh };
// The stone guides' texts come from the admin panel (Guides menu, scripts/fetch-guides.js), by
// guide key, in the languages they are written in (a missing language falls back to English).
const RAW = Object.fromEntries(
  Object.entries(FILES).map(([lang, dict]) => [
    lang,
    {
      ...dict,
      ...Object.fromEntries(
        (GUIDES || []).filter((g) => g?.key && g.texts?.[lang]).map((g) => [g.key, g.texts[lang]]),
      ),
    },
  ]),
);
// With the client's changes from the admin panel (Website → the topic pages, keys
// "topics.<path>"): same 12-language rule as the other texts (src/util/site-text.js).
const CONTENT = Object.fromEntries(
  Object.entries(RAW).map(([lang, dict]) => [lang, applySiteTexts(dict, lang, RAW.en, TOPIC_PREFIX)]),
);

const get = (obj, path) => path.split('.').reduce((v, k) => (v == null ? v : v[k]), obj);

// A page's sections or questions as the client arranged them in the admin panel (Website →
// the stone guide page → Sections / Questions), or null when not changed there. Items with the
// website's own ids (i0, i1…) keep their 12-language translation while the English is unchanged;
// new items show their English in the other 10 languages; Arabic shows the Arabic when written.
const LIST_PATH = /^(\w+)\.(sections|faq)$/;
function clientList(lang, path) {
  const m = LIST_PATH.exec(path);
  if (!m) return null;
  const items = siteData(`topic_${m[1]}`)?.[m[2]];
  if (!Array.isArray(items)) return null;
  const own = get(CONTENT.en, path) || [];
  return items.map((item) => {
    const n = /^i(\d+)$/.exec(item.id || '')?.[1];
    const original = n != null ? own[Number(n)] : null;
    const out = {};
    for (const [k, v] of Object.entries(item)) {
      if (k === 'id' || !v || typeof v !== 'object') continue;
      if (lang === 'en') out[k] = v.en;
      else if (lang === 'ar' && v.ar) out[k] = v.ar;
      else if (original && v.en === original[k]) out[k] = get(CONTENT[lang], `${path}.${n}.${k}`) || v.en;
      else out[k] = v.en;
    }
    return out;
  });
}

// topicText('ar', 'egyptianMarble.intro') -> Arabic value, or English if missing.
export function topicText(lang, path) {
  const lang2 = SUPPORTED_LANGS.includes(lang) ? lang : 'en';
  const list = clientList(lang2, path);
  if (list) return fillFactsDeep(list, lang2);
  const value = get(CONTENT[lang2], path);
  // {{facts.*}} placeholders: the company numbers from the admin panel (src/util/company.js)
  return fillFactsDeep(value === undefined || value === '' ? get(CONTENT.en, path) : value, lang2);
}

export const fillText = (text, values) =>
  Object.entries(values).reduce((s, [k, v]) => s.split(`{{${k}}}`).join(v), String(text || ''));

// Category name in the page's language (same labels as the product pages and visualizer).
export const categoryLabel = (lang, key) =>
  ({
    egyptianMarble: t(lang, 'visualizer.egyptianMarble'),
    egyptianGranite: t(lang, 'visualizer.egyptianGranite'),
    importedMarble: t(lang, 'visualizer.importedMarble'),
    importedGranite: t(lang, 'visualizer.importedGranite'),
  })[key];
