// The map page: a globe you can spin, a flight into a real street map, pins, and place cards.
//
// Two renderers share one zoom number. The cartoon globe (canvas) draws the far view; MapLibre draws real
// OpenStreetMap streets for the near view. During a flight a single "zoom level" value drives both: the globe
// grows with it, and when it passes the hand-over band the street map, already at the same scale and centre,
// fades in over the top and carries on zooming down to street level.
import { Globe, clamp, lerp, ease } from './globe.js';
import { CATS, CAT, GLOBE_STYLE, icon, pinSVG, discSVG, placeholderTile, burstHTML, esc, fmtCoord, googleMapsUrl } from './ui.js';
import { skyHTML, orbitHTML, hillsHTML, starsHTML, layCamp, driveOn, CAMP } from './decor.js';
import { buildMapStyle } from './mapstyle.js';
import { dress } from './mapskin.js';
import { makeTilt } from './tilt.js';
import { matchCities } from './city-search.js';
import { loadSite, loadCity, saved, headerHTML, footerHTML, initCursor } from './site.js';
import { googlePhotos } from './google-photos.js';
import { linesToHTML } from './content-core.js';
import { initPicks } from './picks.js';

const app = document.getElementById('app');
const $ = (s, r = app) => r.querySelector(s), $$ = (s, r = app) => [...r.querySelectorAll(s)];
const RAD = Math.PI / 180, smooth = q => q * q * (3 - 2 * q);

const site = await loadSite();
const live = site.cities.filter(c => c.status === 'live' && c.count > 0);
// Each city's places are fetched when they are needed (on the way to that city), so the page stays quick with many cities.
const cities = Object.fromEntries(live.map(c => [c.id, null]));
const isCity = id => Object.hasOwn(cities, id);
const need = async id => (cities[id] ||= { ...(await loadCity(id)), ...live.find(c => c.id === id) });

/* ---------- static parts of the page ---------- */
$('.sky').innerHTML = starsHTML() + skyHTML();
$('.orbit').innerHTML = orbitHTML();
$('.hills').innerHTML = hillsHTML(CAMP);
$('.top').innerHTML = headerHTML('map', site.brand);
$('.hero h1').innerHTML = linesToHTML(site.headline);
$('.hero p').textContent = site.sub;
$('.legend').innerHTML = CATS.map(c => `<span class="lg" style="--c:${c.color}"><i>${icon(c.key, 16)}</i>${c.label}</span>`).join('');
$('.mapctl').innerHTML = `<button type="button" data-act="in" aria-label="Zoom in">${icon('plus', 18)}</button><button type="button" data-act="out" aria-label="Zoom out">${icon('minus', 18)}</button>
  <button type="button" data-act="left" aria-label="Turn the view left">${icon('turnl', 20)}</button><button type="button" data-act="right" aria-label="Turn the view right">${icon('turnr', 20)}</button><button type="button" data-act="tilt" aria-pressed="false" aria-label="See the buildings in 3D"><b>3D</b></button>
  <button type="button" data-act="fit" aria-label="Show all pins">${icon('frame', 18)}<span>All pins</span></button><button type="button" data-act="globe" aria-label="Back to the globe">${icon('globe', 18)}<span>Globe</span></button>`;
const menuHTML = () => `<div class="grp">Live now</div><div role="listbox" aria-label="Cities">` + live.map(c => `<button class="opt" role="option" data-id="${c.id}"><span class="on">${esc(c.name)}</span><span class="oc">${esc(c.country)}</span></button>`).join('') + '</div><p class="none" role="status"></p>' +
  `<p class="menu-foot">More cities are on the way. <a href="destinations.html">See all destinations</a></p>`;
const pickerHTML = (label, value) => `<button class="picker-btn" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="txt"><span class="pl">${label}</span><span class="pv">${value}</span></span><span class="chev">${icon('chev', 22)}</span></button><div class="menu"><label class="seek">${icon('search', 18)}<input type="text" aria-label="Search for a city" placeholder="Type a city or country" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></label>${menuHTML()}</div>`;
$('#pick-hero').innerHTML = pickerHTML('Where are you headed?', 'Choose a city');
$('#pick-city').innerHTML = pickerHTML('City', 'Choose a city');
$('.top .brand').after($('.citybar'));            // the city switcher sits in the top bar, between the brand and the menu
initCursor(document.body);
// Below the map: who Mady is. The numbers come from the content files, so they stay right as cities are added.
$('.more').insertAdjacentHTML('beforeend', icon('chev', 20));
document.querySelector('footer.site').innerHTML = footerHTML(site);
const mady = site.mady || {};
const txt = (sel, v) => { if (v) for (const el of document.querySelectorAll(sel)) el.textContent = v; };
if (mady.photo) for (const img of document.querySelectorAll('.who img, #meet .portrait img')) { img.src = mady.photo; if (img.alt && /photo-coming-soon/.test(mady.photo)) img.alt = 'Photo coming soon'; }
txt('.who b', mady.hello); txt('.who small', mady.helloSmall); txt('#meet-h', mady.hello ? mady.hello.replace(/([^.!?…])$/, '$1.') : '');
txt('#meet .big', mady.lead); txt('#meet .txt > p:not(.big)', mady.body); txt('#n-countries', mady.countries);
(mady.tags || []).slice(0, 2).forEach((t, i) => txt(`#meet .tagchip.${'ab'[i]}`, t));
if (document.getElementById('n-cities')) document.getElementById('n-cities').textContent = live.length;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-to]');
  if (b) document.getElementById(b.dataset.to)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
});

let state = 'world', city = null, open = -1, nav = 0, anim = null, dragging = null;

/* ---------- globe ---------- */
const TH = globalThis.THEME || {}, HOME = Object.assign({ cx: 0.665, cy: 0.56, lon: -28, lat: 34 }, TH.view);   // over the Atlantic, so Toronto and Europe are both in view
const canvas = $('#globe'), mapEl = $('#citymap');
const globe = TH.globe ? TH.globe(canvas, { ...HOME }) : new Globe(canvas, GLOBE_STYLE, { ...HOME, spin: 0 });
const SPIN = 5;                                             // degrees per second while idle
// Phones and tablets get the compact layout: headline on top with the globe under it, and in a city the
// place list and the place card come up from the bottom instead of sitting at the sides.
const compact = () => innerWidth < 1000;
function sizeGlobe() {
  picks.place(compact());
  const w = app.clientWidth, h = app.clientHeight;
  if (!compact()) { HOME.cx = 0.665; HOME.cy = 0.56; globe.R0 = Math.min(h * 0.355, w * 0.235); }
  else if (h < 520 && w > h) { HOME.cx = 0.73; HOME.cy = 0.56; globe.R0 = Math.min(h * 0.34, w * 0.2); }      // a phone on its side: headline left, globe right
  else {
    const top = $('.hero').getBoundingClientRect().bottom - app.getBoundingClientRect().top + 30;            // the globe takes the room under the picker
    const R = Math.max(96, Math.min(w * 0.44, (h * 0.95 - top) / 2.08));
    HOME.cx = 0.5; HOME.cy = (top + R * 1.08) / h; globe.R0 = R;
  }
  const spot = TH.place && TH.place({ w, h, compact: compact(), hero: $('.hero').getBoundingClientRect().bottom - app.getBoundingClientRect().top });
  if (spot) { HOME.cx = spot.cx; HOME.cy = spot.cy; globe.R0 = spot.R; }
  if (state === 'world' && !anim) { globe.cx = HOME.cx; globe.cy = HOME.cy; }
  globe.resize(); $('.hint').style.left = (HOME.cx * 100) + '%'; for (const [k, v] of [['x', `${HOME.cx * 100}%`], ['y', `${HOME.cy * 100}%`], ['r', `${globe.R0}px`]]) app.style.setProperty(`--globe-${k}`, v);
  layCamp($('.hills'), compact(), matchMedia('(prefers-reduced-motion: reduce)').matches);
}

