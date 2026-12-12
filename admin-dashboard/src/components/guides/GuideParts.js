import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, CircularProgress, IconButton, Paper, TextField, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import TranslateIcon from '@mui/icons-material/Translate';
import apiClient from '../../util/client';
import { isRunning, translationLabel } from '../../util/guides';

// Shared parts of the Guides form and the stone editor's "Stone guide" tab (2026-12-12).

// A list of items with two fields each (sections: title + text; questions: question + answer),
// with add, remove and move up/down.
export function ItemsEditor({ items, onChange, fields, addLabel, emptyItem, ar }) {
  const set = (i, key, value) => onChange(items.map((it, k) => (k === i ? { ...it, [key]: value } : it)));
  const move = (i, j) => {
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <Box>
      {items.map((it, i) => (
        // eslint-disable-next-line react/no-array-index-key
        <Paper key={i} variant="outlined" sx={{ p: 1.5, mb: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }} dir="ltr">
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
              {i + 1}
            </Typography>
            <Box sx={{ ml: 'auto', display: 'flex' }}>
              <Tooltip title="Move up">
                <span>
                  <IconButton size="small" disabled={i === 0} onClick={() => move(i, i - 1)}>
                    <ArrowUpwardIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Move down">
                <span>
                  <IconButton size="small" disabled={i === items.length - 1} onClick={() => move(i, i + 1)}>
                    <ArrowDownwardIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Remove">
                <IconButton size="small" color="error" onClick={() => onChange(items.filter((_, k) => k !== i))}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
          {fields.map(f => (
            <TextField
              key={f.key}
              fullWidth
              multiline={!!f.multiline}
              minRows={f.multiline ? 4 : undefined}
              label={ar ? f.arLabel : f.label}
              value={it[f.key] || ''}
              onChange={e => set(i, f.key, e.target.value)}
              inputProps={{ maxLength: f.max }}
              sx={{ mb: 1 }}
            />
          ))}
        </Paper>
      ))}
      <Button startIcon={<AddIcon />} onClick={() => onChange([...items, { ...emptyItem }])}>
        {addLabel}
      </Button>
    </Box>
  );
}

// "Translate into the other 10 languages": starts the server job (free Groq account) and shows
// its progress, reading the guide again every 10 s while it runs.
// `path` = the admin GET address of the guide; `saved` = the English is saved (no unsaved changes).
export function TranslateBox({ path, translatePath, en, saved, onDone }) {
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const timer = useRef(null);
  const wasRunning = useRef(false);

  const load = useCallback(async () => {
    try {
      const { data } = await apiClient.get(path, { quiet: true });
      setDoc(data.data);
      return data.data;
    } catch {
      return null;
    }
  }, [path]);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      const d = await load();
      if (!alive) return;
      if (isRunning(d?.translation)) {
        wasRunning.current = true;
        timer.current = setTimeout(tick, 10000);
      } else if (wasRunning.current) {
        wasRunning.current = false;
        if (onDone) onDone(d);
      }
    };
    tick();
    return () => {
      alive = false;
      clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, starting]);

  const start = async () => {
    setError('');
    setStarting(true);
    try {
      await apiClient.post(translatePath, {}, { quiet: true });
    } catch (e) {
      setError(e.response?.data?.message || 'The translation could not start. Please try again later.');
    }
    setStarting(false);
  };

  const label = translationLabel(doc);
  const running = isRunning(doc?.translation);
  return (
    <Alert
      severity={label.color}
      icon={running ? <CircularProgress size={18} /> : <TranslateIcon />}
      sx={{ mb: 2 }}
      action={
        <Button color="inherit" size="small" onClick={start} disabled={running || starting || !saved}>
          {running ? 'Translating…' : 'Translate'}
        </Button>
      }
    >
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {label.text}
      </Typography>
      <Typography variant="body2">
        {saved
          ? 'Translates the saved English into French, Spanish, German, Italian, Romanian, Korean, Albanian, Russian, Japanese and Chinese (free, takes a few minutes; you can close this window). Changing the English later removes the old translations.'
          : 'Save first: the translation is made from the saved English.'}
      </Typography>
      {error && (
        <Typography variant="body2" color="error" sx={{ mt: 0.5 }}>
          {error}
        </Typography>
      )}
    </Alert>
  );
}
