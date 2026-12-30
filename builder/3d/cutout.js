// Where a model stands, the map's own block steps aside. The street tiles over the sights are read on their way in, and every
// building outline that lies under a model is marked: hide_3d (no block is drawn) and model (no pin may claim it). The
// buildings next door keep their blocks. If a tile cannot be read it goes on untouched.
import { SITES } from './sites.js';
const RAD = Math.PI / 180, PI = Math.PI, SHARE = .55;      // how much of a building must be under the model
const world = (lat, lon) => [lon / 360 + .5, .5 - Math.log(Math.tan(PI / 4 + lat * RAD / 2)) / 2 / PI];
const area = p => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;
export const within = (p, x, y) => { let hit = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; return hit; };
const box = p => p.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [9e9, 9e9, -9e9, -9e9]);
// the ground every model covers, as outlines on the map of the world (0 to 1)
export const PLOTS = Object.values(SITES).flatMap(city => Object.values(city)).flatMap(({ at: [lat, lon, turn, size], ...plan }) => {
  const [X, Y] = world(lat, lon), k = 1 / 40075016.7 / Math.cos(lat * RAD), c = Math.cos(turn * RAD), s = Math.sin(turn * RAD), put = p => p.map(([x, z]) => [X + (x * c - z * s) * k, Y + (x * s + z * c) * k]);
  const [w, d] = [size].flat().map(v => v / 2), rings = [...Array.isArray(size) ? [[-w, -d, w, -d, w, d, -w, d]] : [], ...Object.values(plan).flat()].map(r => Array.from({ length: r.length / 2 }, (_, i) => [r[2 * i], r[2 * i + 1]])).filter(r => area(r) > 0);
  return rings.map(put).map(p => ({ p, b: box(p) })); });

// Just enough of the tile format (protocol buffers) to find the outlines and put two words on them.
const number = (b, q) => { let v = 0, s = 1, c; do { c = b[q.i++]; v += (c & 127) * s; s *= 128; } while (c > 127); return v; };
export function fields(b, from, to) { const q = { i: from }, out = []; while (q.i < to) { const at = q.i, key = number(b, q), kind = key & 7; let a = q.i; if (kind === 2) { const n = number(b, q); a = q.i; q.i += n; } else if (kind === 0) number(b, q); else q.i += kind === 1 ? 8 : 4; out.push({ id: key >> 3, at, a, z: q.i }); } return out; }
export const numbers = (b, f) => { const q = { i: f.a }, out = []; while (q.i < f.z) out.push(number(b, q)); return out; };
export const text = (b, f) => new TextDecoder().decode(b.subarray(f.a, f.z));
export function lines(cmds) { const out = []; let x = 0, y = 0, p = null; for (let i = 0; i < cmds.length;) { const c = cmds[i] & 7, n = cmds[i++] >> 3; if (c === 7) continue; for (let k = 0; k < n; k++) { const a = cmds[i++], d = cmds[i++]; x += a >> 1 ^ -(a & 1); y += d >> 1 ^ -(d & 1); if (c === 1) out.push(p = []); p.push([x, y]); } } return out; }
// a tile as plain lists: { layer: { size, features: [{ p: its words, kind, lines }] } }
export function read(buf, want) { const b = new Uint8Array(buf), out = {}; for (const L of fields(b, 0, b.length)) { const F = fields(b, L.a, L.z), name = text(b, F.find(f => f.id === 1)); if (want && !want.includes(name)) continue; const all = id => F.filter(f => f.id === id), keys = all(3).map(f => text(b, f)), vals = all(4).map(f => { const v = fields(b, f.a, f.z)[0]; return v.id === 1 ? text(b, v) : v.id === 7 ? !!numbers(b, v)[0] : v.id > 3 ? numbers(b, v)[0] : NaN; }), size = all(5)[0];
  out[name] = { size: size ? numbers(b, size)[0] : 4096, features: all(2).map(f => { const G = fields(b, f.a, f.z), one = id => { const g = G.find(g => g.id === id); return g ? numbers(b, g) : []; }, T = one(2), p = {}; for (let i = 0; i < T.length; i += 2) p[keys[T[i]]] = vals[T[i + 1]]; return { p, kind: ['', 'Point', 'LineString', 'Polygon'][one(3)[0] || 0], lines: lines(one(4)) }; }) }; } return out; }