const picks = initPicks(site.picks, { app, hero: $('.hero'), isCity, name: id => live.find(c => c.id === id).name, fly: id => flyToCity(id), copy, resized: () => { sizeGlobe(); buildMarkers(); if (globeOn) globe.draw(); } });
sizeGlobe();

/* ---------- cities on the globe ---------- */
// Many cities sit so close together that their pins would pile up. Cities that would touch share one badge with a
// number; clicking it flies closer to just that part of the world (flyToArea), where every city has a pin of its own.
// Each pin is a disc, a short line and a name that sways a little at the end of it.
let markers = [], markerKey = '', aiming = false;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const SHORT = { 'United Kingdom': 'UK' };
const middle = cs => { let x = 0, y = 0, z = 0; for (const c of cs) { const a = c.lon * RAD, b = c.lat * RAD; x += Math.cos(b) * Math.cos(a); y += Math.cos(b) * Math.sin(a); z += Math.sin(b); } return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD]; };
const inEurope = c => c.lon > -25 && c.lon < 42 && c.lat > 34 && c.lat < 72;
function areaName(cs) {
  if (cs.length < 3) return cs.map(c => c.name).join(' & ');
  const lands = [...new Set(cs.map(c => SHORT[c.country] || c.country))];
  if (lands.length < 3) return lands.join(' & ');
  if (!cs.every(inEurope)) return `${cs.length} cities`;
  if (cs.length === live.filter(inEurope).length) return 'Europe';
  const [lon, lat] = middle(cs), far = Math.max(...cs.map(c => d3.geoDistance([lon, lat], [c.lon, c.lat]))) / RAD;
  return far > 9 ? 'Rest of Europe' : lat > 55 ? 'Northern Europe' : lat < 44 ? 'Southern Europe' : lon > 8 ? 'Central Europe' : 'Western Europe';
}
// Joins whatever lies closer than `near`, closest pair first. dist(a, b) takes two { cs, at } groups.
function cluster(cities, near, dist = (a, b) => d3.geoDistance(a.at, b.at)) {
  const out = cities.map(c => ({ cs: [c], at: [c.lon, c.lat] }));
  for (;;) {
    let best = null;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const d = dist(out[i], out[j]); if (d < near && (!best || d < best.d)) best = { d, i, j }; }
    if (!best) return out;
    const cs = [...out[best.i].cs, ...out[best.j].cs].sort((a, b) => b.count - a.count); out.splice(best.j, 1); out[best.i] = { cs, at: middle(cs) };
  }
}
// Finds a spot for every name around its own disc: short lines, no names over each other, over a disc or over a line.
// pts: [{ x, y, r (disc), w, h (name) }] in screen pixels. Returns [{ x1, y1 (line end), bx, by (name's corner) }].
function placeNames(pts, reach, frame) {
  const mx = pts.reduce((t, p) => t + p.x, 0) / pts.length, my = pts.reduce((t, p) => t + p.y, 0) / pts.length;
  const at = (p, a, len) => {
    const c = Math.cos(a), s = Math.sin(a), x = p.x + c * (p.r + len), y = p.y + s * (p.r + len), flat = Math.abs(c) > 0.35;
    const bx = flat ? (c > 0 ? x : x - p.w) : x - p.w / 2, by = flat ? y - p.h / 2 : s > 0 ? y : y - p.h;
    return { a, len, x0: p.x + c * p.r, y0: p.y + s * p.r, x1: x, y1: y, bx, by, box: [bx, by, bx + p.w, by + p.h] };
  };
  const options = pts.map(p => { const o = []; for (const k of [1, 1.6, 2.4, 3.4]) for (let i = 0; i < 16; i++) o.push(at(p, i * Math.PI / 8, reach * k)); return o; });
  const over = (a, b, m) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]) + m) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]) + m);
  const near = (o, q) => { const dx = o.x1 - o.x0, dy = o.y1 - o.y0, u = clamp(((q.x - o.x0) * dx + (q.y - o.y0) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(o.x0 + u * dx - q.x, o.y0 + u * dy - q.y) - q.r; };
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const cross = (o, q) => { const a = [o.x0, o.y0], b = [o.x1, o.y1], c = [q.x0, q.y0], d = [q.x1, q.y1]; return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0; };
  const lineBox = (o, b) => { for (let u = 0.15; u <= 1; u += 0.17) { const x = o.x0 + (o.x1 - o.x0) * u, y = o.y0 + (o.y1 - o.y0) * u; if (x > b[0] - 2 && x < b[2] + 2 && y > b[1] - 2 && y < b[3] + 2) return true; } return false; };
  const pick = [];
  const cost = (i, o) => {
    const p = pts[i], out = Math.atan2(p.y - my, p.x - mx); let t = o.len * 0.35 + (pts.length > 1 ? (1 - Math.cos(o.a - out)) * 9 : Math.abs(Math.cos(o.a - Math.PI / 5)) * -4) + (Math.abs(Math.cos(o.a)) < 0.35 ? 7 : 0);
    if (frame) t += (Math.max(0, frame[0] - o.box[0]) + Math.max(0, o.box[2] - frame[2]) + Math.max(0, frame[1] - o.box[1]) + Math.max(0, o.box[3] - frame[3])) * 40;
    pts.forEach((q, k) => {
      if (k === i) return;
      if (over(o.box, [q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r], 4)) t += 400;
      if (near(o, q) < 3) t += 90;
      const n = pick[k]; if (!n) return;
      t += over(o.box, n.box, 5) * 3; if (cross(o, n)) t += 160; if (lineBox(o, n.box) || lineBox(n, o.box)) t += 200;
    });
    return t;
  };
  for (let pass = 0; pass < 7; pass++) pts.forEach((p, i) => { let best = Infinity, b = null; for (const o of options[i]) { const c = cost(i, o); if (c < best) { best = c; b = o; } } pick[i] = b; });
  return pick;
}
// The marker itself. size: the disc's drawn width. Its place in the page is set by whoever shows it.
function cityFlag(cs, size, onGlobe) {
  const el = document.createElement('button'), one = cs.length === 1, name = one ? cs[0].name : areaName(cs);
  el.type = 'button'; el.className = 'marker' + (one ? '' : ' group'); el.dataset.ids = cs.map(c => c.id).join(' ');
  if (one) { el.dataset.id = cs[0].id; el.setAttribute('aria-label', `Open ${name}, ${cs[0].country}`); } else el.setAttribute('aria-label', `Zoom in to ${name}: ${cs.map(c => c.name).join(', ')}`);
  el.innerHTML = `<span class="pole" style="--d:${(2.6 + Math.random() * 1.6).toFixed(2)}s;--e:${(-Math.random() * 4).toFixed(2)}s"><svg class="ln" width="1" height="1" aria-hidden="true"><path/></svg><span class="lbl">${esc(name)}</span></span>${onGlobe && TH.standIn ? `<span class="pi mk2">${TH.standIn(cs)}</span>` : !onGlobe && one && TH.areaIn ? `<span class="pi">${TH.areaIn(cs[0], size)}</span>` : `<span class="pi">${discSVG(one ? '' : cs.length, size)}</span>`}`;
  return el;
}
function hangName(el, p, o) {
  el.querySelector('.ln path').setAttribute('d', `M${(o.x0 - p.x).toFixed(1)} ${(o.y0 - p.y).toFixed(1)}L${(o.x1 - p.x).toFixed(1)} ${(o.y1 - p.y).toFixed(1)}`);
  el.querySelector('.lbl').style.transform = `translate(${(o.bx - p.x).toFixed(1)}px,${(o.by - p.y).toFixed(1)}px)`;
}
const nameSize = el => { const l = el.querySelector('.lbl'); return { w: l.offsetWidth || 80, h: l.offsetHeight || 26 }; };

// The same pins on the globe and in a close-up: same drawing, same size.
const flagSize = (many, small) => many ? (small ? 34 : 42) : (small ? 27 : 32);
function buildMarkers() {
  const R = globe.R0, small = compact(), key = [Math.round(R), small].join();
  if (key === markerKey) return;
  markerKey = key; $('.markers').textContent = '';
  markers = cluster(live, (small ? TH.gap?.[1] || 34 : TH.gap?.[0] || 46) / R).map(g => {
    const size = flagSize(g.cs.length > 1, small), el = cityFlag(g.cs, size, true);
    $('.markers').append(el);
    return { el, cs: g.cs, lon: g.at[0], lat: g.at[1], size };
  });
  // Worked out once, on a flat plan squeezed a little because the globe curves away, so nothing jumps while it spins.
  const pts = markers.map(m => ({ x: m.lon * Math.cos(m.lat * RAD) * RAD * R * 0.84, y: -m.lat * RAD * R * 0.9, r: m.size * 0.37, ...nameSize(m.el) })).map(p => { const t = (globe.tilt || 0) * RAD, c = Math.cos(t), s = Math.sin(t); return { ...p, x: p.x * c - p.y * s, y: p.x * s + p.y * c }; });
  placeNames(pts, small ? 11 : 16).forEach((o, i) => hangName(markers[i].el, pts[i], o));
}
let inView = 0;
function placeMarkers() {
  inView = 0;
  for (const m of markers) {
    const p = globe.project(m.lon, m.lat, false), show = clamp((1.3 - p.d) / 0.22, 0, 1);     // fades before the edge, where everything bunches up
    if (p.d < 1.25) inView++;
    m.el.style.visibility = show ? '' : 'hidden';
    if (!show) continue;
    m.el.style.opacity = show.toFixed(2); if (TH.standIn) m.el.style.zIndex = Math.round(p.y);
    m.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${(0.66 + 0.34 * Math.cos(p.d)).toFixed(3)})`;
  }
}
// How fast the globe turns by itself: still while someone is aiming at a pin, quickly past empty ocean.
let speed = SPIN;
function idleSpeed(dt) {
  const want = calm.matches || aiming ? 0 : inView ? SPIN : 14;
  speed += (want - speed) * Math.min(1, dt / (want ? 700 : 120));
  return speed;
}
for (const [on, off] of [['pointerover', 'pointerout'], ['focusin', 'focusout']]) { $('.markers').addEventListener(on, e => { if (e.pointerType !== 'touch') aiming = true; }); $('.markers').addEventListener(off, () => { aiming = false; }); }
buildMarkers();

/* ---------- street map ---------- */
let map = null, mapReady = null;
function ensureMap() {
  mapReady ||= new Promise(resolve => {
    map = new maplibregl.Map({ container: mapEl, style: buildMapStyle(), center: [HOME.lon, HOME.lat], zoom: 3.3, attributionControl: false,
      dragRotate: false, touchPitch: false, maxPitch: TH.lean ? 72 : 0, renderWorldCopies: false, fadeDuration: 0 });
    dress(map); map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation(); tilt.attach(map);
    let tries = 0;
    map.on('error', e => { console.warn('map:', e.error ? e.error.message : e);
      if (e.sourceId && !e.tile && tries < 6) setTimeout(() => map.getSource(e.sourceId)?.load?.(), 1200 * ++tries); });      // the map's address book did not arrive: ask again
    map.on('zoom', () => app.classList.toggle('far', state === 'city' && map.getZoom() < FAR_ZOOM));
    // Zooming out of an area close-up is a way back to the globe too.
    map.on('zoom', e => { if (state === 'area' && e.originalEvent && map.getZoom() < area.cam.zoom - 0.5) backToWorld(); });
    map.once('load', async () => {
      // Warm the tiles for the whole dive into each city, far view first. They land in the browser cache, so the
      // flight shows sharp coastlines and streets at every step instead of stretched low-detail ones.
      // Only the far view is warmed for every city: doing the whole dive for all of them would be a big download.
      const warm = async (c, z) => { map.jumpTo({ center: [c.lon, c.lat], zoom: z }); await new Promise(r => map.once('idle', r)); };
      if (live.length && state === 'world' && !flights) await warm(live[0], 3.3);
      resolve(map);
      const deep = live.length <= 3 ? [5.5, 6.5, 7.5, 8.5, 9.5, 10.5, 11.5, 12.5] : [];
      for (const z of [3.3, 4.3, ...deep]) for (const c of live) { if (state !== 'world' || flights) return; await warm(c, z); }
    });
  });
  return mapReady;
}
// The map can be steered as soon as it exists. On a good connection it is warm long before anyone taps; on a weak one a
// flight waits half a second at most and the streets come in on the way, instead of a tap that seems to do nothing.
const mapSoon = () => Promise.race([ensureMap(), new Promise(r => setTimeout(r, 500))]);

// The view from the side (tilt.js). Every flight starts and ends looking straight down.
const tilt = makeTilt({ app, places: () => city ? city.places : [], pins: () => pins, compact, calm: () => calm.matches, say: (t, o) => say(t, o) });

/* ---------- "Opening Lisbon…": something to see while a weak connection catches up ---------- */
const note = $('.opening');
let noteTimer = 0;
function say(text, { after = 0, gone = 0, plain = false } = {}) {
  clearTimeout(noteTimer);
  if (!text) { note.classList.remove('on'); return; }
  noteTimer = setTimeout(() => { note.textContent = text; note.classList.toggle('plain', plain); note.classList.add('on'); if (gone) noteTimer = setTimeout(() => note.classList.remove('on'), gone); }, after);
}
const failed = e => { console.warn('opening the map:', e); say('That did not load. Check your connection and try again.', { gone: 5000, plain: true }); };
const nameOf = id => (live.find(c => c.id === id) || {}).name || 'the map';
// Once the camera is there: keep the note up only while streets are still missing.
function settle() { if (map.loaded() && map.areTilesLoaded()) { say(''); return; } say('Loading the streets…', { after: 250 }); map.once('idle', () => say('')); }
const cityLabels = v => { if (map.getLayer('label-city')) map.setLayoutProperty('label-city', 'visibility', v); else map.once('style.load', () => map.setLayoutProperty('label-city', 'visibility', spots.length ? 'none' : 'visible')); };
const gut = () => parseFloat(getComputedStyle(app).getPropertyValue('--gut')) || 40;
const pads = () => TH.pads?.(app.classList.contains('card-open'), gut()), leftPad = () => pads()?.left ?? gut() + 400, rightPad = () => pads()?.right ?? (app.classList.contains('card-open') ? gut() + 420 : 70);
// The part of the map that is not covered by the place list or an open place card.
const viewPad = () => compact() ? { left: 34, right: 34, top: 132, bottom: Math.min(210, app.clientHeight * 0.34) } : { left: leftPad() + 30, right: rightPad() + 40, top: 150, bottom: pads()?.bottom ?? 110 };
// Where an opened pin should sit: between the two panels on a wide screen, above the card on a small one.
const pinOffset = () => compact() ? [0, -Math.round(Math.min(app.clientHeight * 0.26, 240))] : TH.pads ? [(TH.pads(true, gut()).left - TH.pads(true, gut()).right) / 2, 60 - (TH.pads(true, gut()).bottom ?? 60) / 2] : [(leftPad() - (gut() + 420)) / 2, 30];
function cityCamera(c) {
  const cam = map.cameraForBounds(c.pinBounds, { padding: viewPad(), maxZoom: 14.5 });
  return { lon: cam.center.lng, lat: cam.center.lat, zoom: cam.zoom };
}

// Inside a city the map can be pulled back to roughly the surrounding region, and dragged about 250 km each way
// (the box is set in site.js). It cannot go all the way out: the globe is the way to change city.
const CITY_MIN_ZOOM = 6, FAR_ZOOM = 10.6;

/* ---------- the shared zoom ---------- */
const ZA = 3.2, ZB = 4.4;                                    // hand-over band, in map zoom levels
const zOf = (k, lat) => Math.log2((2 * Math.PI * globe.R0 * k * Math.cos(lat * RAD)) / 512);   // globe scale -> equivalent map zoom
let globeOn = true, band = [ZA, ZB];                          // an area close-up stops at a lower zoom, so it hands over sooner
const leanAt = (Z = 99) => TH.lean ? { pitch: !TH.now && (tilt.leaning || Z !== 99) ? TH.lean * smooth(clamp((Z - band[1] + 0.7) / 1.7, 0, 1)) : 0, bearing: 0 } : {};
function setZoom(Z, cam, Z0) {
  const a = smooth(clamp((Z - band[0]) / (band[1] - band[0]), 0, 1));
  globe.k = 2 ** (Math.min(Z, band[1] + 0.4) - Z0);
  globeOn = a < 1;
  mapEl.style.opacity = a.toFixed(3);
  if (a > 0) map.jumpTo({ center: [cam.lon, cam.lat], zoom: Z, ...leanAt(Z) });
}

const TITLE = document.title;
function setState(s) {
  state = s; aiming = false;
  if (s !== 'world') closeMenus();                                          // a list left open must not stay under the map and catch taps
  app.classList.remove('state-world', 'state-flying', 'state-city', 'state-area', 'far');
  app.classList.add('state-' + (s === 'city' || s === 'area' ? 'city' : s === 'world' ? 'world' : 'flying'));
  if (s === 'area') app.classList.add('state-area');                   // an area looks like a city without its panels
  // Away from the globe the page does not scroll: the wheel and the drag belong to the map.
  if (s !== 'world') scrollTo(0, 0);
  driveOn(s === 'world'); TH.state?.(s, city);
  document.title = s === 'city' && city ? `${city.name}: Mady’s places | ${site.brand}` : TITLE;
  document.documentElement.classList.toggle('locked', s !== 'world');
  for (const el of document.querySelectorAll('#below, footer.site')) el.inert = s !== 'world';       // nothing under the map can take focus while it is locked
}
// The map screen must never slide inside its own frame. Keyboard focus landing on a panel that is parked off
// screen would otherwise scroll it, and the map with its pins would sit hundreds of pixels out of place.
app.addEventListener('scroll', () => { if (app.scrollTop || app.scrollLeft) app.scrollTo(0, 0); });
addEventListener('scroll', () => { if (state !== 'world' && (scrollX || scrollY)) scrollTo(0, 0); }, { passive: true });
const run = (T, tick) => new Promise(resolve => { anim = { t0: performance.now(), T, tick, resolve }; });

const FLY_MS = 4200;
let flights = 0;                                                      // once someone has flown, the map is theirs: stop warming tiles
async function flyToCity(id) {
  if (state === 'flying') return;                                      // one flight at a time
  const token = ++nav;
  flights++; closeMenus(); closeCard();
  say(`Opening ${nameOf(id)}…`, { after: 180 });
  const [c] = await Promise.all([need(id), mapSoon()]).catch(e => { if (token === nav) failed(e); return []; });
  if (token !== nav || !c) return;
  say('');
  if (state === 'area') {                                               // already close: carry on down from here
    setCityUI(c); removeSpots(); setState('flying'); globe.highlight = c.countryCode; if (TH.lean) TH.now = c.id;
    map.setMinZoom(0); map.setMaxBounds(null);
    const cam = cityCamera(c);
    map.flyTo({ center: [cam.lon, cam.lat], zoom: cam.zoom, ...(TH.lean ? { pitch: 0, bearing: 0 } : {}), duration: calm.matches ? 0 : 3000, curve: 1.2, essential: true });
    await new Promise(r => map.once('moveend', r));
    if (token !== nav) return;
    arrive(c, cam); setHash(`#/${c.id}`);
    return;
  }
  if (state === 'city') { if (city.id === id) return; await zoomOut(2.5, 1500); if (token !== nav) return; }
  band = [ZA, ZB]; setCityUI(c);
  setState('flying'); globe.lite = true; globe.highlight = c.countryCode; if (TH.lean) { TH.now = c.id; TH.around = [c.lon, c.lat]; }
  map.setMinZoom(0); map.setMaxBounds(null);
  const cam = cityCamera(c);
  map.jumpTo({ center: [cam.lon, cam.lat], zoom: cam.zoom });           // start fetching the arrival tiles while the globe is still turning
  const Z0 = zOf(1, cam.lat), Zs = Z0 + Math.log2(globe.k), from = { lon: globe.lon, lat: globe.lat, cx: globe.cx, cy: globe.cy };
  const path = d3.geoInterpolate([from.lon, from.lat], [cam.lon, cam.lat]);
  await run(calm.matches ? 1 : FLY_MS, u => {
    const r = ease(clamp(u / 0.4, 0, 1)), p = path(r);                   // the turn finishes before the hand-over starts
    globe.lon = p[0]; globe.lat = p[1]; globe.cx = lerp(from.cx, 0.5, r); globe.cy = lerp(from.cy, 0.5, r);
    const sn = Math.sin(Math.PI * clamp(u / 0.45, 0, 1));                // slight pull-back early on, zero speed at both ends
    setZoom(lerp(Zs, cam.zoom, ease(clamp((u - 0.06) / 0.94, 0, 1))) - 0.28 * sn * sn, cam, Z0);
  });
  if (token !== nav) return;
  arrive(c, cam);
  setHash(`#/${c.id}`);
}
function arrive(c, cam) {
  if (TH.lean) { TH.now = c.id; tilt.lean(false); }
  globe.lite = false; globeOn = false; mapEl.style.opacity = 1; band = [ZA, ZB];
  map.jumpTo({ center: [cam.lon, cam.lat], zoom: cam.zoom, ...leanAt() });
  map.setMinZoom(CITY_MIN_ZOOM); map.setMaxBounds(c.maxBounds);
  setState('city');
  addPins(c); settle();
}

