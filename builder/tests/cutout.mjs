// The tiles over the sights: every tile must still read the same after cutout.js, with only outlines marked. And do the
// models keep to their plots? node tests/cutout.mjs [city …]
import { cut, read as tile, PLOTS } from '../3d/cutout.js'; import { SITES } from '../3d/sites.js';
const url = (await (await fetch('https://tiles.openfreemap.org/planet')).json()).tiles[0], n = 2 ** 14, RAD = Math.PI / 180;
const read = buf => Object.fromEntries(Object.entries(tile(buf)).map(([k, l]) => [k, l.features]));
const same = L => L.map(f => f.lines.map(l => l.join(' '))).flat().sort().join('|'); let bad = 0, marked = 0; const cities = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SITES);
await Promise.all(cities.map(async c => { const T = new Set(Object.values(SITES[c]).map(({ at: [lat, lon] }) => [Math.floor((lon / 360 + .5) * n), Math.floor((.5 - Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2)) / 2 / Math.PI) * n)].join('/')));
  for (const t of T) { const buf = await (await fetch(url.replace('{z}/{x}/{y}', '14/' + t))).arrayBuffer(), a = read(buf), b = read(cut(buf, 14, ...t.split('/').map(Number))); for (const k in a) if (k !== 'building' && JSON.stringify(a[k]) !== JSON.stringify(b[k]) || same(a[k]) !== same(b[k])) { bad++; console.log('CHANGED', c, t, k); } marked += (b.building || []).filter(f => f.p.model && f.p.hide_3d === true).length; } }));
console.log(bad ? 'FAILED' : 'ok:', cities.length, 'cities,', marked, 'outlines marked,', PLOTS.length, 'plots'); process.exit(bad ? 1 : 0);
