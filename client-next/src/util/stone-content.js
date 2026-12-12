// Fuller stone pages (2026-12-09): a long guide written for one stone (origin, look and
// selections, what the lab results mean, where to use it, thickness, installing, care,
// similar stones, ordering), the text for each of its finishes and an FAQ. Edited in the admin
// panel since 2026-12-12 (Stones → the stone → "Stone guide"; server GET /api/guides/stones,
// fetched before each build by scripts/fetch-guides.js), by the stone's id. The labels around
// it are in content/topics/<lang>.json (`stoneGuide`). Read only at build time by the stone page's
// server component, so it adds nothing to the other pages. A stone gets the guide only in the
// languages it is written in (no English fallback on other languages).

import { fillFactsDeep } from './site-text';
import { topicText } from './topic-content';
import STONE_GUIDES from '@site-content/stone-guides.json';

// stoneContent('ar', productId) -> { ...the stone's texts, common: {...labels} } or null.
// The labels ("On this page", "Questions about {{name}}"…) are under `stoneGuide` in
// content/topics/<lang>.json, editable in the admin panel (Website → Stone pages).
export function stoneContent(lang, productId) {
  const entry = STONE_GUIDES?.[productId]?.texts?.[lang];
  if (!entry) return null;
  const common = Object.fromEntries(
    ['onThisPage', 'deepEyebrow', 'finishesTitle', 'finishesIntro', 'faqTitle'].map((k) => [
      k,
      topicText(lang, `stoneGuide.${k}`),
    ]),
  );
  return { ...fillFactsDeep(entry, lang), common };
}

// When a stone's guide was last changed in the admin panel (ms), for the sitemap.
export const stoneGuideUpdatedAt = (productId) => STONE_GUIDES?.[productId]?.updatedAt || null;