/* ---------- close-up of one part of the world ---------- */
// Same dive as a flight to a city, stopping where the cities of one badge fill the screen, each with its own pin.
let area = null, spots = [];
async function flyToArea(ids) {
  if (state === 'flying') return;
  const token = ++nav, cs = live.filter(c => ids.includes(c.id)).sort((a, b) => b.count - a.count), from = state;
  flights++; closeMenus();
  say(`Opening ${areaName(cs)}…`, { after: 180 });
  await mapSoon();
  if (token !== nav) return;
  say('');
  removeSpots(); removePins(); closeCard(); setState('flying'); globe.lite = true; globe.highlight = null; if (TH.lean) { TH.now = ''; TH.around = middle(cs); tilt.lean(true); }
  map.setMinZoom(0); map.setMaxBounds(null);
  const b = new maplibregl.LngLatBounds(); cs.forEach(c => b.extend([c.lon, c.lat]));
  const c = map.cameraForBounds(b, { padding: compact() ? { left: 46, right: 46, top: 130, bottom: 150 } : { left: 190, right: 190, top: 160, bottom: 150 }, maxZoom: 8.5 });
  const cam = { lon: c.center.lng, lat: c.center.lat, zoom: Math.max(2.4, c.zoom) };
  area = { ids, cam }; $('.areabar b').textContent = areaName(cs);
  if (from !== 'world') { map.flyTo({ center: [cam.lon, cam.lat], zoom: cam.zoom, ...leanAt(), duration: calm.matches ? 0 : 1600, essential: true }); await new Promise(r => map.once('moveend', r)); }
  else {
    band = [Math.min(ZA, cam.zoom - 1.3), Math.min(ZB, cam.zoom - 0.1)];
    map.jumpTo({ center: [cam.lon, cam.lat], zoom: cam.zoom });
    const Z0 = zOf(1, cam.lat), s = { lon: globe.lon, lat: globe.lat, cx: globe.cx, cy: globe.cy }, path = d3.geoInterpolate([s.lon, s.lat], [cam.lon, cam.lat]);
    await run(calm.matches ? 1 : 2300, u => {
      const r = ease(clamp(u / 0.62, 0, 1)), p = path(r);
      globe.lon = p[0]; globe.lat = p[1]; globe.cx = lerp(s.cx, 0.5, r); globe.cy = lerp(s.cy, 0.5, r);
      setZoom(lerp(Z0, cam.zoom, ease(u)), cam, Z0);
    });
  }
  if (token !== nav) return;
  globe.lite = false; globeOn = false; mapEl.style.opacity = 1;
  map.jumpTo({ center: [cam.lon, cam.lat], zoom: cam.zoom });
  if (TH.lean && map.getPitch() < TH.lean - 1) { map.easeTo({ pitch: TH.lean, duration: calm.matches ? 0 : 700, essential: true }); await new Promise(r => map.once('moveend', r)); if (token !== nav) return; }
  map.setMinZoom(Math.max(1, cam.zoom - 1.2));
  city = null; setState('area'); addSpots(cs); settle();
  for (const el of $$('.pv')) el.textContent = 'Choose a city';
  $('#pick-city .pl').textContent = 'City';
  setHash('#/area/' + ids.join('.'));
  $('.areabar button').focus({ preventScroll: true });
}
// Pins that would sit on top of each other (Lisbon and Ericeira on a phone) share one pin and zoom in once more, so a tap
// never lands in the wrong city.
function addSpots(cs) {
  cityLabels('none');                                                      // our own names are the ones that matter here
  const px = g => map.project(g.at), groups = cluster(cs, TH.lean ? !compact() ? 56 : 78 : !compact() ? 14 : 28, (a, b) => { const p = px(a), q = px(b); return Math.hypot(p.x - q.x, p.y - q.y); }), small = compact();
  spots = groups.map((g, i) => {
    const size = flagSize(g.cs.length > 1, small), el = cityFlag(g.cs, size, !!TH.lean);
    el.classList.add('spot'); el.style.setProperty('--i', i);
    return { el, g, size, marker: new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(g.at).addTo(map) };
  });
  const W = app.clientWidth, H = app.clientHeight, pts = spots.map(s => ({ ...(({ x, y }) => ({ x, y }))(px(s.g)), r: s.size * 0.37, ...nameSize(s.el) }));
  placeNames(pts, small ? 15 : 24, [8, small ? 78 : 96, W - 8, H - (small ? 104 : 96)]).forEach((o, i) => { hangName(spots[i].el, pts[i], o); if (TH.lean) { const { x, w } = pts[i]; spots[i].el.style.setProperty('--dx', clamp(x, w / 2 + 6, W - w / 2 - 6) - x + 'px'); } });
}
function removeSpots() {
  if (!spots.length) return;
  for (const s of spots) s.marker.remove();
  spots = []; cityLabels('visible');
}
// Straight to a city with no flight: used for links like #/lisbon and for the back button.
async function jumpToCity(id) {
  const token = ++nav;
  flights++;
  say(`Opening ${nameOf(id)}…`);
  const [c] = await Promise.all([need(id), mapSoon()]).catch(e => { if (token === nav) failed(e); return []; });
  if (token !== nav || !c) return;
  setCityUI(c); globe.highlight = c.countryCode;
  map.setMinZoom(0); map.setMaxBounds(null);
  const cam = cityCamera(c);
  globe.lon = cam.lon; globe.lat = cam.lat; globe.cx = 0.5; globe.cy = 0.5;
  arrive(c, cam);
}
// From the street map back out until the globe has taken over again.
async function zoomOut(toK, ms) {
  if (tilt.on || TH.lean) await tilt.stop({ ms: 500 });
  removePins(); removeSpots(); closeCard();
  map.setMinZoom(0); map.setMaxBounds(null);
  const ctr = map.getCenter(), cam = { lon: ctr.lng, lat: ctr.lat }, Z0 = zOf(1, cam.lat), Zc = map.getZoom(), Zt = Z0 + Math.log2(toK);
  globe.lon = cam.lon; globe.lat = cam.lat; globe.cx = 0.5; globe.cy = 0.5; globe.lite = true;
  setState('flying');
  await run(calm.matches ? 1 : ms, u => setZoom(lerp(Zc, Zt, ease(u)), cam, Z0));
}
async function backToWorld() {
  if (state !== 'city' && state !== 'area') return;
  const token = ++nav;
  closeMenus(); say('');
  await zoomOut(1, 2300);
  if (token !== nav) return;
  const from = { cx: globe.cx, cy: globe.cy, lat: globe.lat };
  await run(calm.matches ? 1 : 900, u => { const e = ease(u); globe.cx = lerp(from.cx, HOME.cx, e); globe.cy = lerp(from.cy, HOME.cy, e); globe.lat = lerp(from.lat, HOME.lat, e); });
  if (token !== nav) return;
  globe.lite = false; globe.highlight = null; globe.k = 1; city = null; if (TH.lean) { TH.now = ''; tilt.lean(false); }
  setState('world');
  for (const el of $$('.pv')) el.textContent = 'Choose a city';
  setHash('');
}

