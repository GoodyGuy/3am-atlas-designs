// The itinerary planner page. The planning itself is in itinerary-core.js; this file is the screen around it.
import { initPage, loadCity, saved, icon, esc } from './site.js';
import { CAT, googleMapsUrl } from './ui.js';
import { dressPage } from './decor.js';
import { showSent, hideSent, addToList } from './forms.js';
import { citySearch, plain } from './city-search.js';
import { buildMapStyle } from './mapstyle.js';
import { dress } from './mapskin.js';
import { PACES, KINDS, DAY_COLORS, MAX_NIGHTS, MAX_LEGS, buildPlan, orderDay, scheduleDay, swapStop, removeStop, addStop, replaceStop, holdDays, encodeTrip, splitTrip, decodePlan, dayRouteUrl, distKm, isDate, addDays, daysBetween, fmtDate, listOf, plural, euro, tripCost } from './trip-core.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const site = await initPage('plan');
dressPage('plan');
const live = site.cities.filter(c => c.status === 'live' && c.count > 0);

/* ---------- settings ---------- */
const STORE = 'mm.plan.v1';
const q = new URLSearchParams(location.search), here = id => live.some(c => c.id === id), colorOf = i => DAY_COLORS[i % DAY_COLORS.length];
let memo = {};
try { memo = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { /* nothing saved */ }
const opts = {
  kinds: Array.isArray(memo.kinds) && memo.kinds.length ? memo.kinds.filter(k => KINDS.includes(k)) : [...KINDS], seed: 0,
};
const paceOr = (...keys) => keys.find(k => PACES.some(p => p.key === k)) || 'balanced';
// The trip: one leg per city, in order. { id, from: 'yyyy-mm-dd', nights, stayId, pace, city, plan, no, own }.
// no: places taken out by hand, which must not come back. own: the visitor picks every place, nothing is filled in.
// The locked places are the same ones as "In my trip" on the map (saved, in site.js): shuffling leaves them on their day.
// You leave on from + nights.
let legs = [], focus = null, view = 0;                                          // view: the leg on the map, or 'all'
const leaves = l => addDays(l.from, l.nights), nightsOk = n => Number.isInteger(n) && n >= 1 && n <= MAX_NIGHTS;
const today = (() => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10); })();
const savedKeys = () => saved.all().map(s => `${s.c}/${s.p}`);
const remember = () => { try { localStorage.setItem(STORE, JSON.stringify({ legs: legs.map(({ id, from, nights, stayId, pace, no }) => ({ id, from, nights, stayId, pace, no })), link: encodeTrip(legs), seen: savedKeys(), kinds: opts.kinds })); } catch { /* private mode */ } };

// A link that is not this browser's own trip is left as it is; places added on the map only join your own.
const mine = !splitTrip(location.hash).length || location.hash.slice(1) === memo.link;
// Where to start: the link, else the trip from last time, else two nights a month from now.
function firstLegs() {
  const out = [], add = (id, from, nights, stayId = '', pace = '', link = '', no = []) => { if (here(id) && out.length < MAX_LEGS) out.push({ id, from: isDate(from) ? from : out.length ? leaves(out.at(-1)) : addDays(today, 30), nights: nightsOk(nights) ? nights : 2, stayId, pace: paceOr(pace), link, own: /&o=1/.test(link), no: Array.isArray(no) ? no : [] }); };
  const old = Array.isArray(memo.legs) ? memo.legs : memo.city ? [{ id: memo.city, nights: memo.days, stayId: memo.stayId }] : [], linked = splitTrip(location.hash);
  for (const [i, s] of (linked.length ? linked : splitTrip(memo.link || '')).entries()) { const p = new URLSearchParams(s); add(p.get('c'), p.get('a'), +p.get('n') || (p.get('d') || '').split('|').length, p.get('s') || '', p.get('p'), s, mine && old[i]?.id === p.get('c') ? old[i].no : []); }
  if (linked.length && out.length) return out;
  const want = q.get('city');
  if (!out.length) for (const l of old) if (l) add(l.id, l.from, l.nights, l.stayId, paceOr(l.pace, memo.pace));      // older visits kept one pace for the whole trip
  if (out.length && out[0].from < today) { const by = daysBetween(out[0].from, addDays(today, 30)); for (const l of out) l.from = addDays(l.from, by); }
  // "Plan my days" on a city: joins a trip of several cities, takes the place of a single one.
  if (here(want) && !out.some(l => l.id === want)) { if (out.length < 2 && !saved.forCity(out[0]?.id).length) out.length = 0; add(want); }
  if (!out.length) add((saved.all().find(s => here(s.c)) || { c: live[0].id }).c);
  return out;
}

$('#c-kinds').innerHTML = KINDS.map(k => `<label><input type="checkbox" name="kinds" value="${k}"${opts.kinds.includes(k) ? ' checked' : ''}><span>${icon(k, 14)}${CAT[k].label}</span></label>`).join('');

