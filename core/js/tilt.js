// The street map from the side: buildings stand up at their real height, the ones Mady has pinned in the pin's colour, and
// the view can be turned and tilted. From above, the map is exactly as it was: the 3D layers only exist after the first tap.
import { MAP_COLORS as C, blockColor } from './mapstyle.js';
import { SKIN } from './mapskin.js';
import { CAT } from './ui.js';

const FLAT = 0, SIDE = 60, STEEP = 72;                        // degrees
const height = ['coalesce', ['get', 'render_height'], 6], base = ['coalesce', ['get', 'render_min_height'], 0];
const rise = v => ['interpolate', ['linear'], ['zoom'], ...(globalThis.THEME?.lean ? [13, 0, 14.2, v] : [13.8, 0, 15, v])];             // they grow out of the ground while zooming in
const mix = (a, b, t) => { const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = n(a), y = n(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
// Where the view goes when the 3D button is pressed from far out: the sight the city is known for. If Mady ever renames or
// removes one of these places, the sight with the most of her other places around it is used instead.
const SIGHTS = ['castillo-de-santa-barbara', 'rijksmuseum', 'sagrada-familia', 'hungarian-parliament', 'edinburgh-castle', 'ericeira-old-town', 'the-alhambra', 'main-square', 'praia-da-dona-ana', 'castelo-sao-jorge', 'tate-modern', 'royal-palace-of-madrid', 'alcazaba', 'dom-luis-i-bridge', 'charles-bridge', 'la-giralda', 'stortorget', 'cn-tower', 'doges-palace'];
const EMPTY = { type: 'FeatureCollection', features: [] };

// ctx: { app, places(), pins(), compact(), calm(), say(text, options) }
export function makeTilt(ctx) {
  const T = globalThis.THEME || {};
  const LEAN = T.lean || 0;
  let map = null, on = false, leaning = false, turning = 0, raf = 0, told = false;
  const mine = new Map();                                      // place id -> the building it stands in, as one or more shapes

  function build() {
    if (map.getLayer('b3')) return;
    const first = map.getLayer('station-dot') ? 'station-dot' : map.getStyle().layers.find(l => l.type === 'symbol').id,       // street names stay on the ground, place names stay in front
       low = blockColor, high = C.tower || mix(C.block, C.blockEdge, 0.55);
    map.addSource('mine', { type: 'geojson', data: EMPTY });
    const paint = color => ({ 'fill-extrusion-color': color, 'fill-extrusion-height': rise(height), 'fill-extrusion-base': rise(base), 'fill-extrusion-opacity': 1, 'fill-extrusion-vertical-gradient': true });
    map.addLayer({ id: 'b3', type: 'fill-extrusion', source: 'osm', 'source-layer': 'building', minzoom: LEAN ? 13 : 13.8, filter: ['!=', ['get', 'hide_3d'], true], layout: { visibility: 'none' },
      paint: paint(['interpolate', ['linear'], height, 0, low, 40, C.tones ? low : mix(low, high, 0.45), 160, high]) }, first);
    map.addLayer({ id: 'b3-mine', type: 'fill-extrusion', source: 'mine', minzoom: 13.8, layout: { visibility: 'none' }, paint: paint(['get', 'color']) }, first);
    // The globe's texture on the walls and roofs: the same shapes once more, see-through between the marks.
    if (SKIN.roof) map.addLayer({ id: 'b3-skin', type: 'fill-extrusion', source: 'osm', 'source-layer': 'building', minzoom: 14.6, filter: ['!=', ['get', 'hide_3d'], true], layout: { visibility: 'none' }, paint: { ...paint('#ffffff'), 'fill-extrusion-pattern': 'skin-roof' } }, 'b3-mine');
    map.setLight({ anchor: 'viewport', color: '#ffffff', intensity: 0.38, position: [1.4, 215, 38], ...C.light });
    map.setSky?.({ 'sky-color': C.sky || mix(C.water, '#ffffff', 0.35), 'horizon-color': C.horizon || mix(C.ground, '#ffffff', 0.5), 'fog-color': C.fog || mix(C.ground, '#ffffff', 0.35), 'fog-ground-blend': 0.72, 'horizon-fog-blend': 0.7, 'sky-horizon-blend': 0.9 });
  }
  const show = v => { for (const id of ['b3', 'b3-skin', 'b3-mine']) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none'); map.setLayoutProperty('building-shade', 'visibility', v ? 'none' : 'visible'); };

  // Which building does a pin stand in? Asked from the flat footprints under it, so a tower in front never answers for it.
  function claim() {
    if (!(on || leaning) || map.getZoom() < 14.4) return;
    const box = map.getCanvas(), W = box.clientWidth, H = box.clientHeight; let fresh = false;
    ctx.places().forEach(p => {
      if (mine.has(p.id) || T.model3d?.(p)) return;            // a design can put its own model there instead
      const q = map.project([p.lon, p.lat]); if (q.x < 0 || q.y < 0 || q.x > W || q.y > H) return; if (map.queryRenderedFeatures(q, { layers: ['building'] }).some(f => f.properties.model)) { mine.set(p.id, []); return; }
      const near = r => map.queryRenderedFeatures([[q.x - r, q.y - r], [q.x + r, q.y + r]], { layers: ['building'] }).map(f => puff(f, p)).filter(Boolean).sort((a, b) => a.gap - b.gap);
      let fs = near(1).filter(f => f.gap < 0); if (!fs.length) fs = near(9).slice(0, 1);          // a tower can be made of several parts: all of those over the pin
      mine.set(p.id, fs); fresh = true;
    });
    if (fresh) map.getSource('mine').setData({ type: 'FeatureCollection', features: [...mine.values()].flat() });
  }
  // The map data glues buildings of one height together, so first find the one outline the pin stands in (or next to).
  // It is drawn a hair bigger than the building itself, so its walls do not flicker against the plain ones.
  function puff(f, p) {
    const k = Math.cos(p.lat * Math.PI / 180), M = 111320, flat = c => [(c[0] - p.lon) * k * M, (c[1] - p.lat) * M];
    const gap = ring => { let hit = false, d = 1e9; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = flat(ring[i]), b = flat(ring[j]); if ((a[1] > 0) !== (b[1] > 0) && 0 < (b[0] - a[0]) * (0 - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
      const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, -(a[0] * x + a[1] * y) / (x * x + y * y || 1))); d = Math.min(d, Math.hypot(a[0] + t * x, a[1] + t * y)); } return hit ? -1 : d; };
    const all = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map(g => [gap(g[0]), g]).sort((a, b) => a[0] - b[0]); if (!all.length || all[0][0] > 22) return null;
    const ring = all[0][1][0], n = ring.length, cx = ring.reduce((s, c) => s + c[0], 0) / n, cy = ring.reduce((s, c) => s + c[1], 0) / n, r = Math.max(4, ...ring.map(c => Math.hypot((c[0] - cx) * k, c[1] - cy) * M)), m = 1 + 0.7 / r;
    return { type: 'Feature', gap: all[0][0], properties: { color: mix(CAT[p.cat].color, '#ffffff', 0.12), render_height: (f.properties.render_height || 6) + 0.7, render_min_height: f.properties.render_min_height || 0 }, geometry: { type: 'Polygon', coordinates: [ring.map(c => [cx + (c[0] - cx) * m, cy + (c[1] - cy) * m])] } };
  }

  // With the map turned round, "further south" is no longer "in front": the pin lowest on the screen is.
  const order = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (on || leaning) for (const p of ctx.pins()) p.el.style.zIndex = Math.round(1000 + map.project(p.marker.getLngLat()).y); }); };
  const unorder = () => { for (const p of ctx.pins()) p.el.style.zIndex = Math.round((90 - p.marker.getLngLat().lat) * 1000); };
  const button = () => ctx.app.querySelector('.mapctl [data-act="tilt"]');
  function hands(v) { map.dragRotate[v ? 'enable' : 'disable'](); map.touchPitch[v ? 'enable' : 'disable'](); map.touchZoomRotate[v ? 'enableRotation' : 'disableRotation'](); map.keyboard[v ? 'enableRotation' : 'disableRotation'](); }
  function mark(v) { ctx.app.classList.toggle('tilted', v); const b = button(); b?.setAttribute('aria-pressed', String(v)); b?.setAttribute('aria-label', v ? 'Back to the view from above' : 'See the buildings in 3D'); }

  // Standing up without going anywhere: how such a design shows a region or a whole city.
  const ready = f => map.getLayer('building-shade') ? f() : map.once('style.load', f);
  function lean(v) { if (!LEAN || v === leaning && !v) return; ready(() => { if (v) { if (on) return; leaning = true; map.setMaxPitch(STEEP); build(); show(true); hands(true); T.tilt3d?.(true, map); order(); } else { leaning = false; hands(false); show(false); T.tilt3d?.(false, map); } }); }

  function start() {
    leaning = false; on = true; build(); show(true); hands(true); map.setMaxPitch(STEEP); mark(true); T.tilt3d?.(true, map);
    // From far out there is nothing to see standing up: go down to where most of the pins are.
    let center = map.getCenter(); const near = (ctx.compact() ? 15.4 : 15.8) + (T.nearer || 0);
    if (map.getZoom() < 14.6) { const ps = ctx.places().filter(p => !p.trip), s = ps.find(p => SIGHTS.includes(p.id)), c = s ? [s.lon, s.lat] : middle(ps.filter(p => p.cat === 'do'), ps) || middle(ps, ps); if (c) center = c; }
    map.easeTo({ center, zoom: Math.max(map.getZoom(), near), pitch: SIDE, bearing: -24, offset: ctx.compact() ? [0, 40] : [190, 90], duration: ctx.calm() ? 0 : 1600, essential: true });
    if (!told) { told = true; setTimeout(() => on && ctx.say(matchMedia('(pointer: coarse)').matches ? 'Twist with two fingers to turn. Slide two fingers up or down to tilt.' : 'Drag with the right mouse button to look around, or use the turn buttons.', { gone: 5200, plain: true }), ctx.calm() ? 0 : 1500); }
  }
  // The sight with the most of her other places within a walk of it.
  function middle(some, all) { let best = null, n = -1; for (const p of some) { const c = all.filter(q => Math.hypot((q.lon - p.lon) * Math.cos(p.lat * Math.PI / 180), q.lat - p.lat) < 0.009).length; if (c > n) { n = c; best = p; } } return best && [best.lon, best.lat]; }
  function stop({ move = true, ms = 900, flat = false } = {}) {
    if (LEAN && !flat) { const was = on; on = false; leaning = true; turn(0); if (was) { mark(false); ctx.say(''); } if (!was && Math.abs(map?.getPitch() - LEAN) < 1 && Math.abs(map.getBearing()) < 1 || !map) return Promise.resolve(); lean(true); if (!move || ctx.calm()) { map.jumpTo({ pitch: LEAN, bearing: 0 }); return Promise.resolve(); } return new Promise(r => { map.easeTo({ pitch: LEAN, bearing: 0, duration: ms, essential: true }); map.once('moveend', r); }); }
    if (!on) return Promise.resolve();
    on = false; turn(0); mark(false); hands(false); unorder(); ctx.say('');
    const done = () => { map.setMaxPitch(FLAT); show(false); T.tilt3d?.(false, map); };
    if (!move || ctx.calm()) { map.jumpTo({ pitch: 0, bearing: 0 }); done(); return Promise.resolve(); }
    return new Promise(r => { map.easeTo({ pitch: 0, bearing: 0, duration: ms, essential: true }); map.once('moveend', () => { if (!on) done(); r(); }); });
  }
  // The turn buttons keep turning while they are held.
  function turn(dir) { cancelAnimationFrame(turning); turning = 0; if (!dir || !on) return; let last = performance.now(); const go = now => { if (!on) return; map.setBearing(map.getBearing() + dir * (now - last) * 0.06); last = now; turning = requestAnimationFrame(go); }; turning = requestAnimationFrame(go); }

  return {
    get on() { return on; },
    attach(m) { map = m; map.on('idle', claim); map.on('move', () => { if (on || leaning) order(); }); T.street3d?.(map); },
    toggle: () => on ? stop({ flat: true }) : start(), stop, turn, lean, get leaning() { return leaning; },
    forget() { mine.clear(); map?.getSource('mine')?.setData(EMPTY); },
  };
}
