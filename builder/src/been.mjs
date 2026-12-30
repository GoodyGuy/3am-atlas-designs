// Outlines of the countries Mady has been to, for the designs whose planet paints them in a colour of their own.
//   node src/been.mjs      reads Natural Earth (public domain) through world-atlas and writes src/been.json
// The countries are the ones with a live city on the real site, so run it again when a city in a new country goes live.
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), site = process.env.ATLAS_SITE || path.join(here, '../../../'), g = { self: {} }; g.globalThis = g;
const file = fs.readdirSync(site + 'site/vendor').find(f => /topojson/.test(f)); vm.runInNewContext(fs.readFileSync(site + 'site/vendor/' + file, 'utf8'), g);
const topojson = g.topojson || g.self.topojson, world = await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-10m.json')).json();
const cities = JSON.parse(fs.readFileSync(site + 'site/content/index.json', 'utf8')).cities, ids = new Set(cities.filter(c => c.status === 'live').map(c => +c.countryCode));
const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return Math.abs(a / 2); };
function thin(p, e) { const keep = new Uint8Array(p.length), go = [[0, p.length - 1]]; keep[0] = keep[p.length - 1] = 1; while (go.length) { const [a, b] = go.pop(); let m = 0, k = 0; const [x, y] = p[a], dx = p[b][0] - x, dy = p[b][1] - y, l = Math.hypot(dx, dy); for (let i = a + 1; i < b; i++) { const d = l ? Math.abs(dy * (p[i][0] - x) - dx * (p[i][1] - y)) / l : Math.hypot(p[i][0] - x, p[i][1] - y); if (d > m) { m = d; k = i; } } if (m > e) { keep[k] = 1; go.push([a, k], [k, b]); } } return p.filter((_, i) => keep[i]).map(c => c.map(v => +v.toFixed(3))); }
const out = []; for (const f of topojson.feature(world, world.objects.countries).features) { if (!ids.has(+f.id)) continue; const far = +f.id === 124, e = far ? 0.06 : 0.012; for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) if (area(poly[0]) > (far ? 0.05 : 0.002)) out.push([thin(poly[0], e)]); }
fs.writeFileSync(path.join(here, 'been.json'), JSON.stringify({ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: out } }));
console.log(ids.size, 'countries,', out.length, 'shapes,', Math.round(fs.statSync(path.join(here, 'been.json')).size / 1024), 'KB');
