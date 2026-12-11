// Texts written in English + Arabic in the admin panel ({en, ar}) may also hold translations
// of the English into the website's other 10 languages (projects and news, 2026-12-11).
// A translation belongs to one English text: when the English is changed in the admin panel,
// its translations are dropped (they would no longer match), like the stone descriptions.

const OTHER_LANGS = ['fr', 'es', 'de', 'it', 'ro', 'ko', 'sq', 'ru', 'ja', 'zh'];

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

module.exports = { OTHER_LANGS, withTranslations, keepTranslations };
