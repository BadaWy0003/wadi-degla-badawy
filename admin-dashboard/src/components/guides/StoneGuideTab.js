import { useState } from 'react';
import { Alert, Box, Tab, Tabs, TextField, Typography } from '@mui/material';
import { ItemsEditor, TranslateBox } from './GuideParts';

// The stone editor's "Stone guide" tab (2026-12-12): the long guide shown on the stone's page
// ("Stone guide" section: sections with an "On this page" list, a text per finish, questions).
// English + Arabic here; the other 10 languages with "Translate". A stone without an English
// introduction or sections shows no guide.

export const emptyStoneTexts = () => ({ deepTitle: '', lead: '', finishesIntro: '', sections: [], finishes: {}, faq: [] });
export const stoneGuideFromServer = g => ({
  en: { ...emptyStoneTexts(), ...g?.texts?.en },
  ar: { ...emptyStoneTexts(), ...g?.texts?.ar },
});

const SECTION_FIELDS = [
  { key: 'title', label: 'Section title', arLabel: 'عنوان القسم', max: 200 },
  {
    key: 'text',
    label: 'Text (empty line between paragraphs; lines starting with "- " become a list)',
    arLabel: 'النص (سطر فارغ بين الفقرات، والأسطر التي تبدأ بـ "- " تصبح قائمة)',
    multiline: true,
    max: 12000,
  },
];
const FAQ_FIELDS = [
  { key: 'q', label: 'Question', arLabel: 'السؤال', max: 300 },
  { key: 'a', label: 'Answer', arLabel: 'الجواب', multiline: true, max: 3000 },
];

export default function StoneGuideTab({ stoneId, stoneName, finishNames, guide, savedEn, onChange, saved, version }) {
  const [lang, setLang] = useState('en');
  const t = guide[lang];
  const ar = lang === 'ar';
  const set = (key, value) => onChange({ ...guide, [lang]: { ...guide[lang], [key]: value } });
  const hasEnglish = !!(savedEn?.lead || (savedEn?.sections || []).length);

  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2, maxWidth: 820 }}>
        A long guide about {stoneName || 'this stone'} shown on its page under “Stone guide”: origin, look, uses, installing, care, ordering.
        Optional: a stone without an English introduction or sections shows no guide.
      </Typography>
      {stoneId && hasEnglish && (
        <TranslateBox
          key={version}
          path={`/api/guides/admin/stones/${stoneId}`}
          translatePath={`/api/guides/admin/stones/${stoneId}/translate`}
          en={savedEn}
          saved={saved}
        />
      )}
      <Tabs value={lang} onChange={(e, v) => setLang(v)} sx={{ mb: 2 }}>
        <Tab label="English" value="en" />
        <Tab label="العربية (Arabic)" value="ar" />
      </Tabs>
      <Box dir={ar ? 'rtl' : 'ltr'} sx={{ maxWidth: 900 }}>
        {ar && (
          <Alert severity="info" sx={{ mb: 2 }} dir="ltr">
            Optional. While the Arabic is empty, the Arabic page shows no guide. Write the sections in the same order as the English.
          </Alert>
        )}
        <TextField
          fullWidth
          label={ar ? 'عنوان الدليل' : 'Guide title (e.g. "Galala limestone: a complete guide")'}
          value={t.deepTitle}
          onChange={e => set('deepTitle', e.target.value)}
          inputProps={{ maxLength: 200 }}
          sx={{ mb: 2 }}
        />
        <TextField
          fullWidth
          multiline
          minRows={4}
          label={ar ? 'المقدمة' : 'Introduction'}
          value={t.lead}
          onChange={e => set('lead', e.target.value)}
          inputProps={{ maxLength: 4000 }}
          sx={{ mb: 3 }}
        />
        <Typography variant="h6" sx={{ mb: 1 }}>
          {ar ? 'الأقسام' : 'Sections'}
        </Typography>
        <ItemsEditor
          items={t.sections}
          onChange={v => set('sections', v)}
          fields={SECTION_FIELDS}
          addLabel={ar ? 'إضافة قسم' : 'Add section'}
          emptyItem={{ title: '', text: '' }}
          ar={ar}
        />
        {finishNames.length > 0 && (
          <>
            <Typography variant="h6" sx={{ mt: 3, mb: 1 }}>
              {ar ? 'التشطيبات' : 'Finishes'}
            </Typography>
            <TextField
              fullWidth
              multiline
              minRows={2}
              label={ar ? 'مقدمة التشطيبات (اختياري)' : 'Text above the finishes (optional)'}
              value={t.finishesIntro}
              onChange={e => set('finishesIntro', e.target.value)}
              inputProps={{ maxLength: 1200 }}
              sx={{ mb: 2 }}
            />
            {finishNames.map(name => (
              <TextField
                key={name}
                fullWidth
                multiline
                minRows={2}
                label={name}
                value={t.finishes?.[name] || ''}
                onChange={e => set('finishes', { ...t.finishes, [name]: e.target.value })}
                inputProps={{ maxLength: 3000 }}
                helperText={ar ? '' : 'Shown next to the stone’s photo in this finish. Leave empty to leave the finish out.'}
                sx={{ mb: 1.5 }}
              />
            ))}
          </>
        )}
        <Typography variant="h6" sx={{ mt: 3, mb: 1 }}>
          {ar ? 'أسئلة وأجوبة' : 'Questions and answers'}
        </Typography>
        <ItemsEditor
          items={t.faq}
          onChange={v => set('faq', v)}
          fields={FAQ_FIELDS}
          addLabel={ar ? 'إضافة سؤال' : 'Add question'}
          emptyItem={{ q: '', a: '' }}
          ar={ar}
        />
      </Box>
    </Box>
  );
}
