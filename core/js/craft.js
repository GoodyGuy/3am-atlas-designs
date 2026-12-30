// The model workshop of option 9. Models are lists of simple parts, as before; what comes out is clean: soft edges on
// every block, round things round, three finishes (stone, glass, metal), darker feet, framed windows, real arches.
// A colour may name its finish: '#A9D3EE|g' is glass, '#E8B33A|m' is metal, anything else is matte.
import { T, at, stand, rnd } from './kit3d.js';
export { T, at, stand, rnd };
const PI = Math.PI;
// ---- basic shapes. `crisp` keeps a many-sided thing many-sided.
const flat = g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
export const box = (w, h, d, soft = 1) => { const m = Math.min(w, h, d), r = Math.min(m * .16, Math.max(w, h, d) * .03, Math.max(w, h, d) > 5 ? .55 : 1) * soft; return m / Math.max(w, h, d) > .035 && soft ? new T.RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d); };
export const slim = (w, h, d) => new T.BoxGeometry(w, h, d);
export const crisp = (a, b, h, n) => flat(new T.CylinderGeometry(a, b, h, n));
export const cyl = (a, b, h, n = 12, ...more) => n <= 8 && Math.max(a, b) > h * .12 ? crisp(a, b, h, n) : new T.CylinderGeometry(a, b, h, Math.min(56, Math.max(14, n * 2)), 1, ...more);
export const cone = (r, h, n = 12) => { const g = n <= 4 ? flat(new T.ConeGeometry(r, h, n)) : n <= 8 ? flat(new T.ConeGeometry(r, h, 8)) : new T.ConeGeometry(r, h, 36); g.userData = { cone: h }; return g; };
export const ball = (r, n) => !n && r < .9 ? new T.SphereGeometry(r, 10, 7) : new T.SphereGeometry(r, Math.max(16, Math.min(40, (n || 12) * 2)), Math.max(12, Math.min(28, (n || 12) * 1.4 | 0)));
export const dome = (r, n = 40) => new T.SphereGeometry(r, n, 14, 0, PI * 2, 0, PI / 2);
export const ring = (r, t, a = PI * 2, n = 48) => new T.TorusGeometry(r, t, t < .7 ? 6 : 10, r < 5 ? 20 : Math.max(20, n), a);
export const lathe = (pts, n = 40) => new T.LatheGeometry((pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts).map(([a, b]) => new T.Vector2(a, b)), n);
export const extrude = (shape, depth, soft = 0) => { const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: soft > 0, bevelSize: soft, bevelThickness: soft, bevelSegments: 1, curveSegments: 16 }); g.translate(0, 0, -depth / 2); return g; };
export const poly = pts => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
// a pitched roof along x with eaves; a hipped roof
export const gable = (w, d, h) => { const g = extrude(poly([[-d / 2, 0], [d / 2, 0], [d / 2, h * .08], [0, h], [-d / 2, h * .08]]), w); g.rotateY(PI / 2); return g; };
export const hip = (w, d, h, k = .5) => { const a = w / 2, b = d / 2, t = Math.max(0, a - b * k * 2), u = Math.max(0, b - a * k * 2), p = w >= d ? [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-t, h, 0], [t, h, 0]] : [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [0, h, u], [0, h, -u]], f = w >= d ? [[0, 1, 5], [0, 5, 4], [2, 3, 4], [2, 4, 5], [1, 2, 5], [3, 0, 4]] : [[0, 1, 4], [2, 3, 5], [1, 2, 5], [1, 5, 4], [3, 0, 4], [3, 4, 5]], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f.flat().flatMap(i => p[i]), 3)); g.computeVertexNormals(); return g; };
// a wall with arched openings: n arches over a length, each `open` wide (share) and `rise` high to the top of the arch
export const arcade = (w, h, d, n, open = .62, rise = .8, point = 0) => { const s = poly([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]]), k = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + k * (i + .5), r = k * open / 2, y = Math.max(.01, h * rise - r * (1 + point)), p = new T.Shape(); p.moveTo(x - r, .001); p.lineTo(x - r, y); if (point) { p.quadraticCurveTo(x - r, y + r * 1.1, x, y + r * (1 + point)); p.quadraticCurveTo(x + r, y + r * 1.1, x + r, y); } else p.absarc(x, y, r, PI, 0, true); p.lineTo(x + r, .001); p.closePath(); s.holes.push(p); } return extrude(s, d); };
export const archPane = (w, h) => { const s = new T.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, PI, 0, true); s.lineTo(r, 0); s.closePath(); return s; };
export const tube = (pts, r, n = 40) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, r < .5 ? 5 : r < 1 ? 7 : 14);
// a bar from a to b
export const bar = (a, b, r, c) => { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())); return [new T.CylinderGeometry(r, r, l, r < .5 ? 5 : 10), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z]; };
// ---- a conifer and a round tree, used wherever something green stands about
const lump = (r, k = 1) => { const g = new T.IcosahedronGeometry(r, 2), p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + .09 * k * Math.sin(v.x / r * 4.1 + 1) * Math.cos(v.z / r * 3.7) + .07 * k * Math.sin(v.y / r * 5.3); p.setXYZ(i, v.x * f, v.y * f, v.z * f); } return smooth(g); };
// normals by direction from the middle: a soft, even roundness
function smooth(g) { const p = g.attributes.position, n = new Float32Array(p.count * 3), v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.set([v.x, v.y, v.z], i * 3); } g.setAttribute('normal', new T.BufferAttribute(n, 3)); return g; }
export const fir = (h, x = 0, z = 0, y = 0, c = '#3F8F5B') => [[new T.CylinderGeometry(h * .035, h * .05, h * .2, 8), '#7A5238', x, y + h * .1, z], [new T.ConeGeometry(h * .24, h * .46, 14), c, x, y + h * .38, z], [new T.ConeGeometry(h * .19, h * .4, 14), c, x, y + h * .6, z], [new T.ConeGeometry(h * .13, h * .32, 14), c, x, y + h * .82, z]];
export const oak = (h, x = 0, z = 0, y = 0, c = '#5BA967') => [[new T.CylinderGeometry(h * .04, h * .06, h * .4, 8), '#7A5238', x, y + h * .2, z], [lump(h * .3), c, x, y + h * .62, z, 0, x + z, 0, 1, .95, 1], [lump(h * .2), c, x + h * .17, y + h * .5, z + h * .06]];
export const palm = (h, x = 0, z = 0, y = 0) => [[tube([[0, 0, 0], [h * .03, h * .5, 0], [h * .09, h * .92, 0]], h * .025, 10), '#8A6446', x, y, z], ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * PI * 2, s = poly([[0, -h * .012], [h * .16, -h * .055], [h * .36, 0], [h * .16, h * .055]]), g = new T.ExtrudeGeometry(s, { depth: h * .01, bevelEnabled: false }), p = g.attributes.position; g.rotateX(-PI / 2); for (let k = 0; k < p.count; k++) { const q = p.getX(k) / (h * .36); p.setY(k, p.getY(k) + h * (.1 * Math.sin(q * 2) - .2 * q * q)); } g.computeVertexNormals(); return [g, i % 2 ? '#4C9A5C' : '#5FB06C', x + h * .09, y + h * .91, z, 0, a, 0]; }), [new T.SphereGeometry(h * .035, 10, 8), '#8A6446', x + h * .09, y + h * .9, z]];
// ---- finishes
// (a set of materials belongs to one canvas: the planet and the street map each ask for their own)
let mats = null;
export const finish = env => env || !mats ? (mats = [
  new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0, envMap: env, envMapIntensity: .32 }),
  new T.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: .25, envMap: env, envMapIntensity: .95 }),
  new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .72, envMap: env, envMapIntensity: 1.15 })]) : mats;
