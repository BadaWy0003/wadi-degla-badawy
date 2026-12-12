// Fuller stone pages (2026-12-09): a long guide written for one stone (origin, look and
// selections, what the lab results mean, where to use it, thickness, installing, care,
// similar stones, ordering), the text for each of its finishes and an FAQ. Edited in the admin
// panel since 2026-12-12 (Stones → the stone → "Stone guide"; server GET /api/guides/stones,
// fetched before each build by scripts/fetch-guides.js), by the stone's id. The labels around
// it (`common`) stay in content/stones/<lang>.json. Read only at build time by the stone page's
// server component, so it adds nothing to the other pages. A stone gets the guide only in the
// languages it is written in (no English fallback on other languages).

import { fillFactsDeep } from './site-text';
import STONE_GUIDES from '@site-content/stone-guides.json';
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

const LABELS = { en, ar, fr, es, de, it, ro, ko, sq, ru, ja, zh };

// stoneContent('ar', productId) -> { ...the stone's texts, common: {...} } or null
export function stoneContent(lang, productId) {
  const entry = STONE_GUIDES?.[productId]?.texts?.[lang];
  if (!entry || !LABELS[lang]) return null;
  return fillFactsDeep({ ...entry, common: LABELS[lang].common }, lang);
}

// When a stone's guide was last changed in the admin panel (ms), for the sitemap.
export const stoneGuideUpdatedAt = (productId) => STONE_GUIDES?.[productId]?.updatedAt || null;