const varint = (o, v) => { while (v > 127) { o.push(v % 128 | 128); v = Math.floor(v / 128); } o.push(v); }, pack = v => { const o = []; for (const n of v) varint(o, n); return o; }, field = (id, body) => { const o = []; varint(o, id << 3 | 2); varint(o, body.length); return [o, body]; };
const join = parts => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out; };
const draw = polys => { const o = []; let x = 0, y = 0; const step = (u, v) => { for (const d of [u - x, v - y]) o.push(d < 0 ? -d * 2 - 1 : d * 2); x = u; y = v; }; for (const p of polys.flat()) { o.push(9); step(...p[0]); o.push(p.length - 1 << 3 | 2); for (const q of p.slice(1)) step(...q); o.push(15); } return pack(o); };
const under = (p, plots) => { const [a, b, c, d] = box(p), near = plots.filter(q => q.b[0] < c && q.b[2] > a && q.b[1] < d && q.b[3] > b); if (!near.length) return 0; let all = 0, hit = 0; for (let i = .5; i < 14; i++) for (let j = .5; j < 14; j++) { const x = a + (c - a) * i / 14, y = b + (d - b) * j / 14; if (!within(p, x, y)) continue; all++; if (near.some(q => within(q.p, x, y))) hit++; } return all ? hit / all : 0; };
const over = (z, x, y) => { const n = 2 ** z; return PLOTS.filter(({ b }) => b[2] * n > x - .02 && b[0] * n < x + 1.02 && b[3] * n > y - .02 && b[1] * n < y + 1.02); };
export function cut(data, z, x, y) {
  const b = new Uint8Array(data), n = 2 ** z, plots = over(z, x, y), out = [];
  for (const L of fields(b, 0, b.length)) {
    const F = fields(b, L.a, L.z), name = F.find(f => f.id === 1); if (L.id !== 3 || !name || text(b, name) !== 'building') { out.push(b.subarray(L.at, L.z)); continue; }
    const size = F.find(f => f.id === 5), E = size ? numbers(b, size)[0] : 4096, tile = plots.map(q => { const p = q.p.map(([u, v]) => [(u * n - x) * E, (v * n - y) * E]); return { p, b: box(p) }; }), keys = F.filter(f => f.id === 3).map(f => text(b, f)), extra = [], body = [], key = k => { let i = keys.indexOf(k); if (i < 0) { i = keys.push(k) - 1; extra.push(...field(3, new TextEncoder().encode(k))); } return i; };
    const yes = F.filter(f => f.id === 4).length, hide = key('hide_3d'), model = key('model'); extra.push(...field(4, [56, 1]));      // a new value at the end of the list: true
    for (const f of F) { if (f.id !== 2) { body.push(b.subarray(f.at, f.z)); continue; }
      const G = fields(b, f.a, f.z), shape = G.find(g => g.id === 4), kind = G.find(g => g.id === 3), polys = []; if (!shape || !kind || numbers(b, kind)[0] !== 3) { body.push(b.subarray(f.at, f.z)); continue; }
      for (const p of lines(numbers(b, shape))) area(p) > 0 || !polys.length ? polys.push([p]) : polys.at(-1).push(p);
      const mine = polys.filter(p => under(p[0], tile) >= SHARE); if (!mine.length) { body.push(b.subarray(f.at, f.z)); continue; }
      const tags = G.find(g => g.id === 2), old = tags ? numbers(b, tags) : [], keep = []; for (let i = 0; i < old.length; i += 2) if (old[i] !== hide) keep.push(old[i], old[i + 1]);
      const rest = polys.filter(p => !mine.includes(p)), feature = (t, P) => field(2, join([...field(2, pack(t)), [24, 3], ...field(4, draw(P))])); body.push(...feature([...keep, hide, yes, model, yes], mine)); if (rest.length) body.push(...feature(old, rest)); }
    out.push(...field(3, join([...body, ...extra])));
  }
  return join(out).buffer;
}
export function cutout(map) {
  const at = url => url.match(/\/(\d+)\/(\d+)\/(\d+)\.pbf/)?.slice(1).map(Number);
  maplibregl.addProtocol('cut', async ({ url }, stop) => { const r = await fetch(url.replace('cut:', 'https:'), { signal: stop.signal }); if (!r.ok) throw Object.assign(new Error(r.statusText || 'tile'), { status: r.status }); const data = await r.arrayBuffer(); try { return { data: cut(data, ...at(url)) }; } catch (e) { console.warn('map tile:', e.message); return { data }; } });
  map.setTransformRequest((url, type) => { const t = type === 'Tile' && url.startsWith('https:') && at(url); if (t && t[0] > 12 && over(...t).length) return { url: url.replace('https:', 'cut:') }; });
}
