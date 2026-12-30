// Option 9: the city map in 3D. The main sights stand in their real places as toys and pop up when the map tilts.
import { T } from '../core/js/kit3d.js';
import { LANDMARKS, landmark } from '../core/js/landmarks.js';
const RAD = Math.PI / 180, MC = maplibregl.MercatorCoordinate, all = Object.fromEntries(Object.entries(LANDMARKS).map(([k, f]) => [k, null])), named = new Set();
const list = id => all[id] ||= LANDMARKS[id] ? LANDMARKS[id]() : [];
for (const [k, f] of Object.entries(LANDMARKS)) for (const l of f()) if (l[0]) named.add(l[0]);
THEME.model3d = p => named.has(p.id);
let map = null, scene, cam, r, city = '', group = null, born = 0, on = false, origin = null, matrix = new T.Matrix4();
const shadow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 6, 32, 32, 31); g.addColorStop(0, 'rgba(42,26,107,.5)'); g.addColorStop(1, 'rgba(42,26,107,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
function fill(id) {
  if (group) { scene.remove(group); group.traverse(o => { o.geometry?.dispose(); }); group = null; } city = id; const L = list(id); if (!L.length) return; group = new T.Group(); scene.add(group);
  const lon = L.reduce((s, l) => s + l[3], 0) / L.length, lat = L.reduce((s, l) => s + l[2], 0) / L.length, k = Math.cos(lat * RAD); origin = { lon, lat };
  L.forEach((l, i) => { const [, name, la, lo, turn, size] = l, h = new T.Group(), m = landmark(l); m.castShadow = m.receiveShadow = false; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, s = new T.Mesh(new T.PlaneGeometry((b.max.x - b.min.x) * 1.35 + 6, (b.max.z - b.min.z) * 1.35 + 6), new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.set((b.max.x + b.min.x) / 2, .6, (b.max.z + b.min.z) / 2); h.add(m, s); h.position.set((lo - lon) * k * 111320, 0, -(la - lat) * 110574 - 0); h.rotation.y = -turn * RAD; h.scale.setScalar(size); h.userData = { m, i }; group.add(h); });
}
const layer = { id: 'toys3d', type: 'custom', renderingMode: '3d',
  onAdd(m, gl) { r = new T.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true }); r.autoClear = false; r.outputColorSpace = T.SRGBColorSpace; scene = new T.Scene(); cam = new T.Camera(); scene.add(new T.HemisphereLight('#FFFFFF', '#A58CF0', 2)); const s = new T.DirectionalLight('#FFF1D6', 2.3); s.position.set(-.6, .8, .5); scene.add(s); },
  render(gl, a) { if (!on || !group) return; const c = MC.fromLngLat(origin, 0), u = c.meterInMercatorCoordinateUnits(), mm = a.defaultProjectionData?.mainMatrix || a; matrix.makeTranslation(c.x, c.y, c.z).scale(new T.Vector3(u, -u, u)).multiply(new T.Matrix4().makeRotationX(Math.PI / 2)); cam.projectionMatrix.fromArray(mm).multiply(matrix); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const t = (performance.now() - born) / 1000; let busy = false; for (const h of group.children) { const q = Math.max(0, Math.min(1, (t - .5 - h.userData.i * .09) / .75)), e = KIT.calm ? 1 : q < 1 ? 1 - Math.cos(q * Math.PI * 2.5) * Math.exp(-q * 5) * (1 - q) - (q === 0 ? 0 : 0) : 1; h.userData.m.scale.y = Math.max(.001, q === 0 && !KIT.calm ? .001 : e); if (q < 1) busy = true; }
    r.resetState(); r.render(scene, cam); r.resetState(); if (busy) map.triggerRepaint(); } };
const WIDE = new Set(['CN Tower', 'Rogers Centre', 'City Hall', 'Avicii Arena', 'Las Ventas', 'London Eye', 'Royal Palace', 'Hungarian Parliament', 'Plaza de España', 'Sagrada Família', 'The Shard', 'Big Ben']);
const NAMES = { type: 'FeatureCollection', features: [] };
THEME.tilt3d = (v, m) => { map = m; on = v; const id = location.hash.replace(/^#\/?/, '').split('/')[0]; if (v) { if (!m.getLayer('toys3d')) { m.addLayer(layer, m.getLayer('station-dot') ? 'station-dot' : undefined); m.addSource('toy-names', { type: 'geojson', data: NAMES }); m.addLayer({ id: 'toy-names', type: 'symbol', source: 'toy-names', minzoom: 13.5, layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-max-width': 9 }, paint: { 'text-color': '#2A1A6B', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2.2 } }); }
    if (id !== city) fill(id); born = performance.now(); const L = list(id); m.getSource('toy-names').setData({ type: 'FeatureCollection', features: L.filter(l => !l[0]).map(l => ({ type: 'Feature', properties: { name: l[1] }, geometry: { type: 'Point', coordinates: [l[3], l[2]] } })) });
    // the plain block under a toy steps aside
    // (only tall ones: the map data glues low houses of one height together, and whole streets would go with them)
    if (L.length) { const far = (l, d) => ['>', ['distance', { type: 'MultiPoint', coordinates: l.map(x => [x[3], x[2]]) }], d], W = L.filter(l => WIDE.has(l[1])); m.setFilter('b3', ['all', ['!=', ['get', 'hide_3d'], true], ['any', ['<', ['coalesce', ['get', 'render_height'], 6], 21], far(L, 4)], ...(W.length ? [['any', ['<', ['coalesce', ['get', 'render_height'], 6], 12], far(W, 24)]] : [])]); } }
  if (m.getLayer('toy-names')) m.setLayoutProperty('toy-names', 'visibility', v ? 'visible' : 'none'); m.triggerRepaint(); };
export const __three = { get group() { return group; } };
