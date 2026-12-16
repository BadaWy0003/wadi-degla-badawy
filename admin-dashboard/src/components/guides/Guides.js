import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Paper,
  Typography,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import apiClient from '../../util/client';
import { useGlobalState } from '../GlobalStateContext';
import { canManageNews, photoUrl } from '../../util/news';
import { cardPhoto, guideUrl, isRunning, translationsUpToDate } from '../../util/guides';
import GuideForm from './GuideForm';
import OtherGuides from './OtherGuides';
import PublishPanel from '../publish/PublishPanel';
import { colors } from '../../theme';
import ListSkeleton from '../layout/ListSkeleton';

const DEFAULT_HERO = '/Assets/Media/Hero/guides-hero.webp';

const Tag = ({ children, tone = 'warn' }) => (
  <Box
    component="span"
    sx={{
      fontSize: '0.75rem',
      fontWeight: 600,
      borderRadius: 1,
      px: 0.75,
      ...(tone === 'warn' ? { color: '#8a5a00', bgcolor: '#fff4e0' } : { color: '#1d5c8a', bgcolor: '#e6f1fa' }),
    }}
  >
    {children}
  </Box>
);

// Stone guides (owner, 2026-12-12): the articles under /guides/ on the website. Admins add,
// edit, hide, reorder and delete them, and translate them into the other 10 languages.
export default function Guides() {
  const { globalState } = useGlobalState();
  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [menu, setMenu] = useState(null); // {anchor, g, i}
  const allowed = canManageNews(globalState.role);

  const load = useCallback(async () => {
    try {
      const list = await apiClient.get('/api/guides/admin/all');
      setGuides(list.data.data);
      setRefreshKey(k => k + 1);
      return list.data.data;
    } catch {
      return null; // error toast shown by apiClient
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (allowed) load();
  }, [allowed, load]);

  if (!allowed) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="info">Stone guides can be managed by Admins and Owners only.</Alert>
      </Box>
    );
  }

  const run = async request => {
    setMenu(null);
    try {
      await request();
    } catch {
      return; // error toast shown by apiClient
    }
    load();
  };

  const open = g => {
    setEditing(g);
    setFormOpen(true);
  };

  if (loading)
    return (
      <Box sx={{ width: '100%' }}>
        <Typography variant="h4" sx={{ mb: 2 }}>
          Stone guides
        </Typography>
        <ListSkeleton rows={6} label="Loading stone guides…" />
      </Box>
    );

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1, gap: 2, flexWrap: 'wrap' }}>
        <Typography variant="h4">Stone guides</Typography>
        <Button variant="contained" startIcon={<AddIcon />} sx={{ ml: 'auto' }} onClick={() => open(null)}>
          Add guide
        </Button>
      </Box>
      <Typography color="text.secondary" sx={{ mb: 2, maxWidth: 820 }}>
        Articles on the website's Stone Guides page (wadidegla-eg.com/guides), in this order. Write them in English (and Arabic), then use “Translate”
        to add the other 10 languages. Changes reach the website with “Publish”.
      </Typography>

      <PublishPanel refreshKey={refreshKey} />

      {guides.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography>No guides yet. Use “Add guide” to write the first one.</Typography>
        </Paper>
      ) : (
        <Paper sx={{ overflow: 'hidden' }}>
          {guides.map((g, i) => {
            const en = g.texts?.en || {};
            const translated = translationsUpToDate(g);
            return (
              <Box
                key={g.id}
                role="button"
                tabIndex={0}
                onClick={() => open(g)}
                onKeyDown={e => e.key === 'Enter' && open(g)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: { xs: 1.5, sm: 2 },
                  px: { xs: 1.5, sm: 2 },
                  py: 1.25,
                  cursor: 'pointer',
                  borderTop: i ? `1px solid ${colors.line}` : 'none',
                  '&:hover': { bgcolor: '#faf8f4' },
                }}
              >
                <Box
                  component="img"
                  src={photoUrl(cardPhoto(g) || DEFAULT_HERO)}
                  alt=""
                  sx={{
                    width: { xs: 64, sm: 88 },
                    height: { xs: 48, sm: 60 },
                    objectFit: 'cover',
                    borderRadius: 1.5,
                    flexShrink: 0,
                    opacity: g.hidden ? 0.5 : 1,
                    bgcolor: colors.lightGray,
                  }}
                />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600, lineHeight: 1.35 }}>{en.heading || g.slug}</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap', mt: 0.25 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                      /guides/{g.slug}
                    </Typography>
                    {g.hidden && <Chip size="small" icon={<VisibilityOffIcon />} label="Hidden" sx={{ height: 22 }} />}
                    {!g.texts?.ar?.heading && <Tag>No Arabic</Tag>}
                    {isRunning(g.translation) ? <Tag tone="info">Translating…</Tag> : !translated && <Tag>Not translated</Tag>}
                  </Box>
                </Box>
                <IconButton
                  aria-label={`More actions for ${en.heading || g.slug}`}
                  onClick={e => {
                    e.stopPropagation();
                    setMenu({ anchor: e.currentTarget, g, i });
                  }}
                  onKeyDown={e => e.stopPropagation()}
                >
                  <MoreVertIcon />
                </IconButton>
              </Box>
            );
          })}
        </Paper>
      )}

      <OtherGuides />

      <Menu
        anchorEl={menu?.anchor}
        open={!!menu}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {menu && [
          <MenuItem
            key="edit"
            onClick={() => {
              open(menu.g);
              setMenu(null);
            }}
          >
            <ListItemIcon>
              <EditIcon fontSize="small" />
            </ListItemIcon>
            Edit
          </MenuItem>,
          <MenuItem
            key="up"
            disabled={menu.i === 0}
            onClick={() => run(() => apiClient.put(`/api/guides/admin/${menu.g.id}/move`, { direction: 'up' }))}
          >
            <ListItemIcon>
              <ArrowUpwardIcon fontSize="small" />
            </ListItemIcon>
            Move up
          </MenuItem>,
          <MenuItem
            key="down"
            disabled={menu.i === guides.length - 1}
            onClick={() => run(() => apiClient.put(`/api/guides/admin/${menu.g.id}/move`, { direction: 'down' }))}
          >
            <ListItemIcon>
              <ArrowDownwardIcon fontSize="small" />
            </ListItemIcon>
            Move down
          </MenuItem>,
          <MenuItem key="hide" onClick={() => run(() => apiClient.put(`/api/guides/admin/${menu.g.id}/visibility`, { hidden: !menu.g.hidden }))}>
            <ListItemIcon>{menu.g.hidden ? <VisibilityIcon fontSize="small" /> : <VisibilityOffIcon fontSize="small" />}</ListItemIcon>
            {menu.g.hidden ? 'Show on website' : 'Hide from website'}
          </MenuItem>,
          <MenuItem key="open" component="a" href={guideUrl(menu.g.slug)} target="_blank" rel="noreferrer" onClick={() => setMenu(null)}>
            <ListItemIcon>
              <OpenInNewIcon fontSize="small" />
            </ListItemIcon>
            View on website
          </MenuItem>,
          menu.g.hidden ? (
            <MenuItem
              key="delete"
              sx={{ color: 'error.main' }}
              onClick={() => {
                setToDelete(menu.g);
                setMenu(null);
              }}
            >
              <ListItemIcon>
                <DeleteIcon fontSize="small" color="error" />
              </ListItemIcon>
              Delete permanently
            </MenuItem>
          ) : (
            <MenuItem key="delete-info" disabled sx={{ whiteSpace: 'normal', maxWidth: 260, fontSize: '0.8rem' }}>
              To delete a guide, hide it first.
            </MenuItem>
          ),
        ]}
      </Menu>

      <GuideForm
        open={formOpen}
        guide={editing}
        guides={guides}
        onClose={() => {
          setFormOpen(false);
          load();
        }}
        onSaved={saved => {
          // stays open, so the saved guide can be translated straight away
          setEditing(saved);
          load();
        }}
        onTranslated={load}
      />

      <Dialog open={!!toDelete} onClose={() => setToDelete(null)}>
        <DialogTitle>Delete permanently?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            “{toDelete?.texts?.en?.heading}” will be deleted for good, in all languages. This cannot be undone. To just remove it from the website,
            hiding it is enough.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(null)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              const id = toDelete.id;
              setToDelete(null);
              run(() => apiClient.delete(`/api/guides/admin/${id}`));
            }}
          >
            Delete permanently
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
