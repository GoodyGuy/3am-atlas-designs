// Shared by the demos: a drawn globe, pins that keep their names apart, dragging, and turning to a city.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KIND = { stay: 'Stay', eat: 'Eat', do: 'Do', drink: 'Drink' };
// What a city's card says, the same in every design; each page styles it its own way.
const cityCard = (c, n = 3) => `<h3>${c.name}</h3><p class="bl">${esc(c.blurb)}</p><ul>${(N[c.id] || []).slice(0, n).map(([a, k, w]) => `<li data-k="${k}"><b>${esc(a)}</b> <span>${esc(w)}</span></li>`).join('')}</ul><p class="go2"><a href="#" class="om">Open the map, ${c.n} places</a> <a href="#" class="plan">Plan my days</a></p><button type="button" class="x" aria-label="Close">×</button>`;
// Names on a globe. at(lon, lat) gives {x, y, z}; whatever would overlap or fall behind is hidden.
function pins({ box, cities, at, make, onPick, avoid = () => [], edge = 6, minZ = .18, dot = 10, both = true }) {
  const list = cities.slice().sort((a, b) => b.n - a.n).map(c => { const a = document.createElement('a'); a.href = '#'; a.dataset.id = c.id; a.innerHTML = make ? make(c) : esc(c.name); a.addEventListener('click', e => { e.preventDefault(); onPick && onPick(c); }); box.append(a); return { c, a, w: 0, h: 0 }; });
  const measure = () => list.forEach(t => { t.w = t.a.offsetWidth; t.h = t.a.offsetHeight; }); measure();
  let first = null;
  function update() {
    const used = [], W = box.clientWidth, H = box.clientHeight, o = box.getBoundingClientRect(), no = avoid().filter(Boolean).map(e => { const r = e.getBoundingClientRect(); return [r.left - o.left - 6, r.top - o.top - 6, r.right - o.left + 6, r.bottom - o.top + 6]; });
    const run = first ? [list.find(t => t.c.id === first), ...list.filter(t => t.c.id !== first)] : list;
    for (const t of run) {
      const p = at(t.c.lon, t.c.lat); let put = null;
      if (p && p.z > minZ) for (const left of both ? [false, true] : [false]) { const x = left ? p.x - t.w - dot : p.x + dot, b = [Math.min(x, p.x - 6), p.y - t.h / 2, Math.max(x + t.w, p.x + 6), p.y + t.h / 2]; if (b[0] < edge || b[2] > W - edge || b[1] < edge || b[3] > H - edge) continue; if ([...no, ...used].some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) continue; put = [b, x, left]; break; }
      if (put) { used.push(put[0]); t.a.style.transform = `translate(${put[1].toFixed(1)}px,${(p.y - t.h / 2).toFixed(1)}px)`; t.a.classList.toggle('l', put[2]); }
      t.on = !!put; t.p = p; t.a.style.opacity = put ? 1 : 0; t.a.style.pointerEvents = put ? '' : 'none'; t.a.tabIndex = put ? 0 : -1;
    }
    return list;
  }
  return { update, measure, list, first: id => { first = id; list.forEach(t => t.a.classList.toggle('on', t.c.id === id)); } };
}
// Turning: drag (a finger on the globe never moves the page), a slow spin while idle, and an eased turn to a city.
function turner({ grip, s, spin = 4, latMin = -30, latMax = 68, change, tilt = 0 }) {
  let g = null, to = null, idle = 0, held = false; const wrap = d => ((d + 540) % 360) - 180;
  grip.style.touchAction = 'none'; grip.addEventListener('pointerdown', e => { g = [e.clientX, e.clientY, s.lon, s.lat]; to = null; grip.setPointerCapture(e.pointerId); });
  grip.addEventListener('pointermove', e => { if (!g) return; const k = 57 / s.R; s.lon = g[2] - (e.clientX - g[0]) * k; s.lat = Math.max(latMin, Math.min(latMax, g[3] + (e.clientY - g[1]) * k)); idle = -2500; });
  for (const k of ['pointerup', 'pointercancel']) grip.addEventListener(k, () => { g = null; });
  return { go(lon, lat, ms = 1100) { to = { a: s.lon, b: s.lat, dx: wrap(lon - s.lon), dy: lat - s.lat, t: 0, ms: CALM ? 1 : ms }; }, hold(v) { held = v; }, get dragging() { return !!g; },
    step(dt) { if (to) { to.t = Math.min(1, to.t + dt / to.ms); const q = to.t, e = q < .5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 3 / 2; s.lon = to.a + to.dx * e; s.lat = to.b + to.dy * e; if (q === 1) to = null; } else if (!g && !held && !CALM) { idle += dt; if (idle > 0) s.lon += (typeof spin === 'function' ? spin() : spin) * dt / 1000; } s.lon = wrap(s.lon); } };
}
// A drawn globe on a canvas. paint(ctx, path, s) does the look; path takes `land.rest`, `land.mine` or any GeoJSON.
function drawnGlobe(canvas, s, paint, scale = 0) {
  const x = canvas.getContext('2d'), pr = G3.geoOrthographic().clipAngle(90).precision(.6), path = G3.geoPath(pr, x);
  function draw() { const W = canvas.clientWidth, H = canvas.clientHeight, k = scale || Math.min(devicePixelRatio || 1, 2), w = Math.round(W * k), h = Math.round(H * k); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(k, 0, 0, k, 0, 0); pr.translate([s.cx, s.cy]).scale(s.R).rotate([-s.lon, -s.lat]); paint(x, d => { x.beginPath(); path(d); }, s); }
  const R = Math.PI / 180; function at(lon, lat) { const a = (lon - s.lon) * R, b = lat * R, c = s.lat * R, X = Math.cos(b) * Math.sin(a), y = Math.sin(b), z = Math.cos(b) * Math.cos(a); return { x: s.cx + X * s.R, y: s.cy - (y * Math.cos(c) - z * Math.sin(c)) * s.R, z: y * Math.sin(c) + z * Math.cos(c) }; }
  return { draw, at, ctx: x };
}
// One loop for a page's globe; it rests while the globe is off screen.
function loop(el, f) { let last = 0, vis = true; new IntersectionObserver(e => { vis = e[0].isIntersecting; }).observe(el); requestAnimationFrame(function t(n) { const dt = Math.min(60, n - last); last = n; if (vis) f(dt, n); requestAnimationFrame(t); }); }
