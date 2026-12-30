// Option 9: everything that stands on the map, from a whole region down to one street. Far out it is the models of the
// planet, with the same mountains and woods; over a city the sights grow so they can be seen between the pins; near the
// ground everything has its real size and place. One sun throws one shadow over all of it.
import { T } from '../core/js/kit3d.js';
import { studio, finish } from '../core/js/craft.js';
import { toy } from '../core/js/toys.js';
import { PEAKS, mountain, woods, seeded } from '../core/js/nature.js';
import { LANDMARKS, landmark } from '../core/js/landmarks.js';
const RAD = Math.PI / 180, MC = maplibregl.MercatorCoordinate, small = innerWidth < 1000, smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lists = {}, list = id => lists[id] ||= LANDMARKS[id] ? LANDMARKS[id]() : [], named = new Set(Object.keys(LANDMARKS).flatMap(id => list(id).map(l => l[0]).filter(Boolean)));
THEME.model3d = p => named.has(p.id);
let map = null, r, scene, cam, mats, sun, floor, on = false, city = '', sights = null, land = null, trees = null, origin = null, unit = 1, last = 0, wide = 0, sunAt = '', queue = [];
const local = (lon, lat) => { const m = MC.fromLngLat([lon, lat]); return [(m.x - origin.x) / unit, (m.y - origin.y) / unit]; };
const metres = () => 40075016.7 * Math.cos(origin.lat * RAD) / (512 * 2 ** map.getZoom());                    // metres under one pixel, in the middle of the map
function settle(lon, lat) { const m = MC.fromLngLat([lon, lat]); origin = { x: m.x, y: m.y, lat, lon }; unit = m.meterInMercatorCoordinateUnits(); }