/* ---------- the list of cities ---------- */
const note = text => { $('#leg-msg').textContent = text; };
// The date box in use is left alone: writing to it, even its limits, breaks off a date half way through typing it.
const put = (el, o) => { if (el.type !== 'date' || el !== document.activeElement) Object.assign(el, o); };
function showLegs() {
  const list = $('#legs');
  if (list.children.length !== legs.length) { list.innerHTML = legs.map((l, i) => `<li class="leg" data-i="${i}" style="--c:${colorOf(i)}"><span class="no" aria-hidden="true">${i + 1}</span>
    <div class="where picker find"></div>
    <label class="from">Arrive<input class="field" type="date" name="from" required></label><label class="to">Leave<input class="field" type="date" name="to" required></label><span class="nights"></span>
    <label class="bed">Staying at<select class="field" name="stay"></select></label>
    <label class="pace">Pace<select class="field" name="pace">${PACES.map(p => `<option value="${p.key}">${p.label}, ${p.stops} a day</option>`).join('')}</select></label>
    <div class="chosen"><button type="button" class="choose">${icon('check', 15)}Choose places</button><button type="button" class="choose mix">${icon('shuffle', 15)}Shuffle</button><span></span></div>
    <button type="button" class="gone" title="Remove">${icon('x', 15)}</button></li>`).join('');
    [...list.children].forEach((li, i) => { li.showCity = citySearch(li.querySelector('.find'), live, { icon, esc }, c => choose(legs[i], c.id, () => { view = legs.length > 1 ? 'all' : 0; rebuild([i]); }), { id: `leg${i}`, label: 'City' }); }); }
  legs.forEach((l, i) => {
    const li = list.children[i], f = n => li.querySelector(`[name=${n}]`), stays = l.city.places.filter(p => p.cat === 'stay');
    li.showCity(l.city.name);
    put(f('from'), { value: l.from, ...(i ? { min: addDays(legs[i - 1].from, 1), max: addDays(legs[i - 1].from, MAX_NIGHTS) } : { max: '9999-12-31' }) });
    put(f('to'), { value: leaves(l), min: addDays(l.from, 1), max: addDays(l.from, MAX_NIGHTS) });
    li.querySelector('.nights').textContent = plural(l.nights, 'night');
    if (f('stay').dataset.city !== l.id) { f('stay').dataset.city = l.id; f('stay').innerHTML = stays.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('') + '<option value="none">My own place</option>'; }
    f('stay').value = l.stayId; f('pace').value = l.pace;
    const all = l.plan.days.flat(), own = all.filter(id => saved.has(l.id, id)).length;
    li.querySelector('.mix').hidden = l.own; li.querySelector('.mix').setAttribute('aria-label', 'Shuffle ' + l.city.name); li.querySelector('.choose').setAttribute('aria-label', 'Choose places in ' + l.city.name);
    li.querySelector('.chosen span').textContent = l.own ? (all.length ? `${plural(all.length, 'place')}, all picked by you` : 'Nothing picked yet') : `${plural(all.length, 'place')}${own ? `, ${own} locked` : ' suggested'}`;
    const x = li.querySelector('.gone'); x.hidden = legs.length < 2; x.setAttribute('aria-label', 'Remove ' + l.city.name);
  });
  $('#add-city').disabled = legs.length >= MAX_LEGS;
}
// Moving one leg moves everything after it by the same number of days, so the trip stays back to back.
const shift = (i, by) => { for (const l of legs.slice(i)) l.from = addDays(l.from, by); };
function setDates(i, name, value) {
  if (!isDate(value) || Math.abs(daysBetween(today, value)) > 1500) return;      // half typed: wait for the rest
  if (name === 'from' && i) return setDates(i - 1, 'to', value);                 // the day you reach a city is the day you leave the one before
  const l = legs[i];
  if (name === 'from') { note(''); shift(0, daysBetween(l.from, value)); return changed(); }
  const n = daysBetween(l.from, value);
  if (!nightsOk(n)) return note(n < 1 ? `Leave ${l.city.name} at least one day after you arrive.` : `That is more than ${MAX_NIGHTS} nights in ${l.city.name}. Pick an earlier day.`);
  note(''); shift(i + 1, n - l.nights); l.nights = n; rebuild([i]);
}

/* ---------- map ---------- */
let map = null, markers = [];
function ensureMap() {
  if (map) return;
  map = new maplibregl.Map({ container: 'pmap', style: buildMapStyle(), center: legs[0].city.center, zoom: 12, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, renderWorldCopies: false });
  dress(map); map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  map.on('load', () => {
    map.addSource('routes', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'route-case', type: 'line', source: 'routes', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': globalThis.THEME?.core || '#1B0F52', 'line-width': 7 } });
    map.addLayer({ id: 'route', type: 'line', source: 'routes', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 3.5, 'line-dasharray': [0.2, 1.8] } });
    drawMap();
  });
}
function drawMap() {
  $('#mapviews').hidden = legs.length < 2;
  $('#mapviews').innerHTML = legs.length < 2 ? '' : [['all', 'Whole trip'], ...legs.map((l, i) => [i, l.city.name])].map(([v, t]) => `<button type="button" data-view="${v}" aria-pressed="${v === view}">${esc(t)}</button>`).join('');
  if (!map || !map.getSource('routes')) return;
  for (const m of markers) m.remove(); markers = [];
  const feats = [], b = new maplibregl.LngLatBounds();
  const add = (p, html, cls, c) => { const el = document.createElement('div'); el.className = 'pnum ' + cls; el.style.setProperty('--c', c); el.innerHTML = html; el.title = p.name;
    markers.push(new maplibregl.Marker({ element: el }).setLngLat([p.lon, p.lat]).addTo(map)); b.extend([p.lon, p.lat]); return el; };
  const line = (pts, color) => { if (pts.length > 1) feats.push({ type: 'Feature', properties: { color }, geometry: { type: 'LineString', coordinates: pts } }); };
  if (view === 'all') {
    legs.forEach((l, i) => { const [lon, lat] = l.city.center; add({ name: l.city.name, lon, lat }, String(i + 1), 'stopover', colorOf(i)).addEventListener('click', () => show(i)); });
    line(legs.map(l => l.city.center), DAY_COLORS[1]);
  } else {
    const { city, plan } = legs[view], by = new Map(city.places.map(p => [p.id, p])), stay = plan.stayId ? by.get(plan.stayId) : null;
    if (stay) add(stay, icon('stay', 16), 'stay', '#fff');
    plan.days.forEach((ids, d) => {
      const c = colorOf(d), pts = ids.map(id => by.get(id));
      pts.forEach((p, i) => { add(p, String(i + 1), '', c).dataset.key = `${view}:${d}:${i}`; });
      line([stay, ...pts].filter(Boolean).map(p => [p.lon, p.lat]), c);
    });
    if (b.isEmpty()) b.extend(city.center);
  }
  map.getSource('routes').setData({ type: 'FeatureCollection', features: feats });
  map.fitBounds(b, { padding: legs.length > 1 ? { top: 84, bottom: 78, left: 48, right: 48 } : 56, maxZoom: view === 'all' ? 11 : 15, duration: 700 });
}
const show = v => { if (v !== view) { view = v; drawMap(); } };
function highlight(key) {
  focus = key;
  $$('.stop').forEach(el => el.classList.toggle('on', el.dataset.key === key));
  $$('.pnum').forEach(el => el.classList.toggle('on', el.dataset.key === key));
}