export const studio = r => { const p = new T.PMREMGenerator(r), e = p.fromScene(new T.RoomEnvironment(), .05).texture; p.dispose(); return e; };
const GREEN = new Set(['#2FA862', '#3DBE72', '#2F9455']), c = new T.Color();
// parts = [[geometry, colour, x, y, z, rx, ry, rz, sx, sy, sz], …] become one mesh with up to three materials.
export function geometry(parts) {
  const bins = [[], [], []];
  for (const part of parts.flatMap(p => GREEN.has(p[1]) && p[0].userData.cone ? fir(p[0].userData.cone * 1.08, p[2], p[4], p[3] - p[0].userData.cone / 2) : [p])) {
    const [g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx] = part, [hex, f] = col.split('|'), q = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
    q.morphAttributes = {}; q.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz))); q.computeBoundingBox();
    const b = q.boundingBox, n = q.attributes.position.count, a = new Float32Array(n * 3), p = q.attributes.position, h = b.max.y - b.min.y, tall = h > .35 * Math.max(b.max.x - b.min.x, b.max.z - b.min.z) || h > 8; c.set(hex);
    for (let i = 0; i < n; i++) { const u = h > 1e-6 && tall && !f ? .84 + .16 * Math.min(1, (p.getY(i) - b.min.y) / h * 1.4) : 1; a.set([c.r * u, c.g * u, c.b * u], i * 3); }
    q.setAttribute('color', new T.BufferAttribute(a, 3)); q.clearGroups(); bins[f === 'g' ? 1 : f === 'm' ? 2 : 0].push(q);
  }
  const used = bins.map((b, i) => [b, i]).filter(([b]) => b.length), g = T.mergeGeometries(used.map(([b]) => T.mergeGeometries(b)), true); g.groups.forEach((q, i) => { q.materialIndex = used[i][1]; }); return g;
}
export const model = (parts, m) => { const o = new T.Mesh(geometry(parts), m || finish()); o.castShadow = o.receiveShadow = true; return o; };
model.finish = finish;