/* ---------- a region: cities, mountains, woods ---------- */
function buildLand() {
  land = new T.Group(); land.name = 'land'; const d = new T.Object3D(), stretch = lat => Math.cos(origin.lat * RAD) / Math.cos(lat * RAD), near = q => Math.abs(q.lon - origin.lon) < 34 && Math.abs(q.lat - origin.lat) < 24;
  const stone = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9 }), P = PEAKS.filter(near), clear = q => !CITIES.some(c => Math.hypot((c.lon - q.lon) * Math.cos(q.lat * RAD), c.lat - q.lat) < .3);
  [11, 23, 37].forEach((s, k) => { const L = P.filter((q, i) => i % 3 === k && clear(q)); if (!L.length) return; const m = new T.InstancedMesh(mountain(s), stone, L.length); L.forEach((q, i) => { const [x, z] = local(q.lon, q.lat), w = stretch(q.lat) * 1e3; d.position.set(x, 0, z); d.rotation.set(0, q.turn, 0); d.scale.set((62 * q.s + 14) * w, (42 * q.s + 8) * w, (62 * q.s + 14) * w); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; land.add(m); });
  // woods, only where a small patch around is all land
  const L = shore(), rnd = seeded(31), spots = [[], [], []], pads = [[0, 0], [.22, 0], [-.22, 0], [0, .16], [0, -.16]], dry = q => q.lat < 41 && q.lat > 36.6 && q.lon > -8 && q.lon < 0;
  for (let i = 0, n = 0; i < 26000 && n < (small ? 900 : 1700); i++) { const q = { lon: origin.lon + (rnd() - .5) * 44, lat: origin.lat + (rnd() - .5) * 26 }; if (q.lat > 67 || q.lat < 35.4 && q.lon > -12 || !pads.every(([a, b]) => L(q.lon + a, q.lat + b)) || dry(q) && rnd() < .72 || !clear(q) || P.some(p => Math.hypot((p.lon - q.lon) * .7, p.lat - q.lat) < .3)) continue; const c = 2 + (rnd() * 4 | 0); for (let k = 0; k < c; k++, n++) spots[q.lat > 47 ? rnd() < .62 ? 0 : 1 : 1 + (rnd() * 2 | 0)].push([q.lon + (rnd() - .5) * .3, q.lat + (rnd() - .5) * .2, .7 + rnd() * .6]); }
  woods().forEach((g, k) => { const S = spots[k], m = new T.InstancedMesh(g, mats[0], Math.max(1, S.length)); m.count = S.length; S.forEach(([lo, la, s], i) => { const [x, z] = local(lo, la), w = stretch(la) * 15500 * s; d.position.set(x, 0, z); d.rotation.set(0, i, 0); d.scale.set(w, w, w); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.castShadow = true; m.frustumCulled = false; land.add(m); });
  for (const o of land.children) if (o.isInstancedMesh) o.userData.base = o.instanceMatrix.array.slice();
  land.toys = CITIES.filter(near).map(q => { const h = new T.Group(); h.userData = { q, s: 0, v: 0, to: 1, at: [q.lon, q.lat] }; land.add(h); return h; }); scene.add(land);
}
// Is there land here? Read from the same coastlines as the planet, but finer.
let shoreMap = null;
function shore() {
  const W = 1600, H = 1000, box = [origin.lon - 32, origin.lat + 22, 64, 40]; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), k = W / box[2], p = d3.geoPath(d3.geoEquirectangular().scale(k / RAD).translate([W / 2 - (box[0] + box[2] / 2) * k, H / 2 + (box[1] - box[3] / 2) * k]).clipExtent([[-9, -9], [W + 9, H + 9]]), x);
  x.fillStyle = '#F00'; for (const g of [LANDS.rest, LANDS.mine]) { x.beginPath(); p(g); x.fill(); } shoreMap = x.getImageData(0, 0, W, H).data; return (lon, lat) => { const i = (lon - box[0]) * k | 0, j = (box[1] - lat) * k | 0; return i >= 0 && j >= 0 && i < W && j < H && shoreMap[(j * W + i) * 4] > 127; };
}
// Which models show: in a region the ones with a pin, otherwise as many as fit without touching.
function castToys(z) {
  const M = [...document.querySelectorAll('.spot')], pins = M.map(m => m.dataset.ids.split(' ')), px = small ? 62 : 98, m = metres(), kept = [];
  for (const h of land.toys) { const u = h.userData, ids = pins.find(p => p.includes(u.q.id)); let show;
    if (M.length) { const lead = ids && (THEME.lead.find(k => ids.includes(k)) || ids[0]); show = lead === u.q.id; if (show) { const C = ids.map(i => CITIES.find(c => c.id === i)); u.at = [C.reduce((s, c) => s + c.lon, 0) / C.length, C.reduce((s, c) => s + c.lat, 0) / C.length]; } }
    else { u.at = [u.q.lon, u.q.lat]; const [x, y] = local(...u.at), first = u.q.id === city; show = first || !kept.some(([a, b]) => Math.hypot(a - x, b - y) / m < px * .72); }
    if (show) { const [x, y] = local(...u.at); kept.push([x, y]); h.position.set(x, 0, y); if (!h.children.length) h.add(toy(u.q.id, mats)); } u.v = show ? 1 - smooth(9.7, 10.7, z) : 0; }
  // Woods and mountains are drawn far larger than life: from here on in they stop growing.
  const f = Math.min(1, m / 500);
  if (land.f !== f) { land.f = f; for (const o of land.children) if (o.userData.base) { const A = o.instanceMatrix.array, B = o.userData.base; for (let i = 0; i < B.length; i += 16) for (const k of [0, 1, 2, 4, 5, 6, 8, 9, 10]) A[i + k] = B[i + k] * f; o.instanceMatrix.needsUpdate = true; } }
}

/* ---------- a city: its sights ---------- */
function fill(id) {
  if (sights) { scene.remove(sights); sights.traverse(o => o.geometry?.dispose()); } if (trees) { scene.remove(trees); trees = null; } sights = new T.Group(); sights.name = 'sights'; city = id; queue = [];
  const L = list(id); if (!L.length) { sights = null; return; } settle(L.reduce((s, l) => s + l[3], 0) / L.length, L.reduce((s, l) => s + l[2], 0) / L.length); if (land) { scene.remove(land); land.traverse(o => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose(); } }); land = null; } buildLand();
  L.forEach((l, i) => { const h = new T.Group(), [x, z] = local(l[3], l[2]); h.position.set(x, 0, z); h.rotation.y = -l[4] * RAD; h.userData = { l, i, v: 0, s: 0, ready: false }; sights.add(h); queue.push(h); }); scene.add(sights); sights.done = false;
}
// Models are made one at a time between frames, so nothing stutters while they appear.
function make() { const h = queue.shift(); if (!h) return; const { l } = h.userData, m = landmark(l, mats); m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * l[5]; Object.assign(h.userData, { ready: true, w, dim: Math.max((b.max.y - b.min.y) * l[5], w * .62) }); h.add(m); sunAt = ''; wide = 0; if (!queue.length) step(); map.triggerRepaint(); }
function castSights(z) {
  const m = metres(), px = small ? 58 : 74, kept = [], fade = smooth(10.3, 11, z);
  for (const h of sights.children) { const u = h.userData; if (!u.ready) continue; const grow = Math.max(1, px * m / u.dim), w = Math.max(30, u.w * grow / m), [x, y] = [h.position.x / m, h.position.z / m], hit = kept.some(k => Math.hypot(k[0] - x, k[1] - y) < (k[2] + w) * (grow > 1.05 ? .4 : .12)); u.grow = grow * u.l[5]; u.v = hit ? 0 : fade; if (!hit) kept.push([x, y, w]); }
}

