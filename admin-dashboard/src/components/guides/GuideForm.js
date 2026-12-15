import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Tab,
  Tabs,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material';
import apiClient from '../../util/client';
import { photoUrl } from '../../util/news';
import { CATEGORIES, DEFAULT_CARDS, PAGE_LINKS, guideUrl, uploadGuidePhotos } from '../../util/guides';
import { ItemsEditor, TranslateBox } from './GuideParts';

const DEFAULT_HERO = '/Assets/Media/Hero/guides-hero.webp';

const emptyTexts = () => ({
  heading: '',
  pageTitle: '',
  metaDescription: '',
  intro: '',
  sections: [],
  faq: [],
  tableTitle: '',
  tableNote: '',
  swatchesTitle: '',
  swatchesText: '',
  swatchesLink: '',
});
const EMPTY = {
  slug: '',
  hero: '',
  card: '',
  published: new Date().toISOString().slice(0, 10),
  stones: { mode: 'none', category: '', ids: [] },
  table: false,
  swatchStoneId: '',
  projectIds: [],
  related: [],
  linkStones: [],
  linkCategories: [],
  linkDefault: false,
  texts: { en: emptyTexts(), ar: emptyTexts() },
};

const fromGuide = g => ({
  slug: g.slug,
  hero: g.hero || '',
  card: g.card || '',
  published: g.published || EMPTY.published,
  stones: { mode: g.stones?.mode || 'none', category: g.stones?.category || '', ids: g.stones?.ids || [] },
  table: !!g.table,
  swatchStoneId: g.swatchStoneId || '',
  projectIds: g.projectIds || [],
  related: g.related || [],
  linkStones: g.linkStones || [],
  linkCategories: g.linkCategories || [],
  linkDefault: !!g.linkDefault,
  texts: { en: { ...emptyTexts(), ...g.texts?.en }, ar: { ...emptyTexts(), ...g.texts?.ar } },
});

const toBody = d => ({ ...d, swatchStoneId: d.swatchStoneId || null });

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

const Counter = ({ value, max }) => (
  <Typography component="span" dir="ltr" variant="caption" sx={{ display: "inline-block" }} color={value.length > max ? 'error' : 'text.secondary'}>
    {value.length} / {max} characters (Google shows about {max})
  </Typography>
);

