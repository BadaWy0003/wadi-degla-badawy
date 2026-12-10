// The non-text content the client edited in the admin panel ("Website" menu), by block
// (fairs, partners, certificates, patterns, company...), fetched before each build
// (scripts/fetch-site-content.js). Small and client-safe. An empty object means "not changed":
// use the website's own values.
import RAW_SITE_DATA from '@site-content/data.json';
import { photoUrl } from './product-types';

// Photos uploaded in the admin panel are served from our own address (see photoUrl()).
const ownPhotos = (v) =>
  typeof v === 'string'
    ? photoUrl(v)
    : Array.isArray(v)
      ? v.map(ownPhotos)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ownPhotos(x)]))
        : v;
const SITE_DATA = ownPhotos(RAW_SITE_DATA);

export const siteData = (blockId) => SITE_DATA[blockId] || {};

// A photo the client replaced in the admin panel ({ src, width, height } field), or the
// website's own photo.
export const sitePhoto = (blockId, name, fallback) => siteData(blockId)[name]?.src || fallback;

// A photo list the client set in the admin panel ([{ src, width, height }] field), as the
// saved items, or null when it wasn't changed (use the website's own list).
export const sitePhotoItems = (blockId, name) => {
  const v = siteData(blockId)[name];
  return Array.isArray(v) && v.length ? v : null;
};

// CSS "url(...)" for a photo used as a background (quotes and backslashes removed).
export const cssUrl = (src) => `url("${String(src).replace(/["\\]/g, '')}")`;
