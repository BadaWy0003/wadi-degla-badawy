import React from 'react';
import { Box, Paper, Skeleton } from '@mui/material';
import { colors } from '../../theme';

// Grey placeholder rows in the shape of the list that is loading (owner, 2026-12-14), shown
// instead of a spinner, so the page doesn't jump when the real rows arrive.
// photo: 'square' (stones, news, projects, guides), 'round' (people: enquiries, customers,
// users) or false (documents).
export default function ListSkeleton({ rows = 6, photo = 'square', label = 'Loading…' }) {
  return (
    <Paper sx={{ overflow: 'hidden' }} role="status" aria-label={label} aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <Box
          key={i}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            px: { xs: 1.5, sm: 2 },
            py: 1.25,
            borderTop: i ? `1px solid ${colors.line}` : 'none',
          }}
        >
          {photo === 'square' && (
            <Skeleton
              variant="rounded"
              animation="wave"
              sx={{ width: { xs: 52, sm: 64 }, height: { xs: 52, sm: 64 }, flexShrink: 0, borderRadius: 2 }}
            />
          )}
          {photo === 'round' && <Skeleton variant="circular" animation="wave" width={38} height={38} sx={{ flexShrink: 0 }} />}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {/* widths vary a little from row to row, like real names */}
            <Skeleton animation="wave" sx={{ width: `${[46, 34, 40, 28, 52, 38][i % 6]}%`, fontSize: '1.05rem' }} />
            <Skeleton animation="wave" sx={{ width: `${[26, 32, 22, 30, 24, 28][i % 6]}%`, fontSize: '0.85rem' }} />
          </Box>
          <Skeleton variant="circular" animation="wave" width={24} height={24} sx={{ flexShrink: 0 }} />
        </Box>
      ))}
    </Paper>
  );
}