/* ---------- city panel, pins, cards ---------- */
function setCityUI(c) {
  city = c; filter.was = 'all'; app.classList.remove('trips', 'list-open');
  for (const el of $$('.pv')) el.textContent = c.name;
  $('#pick-city .pl').textContent = c.country;
  $('.side').innerHTML = `<button class="back" type="button">${icon('arrow', 16)}Back to the globe</button><h2 class="city-name">${esc(c.name)}</h2>
    <div class="city-meta"><span class="chip">${esc(c.country)}</span></div><p class="city-blurb">${esc(c.blurb)}</p>
    <button class="lift" type="button" aria-expanded="false"><b>Places in ${esc(c.name)}</b>${icon('arrow', 16)}</button>
    <div class="filters" role="group" aria-label="Filter pins"><button class="f" type="button" data-f="all" aria-pressed="true">All</button>${CATS.map(k => `<button class="f" type="button" data-f="${k.key}" aria-pressed="false">${icon(k.key, 14)}${k.label}</button>`).join('')}${c.places.some(p => p.trip) ? `<button class="f" type="button" data-f="trip" aria-pressed="false">${icon('arrow', 14)}Day trips</button>` : ''}</div>
    <ol class="places">${c.places.map((p, i) => `<li><button class="place" type="button" data-i="${i}" data-cat="${p.cat}"${p.trip ? ' data-trip' : ''} style="--c:${CAT[p.cat].color}"><span class="dot">${icon(p.cat, 20)}</span><span><b>${esc(p.name)}</b><small>${esc([p.trip ? 'Day trip' : p.area, p.price].filter(Boolean).join(', '))}</small></span></button></li>`).join('')}<li class="plan-li"><a class="btn sun" href="plan.html?city=${c.id}">Plan my days</a></li></ol>
    <a class="btn sun plan-cta" href="plan.html?city=${c.id}">Plan my days in ${esc(c.name)}</a>`;
}
let pins = [];
function addPins(c) {
  removePins();
  pins = c.places.map((p, i) => {
    const el = document.createElement('button');
    el.className = 'pin drop'; el.type = 'button'; el.dataset.i = i; el.style.setProperty('--c', CAT[p.cat].color); el.style.setProperty('--i', Math.min(i, 16));           // with many pins the last ones do not keep people waiting
    el.style.zIndex = Math.round((90 - p.lat) * 1000);                    // pins further south sit in front, like on any map
    el.setAttribute('aria-label', `${p.name}, ${CAT[p.cat].label}`);
    el.innerHTML = `<span class="pi">${pinSVG(p.cat, c.places.length > 25 ? 42 : 54)}</span><span class="lbl">${esc(p.name)}</span>`;
    el.addEventListener('click', e => { e.stopPropagation(); openPlace(i); });
    return { el, marker: new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lon, p.lat]).addTo(map) };
  });
}
function removePins() { tilt.stop({ move: false }); tilt.forget(); app.classList.remove('trips'); for (const p of pins) p.marker.remove(); pins = []; }