/* ---------- plan ---------- */
function costHTML() {
  const c = tripCost(legs), days = legs.reduce((s, l) => s + l.nights, 0), rates = legs.map(l => l.city.daily).filter(Boolean), lo = Math.min(...rates), hi = Math.max(...rates);
  const rows = c.rows.map(r => `<li><span><b>${esc(r.city.name)}</b><small>${r.stay ? `${esc(r.stay.name)}, ${plural(r.nights, 'night')}${r.beds ? ` at about ${euro(r.stay.night)}` : ''}` : `Your own place, ${plural(r.nights, 'night')}`}${r.beds && r.off ? `<br>${r.code ? `Mady’s code ${esc(r.code)}` : 'Mady’s link'} takes ${r.off}% off` : r.code ? `<br>Use Mady’s code ${esc(r.code)} when you book. Its saving is not counted here.` : ''}</small></span>
    <span>${!r.beds ? 'Not counted' : r.off ? `<s>${euro(r.beds)}</s> ${euro(r.withMady)}` : euro(r.beds)}</span></li>`).join('');
  return `<h3>Estimated price for one person</h3><ul>${rows}${c.spend ? `<li><span><b>Food, getting around and sights</b><small>${plural(days, 'day')} at about ${lo === hi ? euro(lo) : `${euro(lo)} to ${euro(hi)}`} a day</small></span><span>${euro(c.spend)}</span></li>` : ''}</ul>
    <div class="sums"><div><span>Estimated total</span><strong>${euro(c.total)}</strong></div>${c.saved ? `<div class="best"><span>If you book through Mady</span><strong>${euro(c.withMady)}</strong><span>You save ${euro(c.saved)}</span></div>` : ''}</div>
    <p class="fine">${c.saved ? '' : `Mady has no set discount at ${legs.length > 1 ? 'these places' : 'this place'} yet. `}A rough guide in euros, for a bed in a dorm. Summer and weekends often cost more, so check the price before you book. Travel between cities and city taxes are not included.</p>`;
}
// The drop-downs of a city: every place, by kind. One that is in the plan already says on which day.
function menuOf(l) {
  const other = otherStay(l), row = p => { const d = dayOf(l, p.id), where = d >= 0 ? `day ${dayNo(l, d)}` : other.has(p.id) ? 'your other stay' : ''; return `<option value="${p.id}"${where ? ' disabled' : ''}>${esc(p.name)}, ${esc(p.area)}${where ? ` (${where})` : ''}</option>`; };
  const group = (t, list) => (list.length ? `<optgroup label="${t}">${list.map(row).join('')}</optgroup>` : ''), all = l.city.places;
  return KINDS.map(k => group(CAT[k].label, all.filter(p => p.cat === k && !p.trip))).join('') + group('Day trips, a whole day', all.filter(p => p.cat !== 'stay' && p.trip));
}
const lockIcon = (on, size = 16) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${on ? 'M7 10V7.500a5 5 0 0 1 10 0V10h1.500A1.500 1.500 0 0 1 20 11.500v8a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19.500v-8A1.500 1.500 0 0 1 5.500 10zM9.200 10h5.600V7.500a2.800 2.800 0 0 0-5.600 0z' : 'M14.800 10V6.500a2.800 2.800 0 0 0-5.500-.8l-2.100-.6A5 5 0 0 1 17 6.500V10h1.500a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19.500v-8A1.500 1.500 0 0 1 5.500 10z'}"/></svg>`;
const START = '<option value="" selected disabled hidden>Choose a place</option>';
function legHTML(l, n) {
  const menu = menuOf(l), addTo = (d, t) => `<label class="addto"><span aria-hidden="true">${icon('plus', 14)}${t}</span><select data-at="${n}:${d}" aria-label="Add a place to day ${dayNo(l, d)}">${START}${menu}</select></label>`;
  const { city, plan } = l, stay = plan.stayId ? city.places.find(p => p.id === plan.stayId) : null, before = legs[n - 1], first = daysBetween(legs[0].from, l.from);
  let html = '';
  if (before) {
    const [a, b] = [before.city.center, city.center], far = Math.round(distKm({ lon: a[0], lat: a[1] }, { lon: b[0], lat: b[1] }));
    if (far) html += `<p class="hop">${fmtDate(l.from)}: travel from ${esc(before.city.name)} to ${esc(city.name)}, about ${far} km in a straight line.</p>`;
  }
  if (legs.length > 1) html += `<header class="leghead" style="--c:${colorOf(n)}"><span class="no" aria-hidden="true">${n + 1}</span><div><h3>${esc(city.name)}</h3><p>${fmtDate(l.from)} to ${fmtDate(leaves(l))}, ${plural(l.nights, 'night')}</p></div></header>`;
  if (stay) {
    const a = stay.affiliate, deal = a && (a.url || a.code);
    html += `<div class="staybox panel"><span class="dot">${icon('stay', 20)}</span><div><b>${esc(stay.name)}</b><small>${esc(stay.area)}. Each day starts from here.${a && a.code ? ` Mady’s code: <b class="code">${esc(a.code)}</b>` : ''}</small></div>
      ${deal && a.url ? `<a class="btn" href="${esc(a.url)}" target="_blank" rel="sponsored noopener">Book with Mady’s link</a>` : stay.website ? `<a class="btn quiet" href="${esc(stay.website)}" target="_blank" rel="noopener">Visit website</a>` : ''}</div>`;
  }
  plan.days.forEach((ids, d) => {
    const s = scheduleDay(city, ids, plan.stayId), route = dayRouteUrl(city, ids, plan.stayId);
    html += `<section class="day panel" style="--c:${colorOf(d)}"><header><h3><i></i>Day ${first + d + 1}: ${esc(s.area)}</h3><span class="sum">${fmtDate(addDays(l.from, d))}. ${plural(s.stops.length, 'stop')}, about ${s.walkKm.toFixed(1)} km on foot${s.rideLegs ? `, ${plural(s.rideLegs, 'short ride')}` : ''}</span>
      ${route ? `<a class="route" href="${esc(route)}" target="_blank" rel="noopener">Open route in Google Maps</a>` : ''}</header><ol class="stops">` +
      s.stops.map((x, i) => {
        const p = x.place, lock = saved.has(l.id, p.id), deal = p.affiliate && (p.affiliate.url || p.affiliate.code);
        return `${x.leg ? `<li class="legline" aria-hidden="true">${esc(x.leg.text)}${x.fromStay && stay ? ` from ${esc(stay.name)}` : ''}</li>` : ''}
          <li class="stop" data-key="${n}:${d}:${i}"><span class="num">${i + 1}</span><span class="when">${esc(x.time)}</span>
          <div class="what"><button type="button" class="go">${esc(p.name)}</button><small><span class="kind" style="--k:${CAT[p.cat].color}">${icon(p.cat, 12)}${CAT[p.cat].label}</span>${esc(p.area)}${p.price ? ', ' + esc(p.price) : ''}${deal ? '<span class="deal">Mady’s link</span>' : ''}
            <a href="index.html#/${city.id}/${p.id}">Details</a><a href="${esc(googleMapsUrl(p))}" target="_blank" rel="noopener">Google Maps</a></small></div>
          <div class="tools"><label class="change"><span aria-hidden="true">Change${icon('chev', 15)}</span><select aria-label="Change ${esc(p.name)}">${START}<option value="+">Suggest another for me</option>${menu}</select></label><button type="button" class="lock" aria-pressed="${lock}" aria-label="Lock ${esc(p.name)}" title="${lock ? 'Locked: shuffling leaves it alone' : 'Lock it, so shuffling leaves it alone'}">${lockIcon(lock)}<span>${lock ? 'Locked' : 'Lock'}</span></button><button type="button" class="drop" aria-label="Remove ${esc(p.name)}" title="Remove">${icon('x', 15)}</button></div></li>`;
      }).join('') + `</ol>${addTo(d, 'Add a place to this day')}</section>`;
  });
  const left = l.nights - plan.days.length, when = first + plan.days.length + 1;
  if (left > 0) html += `<p class="free">${left > 1 ? `Days ${when} to ${when + left - 1} are` : `Day ${when} is`} free in ${esc(city.name)}. Nothing is planned, so you can rest, go back to a favourite or take a day trip. ${addTo(plan.days.length, 'Add a place')}</p>`;
  return html;
}
function render() {
  const total = legs.flatMap(l => l.plan.days.flat()).length, pool = [...new Set(legs.map(l => l.city))].flatMap(c => c.places).filter(p => p.cat !== 'stay' && !p.trip).length;
  const names = listOf([...new Set(legs.map(l => l.city.name))]), days = daysBetween(legs[0].from, leaves(legs.at(-1)));
  $('#plan-title').textContent = `${plural(days, 'day')} in ${names}`;
  const chosen = legs.flatMap(l => l.plan.days.flat().filter(id => saved.has(l.id, id))).length;
  const notes = [`${fmtDate(legs[0].from)} to ${fmtDate(leaves(legs.at(-1)))}.`, `${total} stops from Mady’s map.`];
  if (chosen) notes.push(`${chosen} locked.`);
  $('#plan-note').textContent = notes.join(' ');
  $('#cost').innerHTML = costHTML();
  $('#plan').innerHTML = legs.map(legHTML).join('');
  $('#send').hidden = !total; $('#shuffle').disabled = legs.every(l => l.own); showKept();
  history.replaceState(null, '', `${location.pathname}#${encodeTrip(legs)}`);
  drawMap();
}
// After any change: the boxes, the plan and the map follow, and the trip is kept for next time.
function changed() { if (view !== 'all' && view >= legs.length) view = 0; showLegs(); remember(); render(); if (chooser.open) showChooser(); }
// Plans the days of some legs again (every leg we fill in if none are named). The others keep the stops you swapped or removed.
// A leg with only your own picks keeps them on their days; they are spread again only for another pace or too few days.
function rebuild(which = legs.flatMap((l, i) => (l.own ? [] : [i])), spread = false) {
  const own = new Map();
  which = which.filter(i => {
    const l = legs[i], p = l.plan; if (!l.own || !p) return true;
    if (spread || p.days.length > l.nights) { own.set(i, p.days.flat()); return true; }
    const stayId = l.stayId === 'none' ? null : l.stayId; l.plan = { ...p, stayId, days: p.days.map(d => orderDay(l.city, d, stayId)) }; return false;
  });
  const was = new Map(which.map(i => [i, legs[i].plan]));
  for (const i of which) legs[i].plan = null;
  for (const i of which) {
    const l = legs[i], used = new Set(legs.filter(o => o.id === l.id && o.plan).flatMap(o => o.plan.days.flat()));     // a second visit gets new stops
    const fresh = { ...l.city, places: l.city.places.filter(p => p.cat === 'stay' || !used.has(p.id) && !l.no.includes(p.id)) };
    l.plan = buildPlan(fresh, { days: l.nights, pace: l.pace, kinds: opts.kinds, savedIds: own.get(i) || saved.forCity(l.id), only: l.own, stayId: l.stayId, seed: opts.seed });
    if (was.get(i) && !l.own) l.plan = holdDays(l.city, was.get(i), l.plan, saved.forCity(l.id));
  }
  changed();
}
// Puts a city on a leg and picks its first bed unless one was chosen.
async function load(l, id) {
  const city = await loadCity(id), stays = city.places.filter(p => p.cat === 'stay');
  l.id = id; l.city = city;
  if (l.stayId !== 'none' && !stays.some(p => p.id === l.stayId)) l.stayId = (stays.find(p => saved.has(id, p.id)) || stays[0] || { id: 'none' }).id;
  return l;
}
let turn = 0;                                                                   // a slow city must not land on top of a later choice
async function choose(l, id, done) {
  const mine = ++turn; note('');
  try { await loadCity(id); } catch { note('That city could not be loaded. Check your connection and try again.'); return showLegs(); }
  if (mine !== turn) return showLegs();
  l.no = []; l.own = false; await load(l, id); done();
}

