// Where trees may stand on option 9's street map. Runs beside the page as a worker, so the map never waits for it: it reads the
// same tiles as the map (they are in the browser's cache by then), paints the woods and parks on a sheet and rubs out everything
// that is no place for a tree: water, sand, houses, streets, squares and the plots of the models. Trees stand where paint is left.
import { PLOTS, read, within } from './cutout.js';
const tiles = new Map(), LAYERS = ['landcover', 'landuse', 'water', 'waterway', 'building', 'transportation']; let job = null, sheet = null;
// the few kinds of expression the map style uses for its filters and line widths
export const ask = (e, f) => { if (!Array.isArray(e)) return e; const [op, ...q] = e, v = i => ask(q[i], f);
  if (op === 'all') return q.every(e => ask(e, f)); if (op === '==') return v(0) === v(1); if (op === '!=') return v(0) !== v(1); if (op === 'in') return v(1).includes(v(0)); if (op === 'get') return f.p[q[0]] ?? null; if (op === 'literal') return q[0]; if (op === 'geometry-type') return f.kind; if (op === 'zoom') return f.zoom;
  if (op === 'interpolate') { const base = q[0][1] || 1, z = v(1), s = q.slice(2); if (z <= s[0]) return s[1]; for (let i = 2; i < s.length; i += 2) if (z <= s[i]) { const d = s[i] - s[i - 2], t = base === 1 ? (z - s[i - 2]) / d : (base ** (z - s[i - 2]) - 1) / (base ** d - 1); return s[i - 1] + (s[i + 1] - s[i - 1]) * t; } return s.at(-1); }
  throw Error('grove.js does not know "' + op + '"'); };
async function tile(url) { let t = tiles.get(url); tiles.delete(url); t ||= fetch(url).then(async r => r.ok ? read(await r.arrayBuffer(), LAYERS) : null).catch(() => null); tiles.set(url, t); if (tiles.size > 24) tiles.delete(tiles.keys().next().value); const got = await t; if (!got) tiles.delete(url); return got; }
globalThis.onmessage = async ({ data: q }) => {
  job = q; const { origin: O, unit, gap, size, zoom, metres, view, R, cx, cz, N, max, rules } = q, Z = Math.min(14, Math.floor(zoom)), n = 2 ** Z, k = N / 2 / R;
  // the tiles in view, nearest first
  const X = view.map(p => p[0]), Y = view.map(p => p[1]), mid = [O.x + cx * unit, O.y + cz * unit], from = (V, m) => Math.floor(Math.max(Math.min(...V), m - R * unit) * n), to = (V, m) => Math.floor(Math.min(Math.max(...V), m + R * unit) * n), want = [];
  for (let x = from(X, mid[0]); x <= to(X, mid[0]); x++) for (let y = from(Y, mid[1]); y <= to(Y, mid[1]); y++) want.push([Math.hypot(x + .5 - mid[0] * n, y + .5 - mid[1] * n), x, y]);
  const got = (await Promise.all(want.sort((a, b) => a[0] - b[0]).slice(0, q.most).map(async ([, x, y]) => ({ x, y, t: await tile(q.url.replace('{z}', Z).replace('{x}', x).replace('{y}', y)) })))).filter(g => g.t); if (job !== q) return;
  sheet ||= new OffscreenCanvas(N, N); sheet.width = sheet.height = N; const c = sheet.getContext('2d', { willReadFrequently: true }), trace = (p, close) => { p.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](v[0], v[1])); if (close) c.closePath(); }; c.lineJoin = c.lineCap = 'round';
  for (const green of [true, false]) { c.globalCompositeOperation = green ? 'source-over' : 'destination-out'; for (const { x, y, t } of got) for (const rule of rules) if (rule.green === green && zoom >= (rule.min || 0)) for (const { size: E, features } of [t[rule.from] || []].flat()) {
    const s = k / unit / n / E, wide = rule.width && ask(rule.width, { zoom }) * metres; c.setTransform(s, 0, 0, s, ((x / n - O.x) / unit - cx + R) * k, ((y / n - O.y) / unit - cz + R) * k);
    for (const f of features) { if (rule.filter && !ask(rule.filter, f) || green && /pitch|stadium|playground/.test(f.p.class)) continue; const area = f.kind === 'Polygon'; c.beginPath(); for (const p of f.lines) trace(p, area); if (area && !rule.width) c.fill('evenodd'); if (!green) { c.lineWidth = (size * .5 + (wide || 0)) * k / s; c.stroke(); } } } }
  c.setTransform(k, 0, 0, k, N / 2 - cx * k, N / 2 - cz * k); c.lineWidth = size * .5; for (const { p } of PLOTS) { const L = p.map(([a, b]) => [(a - O.x) / unit, (b - O.y) / unit]); if (Math.hypot(L[0][0] - cx, L[0][1] - cz) > R * 2) continue; c.beginPath(); trace(L, true); c.fill(); c.stroke(); }
  const D = c.getImageData(0, 0, N, N).data, all = [], spots = [[], [], []], here = new Set(got.map(g => g.x + '/' + g.y));
  for (let i = Math.ceil((cx - R) / gap); i * gap < cx + R; i++) for (let j = Math.ceil((cz - R) / gap); j * gap < cz + R; j++) { const h = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1, e = Math.abs(Math.sin(i * 269.5 + j * 183.3) * 24634.6345) % 1, a = (i + (h - .5) * .8) * gap, b = (j + (e - .5) * .8) * gap, u = (a - cx + R) * k | 0, v = (b - cz + R) * k | 0; if (h > .3 && u >= 0 && v >= 0 && u < N && v < N && D[(v * N + u) * 4 + 3] > 127) all.push([Math.hypot(a - cx, b - cz), e < .22 ? 0 : e < .62 ? 1 : 2, a, b, .75 + h * .5, e * 6]); }
  let m = 0; for (const [, g, ...t] of all.sort((a, b) => a[0] - b[0])) { const x = O.x + t[0] * unit, y = O.y + t[1] * unit; if (here.has(Math.floor(x * n) + '/' + Math.floor(y * n)) && within(view, x, y)) { spots[g].push(t); if (++m === max) break; } }
  postMessage({ key: q.key, size, spots });
};
