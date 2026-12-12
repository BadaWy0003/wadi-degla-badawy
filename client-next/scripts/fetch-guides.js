// Runs before every website build (npm "prebuild", after fetch-site-content.js): fetches the
// stone guides and the stone pages' long guides, managed in the admin panel since 2026-12-12
// (server GET /api/guides and /api/guides/stones), and writes them next to the site content:
//   content/.generated/site-content/guides.json        [ { key, slug, texts: {en, ar, …}, … } ]
//   content/.generated/site-content/stone-guides.json  { productId: { texts, updatedAt } }
// Read through "@site-content" (next.config.js); a plain "next dev" uses the empty defaults in
// content/site-content-default/.
//
// If the API can't be reached the build STOPS (like news and projects): a build without them
// would remove every guide from the live site. SITE_CONTENT_OPTIONAL=1 builds anyway.
const fs = require('fs');
const path = require('path');

const API =
  process.env.NEXT_PUBLIC_BASE_API_URL || 'https://server-withered-wildflower-1595.fly.dev';
const OUT = path.join(__dirname, '..', 'content', '.generated', 'site-content');

const get = async (p) => {
  const res = await fetch(`${API}${p}`, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${p} answered ${res.status}`);
  return (await res.json())?.data;
};

const write = (guides, stoneGuides) => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'guides.json'), JSON.stringify(guides));
  fs.writeFileSync(path.join(OUT, 'stone-guides.json'), JSON.stringify(stoneGuides));
  console.log(
    `[guides] ${guides.length} stone guides and ${Object.keys(stoneGuides).length} stone page guides from the admin panel`,
  );
};

(async () => {
  try {
    const [guides, stoneGuides] = await Promise.all([get('/api/guides'), get('/api/guides/stones')]);
    if (!Array.isArray(guides) || !stoneGuides || typeof stoneGuides !== 'object')
      throw new Error('unexpected answer');
    write(guides, stoneGuides);
  } catch (e) {
    const msg = `[guides] Guides API unreachable at ${API} (${e?.cause?.code || e.message})`;
    if (process.env.SITE_CONTENT_OPTIONAL === '1') {
      console.warn(`${msg}; building without the guides (SITE_CONTENT_OPTIONAL=1).`);
      return write([], {});
    }
    console.error(`${msg}; stopping the build so the live site keeps its guides.`);
    process.exit(1);
  }
})();
