// The stage the 3D designs share: a three.js scene behind the same handles as the real site's globe (lon, lat, zoom,
// project), so pins, flights and the hand-over to the street map work exactly as they do on the flat globes.
// One unit is one planet radius. Screen pixels and the scene line up, so a city's pin always sits on the city.
import * as T from '../vendor/three.js';
export { T };
const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const at = (lon, lat, r = 1) => new T.Vector3(Math.cos(lat * RAD) * Math.sin(lon * RAD) * r, Math.sin(lat * RAD) * r, Math.cos(lat * RAD) * Math.cos(lon * RAD) * r);
export const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(4711);
// Stand something on the planet: y is up, away from the middle.
export function stand(o, lon, lat, r = 1, turn = 0) { const p = at(lon, lat, r); o.position.copy(p); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p.clone().normalize()); if (turn) o.rotateY(turn); return o; }
// Where there is land (1) and where Mady's countries are (2), read from one flat drawing of the world.
export function landMap(w = 1440, h = 720, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), pr = d3.geoEquirectangular().translate([w / 2, h / 2]).scale(w / 2 / Math.PI).precision(.1), p = d3.geoPath(pr, x), fill = (g, f) => { x.beginPath(); p(g); x.fillStyle = f; x.fill(); };
  if (paint) { paint(x, g => { x.beginPath(); p(g); }, w, h); return { canvas: c }; }
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h); fill(LANDS.rest, '#F00'); fill(LANDS.mine, '#FF0'); const d = x.getImageData(0, 0, w, h).data;
  return { canvas: c, w, h, d, at(lon, lat) { const i = ((((lon + 540) % 360) / 360 * w) | 0) % w, j = clamp(((90 - lat) / 180 * h) | 0, 0, h - 1), k = (j * w + i) * 4; return d[k] > 127 ? d[k + 1] > 127 ? 2 : 1 : 0; } };
}
export const tex = canvas => { const t = new T.CanvasTexture(canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
// A soft bump of noise for hills and clouds.
export const wave = v => Math.sin(v.x * 5.1 + v.y * 3.3) * .5 + Math.sin(v.y * 7.7 - v.z * 4.9) * .3 + Math.sin(v.z * 11.3 + v.x * 8.1) * .2;
// Merge simple parts into one mesh with a colour per part: parts = [[geometry, colour, x, y, z, rx, ry, rz, sx, sy, sz], …]
export function model(parts, mat) {
  const gs = parts.map(([g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx]) => { let q = g.clone(); if (q.index) q = q.toNonIndexed(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); q.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz))); const c = new T.Color(col), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new T.BufferAttribute(a, 3)); return q; });
  const m = new T.Mesh(T.mergeGeometries(gs), mat || new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, flatShading: true })); m.castShadow = m.receiveShadow = true; return m;
}
export const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n), cone = (r, h, n = 12) => new T.ConeGeometry(r, h, n), ball = (r, n = 12) => new T.SphereGeometry(r, n, Math.max(6, n * .7 | 0));

export function world(canvas, o, build, opt = {}) {
  const g = TG.raw(canvas, o); let r;
  try { r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { console.warn('3D is not available here, drawing a flat globe instead:', e.message); const q = canvas.cloneNode(); canvas.replaceWith(q); return TG.drawn(q, o, opt.flat || ((x, path, g) => { TG.disc(x, g); x.fillStyle = '#5B8DEF'; x.fill(); path(LANDS.rest); x.fillStyle = '#EDE6D6'; x.fill(); path(LANDS.mine); x.fillStyle = '#FFC93C'; x.fill(); })); }
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = opt.tone ?? T.NoToneMapping; r.setClearColor(0, 0); if (opt.shadow) { r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; }
  const scene = new T.Scene(), cam = new T.OrthographicCamera(0, 1, 0, -1, -10, 10), planet = new T.Group(), stage = new T.Group(); scene.add(planet, stage);
  const phone = innerWidth < 1000; let q = Math.min(devicePixelRatio || 1, phone ? 2 : 1.75), slow = 0, last = 0, t = 0;
  const s = { T, r, scene, cam, planet, stage, g, phone, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }; const parts = build(s) || {};
  const eul = new T.Quaternion(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1), a = new T.Quaternion();
  Object.assign(g, {
    three: s,
    resize() { this.W = canvas.offsetWidth; this.H = canvas.offsetHeight; this.dpr = q; r.setPixelRatio(q); r.setSize(this.W, this.H, false); cam.right = this.W; cam.bottom = -this.H; parts.resize?.(this); },
    draw() {
      this.setup(); const now = performance.now(), dt = Math.min(.05, (now - last) / 1000 || .016); if (last && !this.lite && now - last > 34 && now - last < 400) slow++; else if (slow) slow -= .5; last = now; t += dt;
      if (slow > 50 && q > 1) { q = Math.max(1, q - .35); slow = 0; this.resize(); }          // a slow phone gets fewer pixels rather than fewer frames
      const R = this.R; cam.near = -R * 4 - 4000; cam.far = R * 4 + 4000; cam.updateProjectionMatrix();
      const tilt = (this.tilt || 0) * Math.max(0, Math.min(1, 1 - (this.k - 1) * 1.1)) * RAD; planet.quaternion.setFromAxisAngle(Z, -tilt).multiply(a.setFromAxisAngle(X, this.lat * RAD)).multiply(eul.setFromAxisAngle(Y, -this.lon * RAD));
      planet.position.set(this.cx * this.W, -this.cy * this.H, 0); planet.scale.setScalar(R); stage.position.copy(planet.position); stage.scale.setScalar(R); stage.visible = !this.lite;
      parts.frame?.(dt, t, this); r.render(scene, cam); parts.after?.(this); } });
  g.resize(); return g;
}
