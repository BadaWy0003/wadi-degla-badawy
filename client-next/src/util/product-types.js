// Product categories as stored in Firestore -> translation keys of their names
// (the same keys the Visualizer's category tabs use). The order is the order of the tabs.
export const PRODUCT_TYPE_KEYS = {
  'Egyptian Marble': 'visualizer.egyptianMarble',
  'Egyptian Limestone': 'visualizer.egyptianLimestone',
  'Egyptian Granite': 'visualizer.egyptianGranite',
  'Imported Marble': 'visualizer.importedMarble',
  'Imported Granite': 'visualizer.importedGranite',
};

export const PRODUCT_CATEGORIES = Object.keys(PRODUCT_TYPE_KEYS);

// Categories are typed in the admin panel, so some stones arrive with a stray space
// ("Egyptian Limestone ") or a one-off category. Owner's choice (2026-11-12): Emperador and
// the Egyptian alabasters belong to Egyptian Marble.
const TYPE_ALIASES = {
  'Egyptian Emperador': 'Egyptian Marble',
  'Egyptian Onyx': 'Egyptian Marble',
};

export function normalizeType(type) {
  const t = String(type ?? '').trim();
  return TYPE_ALIASES[t] || t;
}

// Photos uploaded in the admin panel are served from our own address (2026-12-09, speed):
// nginx passes /uploads/<path> on to Storage and keeps a copy, so a phone loads them over the
// page's own connection instead of opening a second one to storage.googleapis.com.
const STORAGE_UPLOADS =
  'https://storage.googleapis.com/wadi-degla-app.firebasestorage.app/uploads/';
const SITE_UPLOADS = 'https://www.wadidegla-eg.com/uploads/';
const OWN_PHOTOS = process.env.NEXT_PUBLIC_SITE_ENV !== 'staging';

export function photoUrl(url) {
  if (!OWN_PHOTOS || typeof url !== 'string' || !url.startsWith(STORAGE_UPLOADS)) return url;
  return SITE_UPLOADS + url.slice(STORAGE_UPLOADS.length);
}

const ownFinish = (f) =>
  f && typeof f === 'object'
    ? { ...f, link: photoUrl(f.link), thumb: photoUrl(f.thumb), mini: photoUrl(f.mini) }
    : f;

// Apply to every product list read from the API (build time and browser).
export const normalizeProducts = (list) =>
  Array.isArray(list)
    ? list.map((p) =>
        p
          ? {
              ...p,
              type: normalizeType(p.type),
              ...(Array.isArray(p.finishes) ? { finishes: p.finishes.map(ownFinish) } : {}),
            }
          : p,
      )
    : list;