// Add or edit one stone guide (2026-12-12): English (required) and Arabic texts, the page
// settings, and the translation into the other 10 languages.
export default function GuideForm({ open, guide, guides, onClose, onSaved, onTranslated }) {
  const [data, setData] = useState(EMPTY);
  const [tab, setTab] = useState('en');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [lists, setLists] = useState({ products: [], projects: [] });
  const [savedJson, setSavedJson] = useState('');
  const fileInput = useRef(null);
  const cardInput = useRef(null);
  const phone = useMediaQuery(theme => theme.breakpoints.down('sm'));
  const editing = !!guide?.id;

  // the guide's texts (again after each save, so "Save" and "Translate" follow what is saved)
  useEffect(() => {
    if (!open) return;
    const d = guide ? fromGuide(guide) : EMPTY;
    setData(d);
    setSavedJson(guide ? JSON.stringify(d) : '');
  }, [open, guide]);

  useEffect(() => {
    if (!open) return;
    setTab('en');
    setError('');
    apiClient
      .get('/api/projects/admin/all')
      .then(({ data: r }) => setLists({ products: (r.data.products || []).filter(p => !p.hidden), projects: r.data.projects || [] }))
      .catch(() => {});
  }, [open]);

  const dirty = JSON.stringify(data) !== savedJson;
  const set = patch => setData(d => ({ ...d, ...patch }));
  const setText = (lang, key, value) => setData(d => ({ ...d, texts: { ...d.texts, [lang]: { ...d.texts[lang], [key]: value } } }));

  const productById = useMemo(() => new Map(lists.products.map(p => [p.id, p])), [lists.products]);
  const projectById = useMemo(() => new Map(lists.projects.map(p => [String(p.id), p])), [lists.projects]);
  const linkOptions = useMemo(
    () => [...guides.filter(g => g.id !== guide?.id).map(g => [g.id, `Guide: ${g.texts?.en?.heading || g.slug}`]), ...PAGE_LINKS],
    [guides, guide],
  );
  const linkLabel = key => (linkOptions.find(([k]) => k === key) || [key, key])[1];

  // field: 'hero' (header photo) or 'card' (the photo of its card on the Stone Guides page)
  const addPhoto = async (files, field = 'hero') => {
    if (!files?.length) return;
    setUploading(true);
    setError('');
    try {
      const [link] = await uploadGuidePhotos([files[0]]);
      set({ [field]: link });
    } catch (e) {
      setError(e.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
      if (cardInput.current) cardInput.current.value = '';
    }
  };

  const problems = () => {
    const en = data.texts.en;
    if (!en.heading.trim()) return 'Please write the English title.';
    if (!en.pageTitle.trim()) return 'Please write the English Google title.';
    if (!en.metaDescription.trim()) return 'Please write the English Google description.';
    if (!en.intro.trim()) return 'Please write the English introduction.';
    if (data.stones.mode === 'category' && !data.stones.category) return 'Please choose the stone category (Page settings).';
    if (data.stones.mode === 'list' && !data.stones.ids.length) return 'Please pick at least one stone, or choose "No stone list" (Page settings).';
    return '';
  };

  const save = async () => {
    const p = problems();
    if (p) return setError(p);
    setSaving(true);
    setError('');
    try {
      const res = editing
        ? await apiClient.put(`/api/guides/admin/${guide.id}`, toBody(data), { quiet: true })
        : await apiClient.post('/api/guides/admin', toBody(data), { quiet: true });
      onSaved(res.data.data);
    } catch (e) {
      setError(e.response?.data?.message || 'Saving failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const busy = saving || uploading;
  const close = () => {
    if (busy) return;
    if (dirty && !window.confirm('You have unsaved changes. Close without saving?')) return;
    onClose();
  };
  const textsTab = lang => {
    const t = data.texts[lang];
    const ar = lang === 'ar';
    return (
      <Box dir={ar ? 'rtl' : 'ltr'}>
        {ar && (
          <Alert severity="info" sx={{ mb: 2 }} dir="ltr">
            Optional. While the Arabic title and introduction are empty, the Arabic page shows the English text and is hidden from Google.
          </Alert>
        )}
        {!ar && editing && (
          <TranslateBox
            key={guide.updatedAt}
            path={`/api/guides/admin/${guide.id}`}
            translatePath={`/api/guides/admin/${guide.id}/translate`}
            en={guide.texts?.en}
            saved={!dirty}
            onDone={onTranslated}
          />
        )}
        <TextField
          fullWidth
          label={ar ? 'العنوان' : 'Title on the page (required)'}
          value={t.heading}
          onChange={e => setText(lang, 'heading', e.target.value)}
          inputProps={{ maxLength: 160 }}
          sx={{ mb: 2 }}
        />
        <TextField
          fullWidth
          label={ar ? 'العنوان في Google' : 'Google title (required)'}
          value={t.pageTitle}
          onChange={e => setText(lang, 'pageTitle', e.target.value)}
          helperText={<Counter value={t.pageTitle} max={60} />}
          inputProps={{ maxLength: 120 }}
          sx={{ mb: 2 }}
        />
        <TextField
          fullWidth
          multiline
          minRows={2}
          label={ar ? 'الوصف في Google' : 'Google description (required)'}
          value={t.metaDescription}
          onChange={e => setText(lang, 'metaDescription', e.target.value)}
          helperText={<Counter value={t.metaDescription} max={155} />}
          inputProps={{ maxLength: 320 }}
          sx={{ mb: 2 }}
        />
        <TextField
          fullWidth
          multiline
          minRows={5}
          label={ar ? 'المقدمة' : 'Introduction (required; the first paragraph shows in the page header)'}
          value={t.intro}
          onChange={e => setText(lang, 'intro', e.target.value)}
          inputProps={{ maxLength: 8000 }}
          sx={{ mb: 3 }}
        />
        <Typography variant="h6" sx={{ mb: 1 }}>
          {ar ? 'الأقسام' : 'Sections'}
        </Typography>
        <ItemsEditor
          items={t.sections}
          onChange={v => setText(lang, 'sections', v)}
          fields={SECTION_FIELDS}
          addLabel={ar ? 'إضافة قسم' : 'Add section'}
          emptyItem={{ title: '', text: '' }}
          ar={ar}
        />
        <Typography variant="h6" sx={{ mt: 3, mb: 1 }}>
          {ar ? 'أسئلة وأجوبة' : 'Questions and answers'}
        </Typography>
        <ItemsEditor
          items={t.faq}
          onChange={v => setText(lang, 'faq', v)}
          fields={FAQ_FIELDS}
          addLabel={ar ? 'إضافة سؤال' : 'Add question'}
          emptyItem={{ q: '', a: '' }}
          ar={ar}
        />
        {data.table && (
          <>
            <Typography variant="h6" sx={{ mt: 3, mb: 1 }}>
              {ar ? 'جدول المقارنة' : 'Comparison table'}
            </Typography>
            <TextField
              fullWidth
              label={ar ? 'عنوان الجدول' : 'Table title'}
              value={t.tableTitle}
              onChange={e => setText(lang, 'tableTitle', e.target.value)}
              inputProps={{ maxLength: 160 }}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              multiline
              minRows={2}
              label={ar ? 'ملاحظة تحت الجدول' : 'Note under the table'}
              value={t.tableNote}
              onChange={e => setText(lang, 'tableNote', e.target.value)}
              inputProps={{ maxLength: 600 }}
            />
          </>
        )}
        {data.swatchStoneId && (
          <>
            <Typography variant="h6" sx={{ mt: 3, mb: 1 }}>
              {ar ? 'شبكة التشطيبات' : 'Finish grid'}
            </Typography>
            <TextField
              fullWidth
              label={ar ? 'العنوان' : 'Title'}
              value={t.swatchesTitle}
              onChange={e => setText(lang, 'swatchesTitle', e.target.value)}
              inputProps={{ maxLength: 160 }}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              multiline
              minRows={2}
              label={ar ? 'النص' : 'Text'}
              value={t.swatchesText}
              onChange={e => setText(lang, 'swatchesText', e.target.value)}
              inputProps={{ maxLength: 1200 }}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label={ar ? 'نص الرابط إلى صفحة الحجر' : 'Link text to the stone page'}
              value={t.swatchesLink}
              onChange={e => setText(lang, 'swatchesLink', e.target.value)}
              inputProps={{ maxLength: 120 }}
            />
          </>
        )}
      </Box>
    );
  };

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="lg" fullScreen={phone}>
      <DialogTitle>{editing ? `Edit guide: ${guide.texts?.en?.heading || guide.slug}` : 'New stone guide'}</DialogTitle>
      <DialogContent dividers>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ mb: 2 }} variant="scrollable" allowScrollButtonsMobile>
          <Tab label="English" value="en" />
          <Tab label="العربية (Arabic)" value="ar" />
          <Tab label="Page settings" value="settings" />
        </Tabs>

        {tab === 'en' && textsTab('en')}
        {tab === 'ar' && textsTab('ar')}

        {tab === 'settings' && (
          <Box sx={{ display: 'grid', gap: 2.5, maxWidth: 760 }}>
            <TextField
              label="Web address"
              value={data.slug}
              disabled={editing}
              onChange={e => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-') })}
              helperText={
                editing
                  ? `${guideUrl(data.slug)} (fixed: Google already knows this address)`
                  : 'Leave empty to make it from the English title. It cannot be changed after the first save.'
              }
            />
            <TextField
              type="date"
              label="Date of the article"
              value={data.published}
              onChange={e => set({ published: e.target.value })}
              InputLabelProps={{ shrink: true }}
              sx={{ maxWidth: 240 }}
            />

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Header photo
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                <Box
                  component="img"
                  src={photoUrl(data.hero || DEFAULT_HERO)}
                  alt=""
                  sx={{ width: 240, aspectRatio: '2 / 1', objectFit: 'cover', borderRadius: 1, border: '1px solid #ddd' }}
                />
                <Box>
                  <Button variant="outlined" component="label" disabled={busy}>
                    {uploading ? <CircularProgress size={18} /> : 'Upload photo'}
                    <input ref={fileInput} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e => addPhoto(e.target.files, 'hero')} />
                  </Button>
                  {data.hero && (
                    <Button sx={{ ml: 1 }} onClick={() => set({ hero: '' })}>
                      Use the default photo
                    </Button>
                  )}
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    A wide photo (landscape) works best.
                  </Typography>
                </Box>
              </Box>
            </Box>

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Card photo (on the Stone Guides page)
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                <Box
                  component="img"
                  src={photoUrl(data.card || DEFAULT_CARDS[guide?.id] || data.hero || DEFAULT_HERO)}
                  alt=""
                  sx={{ width: 240, aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 1, border: '1px solid #ddd' }}
                />
                <Box>
                  <Button variant="outlined" component="label" disabled={busy}>
                    {uploading ? <CircularProgress size={18} /> : 'Upload photo'}
                    <input ref={cardInput} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e => addPhoto(e.target.files, 'card')} />
                  </Button>
                  {data.card && (
                    <Button sx={{ ml: 1 }} onClick={() => set({ card: '' })}>
                      {DEFAULT_CARDS[guide?.id] ? 'Use the designed card' : 'Use the header photo'}
                    </Button>
                  )}
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Shown 16:9 (e.g. 1280 × 720). {DEFAULT_CARDS[guide?.id] ? 'Empty: the designed card made from our stone photos.' : 'Empty: the header photo.'}
                  </Typography>
                </Box>
              </Box>
            </Box>

            <TextField
              select
              label="Stones listed on the page"
              value={data.stones.mode}
              onChange={e => set({ stones: { ...data.stones, mode: e.target.value } })}
              sx={{ maxWidth: 360 }}
            >
              <MenuItem value="none">No stone list</MenuItem>
              <MenuItem value="category">All stones of one category</MenuItem>
              <MenuItem value="list">Stones I pick</MenuItem>
            </TextField>
            {data.stones.mode === 'category' && (
              <TextField
                select
                label="Category"
                value={data.stones.category}
                onChange={e => set({ stones: { ...data.stones, category: e.target.value } })}
                sx={{ maxWidth: 360 }}
              >
                {CATEGORIES.map(c => (
                  <MenuItem key={c} value={c}>
                    {c}
                  </MenuItem>
                ))}
              </TextField>
            )}
            {data.stones.mode === 'list' && (
              <Autocomplete
                multiple
                options={lists.products.map(p => p.id)}
                groupBy={id => productById.get(id)?.type || ''}
                getOptionLabel={id => productById.get(id)?.name || id}
                value={data.stones.ids}
                onChange={(e, ids) => set({ stones: { ...data.stones, ids } })}
                renderInput={params => <TextField {...params} label="Stones (in this order)" />}
              />
            )}
            {data.stones.mode !== 'none' && (
              <FormControlLabel
                control={<Checkbox checked={data.table} onChange={e => set({ table: e.target.checked })} />}
                label="Show a comparison table of these stones' lab results (density, water absorption, strengths)"
              />
            )}
            <Autocomplete
              options={lists.products.map(p => p.id)}
              groupBy={id => productById.get(id)?.type || ''}
              getOptionLabel={id => productById.get(id)?.name || id}
              value={data.swatchStoneId || null}
              onChange={(e, id) => set({ swatchStoneId: id || '' })}
              renderInput={params => <TextField {...params} label="Finish grid: one stone shown in all its finishes (optional)" />}
            />
            <Autocomplete
              multiple
              options={lists.projects.map(p => String(p.id))}
              getOptionLabel={id => projectById.get(id)?.name?.en || `Project ${id}`}
              value={data.projectIds}
              onChange={(e, projectIds) => set({ projectIds })}
              renderInput={params => <TextField {...params} label="Projects shown first (optional; the others come from the stones)" />}
            />
            <Autocomplete
              multiple
              options={linkOptions.map(([k]) => k)}
              getOptionLabel={linkLabel}
              value={data.related}
              onChange={(e, related) => set({ related: related.slice(0, 12) })}
              renderInput={params => <TextField {...params} label="Related pages at the end (in this order)" />}
            />
            <Box sx={{ borderTop: '1px solid #e8e2d6', pt: 2 }}>
              <Typography variant="subtitle2">Stone pages that link to this guide</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                The link shows after the stone page's introduction. A stone page links to one guide: a guide that names the stone first, then one that names its
                category, then the guide for every other stone.
              </Typography>
              <Autocomplete
                multiple
                options={lists.products.map(p => p.id)}
                groupBy={id => productById.get(id)?.type || ''}
                getOptionLabel={id => productById.get(id)?.name || id}
                value={data.linkStones}
                onChange={(e, linkStones) => set({ linkStones })}
                renderInput={params => <TextField {...params} label="These stones" />}
                sx={{ mb: 2 }}
              />
              <Autocomplete
                multiple
                options={CATEGORIES}
                value={data.linkCategories}
                onChange={(e, linkCategories) => set({ linkCategories })}
                renderInput={params => <TextField {...params} label="All stones of these categories" />}
                sx={{ mb: 1 }}
              />
              <FormControlLabel
                control={<Checkbox checked={data.linkDefault} onChange={e => set({ linkDefault: e.target.checked })} />}
                label="Every other stone page (only one guide can have this)"
              />
            </Box>
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto', ml: 2 }}>
          Saving does not change the website yet. Use “Publish” when you are ready.
        </Typography>
        <Button onClick={close} disabled={busy}>
          {dirty ? 'Cancel' : 'Close'}
        </Button>
        <Button variant="contained" onClick={save} disabled={busy || (editing && !dirty)}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
