// Which translation sections each page needs (2026-12-09, speed).
//
// Every page used to receive all the texts of its language (~88 KB in each page's HTML).
// This script follows the imports of the [lang] layout and of every page.js, collects the
// text keys their code names ('productDetails.cta', the start of a built key such as
// 'products.colour_' or `finishes.${…}`, keys held in data files…), and writes
// content/.generated/page-texts.json:
//   { "layout": [keys], "<route>": [keys the page needs beyond the layout's] }
// A key that is a whole section or the start of keys stands for all the keys under it.
// The layout passes its sections to AppShell; each page wrapper is wrapped in withTexts()
// (src/util/page-texts.js), which adds its own. Runs before every build (npm prebuild);
// the build stops if a page.js isn't wrapped in withTexts().
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app', '[lang]');
const OUT = path.join(ROOT, 'content', '.generated', 'page-texts.json');
const en = require(path.join(ROOT, 'translations', 'en.json'));
const SECTIONS = Object.keys(en);
// top-level keys that contain a dot ("visualizer.egyptianMarbleDisplay") are tiny: always sent
const ALWAYS = SECTIONS.filter((s) => s.includes('.'));
const PLAIN = SECTIONS.filter((s) => !s.includes('.'));
// a text key or the start of one: 'home.heroHeadline', 'products.colour_' + id, `finishes.${k}`
const KEY_RE = new RegExp(`['"\`]((?:${PLAIN.join('|')})\\.[A-Za-z0-9_.-]*)`, 'g');
const IMPORT_RE =
  /(?:import\s[^'"]*?from\s*|import\s*\(\s*|require\s*\(\s*|export\s[^'"]*?from\s*|import\s+)['"]([^'"]+)['"]/g;

const exts = ['', '.js', '.jsx', '/index.js'];
function resolve(from, spec) {
  if (!spec.startsWith('.') && !spec.startsWith('@/')) return null;
  const base = spec.startsWith('@/')
    ? path.join(ROOT, 'src', spec.slice(2))
    : path.resolve(path.dirname(from), spec);
  for (const e of exts) {
    const f = base + e;
    if (fs.existsSync(f) && fs.statSync(f).isFile() && /\.(js|jsx)$/.test(f)) return f;
  }
  return null;
}

const cache = new Map();
function scan(file, seen = new Set(), found = new Set()) {
  if (seen.has(file)) return found;
  seen.add(file);
  let info = cache.get(file);
  if (!info) {
    const src = fs.readFileSync(file, 'utf8');
    info = { keys: new Set(), deps: [] };
    for (const m of src.matchAll(KEY_RE)) info.keys.add(m[1]);
    for (const m of src.matchAll(IMPORT_RE)) {
      const r = resolve(file, m[1]);
      if (r) info.deps.push(r);
    }
    cache.set(file, info);
  }
  info.keys.forEach((k) => found.add(k));
  info.deps.forEach((d) => scan(d, seen, found));
  return found;
}

function pages(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return pages(p);
    return d.name === 'page.js' ? [p] : [];
  });
}

const layout = [...scan(path.join(APP, 'layout.js')), ...ALWAYS].sort();
const result = { layout };
const unwrapped = [];
for (const file of pages(APP)) {
  const route = path.relative(APP, path.dirname(file)).split(path.sep).join('/') || 'home';
  result[route] = [...scan(file)].filter((s) => !layout.includes(s)).sort();
  if (!/withTexts\(\s*\w+\s*,\s*['"]/.test(fs.readFileSync(file, 'utf8'))) unwrapped.push(route);
}
if (unwrapped.length && !process.env.PAGE_TEXTS_DRY) {
  console.error(`[page-texts] these pages are not wrapped in withTexts(): ${unwrapped.join(', ')}`);
  process.exit(1);
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(`[page-texts] layout: ${layout.length} keys; ${Object.keys(result).length - 1} pages`);