/* ---------- trees in the parks ---------- */
const GREEN = /park|wood|green|grass|cemetery|garden/i; let grown = '';
function plant() {
  if (!on || !sights) return; const z = map.getZoom(), gap = z > 16 ? 17 : z > 15 ? 26 : z > 14 ? 48 : z > 12.6 ? 105 : 0; const key = gap + map.getCenter().toArray().map(v => v.toFixed(gap < 30 ? 3 : 2)).join(); if (key === grown) return; grown = key; if (trees) { scene.remove(trees); trees.children.forEach(m => m.dispose()); trees = null; } if (!gap) return;
  const layers = map.getStyle().layers.filter(l => l.type === 'fill' && GREEN.test(l.id)).map(l => l.id); if (!layers.length) return; const F = map.queryRenderedFeatures({ layers }).slice(0, 400), max = small ? 420 : 1100, spots = [[], [], []], c = map.getCenter(), [cx, cz] = local(c.lng, c.lat), R = metres() * Math.max(innerWidth, innerHeight) * 1.1, seen = new Set(); let n = 0;
  for (const f of F) for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : []) { const rings = poly.map(q => q.map(p => local(p[0], p[1]))), xs = rings[0].map(p => p[0]), zs = rings[0].map(p => p[1]), x0 = Math.max(cx - R, Math.min(...xs)), x1 = Math.min(cx + R, Math.max(...xs)), z0 = Math.max(cz - R, Math.min(...zs)), z1 = Math.min(cz + R, Math.max(...zs));
    for (let i = Math.ceil(x0 / gap); i * gap <= x1 && n < max; i++) for (let j = Math.ceil(z0 / gap); j * gap <= z1 && n < max; j++) { const k = i * 7919 + j, h = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1, e = Math.abs(Math.sin(i * 269.5 + j * 183.3) * 24634.6345) % 1; if (seen.has(k) || h < .3) continue; const x = (i + (h - .5) * .8) * gap, z = (j + (e - .5) * .8) * gap; let inn = false; for (const q of rings) for (let a = 0, b = q.length - 1; a < q.length; b = a++) if ((q[a][1] > z) !== (q[b][1] > z) && x < (q[b][0] - q[a][0]) * (z - q[a][1]) / (q[b][1] - q[a][1]) + q[a][0]) inn = !inn; if (!inn) continue; seen.add(k); n++; spots[e < .22 ? 0 : e < .62 ? 1 : 2].push([x, z, .75 + h * .5, e * 6]); } }
  if (!n) return; trees = new T.Group(); const d = new T.Object3D(), size = Math.max(11, gap * .52); woods().forEach((g, k) => { const S = spots[k]; if (!S.length) return; const m = new T.InstancedMesh(g, mats[0], S.length); S.forEach(([x, z, s, a], i) => { d.position.set(x, 0, z); d.rotation.set(0, a, 0); d.scale.setScalar(size * s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.castShadow = true; m.frustumCulled = false; trees.add(m); }); scene.add(trees); sunAt = ''; map.triggerRepaint();
}

/* ---------- drawing ---------- */
const F = new T.Matrix4(), W = new T.Matrix4(), eye = new T.Vector4();
const layer = { id: 'toys3d', type: 'custom', renderingMode: '3d',
  onAdd(m, gl) {
    r = new T.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true }); r.autoClear = false; r.outputColorSpace = T.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; mats = finish(studio(r)); scene = new T.Scene(); cam = new T.Camera();
    scene.add(new T.HemisphereLight('#FFFFFF', '#B4A8E6', 1.5)); sun = new T.DirectionalLight('#FFF1D6', 2.1); sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); sun.shadow.radius = 3; scene.add(sun, sun.target);
    floor = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: '#2A1A6B', opacity: .26, depthWrite: false })); floor.receiveShadow = true; floor.frustumCulled = false; scene.add(floor); r.resetState(); },
  render(gl, a) {
    if (!on || !origin) return; const now = performance.now(), dt = Math.min(.05, (now - last) / 1000 || .016), z = map.getZoom(), c = gl.canvas; last = now; if (r.vw !== c.width || r.vh !== c.height) { r.vw = c.width; r.vh = c.height; r.setViewport(0, 0, c.width, c.height); }
    // the map's camera, taken apart into where it is and how it looks: light and reflections need the first
    const mm = a.defaultProjectionData?.mainMatrix || a; F.fromArray(mm).multiply(W.makeTranslation(origin.x, origin.y, 0).scale(new T.Vector3(unit, -unit, unit)).multiply(new T.Matrix4().makeRotationX(Math.PI / 2))); eye.set(0, 0, 1, 0).applyMatrix4(W.copy(F).invert()); cam.position.set(eye.x / eye.w, eye.y / eye.w, eye.z / eye.w); cam.projectionMatrix.copy(F).multiply(W.makeTranslation(cam.position.x, cam.position.y, cam.position.z)); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const m = metres(), far = 1 - smooth(9.2, 10.4, z), k = KIT.calm ? 1 : Math.min(1, dt * 7); let busy = false;
    if (Math.abs(z - wide) > .04 || castToys.pins !== document.querySelectorAll('.spot').length) { wide = z; castToys.pins = document.querySelectorAll('.spot').length; if (land) castToys(z); if (sights) castSights(z); }
    const ease = (u, want) => { const g = want - u.s; if (Math.abs(g) > .002) { u.s += g * k; busy = true; } else u.s = want; return u.s; };
    if (land) { land.visible = z < 10.8; if (land.visible) { for (const o of land.children) if (o.isInstancedMesh) { o.visible = far > .02; o.scale.y = Math.max(.001, far); } for (const h of land.toys) { const u = h.userData, s = ease(u, u.v * u.to); h.visible = s > .01; h.scale.setScalar(s * (small ? 62 : 98) * m); } } }
    if (sights) { sights.visible = z > 10.2; for (const h of sights.children) { const u = h.userData; if (!u.ready) continue; const s = ease(u, u.v), pop = s < .999 && s > 0 ? 1 + Math.sin(s * Math.PI) * .12 : 1; h.visible = s > .01; h.scale.set(s * u.grow, s * u.grow * pop, s * u.grow); } }
    if (trees) trees.visible = z > 12.4;
    // the sun follows the view, so shadows stay sharp at every zoom
    const q = map.getCenter(), [x, y] = local(q.lng, q.lat), E = m * Math.max(c.clientWidth, c.clientHeight) * .95, key = [x / E * 14 | 0, y / E * 14 | 0, z * 12 | 0].join(); if (key !== sunAt || busy) { sunAt = key; sun.target.position.set(x, 0, y); sun.position.set(x - E * 1.1, E * 1.7, y + E * .85); const s = sun.shadow.camera; s.left = s.bottom = -E; s.right = s.top = E; s.near = E * .1; s.far = E * 5; s.updateProjectionMatrix(); sun.shadow.normalBias = m * 1.1; sun.shadow.bias = -.0006; floor.position.set(x, m * .4, y); floor.scale.set(E * 2, 1, E * 2); r.shadowMap.needsUpdate = true; }
    r.resetState(); r.render(scene, cam); r.resetState(); if (queue.length && !make.t) make.t = setTimeout(() => { make.t = 0; make(); }, map.isMoving() ? 60 : 16); if (busy || queue.length) map.triggerRepaint(); } };

