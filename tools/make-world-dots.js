// Makes client-next/public/Assets/Media/Exports/world-dots.svg: the dotted world map behind
// the "Global Markets" block (OurMarkets.js). Run once from tools/ after changing the export
// countries or the projection (keep W/H/L0/L1/T/B the same as MAP in OurMarkets.js):
//   npm i --no-save @amcharts/amcharts5-geodata && node make-world-dots.js
// (the map data package isn't a website dependency any more).
const fs = require('fs');
const path = require('path');

const GEO = require.resolve('@amcharts/amcharts5-geodata/worldLow.js', {
  paths: [__dirname, path.join(__dirname, '../client-next')],
});
const OUT = path.join(__dirname, '../client-next/public/Assets/Media/Exports/world-dots.svg');
// every country in OurMarkets.js (brighter dots)
const EXPORT = new Set('AE AL AU BG BR BS CN DE DO GB GM GR IQ JO KE KR KW LB LY MT MX PA RO RU SA SI SK SN TR US VE XK'.split(' '));
const W = 1000, H = 470, L0 = -168, L1 = 192, T = 80, B = -58, STEP = 1.8;

const src = fs.readFileSync(GEO, 'utf8').replace(/^const map =/, 'return ').replace(/export default map;?\s*$/, '');
const geo = new Function(src)();
const px = (lon, lat) => [((lon < L0 ? lon + 360 : lon) - L0) / (L1 - L0) * W, (T - lat) / (T - B) * H];
function inRing(x, y, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const inPoly = (x, y, p) => inRing(x, y, p[0]) && !p.slice(1).some((h) => inRing(x, y, h));
// A ring that crosses the date line (Russia's far east) jumps from +180 to -180; filled as is,
// it covered a whole band of the map (the stripe across the top, fixed 2026-12-16). Make each
// ring continuous (longitudes past 180 are fine) and test every point at lon and lon + 360.
const unwrap = (r) => {
  let shift = 0;
  return r.map(([x, y], i) => {
    if (i) {
      const d = x + shift - (r[i - 1][0] + shift);
      if (d > 180) shift -= 360;
      else if (d < -180) shift += 360;
    }
    return [x + shift, y];
  });
};
const feats = geo.features.filter((f) => f.id !== 'AQ').map((f) => {
  const raw = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const polys = raw.map((p) => p.map(unwrap));
  const bb = [Infinity, Infinity, -Infinity, -Infinity];
  polys.forEach((p) => p[0].forEach(([x, y]) => {
    bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], y);
  }));
  return { id: f.id, polys, bb };
});
const groups = { land: [], exp: [], eg: [] };
for (let lat = T; lat > B; lat -= STEP) {
  for (let lon = L0; lon < L1; lon += STEP) {
    const ln = lon > 180 ? lon - 360 : lon;
    const hit = (g, x) => x >= g.bb[0] && x <= g.bb[2] && lat >= g.bb[1] && lat <= g.bb[3] && g.polys.some((p) => inPoly(x, lat, p));
    const f = feats.find((g) => hit(g, ln) || hit(g, ln + 360) || hit(g, ln - 360));
    if (!f) continue;
    const [x, y] = px(ln, lat);
    (f.id === 'EG' ? groups.eg : EXPORT.has(f.id) ? groups.exp : groups.land).push(`M${x.toFixed(1)} ${y.toFixed(1)}h0`);
  }
}
const p = (d, c) => `<path d="${d.join('')}" stroke="${c}"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><g fill="none" stroke-width="3.8" stroke-linecap="round">${p(groups.land, '#3a342b')}${p(groups.exp, '#7d6b4f')}${p(groups.eg, '#cdb48b')}</g></svg>\n`;
fs.writeFileSync(OUT, svg);
console.log(`world-dots.svg: ${groups.land.length + groups.exp.length + groups.eg.length} dots, ${svg.length} bytes`);