function photoHTML(p, photos = p.photos) {
  if (photos && photos.length) {
    const ph = photos.slice(0, 3), n = ph.length;
    // Every photo keeps its own credit: author, licence, and a link to where it came from.
    const credits = ph.filter(x => x.credit).map(x => `${esc(x.credit)}${x.license ? ', ' + esc(x.license) : ''}${x.from ? `, via ${x.source ? `<a href="${esc(x.source)}" target="_blank" rel="noopener">${esc(x.from)}</a>` : esc(x.from)}` : ''}`);
    return `<div class="photos${n > 1 ? ' multi' : ''}${n === 2 ? ' two' : ''}">${ph.map((x, j) => `<div class="ph${j ? '' : ' main'}"><img src="${esc(x.src)}" alt="${esc(x.alt || p.name)}" loading="lazy" referrerpolicy="no-referrer"></div>`).join('')}</div>` +
      (credits.length ? `<p class="credit">${n > 1 ? 'Photos' : 'Photo'}: ${credits.join('. ')}</p>` : '');
  }
  return `<div class="photos none"><div class="ph main">${placeholderTile(p.cat)}</div></div>`;
}
function cardHTML(i) {
  const p = city.places[i], cat = CAT[p.cat], aff = p.affiliate && p.affiliate.url, isSaved = saved.has(city.id, p.id);
  const main = aff ? `<a class="btn" href="${esc(p.affiliate.url)}" target="_blank" rel="sponsored noopener">Book with Mady’s link</a>`
    : p.booking && p.booking.url ? `<a class="btn" href="${esc(p.booking.url)}" target="_blank" rel="noopener">${esc(p.booking.label || 'Book')}</a>`
    : p.website ? `<a class="btn quiet" href="${esc(p.website)}" target="_blank" rel="noopener">Visit website</a>` : '';
  const code = p.affiliate && p.affiliate.code ? `<button class="code" type="button" data-code="${esc(p.affiliate.code)}"><small>Mady’s code, tap to copy</small>${esc(p.affiliate.code)}</button>` : '';
  const hasDeal = aff || code;
  return `<button class="close" type="button" aria-label="Close">${icon('x', 16)}</button>${photoHTML(p)}
    <div class="card-body" style="--c:${cat.color}">
      <div class="card-meta"><span class="tag">${icon(p.cat, 15)}${cat.label}</span>${p.area ? `<span class="where">${esc(p.area)}</span>` : ''}${p.trip ? '<span class="trip">Day trip</span>' : ''}${hasDeal ? '<span class="mine">Mady’s link</span>' : ''}</div>
      <h2>${esc(p.name)}</h2>${p.price ? `<div class="price">${esc(p.price)}</div>` : ''}${p.what ? `<p class="desc">${esc(p.what)}</p>` : ''}
      ${p.why ? `<div class="why"><b>Why I love it</b><p>${esc(p.why)}</p></div>` : ''}
      <dl class="facts">
        <div class="fact"><dt>Address</dt><dd>${esc(p.address)}</dd><button class="cp" type="button" data-copy="${esc(p.address)}" aria-label="Copy address">${icon('copy', 15)}</button></div>
        <div class="fact"><dt>Coordinates</dt><dd>${fmtCoord(p.lat, p.lon)}</dd><button class="cp" type="button" data-copy="${fmtCoord(p.lat, p.lon)}" aria-label="Copy coordinates">${icon('copy', 15)}</button></div>
      </dl>
      ${main || code ? `<div class="book">${main}${code}</div>` : ''}
      <div class="links"><a class="btn quiet" href="${esc(googleMapsUrl(p))}" target="_blank" rel="noopener">Open in Google Maps</a>
        <button class="btn quiet save${isSaved ? ' on' : ''}" type="button" aria-pressed="${isSaved}">${icon(isSaved ? 'check' : 'plus', 15)}${isSaved ? 'In my trip' : 'Add to my trip'}</button></div>
      ${hasDeal ? `<p class="disclose">I get a small commission if you book through my link or code. It costs you nothing extra.</p>` : ''}
    </div>
    <div class="card-nav"><button class="prev" type="button" aria-label="Previous place">${icon('arrow', 18)}</button><span>${i + 1} of ${city.places.length} in ${esc(city.name)}</span><button class="next" type="button" aria-label="Next place">${icon('arrow', 18)}</button></div>`;
}
function burstAt(lngLat, color) {
  const pt = map.project(lngLat), b = document.createElement('div');
  b.className = 'burst'; b.style.left = pt.x + 'px'; b.style.top = (pt.y - 42) + 'px'; b.innerHTML = burstHTML(color);
  $('.fx').append(b); setTimeout(() => b.remove(), 1200);
}
function openPlace(i, { quiet = false } = {}) {
  if (state !== 'city') return;
  const p = city.places[i], was = open, card = $('.card');
  open = i;
  pins.forEach((x, j) => { x.el.classList.toggle('sel', j === i); if (j === i) x.el.classList.remove('drop'); });      // a pin that is still waiting to drop in shows up at once
  $$('.place').forEach((el, j) => el.classList.toggle('sel', j === i));
  // Keep the list in step with the card: it scrolls only when the place is out of sight.
  const ol = $('.places'), li = $$('.place')[i].parentElement, lb = li.getBoundingClientRect(), ob = ol.getBoundingClientRect();
  if (TH.strip && !compact()) ol.scrollLeft = li.offsetLeft - (ol.clientWidth - li.offsetWidth) / 2; else if (lb.top < ob.top || lb.bottom > ob.bottom) ol.scrollTop += lb.top - ob.top - (ob.height - lb.height) / 2;
  card.innerHTML = cardHTML(i); card.scrollTop = 0;
  // No photo of Mady's yet, and a Google key is set: show Google's photos for this place instead of the drawn tile.
  if (site.googleMapsApiKey && !(p.photos && p.photos.length)) googlePhotos(site.googleMapsApiKey, p).then(g => {
    if (open !== i || !g.length) return;
    const old = $('.photos', card), box = document.createElement('div');
    box.innerHTML = photoHTML(p, g); old.replaceWith(...box.childNodes);
  }).catch(e => console.warn('Google photos:', e.message));
  app.classList.add('card-open');
  if (was >= 0 && !quiet) { card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap'); }
  bring(p, i, quiet);
  setHash(`#/${city.id}/${p.id}`);
}
// Brings a pin into the clear strip between the two panels, close enough to see the buildings around it, wherever the map was.
function bring(p, i, quiet) {
  const off = pinOffset(), z = Math.max(map.getZoom(), tilt.on || tilt.leaning ? 16.2 : 15.6), at = [p.lon, p.lat], [[w, s], [e, n]] = city.maxBounds;
  if (map.getMaxBounds() && !(p.lon > w + 0.3 && p.lon < e - 0.3 && p.lat > s + 0.3 && p.lat < n - 0.3)) map.setMaxBounds(null);      // a day trip can be further out than the map may be dragged
  if (quiet || calm.matches) { map.jumpTo({ center: at, zoom: z }); map.panBy([-off[0], -off[1]], { animate: false }); return; }
  // A neighbour is a short slide away. A pin that is off the map gets a small flight, so it is clear which way it went.
  const q = map.project(at), near = q.x > 0 && q.y > 0 && q.x < app.clientWidth && q.y < app.clientHeight, ms = near ? 900 : 1500;
  map[near ? 'easeTo' : 'flyTo']({ center: at, zoom: z, offset: off, duration: ms, essential: true });
  setTimeout(() => { if (open === i) burstAt(at, CAT[p.cat].color); }, ms + 20);
}
function closeCard() {
  if (open < 0) return;
  open = -1; app.classList.remove('card-open');
  pins.forEach(x => x.el.classList.remove('sel')); $$('.place').forEach(el => el.classList.remove('sel'));
  if (state === 'city' && city) setHash(`#/${city.id}`);
}
function filter(key) {
  app.classList.toggle('trips', key === 'trip');                              // only the day trips stay on the map, with their names
  $$('.f').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === key)));
  // Day trips are kept out of "Do", which is for things in the city.
  const kept = p => key === 'all' || (key === 'trip' ? p.trip : p.cat === key && !p.trip);
  pins.forEach((x, i) => x.el.classList.toggle('dim', !kept(city.places[i])));
  $('.places').scrollTo(0, 0);
  if (key === 'trip' || filter.was === 'trip') {
    tilt.stop({ move: false });                                               // day trips are far apart: look at them from above
    const b = new maplibregl.LngLatBounds(); city.places.filter(p => (key === 'trip' ? p.trip : !p.trip)).forEach(p => b.extend([p.lon, p.lat]));
    closeCard(); map.setMaxBounds(null);                                  // a day trip can be further out than the map may be dragged
    map.fitBounds(b, { padding: viewPad(), maxZoom: 14, duration: calm.matches ? 0 : 900 });
    if (key !== 'trip') map.once('moveend', () => { if (state === 'city' && filter.was !== 'trip') map.setMaxBounds(city.maxBounds); });
  }
  filter.was = key;
  $$('.place').forEach((el, i) => { const off = !kept(city.places[i]); el.classList.toggle('dim', off); el.parentElement.classList.toggle('off', off); });
}
// The list in an open picker: only what fits the typed letters, best first. Enter takes the lit one, the arrows move it.
function seek(menu, typed) {
  const hits = matchCities(live, typed), list = $('[role=listbox]', menu), all = new Map($$('.opt', menu).map(o => [o.dataset.id, o]));
  for (const o of all.values()) o.hidden = true;
  hits.forEach((c, i) => { const o = all.get(c.id); o.hidden = false; o.classList.toggle('is-hover', !!typed.trim() && !i); list.append(o); });
  $('.grp', menu).hidden = !!typed.trim(); $('.none', menu).textContent = hits.length ? '' : `“${typed.trim()}” is not on the map yet.`; menu.scrollTop = 0;
}
// The list ends inside the screen, above a phone's keyboard, and scrolls; with little room below it opens upward.
function roomFor(p, turn) {
  const a = app.getBoundingClientRect(), b = p.getBoundingClientRect(), v = window.visualViewport, end = Math.min(a.bottom, v ? v.offsetTop + v.height : a.bottom), below = end - b.bottom - 28, above = b.top - a.top - 24;
  if (turn) { const up = !!getComputedStyle($('.menu', p)).getPropertyValue('--up').trim() || below < 230 && above > below; p.classList.toggle('up', up); }
  $('.menu', p).style.maxHeight = clamp(p.classList.contains('up') ? above : below, 200, 440) + 'px';
}
const closeMenus = () => $$('.picker').forEach(p => { p.classList.remove('open'); $('.picker-btn', p).setAttribute('aria-expanded', 'false'); });

