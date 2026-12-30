// Mountains, woods and clouds for option 9: the same ones stand on the planet and on the map of a region.
import { T, geometry, fir, oak, ball } from './craft.js';
import { SUMMITS } from './peaks.js';
export const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// Real summits, each where it stands (see peaks.py). Sizes are [width, height]: globe on the planet, whose radius is 1; land in km
// on the map of a region, far larger than life; life in km from close by. Near a coast they are smaller, so none stands in the sea.
export const PEAKS = SUMMITS.map(([lon, lat, s, sea, where, form, way], i) => { const fit = (w, h, most) => { const k = Math.min(1, most / w); return [w * k, h * k]; }, life = fit(7 + 8 * s, 2.2 + 3.4 * s, sea * 2.2); return { lon, lat, form, far: where.includes('g'), map: where !== 'g', turn: way ? way * Math.PI / 180 : form === 'range' ? 0 : i * 2.4, life, land: where === 'n' ? life : fit(62 * s + 14, 42 * s + 8, sea * 2.2), globe: fit(.044 * s + .02, .05 * s + .014, sea * 2.6 / 6371) }; });
// Eight kinds of mountain, as the height at (x, z), from -.5 to .5 across. Colours go from the foot to the top; the numbers are the
// heights where the next one starts.
const D = Math.hypot, tent = (x, z, a, b, t, w) => t * Math.max(0, 1 - D(x - a, z - b) / w), many = L => (x, z) => Math.max(...L.map(q => tent(x, z, ...q))), GREY = ['#86C58F', '#9DB0A2', '#B9B3CC', '#DFE1EC', '#FFFFFF'], hue = (t, ...c) => [c, t];
const FORMS = {
  massif: [many([[0, 0, .9, .46], [.1, .25, .6, .3], [-.27, .02, .55, .3], [.16, -.24, .5, .3]]), hue([.07, .15, .3, .42], ...GREY)],
  horn: [(x, z) => { const a = Math.abs(x + .02), b = Math.abs(z); return Math.max(1.05 * (1 - (Math.max(a, b) * .55 + (a + b) * .45) / .27), .42 * (1 - D(x - .1, z + .05) / .4), .3 * (1 - D(x, z) / .5)); }, hue([.08, .2, .42, .66], '#86C58F', '#A9A3C0', '#8F88AC', '#C9C7DC', '#FFFFFF')],
  range: [many([[-.36, .02, .42, .17], [-.2, -.04, .66, .22], [-.02, .03, .56, .2], [.14, -.02, .78, .24], [.33, .03, .5, .19]]), hue([.07, .16, .32, .46], ...GREY)],
  twin: [many([[-.15, 0, .84, .34], [.16, .03, .74, .32], [.02, .2, .36, .26]]), hue([.07, .16, .3, .44], '#86C58F', '#A7AFBF', '#B4AECB', '#E6E6F2', '#FFFFFF')],
  crags: [(x, z) => Math.max(.26 * (1 - (D(x, z) / .48) ** 2), ...[[-.17, .03, .66, .1], [.01, -.02, .92, .12], [.19, .04, .74, .1], [.05, .2, .44, .09]].map(([a, b, t, w]) => t * Math.min(1, 2.6 * (1 - D(x - a, z - b) / w / 1.5)))), hue([.1, .22, .5, .8], '#86C58F', '#BFC7A8', '#D9C6BE', '#EBDDD3', '#FFF8F0')],
  volcano: [(x, z) => { const d = D(x, z); return d < .075 ? .56 + d * 1.6 : .7 * Math.max(0, 1 - (d - .075) / .425) ** 1.55; }, hue([.06, .16, .34, .5], '#86C58F', '#A39A9F', '#8B8199', '#9C93AC', '#FFFFFF')],
  table: [(x, z) => { const d = Math.max(D(x * .86, z * 1.12), Math.abs(x * .7 + z * .6) * 1.1); return d < .25 ? .46 : d < .31 ? .46 - (d - .25) * 5.2 : Math.max(0, .15 * (1 - (d - .31) / .16)); }, hue([.05, .16, .3, .43], '#86C58F', '#C9B48F', '#D7A27C', '#E2B48F', '#93CF97')],
  dome: [(x, z) => { const d = Math.min(1, D(x, z * 1.15) / .5), e = Math.min(1, D(x - .22, z - .1) / .27); return Math.max(.52 * Math.cos(d * Math.PI / 2) ** 1.5, .34 * Math.cos(e * Math.PI / 2) ** 1.3); }, hue([.12, .26, .4, .48], '#86C58F', '#78B883', '#8DBB8C', '#B3B9B4', '#CFCFDB')],
};
export const KINDS = Object.keys(FORMS);
export function mountain(kind) {
  const [high, [C, T4]] = FORMS[kind], r = seeded(11 + KINDS.indexOf(kind) * 7), N = 20, g = new T.BufferGeometry(), pos = [], col = [], c = new T.Color(), P = [], rough = /table|volcano|dome/.test(kind) ? .012 : .028;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const e = i > 0 && j > 0 && i < N && j < N, x = -.5 + i / N + (e ? (r() - .5) * .024 : 0), z = -.5 + j / N + (e ? (r() - .5) * .024 : 0), y = e ? Math.max(0, high(x, z)) : 0; P.push([x, y > .02 ? y + (r() - .5) * rough : y, z]); }
  const tri = (a, b, d) => { const V = [P[a], P[d], P[b]]; if (V.every(q => q[1] < .004)) return; const y = V[0][1] / 3 + V[1][1] / 3 + V[2][1] / 3; c.set(kind === 'volcano' && V.every(q => D(q[0], q[2]) < .09) ? '#5F5778' : C[T4.filter(t => y > t).length]); for (const q of V) { pos.push(q[0], Math.max(-.02, q[1]), q[2]); col.push(c.r, c.g, c.b); } };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + 1, d = a + N + 1, e = d + 1; (i + j) % 2 ? (tri(a, d, b), tri(b, d, e)) : (tri(a, e, b), tri(a, d, e)); }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
export const woods = () => [geometry(fir(1)), geometry(oak(1)), geometry(oak(1, 0, 0, 0, '#79BE7C'))].map(g => (g.clearGroups(), g));
export const cloudShape = () => { const g = geometry([[ball(.5, 14), '#FFFFFF', 0, 0, 0, 0, 0, 0, 1, .82, .9], [ball(.38, 14), '#FFFFFF', .52, -.08, .05, 0, 0, 0, 1, .8, .9], [ball(.4, 14), '#FFFFFF', -.52, -.07, 0, 0, 0, 0, 1, .8, .9], [ball(.34, 14), '#FFFFFF', .14, .22, .06], [ball(.24, 14), '#FFFFFF', .88, -.14, 0, 0, 0, 0, 1, .8, 1], [ball(.22, 14), '#FFFFFF', -.9, -.14, .04, 0, 0, 0, 1, .8, 1]]); g.clearGroups(); return g; };
