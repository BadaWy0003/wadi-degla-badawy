import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Paper, Typography } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import apiClient from '../../util/client';
import { photoUrl } from '../../util/news';
import { colors } from '../../theme';
import StoneEditor from '../products/StoneEditor';

// The other guides, listed on the Stone guides page too (owner, 2026-12-16: "all guides in one
// place"): the 7 older stone guide pages (edited as page texts: Website → the page) and the long
// guides on the stone pages (edited in the stone's "Stone guide" tab). Their cards are the
// website's designed cards; a "Card photo" uploaded in the page's editor replaces them.
const TOPIC_GUIDES = [
  ['topic_buyGuide', 'How to buy marble from Egypt', '/buy-marble-from-egypt/', 'buy-guide'],
  ['topic_egyptianMarble', 'Egyptian marble', '/egyptian-marble/', 'egyptian-marble'],
  ['topic_egyptianLimestone', 'Egyptian limestone', '/egyptian-limestone/', 'egyptian-limestone'],
  ['topic_egyptianGranite', 'Egyptian granite', '/egyptian-granite/', 'egyptian-granite'],
  ['topic_galalaMarble', 'Galala limestone', '/galala-marble/', 'galala'],
  ['topic_importedMarble', 'Imported marble', '/imported-marble/', 'imported-marble'],
  ['topic_importedGranite', 'Imported granite', '/imported-granite/', 'imported-granite'],
];

const stonePhoto = s => {
  const f = (s?.finishes || []).filter(Boolean);
  const pick = f.find(x => x.finish === 'Polished') || f.find(x => x.finish === 'Honed') || f[0];
  return pick ? pick.mini || pick.thumb || pick.link : '';
};

function Row({ img, title, sub, onClick, first }) {
  return (
    <Box
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={e => e.key === 'Enter' && onClick()}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: { xs: 1.5, sm: 2 },
        px: { xs: 1.5, sm: 2 },
        py: 1.25,
        cursor: 'pointer',
        borderTop: first ? 'none' : `1px solid ${colors.line}`,
        '&:hover': { bgcolor: '#faf8f4' },
      }}
    >
      <Box
        component="img"
        src={img}
        alt=""
        sx={{
          width: { xs: 64, sm: 88 },
          height: { xs: 48, sm: 60 },
          objectFit: 'cover',
          borderRadius: 1.5,
          flexShrink: 0,
          bgcolor: colors.lightGray,
        }}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600, lineHeight: 1.35 }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
          {sub}
        </Typography>
      </Box>
      <ChevronRightIcon color="action" />
    </Box>
  );
}

const Heading = ({ title, text }) => (
  <Box sx={{ mt: 4, mb: 1.5 }}>
    <Typography variant="h6">{title}</Typography>
    <Typography color="text.secondary" sx={{ maxWidth: 820 }}>
      {text}
    </Typography>
  </Box>
);

export default function OtherGuides() {
  const navigate = useNavigate();
  const [stones, setStones] = useState([]);
  const [withGuide, setWithGuide] = useState(null);
  const [editor, setEditor] = useState(null);

  const load = () =>
    Promise.all([apiClient.get('/api/storage/admin/all'), apiClient.get('/api/guides/stones')])
      .then(([all, guides]) => {
        const list = all.data.data || [];
        const g = guides.data.data || {};
        setStones(list);
        setWithGuide(
          list
            .filter(s => g[s.id]?.texts?.en)
            .map(s => ({ stone: s, title: g[s.id].texts.en.deepTitle || s.name }))
            .sort((a, b) => a.stone.name.localeCompare(b.stone.name, 'en')),
        );
      })
      .catch(() => setWithGuide([]));

  useEffect(() => {
    load();
  }, []);

  return (
    <>
      <Heading
        title="Stone guide pages"
        text="The 7 main guide pages, also on the Stone Guides page. Their texts, header photo and card photo are edited like the other website pages."
      />
      <Paper sx={{ overflow: 'hidden' }}>
        {TOPIC_GUIDES.map(([block, title, path, card], i) => (
          <Row
            key={block}
            first={!i}
            img={photoUrl(`/Assets/Media/Guides/${card}-card.webp`)}
            title={title}
            sub={path}
            onClick={() => navigate(`/website/${block}`)}
          />
        ))}
      </Paper>

      <Heading
        title="Guides on stone pages"
        text="The long guide shown on a stone's own page. Click one to edit it in the stone's “Stone guide” tab; to add a guide to another stone, open it under Stones."
      />
      <Paper sx={{ overflow: 'hidden' }}>
        {withGuide === null ? (
          <Typography sx={{ p: 2 }} color="text.secondary">
            Loading…
          </Typography>
        ) : withGuide.length === 0 ? (
          <Typography sx={{ p: 2 }}>No stone has its own guide yet.</Typography>
        ) : (
          withGuide.map(({ stone, title }, i) => (
            <Row key={stone.id} first={!i} img={photoUrl(stonePhoto(stone))} title={stone.name} sub={title} onClick={() => setEditor(stone)} />
          ))
        )}
      </Paper>

      <StoneEditor open={!!editor} stone={editor} allStones={stones} initialTab="guide" onClose={() => setEditor(null)} onSaved={load} />
    </>
  );
}