/* ---------- locked places ---------- */
const keep = (l, id, on) => { if (saved.has(l.id, id) !== on) saved.toggle(l.id, id); l.no = l.no.filter(x => x !== id); if (!on) l.no.push(id); };
const nameIn = (l, id) => l.city.places.find(p => p.id === id).name, dayOf = (l, id) => l.plan.days.findIndex(d => d.includes(id));
const dayNo = (l, d) => daysBetween(legs[0].from, l.from) + d + 1;
// Puts a place in a leg. Says where it went and what made room for it; without room it says that and changes nothing.
function put1(l, id, day) {
  const was = l.plan.days.flat(), next = addStop(l.city, l.plan, id, { day, nights: l.nights, pace: l.pace, keep: new Set(l.own ? was : saved.forCity(l.id)) });
  if (!next) return `No room for ${nameIn(l, id)}. Take a place out or stay another night.`;
  l.plan = next; keep(l, id, true);
  const now = next.days.flat(), out = was.filter(x => !now.includes(x)).map(x => nameIn(l, x));
  return `${nameIn(l, id)} is on day ${dayNo(l, dayOf(l, id))}${out.length ? `, in place of ${listOf(out)}` : ''}.`;
}
function takeOut(l, id) { const d = dayOf(l, id); if (d >= 0) l.plan = removeStop(l.city, l.plan, d, l.plan.days[d].indexOf(id)); keep(l, id, false); return `${nameIn(l, id)} is out of the plan.`; }