/* ---------- events ---------- */
app.addEventListener('click', async e => {
  const t = s => e.target.closest(s);
  let el;
  if ((el = t('.opt'))) return flyToCity(el.dataset.id);
  if ((el = t('.picker-btn'))) { const p = el.parentElement, on = !p.classList.contains('open'); closeMenus(); p.classList.toggle('open', on); el.setAttribute('aria-expanded', String(on));
    if (on) {
      const box = $('.seek input', p); box.value = ''; seek($('.menu', p), ''); roomFor(p, true);
      if (matchMedia('(hover: hover)').matches) box.focus({ preventScroll: true });      // on a phone the keyboard waits for a tap in the box
    }
    return; }
  if ((el = t('.marker'))) return el.dataset.id ? flyToCity(el.dataset.id) : flyToArea(el.dataset.ids.split(' '));
  if (t('.areabar button')) return backToWorld();
  if ((el = t('.place'))) return openPlace(+el.dataset.i);
  if (t('.lift')) return lift(!app.classList.contains('list-open'));
  if (t('.back')) return backToWorld();
  if ((el = t('.f'))) return filter(el.dataset.f);
  if (t('.card .close')) return closeCard();
  if (t('.next')) return openPlace((open + 1) % city.places.length);
  if (t('.prev')) return openPlace((open + city.places.length - 1) % city.places.length);
  if ((el = t('.cp'))) { await copy(el.dataset.copy); el.classList.add('done'); el.innerHTML = icon('check', 15); return; }
  if ((el = t('.code'))) { await copy(el.dataset.code); el.querySelector('small').textContent = 'Copied'; return; }
  if ((el = t('.save'))) { const on = saved.toggle(city.id, city.places[open].id); el.classList.toggle('on', on); el.setAttribute('aria-pressed', String(on)); el.innerHTML = icon(on ? 'check' : 'plus', 15) + (on ? 'In my trip' : 'Add to my trip'); return; }
  if ((el = t('.mapctl button'))) {
    const a = el.dataset.act;
    if (a === 'in') map.zoomIn(); else if (a === 'out') map.zoomOut();
    else if (a === 'tilt') tilt.toggle();
    else if (a === 'fit') { await tilt.stop({ ms: 450 }); const c = cityCamera(city); map.easeTo({ center: [c.lon, c.lat], zoom: c.zoom, ...leanAt(), duration: 900 }); }
    else if (a === 'globe') backToWorld();
    return;
  }
  if (!t('.picker')) closeMenus();
});
for (const [k, d] of [['left', 1], ['right', -1]]) { const b = $(`.mapctl [data-act="${k}"]`); b.addEventListener('pointerdown', () => tilt.turn(d)); for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(ev, () => tilt.turn(0)); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { tilt.turn(d); setTimeout(() => tilt.turn(0), 400); } }); }
async function copy(text) { try { await navigator.clipboard.writeText(text); } catch { /* clipboard blocked: nothing to do */ } }
app.addEventListener('input', e => { const m = e.target.closest('.picker .menu'); if (m) seek(m, e.target.value); });
app.addEventListener('keydown', e => {
  const m = e.target.closest('.picker .menu'), typing = e.target.matches('.seek input'); if (!m || !typing || !['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
  e.preventDefault(); const L = $$('.opt', m).filter(o => !o.hidden), at = L.findIndex(o => o.classList.contains('is-hover')); if (!L.length) return;
  if (e.key === 'Enter') { if (at >= 0) flyToCity(L[at].dataset.id); return; }
  L[at]?.classList.remove('is-hover'); const o = L[e.key === 'ArrowDown' ? (at + 1) % L.length : (at < 1 ? L.length : at) - 1]; o.classList.add('is-hover'); o.scrollIntoView({ block: 'nearest' });
});
window.visualViewport?.addEventListener('resize', () => { const p = $('.picker.open'); if (p) roomFor(p); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('.picker.open')) { const b = $('.picker.open .picker-btn'); closeMenus(); b.focus(); } else if (state === 'area') backToWorld(); else closeCard(); } });

