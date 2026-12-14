// Photos fade in over their own colour (owner, 2026-12-14).
// A stone or Gallery photo with `data-tint` (see tintProps() in responsive-img.js) already has its
// colour as its background, so a slow photo shows a soft patch of the stone's colour instead of an
// empty box. When the photo is still loading and its frame is the photo's own size, the colour is
// put on the frame and the photo fades in over it once it has arrived. Photos that are already
// there are left alone (nothing flickers), and the built HTML is unchanged (this only runs in the
// browser, after the page has started).

const READY = 'data:'; // NearImg's 1×1 stand-in: the real photo comes later

function watch(img) {
  if (img.dataset.phSeen === img.currentSrc + img.src) return;
  const src = img.getAttribute('src') || '';
  if (!src || src.startsWith(READY)) return; // NearImg: wait for its real address
  img.dataset.phSeen = img.currentSrc + img.src;
  if (img.complete) return; // already shown (or failed: then its colour stays as it is)
  const frame = img.parentElement;
  if (!frame) return;
  const a = img.getBoundingClientRect();
  const b = frame.getBoundingClientRect();
  // only when the frame is the photo's own box, so no colour shows outside the photo
  if (!a.width || Math.abs(a.width - b.width) > 4 || Math.abs(a.height - b.height) > 4) return;
  frame.style.backgroundColor = img.dataset.tint;
  img.classList.add('wd-ph-wait');
  const done = () => {
    img.classList.remove('wd-ph-wait');
    img.classList.add('wd-ph-in');
    window.setTimeout(() => {
      img.classList.remove('wd-ph-in');
      frame.style.backgroundColor = '';
    }, 700);
  };
  img.addEventListener('load', done, { once: true });
  img.addEventListener('error', done, { once: true });
}

export function startPhotoFade() {
  if (typeof window === 'undefined' || !window.MutationObserver) return undefined;
  const scan = (root) => {
    if (root.matches?.('img[data-tint]')) watch(root);
    root.querySelectorAll?.('img[data-tint]').forEach(watch);
  };
  scan(document.body);
  const mo = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'attributes') {
        if (r.target.matches?.('img[data-tint]')) watch(r.target);
      } else {
        r.addedNodes.forEach((n) => n.nodeType === 1 && scan(n));
      }
    }
  });
  mo.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['src', 'srcset'],
  });
  return () => mo.disconnect();
}