// The window with every place of a city: a tick puts it in the plan, no tick takes it out.
const chooser = document.body.appendChild(Object.assign(document.createElement('dialog'), { className: 'chooser panel' }));
chooser.setAttribute('aria-labelledby', 'ch-title');
let who = null, only = 'all';                                                   // the leg it is open for, and the kind it shows
function openChooser(l) {
  who = l; only = 'all'; const list = l.city.places.filter(p => p.cat !== 'stay');
  const kinds = [['all', 'All'], ...KINDS.map(k => [k, CAT[k].label]), ...(list.some(p => p.trip) ? [['trip', 'Day trips']] : [])];
  chooser.innerHTML = `<header><h2 id="ch-title">Choose places in ${esc(l.city.name)}</h2><button type="button" class="shut" aria-label="Close">${icon('x', 18)}</button></header>
    <p class="how">Ticked places are in your plan. One you tick yourself is locked, so shuffling leaves it alone.</p>
    <label class="find-box">${icon('search', 18)}<input type="text" aria-label="Search places" placeholder="Search places" autocomplete="off" spellcheck="false"></label>
    <div class="seg" role="group" aria-label="Kind of place">${kinds.map(([k, t]) => `<label><input type="radio" name="only" value="${k}"${k === 'all' ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>
    <ul>${list.map(p => `<li data-id="${p.id}" data-find="${esc(plain(`${p.name} ${p.area}`))}" data-kind="${p.cat}${p.trip ? ' trip' : ''}"><label><input type="checkbox" name="place" value="${p.id}"><span class="t"><b>${esc(p.name)}</b><small><span class="kind" style="--k:${CAT[p.cat].color}">${icon(p.cat, 12)}${CAT[p.cat].label}</span>${esc([p.area, p.price, p.trip && 'takes a whole day'].filter(Boolean).join(', '))}</small></span><span class="on"></span></label></li>`).join('')}</ul>
    <p class="none" hidden>No place fits that.</p>
    <footer><p role="status"></p><button type="button" class="btn quiet" data-do="clear">Clear all</button><button type="button" class="btn quiet" data-do="fill">Fill the rest for me</button><button type="button" class="btn" data-do="done">Done</button></footer>`;
  showChooser(); chooser.showModal(); document.documentElement.classList.add('choosing');
}
const otherStay = l => new Set(legs.filter(o => o !== l && o.id === l.id && o.plan).flatMap(o => o.plan.days.flat()));
function showChooser() {
  const l = who, other = otherStay(l), typed = plain(chooser.querySelector('.find-box input').value.trim());
  let seen = 0;
  for (const li of chooser.querySelectorAll('li')) {
    const id = li.dataset.id, d = dayOf(l, id), box = li.querySelector('input');
    box.checked = d >= 0; box.disabled = other.has(id);
    li.querySelector('.on').innerHTML = other.has(id) ? 'In your other stay' : d < 0 ? '' : `${saved.has(l.id, id) ? lockIcon(true, 14) : ''}Day ${dayNo(l, d)}`;
    li.hidden = !li.dataset.find.includes(typed) || only !== 'all' && !li.dataset.kind.split(' ').includes(only); seen += !li.hidden;
  }
  chooser.querySelector('.none').hidden = !!seen; chooser.querySelector('[data-do=clear]').disabled = !l.plan.days.length;
}
const tell = t => { chooser.querySelector('[role=status]').textContent = t; };
chooser.addEventListener('close', () => document.documentElement.classList.remove('choosing'));
chooser.addEventListener('input', e => { if (e.target.matches('.find-box input')) showChooser(); });
chooser.addEventListener('change', e => {
  const t = e.target; if (t.name === 'only') { only = t.value; return showChooser(); }
  if (t.name !== 'place') return;
  view = legs.indexOf(who); const said = t.checked ? put1(who, t.value) : takeOut(who, t.value);
  changed(); tell(said);
});
chooser.addEventListener('click', e => {
  if (e.target === chooser || e.target.closest('.shut, [data-do=done]')) return chooser.close();
  const b = e.target.closest('[data-do]'), l = who; if (!b) return;
  view = legs.indexOf(l);
  if (b.dataset.do === 'clear') { for (const id of l.plan.days.flat()) if (saved.has(l.id, id)) saved.toggle(l.id, id); l.own = true; l.no = []; l.plan = { ...l.plan, days: [], spare: l.city.places.filter(p => p.cat !== 'stay' && !p.trip).map(p => p.id) }; changed(); return tell('All clear. Tick the places you want.'); }
  l.own = false; l.no = []; rebuild([view]); tell('Locked places stay. The rest of the days are filled in.');
});

/* ---------- plans kept in this browser ---------- */
// Save keeps the plan as it is now, locks and all, so you can shuffle on and come back to it.
const KEPT = 'mm.plans.v1', kept = () => { try { return JSON.parse(localStorage.getItem(KEPT)) || []; } catch { return []; } };
const same = (a, b) => a.memo.link === b.memo.link && a.pins.map(s => s.p).sort().join() === b.pins.map(s => s.p).sort().join();
function snapshot() {
  const ids = new Set(legs.map(l => l.id)), at = new Date();
  const no = Math.max(0, ...kept().map(k => k.no || 0)) + 1;
  return { no, name: `Plan ${no}: ${listOf([...new Set(legs.map(l => l.city.name))])}`, about: `${fmtDate(legs[0].from)}, ${plural(legs.flatMap(l => l.plan.days.flat()).length, 'stop')}, saved at ${at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`, memo: JSON.parse(localStorage.getItem(STORE)), pins: saved.all().filter(s => ids.has(s.c)) };
}
const putKept = list => { try { localStorage.setItem(KEPT, JSON.stringify(list.slice(0, 12))); } catch { note('This browser does not let the site save plans.'); } showKept(); };      // shortcut: the 12 newest, more needs accounts
function showKept() {
  const list = kept(), b = $('#keep'); let now = null; try { now = snapshot(); } catch { /* private mode */ }
  const on = !!now && list.some(k => same(k, now)); b.disabled = !now || on; b.textContent = on ? 'Saved' : 'Save this plan';
  $('#kept').hidden = !list.length;
  $('#kept ul').innerHTML = list.map((k, i) => `<li><button type="button" class="open" data-i="${i}"${now && same(k, now) ? ' aria-current="true"' : ''}><b>${esc(k.name)}</b><small>${k.last ? 'What you had before. ' : ''}${esc(k.about)}</small></button><button type="button" class="bin" data-i="${i}" aria-label="Delete the saved plan ${esc(k.name)}, ${esc(k.about)}" title="Delete">${icon('x', 14)}</button></li>`).join('');
}
$('#keep').addEventListener('click', () => { putKept([snapshot(), ...kept()]); });
$('#kept').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const list = kept(), k = list[+b.dataset.i]; if (!k) return showKept();
  if (b.matches('.bin')) return putKept(list.filter(x => x !== k));
  const now = snapshot(); if (same(k, now)) return;
  if (!list.some(x => same(x, now))) putKept([...list.filter(x => !x.last), { ...now, last: true }]);      // what you had is not lost
  const ids = new Set(k.memo.legs.map(l => l.id)), pins = [...saved.all().filter(s => !ids.has(s.c)), ...k.pins];
  localStorage.setItem('mm.saved.v1', JSON.stringify(pins)); localStorage.setItem(STORE, JSON.stringify({ ...k.memo, seen: savedKeys() }));
  history.replaceState(null, '', '#' + k.memo.link); location.reload();
});

// Brings in what was added or taken out on the map since the planner last looked. A city that is not on the trip yet joins at the end.
async function sync(before) {
  const was = new Set(before), now = savedKeys(), cut = k => k.split('/'); let any = false;
  for (const k of was) if (!now.includes(k)) { const [c, p] = cut(k), l = legs.find(l => l.id === c && dayOf(l, p) >= 0); if (l) { takeOut(l, p); any = true; } }
  for (const k of now) if (!was.has(k)) {
    const [c, p] = cut(k); let l = legs.find(l => l.id === c); if (!here(c)) continue;
    if (!l) {
      if (legs.length >= MAX_LEGS) continue;
      l = await load({ from: leaves(legs.at(-1)), nights: 2, stayId: '', pace: 'balanced', no: [] }, c).catch(() => null); if (!l) continue;
      l.from = leaves(legs.at(-1)); legs.push(l); view = 'all'; rebuild([legs.length - 1]); any = true; continue;
    }
    const place = l.city.places.find(x => x.id === p); if (!place) continue;
    if (place.cat === 'stay') { l.stayId = p; l.plan = { ...l.plan, stayId: p }; any = true; } else if (dayOf(l, p) < 0) { const said = put1(l, p); if (said.startsWith('No room')) note(said); any = true; }
  }
  if (any) changed(); else remember();
}
// Back from the map with the browser's Back button, or the map is open in another tab.
let looked = [];
addEventListener('pageshow', e => { if (e.persisted && mine) sync(looked); });
addEventListener('pagehide', () => { looked = savedKeys(); });
addEventListener('storage', e => { if (e.key === 'mm.saved.v1' && mine) { const k = s => (JSON.parse(s || '[]') || []).map(s => `${s.c}/${s.p}`); sync(k(e.oldValue)); } });

/* ---------- events ---------- */
$('#controls').addEventListener('change', e => {
  const t = e.target, li = t.closest('.leg'), i = li ? +li.dataset.i : -1;
  if (t.closest('.find')) return;                                              // the city box reports for itself
  if (t.name === 'from' || t.name === 'to') return setDates(i, t.name, t.value);
  if (t.name === 'stay') { legs[i].stayId = t.value; view = i; return rebuild([i]); }
  if (t.name === 'pace') { legs[i].pace = t.value; view = i; return rebuild([i], true); }
  if (t.name === 'kinds' && !$$('input[name=kinds]:checked').length) t.checked = true;        // a plan needs at least one kind
  if (t.name === 'kinds') opts.kinds = $$('input[name=kinds]:checked').map(i => i.value);
  rebuild();
});
$('#controls').addEventListener('focusout', e => { if (e.target.type === 'date') showLegs(); });      // a date that was not taken goes back to the real one
$('#controls').addEventListener('submit', e => e.preventDefault());
$('#add-city').addEventListener('click', () => {
  const last = legs.at(-1), [lon, lat] = last.city.center, rest = live.filter(c => !legs.some(l => l.id === c.id)), near = (rest.length ? rest : live.filter(c => c.id !== last.id)).sort((a, b) => distKm(a, { lon, lat }) - distKm(b, { lon, lat }))[0] || live[0];
  const l = { id: near.id, from: leaves(last), nights: 2, stayId: '', pace: 'balanced', no: [] };
  choose(l, near.id, () => { l.from = leaves(legs.at(-1)); legs.push(l); view = 'all'; rebuild([legs.length - 1]); $('#legs').lastElementChild.querySelector('.find input').focus(); });
});
$('#legs').addEventListener('click', e => {
  const c = e.target.closest('.choose'), at = c && +c.closest('.leg').dataset.i;
  if (c && c.matches('.mix')) { view = at; return shuffle([at]); }
  if (c) return openChooser(legs[at]);
  const b = e.target.closest('.gone'); if (!b) return;
  const i = +b.closest('.leg').dataset.i, [l] = legs.splice(i, 1);
  turn++; if (i < legs.length) shift(i, daysBetween(legs[i].from, l.from));      // the cities after it move up to fill the space
  view = legs.length > 1 ? 'all' : 0; note(`${l.city.name} is off the trip.`); changed(); $('#add-city').focus();
});
$('#mapviews').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.view === 'all' ? 'all' : +b.dataset.view); });
const shuffle = which => { opts.seed = (opts.seed + 1) % 1000; rebuild(which); };
$('#shuffle').addEventListener('click', () => shuffle());
// The drop-downs in the days: change a stop, or add one.
$('#plan').addEventListener('change', e => {
  const t = e.target, li = t.closest('.stop'); if (!t.value) return; note('');
  if (t.dataset.at) { const [n, d] = t.dataset.at.split(':').map(Number), said = put1(legs[n], t.value, d); view = n; changed(); if (said.startsWith('No room')) note(said); return $(`#plan [data-at="${n}:${d}"]`)?.focus({ preventScroll: true }); }
  const [n, d, i] = li.dataset.key.split(':').map(Number), l = legs[n], old = l.plan.days[d][i];
  const next = t.value === '+' ? swapStop(l.city, l.plan, d, i) : replaceStop(l.city, l.plan, d, i, t.value);
  if (!next) { t.value = ''; return note(`There is no other place like ${nameIn(l, old)} left in ${l.city.name}. Choose one from the list.`); }
  l.plan = next; if (saved.has(l.id, old)) saved.toggle(l.id, old); if (t.value !== '+') keep(l, t.value, true);
  view = n; changed(); $(`#plan [data-key="${li.dataset.key}"] select`)?.focus({ preventScroll: true });
});
// Arrow keys open the list instead of picking the first place unseen.
$('#plan').addEventListener('keydown', e => { if (e.target.matches('select') && e.key.startsWith('Arrow') && e.target.showPicker) { e.preventDefault(); e.target.showPicker(); } });
$('#plan').addEventListener('click', e => {
  const li = e.target.closest('.stop'); if (!li) return;
  const [n, d, i] = li.dataset.key.split(':').map(Number), l = legs[n];
  if (e.target.closest('.lock')) { const id = l.plan.days[d][i]; saved.toggle(l.id, id); changed(); return $(`#plan [data-key="${li.dataset.key}"] .lock`)?.focus({ preventScroll: true }); }
  if (e.target.closest('.drop')) { takeOut(l, l.plan.days[d][i]); view = n; changed(); return; }
  if (e.target.closest('.go')) { const p = l.city.places.find(x => x.id === l.plan.days[d][i]), moved = view !== n; show(n); highlight(li.dataset.key); if (map) map.easeTo({ center: [p.lon, p.lat], zoom: moved ? 14.5 : Math.max(map.getZoom(), 14.5), duration: 700 }); }
});
$('#plan').addEventListener('pointerover', e => { const li = e.target.closest('.stop'); if (li && li.dataset.key !== focus) highlight(li.dataset.key); });

/* ---------- email ---------- */
const form = $('#send'), status = $('#send-status'), listed = $('#list-status');
// The button stays grey until the box is ticked: agreeing to hear from Mady is what the email is given for.
const agree = form.elements.optIn, sendBtn = $('#send-btn');
const syncSend = () => { sendBtn.disabled = !agree.checked; $('#send-hint').hidden = agree.checked; };
agree.addEventListener('change', syncSend); syncSend();
// This is a design preview without the real site's email service, so sending stops here with a clear message.
const previewSend = async () => ({ json: async () => ({ ok: false, error: 'This is a design preview, so no email was sent. On the real site this button emails you the plan.' }) });
const say = (kind, text) => { status.className = 'status ' + kind; status.textContent = text; listed.textContent = ''; };
for (const a of document.querySelectorAll('a[href="#send"]')) a.addEventListener('click', () => hideSent(form));      // after a plan is sent, "Email it to me" brings the form back
form.addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(form), name = String(f.get('name') || '').trim(), email = String(f.get('email') || '').trim();
  if (!name) { say('err', 'Add your name so the email can say hello.'); form.elements.name.focus(); return; }
  if (!form.elements.email.checkValidity() || !email) { say('err', 'That email address does not look right. Check it and try again.'); form.elements.email.focus(); return; }
  if (!agree.checked) { say('err', 'Tick the box first, then the plan can be sent.'); agree.focus(); return; }
  const btn = sendBtn; btn.disabled = true; btn.textContent = 'Sending';
  try {
    const r = await previewSend('/api/send-itinerary', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, trip: legs.map(l => ({ city: l.id, from: l.from, nights: l.nights, pace: l.pace, stayId: l.plan.stayId, days: l.plan.days })), optIn: f.get('optIn') === 'on', website: f.get('website') || '' }) });
    const out = await r.json().catch(() => ({ ok: false, error: 'The email could not be sent just now. Please try again in a minute.' }));
    let box = listed;
    if (out.ok && out.mode === 'outbox') say('info', `Test mode: email sending is not connected yet, so the message for ${email} was saved in the outbox folder.`);
    else if (out.ok) { say('', ''); box = showSent(form, email); }
    else say('err', out.error || 'The email could not be sent just now. Please try again in a minute.');
    if (out.list) await addToList(box, email, name);
  } catch { say('err', 'The email could not be sent. Check your connection and try again.'); }
  btn.textContent = 'Email me this plan'; syncSend();
});