// Drag the globe to spin it. On phones .grip lies over the round of the globe, so a finger there spins it and the page
// stays still; anywhere else the page scrolls. A drag may also start on a pin: it counts as a tap until it has moved a little.
const grip = $('.grip'), pinsEl = $('.markers');
let spun = false;
const grab = e => { spun = false; if (state !== 'world' || !e.isPrimary || e.button) return; dragging = { x: e.clientX, y: e.clientY, lon: globe.lon, lat: globe.lat, pin: e.currentTarget === pinsEl }; if (!dragging.pin) canvas.setPointerCapture(e.pointerId); };
for (const el of [canvas, grip, pinsEl]) el.addEventListener('pointerdown', grab);
for (const el of [grip, pinsEl]) el.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
app.addEventListener('click', e => { if (spun) { spun = false; e.stopPropagation(); e.preventDefault(); } }, true);        // the end of a spin is not a click on the pin it began on
app.addEventListener('pointermove', e => {
  if (!dragging) return;
  if (dragging.pin) { if (Math.hypot(e.clientX - dragging.x, e.clientY - dragging.y) < 8) return; dragging.pin = false; spun = true; canvas.setPointerCapture(e.pointerId); }
  const deg = 60 / globe.R0;                                              // one globe radius of drag turns it about 60 degrees
  globe.lon = dragging.lon - (e.clientX - dragging.x) * deg; globe.lat = clamp(dragging.lat + (e.clientY - dragging.y) * deg, ...(compact() ? [-25, 65] : [-70, 75]));       // a thumb swipe should not end at a pole
});
const endDrag = () => { dragging = null; };
for (const k of ['pointerup', 'pointercancel']) app.addEventListener(k, endDrag);
let refit = 0, fitted = innerWidth + 'x' + innerHeight;
addEventListener('resize', () => {
  const size = innerWidth + 'x' + innerHeight;
  if (size !== fitted) { fitted = size; clearTimeout(refit); refit = setTimeout(() => { if (state === 'area') { const { ids } = area; flyToArea(ids); } }, 300); }   // keep every pin of the close-up on screen
  sizeGlobe(); buildMarkers(); if (globeOn) globe.draw(); });
