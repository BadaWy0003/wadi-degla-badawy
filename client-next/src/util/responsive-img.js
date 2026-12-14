// Site photos in /Assets/Media/Quarries and /Assets/Media/Projects each have an 800 px
// "-sm.webp" copy (made by tools/make-small-images.js). Cards and sliders pass these props to
// <img> so the browser downloads the small copy unless the photo is shown large.
// Other photos (e.g. uploads in Firebase Storage) are returned unchanged.
const HAS_SMALL = /^\/Assets\/Media\/(Quarries|Projects)\/.+(?<!-sm)\.webp$/;

// A photo address inside a srcset must not contain a space or a comma: the browser reads a space
// as the end of the address and drops that size (old uploads are named "BLACK ASWAN.webp", so on
// 51 stone pages the full-size photo was never used on big screens; found 2026-12-05).
export const srcsetUrl = (u) =>
  String(u || '')
    .replace(/ /g, '%20')
    .replace(/,/g, '%2C');

export function cardImageProps(src, sizes = '(max-width: 768px) 50vw, 400px') {
  if (!src || !HAS_SMALL.test(src)) return { src };
  return {
    src,
    srcSet: `${src.replace(/\.webp$/, '-sm.webp')} 800w, ${src} 1600w`,
    sizes,
  };
}

// Stone photos from the admin panel have a 640 px copy (`thumb`) and, since 2026-11-18, a
// 320 px one (`mini`). Cards pass both so the browser takes the smaller one when it is enough;
// tiny swatches just use the smallest.
export function stoneImgProps(f, sizes) {
  if (!f) return {};
  const src = f.thumb || f.link;
  if (!f.mini || !f.thumb) return { src, ...tintProps(f) };
  return { src, srcSet: `${srcsetUrl(f.mini)} 320w, ${srcsetUrl(f.thumb)} 640w`, sizes, ...tintProps(f) };
}

// The photo's own average colour (`tint`, worked out by the server when it is uploaded): shown
// as the photo's background while it loads, and src/util/photo-fade.js then fades the photo
// in over it (owner, 2026-12-14). `fade: false` keeps only the colour (the stone page's main
// photo, which must appear at once).
const TINT = /^#[0-9a-f]{6}$/i;
export function tintProps(f, { fade = true } = {}) {
  const tint = typeof f?.tint === 'string' && TINT.test(f.tint) ? f.tint : null;
  if (!tint) return {};
  return { style: { backgroundColor: tint }, ...(fade ? { 'data-tint': tint } : {}) };
}

export const smallestStonePhoto = (f) => f?.mini || f?.thumb || f?.link;