/* ---------- names, and the plain blocks under a model ---------- */
const NAMES = { type: 'FeatureCollection', features: [] };
function step() {      // only tall blocks step aside: the map data glues low houses of one height together, and whole streets would go with them
  if (!map.getLayer('b3') || !sights) return; const H = ['coalesce', ['get', 'render_height'], 6], far = (l, d) => ['>', ['distance', { type: 'MultiPoint', coordinates: l.map(h => [h.userData.l[3], h.userData.l[2]]) }], d], all = sights.children.filter(h => h.userData.ready), rule = (L, low, d) => L.length ? [['any', ['<', H, low], far(L, d)]] : [];
  map.setFilter('b3', ['all', ['!=', ['get', 'hide_3d'], true], ...rule(all, 21, 4), ...rule(all.filter(h => h.userData.w > 44), 12, 18), ...rule(all.filter(h => h.userData.w > 90), 9, 34)]); }
THEME.tilt3d = (v, m) => { map = m; on = v; const id = location.hash.replace(/^#\/?/, '').split('/')[0] || '', want = THEME.now || (LANDMARKS[id] ? id : '');
  if (v) { if (!m.getLayer('toys3d')) { m.addLayer(layer, m.getLayer('station-dot') ? 'station-dot' : undefined); m.addSource('toy-names', { type: 'geojson', data: NAMES }); m.addLayer({ id: 'toy-names', type: 'symbol', source: 'toy-names', minzoom: 13.2, layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-max-width': 9 }, paint: { 'text-color': '#2A1A6B', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2.2 } }); m.on('idle', plant);
      m.getContainer().addEventListener('pointerover', e => { const s = e.target.closest?.('.spot'); if (land) for (const h of land.toys) h.userData.to = s && s.dataset.ids.split(' ').includes(h.userData.q.id) ? 1.22 : 1; m.triggerRepaint(); }); }
    if (want && want !== city) { fill(want); m.getSource('toy-names').setData({ type: 'FeatureCollection', features: list(want).filter(l => !l[0]).map(l => ({ type: 'Feature', properties: { name: l[1] }, geometry: { type: 'Point', coordinates: [l[3], l[2]] } })) }); }
    if (!want && (city || !origin)) { if (sights) { scene.remove(sights); sights.traverse(o => o.geometry?.dispose()); sights = null; } city = ''; const c = THEME.around || m.getCenter().toArray(); settle(c[0], c[1]); if (land) { scene.remove(land); land = null; } buildLand(); }
    else if (!want && THEME.around && Math.hypot(THEME.around[0] - origin.lon, THEME.around[1] - origin.lat) > 9) { settle(...THEME.around); scene.remove(land); buildLand(); } wide = 0; sunAt = ''; step(); }
  if (m.getLayer('toy-names')) m.setLayoutProperty('toy-names', 'visibility', v ? 'visible' : 'none'); m.triggerRepaint(); };
export const __three = { get group() { return sights; }, get land() { return land; }, get info() { return r?.info.render; } }; window.__street = __three;
