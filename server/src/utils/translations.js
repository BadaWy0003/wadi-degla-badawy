// Texts written in English + Arabic in the admin panel ({en, ar}) may also hold translations
// of the English into the website's other 10 languages (projects and news, 2026-12-11).
// A translation belongs to one English text: when the English is changed in the admin panel,
// its translations are dropped (they would no longer match), like the stone descriptions.

const OTHER_LANGS = ['fr', 'es', 'de', 'it', 'ro', 'ko', 'sq', 'ru', 'ja', 'zh'];
const LANGS = ['en', 'ar', ...OTHER_LANGS];

// {en, ar} plus every translation that is written.
const withTranslations = (field) => {
  const out = { en: field?.en || '', ar: field?.ar || '' };
  for (const lang of OTHER_LANGS) {
    if (typeof field?.[lang] === 'string' && field[lang].trim()) out[lang] = field[lang];
  }
  return out;
};

// The saved {en, ar} keeps the earlier translations only while its English is unchanged.
const keepTranslations = (next, before) => {
  if (!before || String(before.en || '').trim() !== String(next.en || '').trim()) return next;
  const out = { ...next };
  for (const lang of OTHER_LANGS) {
    if (typeof before[lang] === 'string' && before[lang].trim()) out[lang] = before[lang];
  }
  return out;
};

// Whole articles (guides, stone guides, 2026-12-12): `texts` = { en: {...}, ar: {...}, fr: {...} }.
// The admin panel sends English + Arabic; the other languages are kept while the English is
// exactly the one they were translated from (`translatedFrom`), otherwise they are dropped.
// Same content, whatever the order of the fields (Firestore returns a map's fields sorted).
const canonical = (v) =>
  Array.isArray(v)
    ? v.map(canonical)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, canonical(v[k])]),
        )
      : v;
const sameJson = (a, b) => JSON.stringify(canonical(a ?? null)) === JSON.stringify(canonical(b ?? null));
const keepArticleTranslations = (nextTexts, before) => {
  const out = { en: nextTexts.en, ...(nextTexts.ar ? { ar: nextTexts.ar } : {}) };
  const from = before?.translatedFrom;
  if (from && sameJson(from, nextTexts.en)) {
    for (const lang of OTHER_LANGS) if (before.texts?.[lang]) out[lang] = before.texts[lang];
    return { texts: out, translatedFrom: from };
  }
  return { texts: out, translatedFrom: null };
};

module.exports = { OTHER_LANGS, LANGS, withTranslations, keepTranslations, keepArticleTranslations, sameJson };