// Tapping the map behind an open card puts the card away, as on any phone map; the raised list goes down again.
mapEl.addEventListener('click', e => { if (compact() && open >= 0 && !e.target.closest('.pin')) closeCard(); });
mapEl.addEventListener('pointerdown', () => lift(false));

// Phones: the list of places is a sheet that lies low over the map. A tap on its top edge or a swipe brings it up and puts it away.
const side = $('.side');
function lift(on) { app.classList.toggle('list-open', on); $('.lift')?.setAttribute('aria-expanded', String(on)); }
let pull = null;
side.addEventListener('pointerdown', e => { pull = compact() && !(app.classList.contains('list-open') && e.target.closest('.places')) ? e.clientY : null; });
side.addEventListener('pointermove', e => { if (pull !== null && Math.abs(e.clientY - pull) > 20) { lift(e.clientY < pull); pull = null; } });
for (const k of ['pointerup', 'pointercancel']) side.addEventListener(k, () => { pull = null; });

/* ---------- links: #/lisbon and #/lisbon/time-out-market ---------- */
function setHash(h) { if (location.hash !== h) history.pushState(null, '', h || location.pathname + location.search); }
async function route(initial) {
  const [cid, pid] = location.hash.replace(/^#\/?/, '').split('/');
  const near = cid === 'area' ? (pid || '').split('.').filter(isCity) : [];
  if (near.length > 1) { if (state !== 'area' || area.ids.join('.') !== near.join('.')) await flyToArea(near); return; }
  if (isCity(cid)) {
    if (!city || city.id !== cid || state !== 'city') await (initial ? jumpToCity(cid) : flyToCity(cid));
    const i = pid ? cities[cid].places.findIndex(p => p.id === pid) : -1;
    if (i >= 0) openPlace(i, { quiet: initial }); else closeCard();
  } else if (state === 'city' || state === 'area') backToWorld();
}
addEventListener('popstate', () => route(false));

/* ---------- frame loop ---------- */
let last = performance.now(), onScreen = true;
new IntersectionObserver(es => { onScreen = es[0].isIntersecting; }).observe(app);      // no drawing while the reader is further down the page
function frame(now) {
  const dt = Math.min(now - last, 60); last = now;
  if (anim) {
    const a = anim, u = clamp((now - a.t0) / a.T, 0, 1);
    a.tick(u);
    if (u >= 1) { if (anim === a) anim = null; a.resolve(); }
  } else if (state === 'world' && !dragging) {
    globe.lon += (idleSpeed(dt) * dt) / 1000; if (globe.lon > 180) globe.lon -= 360;
  }
  if (globeOn && onScreen) { globe.drift += (1.6 * dt) / 1000; globe.draw(); if (state === 'world') placeMarkers(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (document.fonts) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, location.hash.length > 2 ? 0 : 1500))]);    // a slow font must not hold up the map
sizeGlobe(); markerKey = ''; buildMarkers();                              // the headline and the names have their real size now
if (location.hash.length > 2) { await route(true); if (state === 'world' && !note.classList.contains('plain')) say(''); } else setTimeout(ensureMap, 600);   // otherwise warm the map quietly once the globe is up
window.__home = { globe, flyToArea, flyToCity, backToWorld, openPlace, get map() { return map; }, get state() { return state; } };
window.__ready = true;
TH.ready?.({ home: window.__home, site, live, app, need });
