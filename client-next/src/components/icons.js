// Small line icons drawn as SVG (2026-12-07): the text arrows used before (↗ ⤢ ⇆ ✓) are shown
// as coloured emoji on iPhones. They take the text colour (currentColor) and 1em by default.
import React from 'react';

const Svg = ({ size = '1em', children, ...rest }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...rest}
  >
    {children}
  </svg>
);

// three joined dots, the usual "share" sign
export const ShareIcon = (p) => (
  <Svg {...p}>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
  </Svg>
);

export const CheckIcon = (p) => (
  <Svg {...p}>
    <path d="M20 6L9 17l-5-5" />
  </Svg>
);

export const ExpandIcon = (p) => (
  <Svg {...p}>
    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
  </Svg>
);

export const CompareIcon = (p) => (
  <Svg {...p}>
    <path d="M7 4L3 8l4 4M3 8h13M17 12l4 4-4 4M21 16H8" />
  </Svg>
);