// A city that will not load is left out; the rest of the trip still opens.
const start = (await Promise.all(firstLegs().map(l => load(l, l.id).catch(() => null)))).filter(Boolean);
legs = start.length ? start : [await load({ from: addDays(today, 30), nights: 2, stayId: '', pace: 'balanced', no: [] }, live[0].id)];
view = legs.length > 1 ? 'all' : 0;
for (const l of legs) { l.plan = l.link ? decodePlan(l.link, l.city) : null; if (!l.plan && l.own) l.plan = { cityId: l.id, stayId: l.stayId === 'none' ? null : l.stayId, days: [], spare: [], wantedDays: l.nights }; if (l.plan) { l.plan.spare = l.plan.spare.filter(id => !l.no.includes(id)); l.stayId = l.plan.stayId || 'none'; l.nights = Math.max(l.nights, l.plan.days.length); } }
legs.forEach((l, i) => { if (i) l.from = leaves(legs[i - 1]); });                // a changed link cannot leave gaps or overlaps
const before = Array.isArray(memo.seen) ? memo.seen : [];                      // read before rebuild() writes the new list
rebuild(legs.flatMap((l, i) => (l.plan ? [] : [i])));
if (mine) await sync(before);
ensureMap();
window.__plan = { get legs() { return legs; }, get plan() { return legs[0].plan; }, get map() { return map; } };
window.__ready = true;
