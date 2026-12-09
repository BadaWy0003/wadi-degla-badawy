// Fuller stone pages (2026-12-09): a long guide written for one stone (origin, look and
// selections, what the lab results mean, where to use it, thickness, installing, care,
// similar stones, ordering), the text for each of its finishes and an FAQ. One JSON file per
// language in content/stones/, keyed by the stone's address (`galala`). Read only at build time
// by the stone page's server component, so it adds nothing to the other pages. A stone gets
// the guide only in the languages it is written in (no English fallback on other languages).

import { fillFactsDeep } from './site-text';
import en from '../../content/stones/en.json';
import ar from '../../content/stones/ar.json';
import fr from '../../content/stones/fr.json';
import es from '../../content/stones/es.json';
import de from '../../content/stones/de.json';
import it from '../../content/stones/it.json';
import ro from '../../content/stones/ro.json';
import ko from '../../content/stones/ko.json';
import sq from '../../content/stones/sq.json';
import ru from '../../content/stones/ru.json';
import ja from '../../content/stones/ja.json';
import zh from '../../content/stones/zh.json';

const CONTENT = { en, ar, fr, es, de, it, ro, ko, sq, ru, ja, zh };

export const STONE_GUIDE_LANGS = Object.keys(CONTENT);

// stoneContent('ar', 'galala') -> { ...the stone's texts, common: {...} } or null
export function stoneContent(lang, slug) {
  const dict = CONTENT[lang];
  const entry = dict?.[slug];
  if (!entry) return null;
  return fillFactsDeep({ ...entry, common: dict.common }, lang);
}
