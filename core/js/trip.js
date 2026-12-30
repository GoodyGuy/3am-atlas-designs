// The itinerary planner page. The planning itself is in itinerary-core.js; this file is the screen around it.
import { initPage, loadCity, saved, icon, esc } from './site.js';
import { CAT, googleMapsUrl } from './ui.js';
import { dressPage } from './decor.js';
import { citySearch } from './city-search.js';
import { buildMapStyle } from './mapstyle.js';
import { dress } from './mapskin.js';
import { PACES, KINDS, DAY_COLORS, MAX_NIGHTS, MAX_LEGS, buildPlan, scheduleDay, swapStop, removeStop, encodeTrip, splitTrip, decodePlan, dayRouteUrl, distKm, isDate, addDays, daysBetween, fmtDate, listOf, plural, euro, tripCost } from './trip-core.js';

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
// The trip: one leg per city, in order. { id, from: 'yyyy-mm-dd', nights, stayId, pace, city, plan }. You leave on from + nights.
let legs = [], focus = null, view = 0;                                          // view: the leg on the map, or 'all'
const leaves = l => addDays(l.from, l.nights), nightsOk = n => Number.isInteger(n) && n >= 1 && n <= MAX_NIGHTS;
const today = (() => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10); })();
const remember = () => { try { localStorage.setItem(STORE, JSON.stringify({ legs: legs.map(({ id, from, nights, stayId, pace }) => ({ id, from, nights, stayId, pace })), kinds: opts.kinds })); } catch { /* private mode */ } };

// Where to start: the link, else the trip from last time, else two nights a month from now.
function firstLegs() {
  const out = [], add = (id, from, nights, stayId = '', pace = '', link = '') => { if (here(id) && out.length < MAX_LEGS) out.push({ id, from: isDate(from) ? from : out.length ? leaves(out.at(-1)) : addDays(today, 30), nights: nightsOk(nights) ? nights : 2, stayId, pace: paceOr(pace), link }); };
  for (const s of splitTrip(location.hash)) { const p = new URLSearchParams(s); add(p.get('c'), p.get('a'), +p.get('n') || (p.get('d') || '').split('|').length, p.get('s') || '', p.get('p'), s); }
  if (out.length) return out;
  const want = q.get('city'), old = Array.isArray(memo.legs) ? memo.legs : memo.city ? [{ id: memo.city, nights: memo.days, stayId: memo.stayId }] : [];
  for (const l of old) if (l) add(l.id, l.from, l.nights, l.stayId, paceOr(l.pace, memo.pace));      // older visits kept one pace for the whole trip
  if (out.length && out[0].from < today) { const by = daysBetween(out[0].from, addDays(today, 30)); for (const l of out) l.from = addDays(l.from, by); }
  // "Plan my days" on a city: joins a trip of several cities, takes the place of a single one.
  if (here(want) && !out.some(l => l.id === want)) { if (out.length < 2) out.length = 0; add(want); }
  if (!out.length) add(live[0].id);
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
function legHTML(l, n) {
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
        const p = x.place, deal = p.affiliate && (p.affiliate.url || p.affiliate.code);
        return `${x.leg ? `<li class="legline" aria-hidden="true">${esc(x.leg.text)}${x.fromStay && stay ? ` from ${esc(stay.name)}` : ''}</li>` : ''}
          <li class="stop" data-key="${n}:${d}:${i}"><span class="num">${i + 1}</span><span class="when">${esc(x.time)}</span>
          <div class="what"><button type="button" class="go">${esc(p.name)}</button><small><span class="kind" style="--k:${CAT[p.cat].color}">${icon(p.cat, 12)}${CAT[p.cat].label}</span>${esc(p.area)}${p.price ? ', ' + esc(p.price) : ''}${deal ? '<span class="deal">Mady’s link</span>' : ''}
            <a href="index.html#/${city.id}/${p.id}">Details</a><a href="${esc(googleMapsUrl(p))}" target="_blank" rel="noopener">Google Maps</a></small></div>
          <div class="tools"><button type="button" class="swap" aria-label="Swap ${esc(p.name)} for another ${CAT[p.cat].label.toLowerCase()} pin" title="Swap for another">${icon('shuffle', 16)}</button><button type="button" class="drop" aria-label="Remove ${esc(p.name)}" title="Remove">${icon('x', 15)}</button></div></li>`;
      }).join('') + `</ol></section>`;
  });
  const left = l.nights - plan.days.length, when = first + plan.days.length + 1;
  if (left > 0) html += `<p class="free">${left > 1 ? `Days ${when} to ${when + left - 1} are` : `Day ${when} is`} free in ${esc(city.name)}. Nothing is planned, so you can rest, go back to a favourite or take a day trip.</p>`;
  return html;
}
function render() {
  const total = legs.flatMap(l => l.plan.days.flat()).length, pool = [...new Set(legs.map(l => l.city))].flatMap(c => c.places).filter(p => p.cat !== 'stay' && !p.trip).length;
  const names = listOf([...new Set(legs.map(l => l.city.name))]), days = daysBetween(legs[0].from, leaves(legs.at(-1)));
  $('#plan-title').textContent = `${plural(days, 'day')} in ${names}`;
  const mine = legs.flatMap(l => saved.forCity(l.id).filter(id => l.plan.days.flat().includes(id))).length;
  const notes = [`${fmtDate(legs[0].from)} to ${fmtDate(leaves(legs.at(-1)))}.`, `${total} stops from Mady’s map.`];
  if (mine) notes.push(`${mine} from your saved pins.`);
  $('#plan-note').textContent = notes.join(' ');
  $('#cost').innerHTML = costHTML();
  $('#plan').innerHTML = legs.map(legHTML).join('');
  $('#send').hidden = !total;
  history.replaceState(null, '', `${location.pathname}#${encodeTrip(legs)}`);
  drawMap();
}
// After any change: the boxes, the plan and the map follow, and the trip is kept for next time.
function changed() { if (view !== 'all' && view >= legs.length) view = 0; showLegs(); remember(); render(); }
// Plans the days of some legs again (all of them if none are named). The others keep the stops you swapped or removed.
function rebuild(which = legs.map((_, i) => i)) {
  for (const i of which) legs[i].plan = null;
  for (const i of which) {
    const l = legs[i], used = new Set(legs.filter(o => o.id === l.id && o.plan).flatMap(o => o.plan.days.flat()));     // a second visit gets new stops
    const fresh = used.size ? { ...l.city, places: l.city.places.filter(p => p.cat === 'stay' || !used.has(p.id)) } : l.city;
    l.plan = buildPlan(fresh, { days: l.nights, pace: l.pace, kinds: opts.kinds, savedIds: saved.forCity(l.id), stayId: l.stayId, seed: opts.seed });
  }
  changed();
}
// Puts a city on a leg and picks its first bed unless one was chosen.
async function load(l, id) {
  const city = await loadCity(id), stays = city.places.filter(p => p.cat === 'stay');
  l.id = id; l.city = city;
  if (l.stayId !== 'none' && !stays.some(p => p.id === l.stayId)) l.stayId = stays[0] ? stays[0].id : 'none';
  return l;
}
let turn = 0;                                                                   // a slow city must not land on top of a later choice
async function choose(l, id, done) {
  const mine = ++turn; note('');
  try { await loadCity(id); } catch { note('That city could not be loaded. Check your connection and try again.'); return showLegs(); }
  if (mine !== turn) return showLegs();
  await load(l, id); done();
}

/* ---------- events ---------- */
$('#controls').addEventListener('change', e => {
  const t = e.target, li = t.closest('.leg'), i = li ? +li.dataset.i : -1;
  if (t.closest('.find')) return;                                              // the city box reports for itself
  if (t.name === 'from' || t.name === 'to') return setDates(i, t.name, t.value);
  if (t.name === 'stay') { legs[i].stayId = t.value; view = i; return rebuild([i]); }
  if (t.name === 'pace') { legs[i].pace = t.value; view = i; return rebuild([i]); }
  if (t.name === 'kinds' && !$$('input[name=kinds]:checked').length) t.checked = true;        // a plan needs at least one kind
  if (t.name === 'kinds') opts.kinds = $$('input[name=kinds]:checked').map(i => i.value);
  rebuild();
});
$('#controls').addEventListener('focusout', e => { if (e.target.type === 'date') showLegs(); });      // a date that was not taken goes back to the real one
$('#controls').addEventListener('submit', e => e.preventDefault());
$('#add-city').addEventListener('click', () => {
  const last = legs.at(-1), [lon, lat] = last.city.center, rest = live.filter(c => !legs.some(l => l.id === c.id)), near = (rest.length ? rest : live.filter(c => c.id !== last.id)).sort((a, b) => distKm(a, { lon, lat }) - distKm(b, { lon, lat }))[0] || live[0];
  const l = { id: near.id, from: leaves(last), nights: 2, stayId: '', pace: 'balanced' };
  choose(l, near.id, () => { l.from = leaves(legs.at(-1)); legs.push(l); view = 'all'; rebuild([legs.length - 1]); $('#legs').lastElementChild.querySelector('.find input').focus(); });
});
$('#legs').addEventListener('click', e => {
  const b = e.target.closest('.gone'); if (!b) return;
  const i = +b.closest('.leg').dataset.i, [l] = legs.splice(i, 1);
  turn++; if (i < legs.length) shift(i, daysBetween(legs[i].from, l.from));      // the cities after it move up to fill the space
  view = legs.length > 1 ? 'all' : 0; note(`${l.city.name} is off the trip.`); changed(); $('#add-city').focus();
});
$('#mapviews').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.view === 'all' ? 'all' : +b.dataset.view); });
$('#shuffle').addEventListener('click', () => { opts.seed = (opts.seed + 1) % 1000; rebuild(); });
$('#plan').addEventListener('click', e => {
  const li = e.target.closest('.stop'); if (!li) return;
  const [n, d, i] = li.dataset.key.split(':').map(Number), l = legs[n];
  if (e.target.closest('.swap')) { const next = swapStop(l.city, l.plan, d, i); if (next) { l.plan = next; view = n; render(); } else { const b = e.target.closest('.swap'); b.disabled = true; b.title = 'No other pins of this kind yet'; } return; }
  if (e.target.closest('.drop')) { l.plan = removeStop(l.city, l.plan, d, i); view = n; render(); return; }
  if (e.target.closest('.go')) { const p = l.city.places.find(x => x.id === l.plan.days[d][i]), moved = view !== n; show(n); highlight(li.dataset.key); if (map) map.easeTo({ center: [p.lon, p.lat], zoom: moved ? 14.5 : Math.max(map.getZoom(), 14.5), duration: 700 }); }
});
$('#plan').addEventListener('pointerover', e => { const li = e.target.closest('.stop'); if (li && li.dataset.key !== focus) highlight(li.dataset.key); });

/* ---------- email ---------- */
const form = $('#send'), status = $('#send-status');
// The button stays grey until the box is ticked: agreeing to hear from Mady is what the email is given for.
const agree = form.elements.optIn, sendBtn = $('#send-btn');
const syncSend = () => { sendBtn.disabled = !agree.checked; $('#send-hint').hidden = agree.checked; };
agree.addEventListener('change', syncSend); syncSend();
// This is a design preview without the real site's email service, so sending stops here with a clear message.
const previewSend = async () => ({ json: async () => ({ ok: false, error: 'This is a design preview, so no email was sent. On the real site this button emails you the plan.' }) });
const say = (kind, text) => { status.className = 'status ' + kind; status.textContent = text; };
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
    if (out.ok) say('ok', out.mode === 'outbox' ? `Test mode: email sending is not connected yet, so the message for ${email} was saved in the outbox folder.` : `Sent to ${email}. If it is not there in a minute, check your spam folder.`);
    else say('err', out.error || 'The email could not be sent just now. Please try again in a minute.');
  } catch { say('err', 'The email could not be sent. Check your connection and try again.'); }
  btn.textContent = 'Email me this plan'; syncSend();
});

// A city that will not load is left out; the rest of the trip still opens.
const start = (await Promise.all(firstLegs().map(l => load(l, l.id).catch(() => null)))).filter(Boolean);
legs = start.length ? start : [await load({ from: addDays(today, 30), nights: 2, stayId: '', pace: 'balanced' }, live[0].id)];
view = legs.length > 1 ? 'all' : 0;
for (const l of legs) { l.plan = l.link ? decodePlan(l.link, l.city) : null; if (l.plan) { l.stayId = l.plan.stayId || 'none'; l.nights = Math.max(l.nights, l.plan.days.length); } }
legs.forEach((l, i) => { if (i) l.from = leaves(legs[i - 1]); });                // a changed link cannot leave gaps or overlaps
rebuild(legs.flatMap((l, i) => (l.plan ? [] : [i])));
ensureMap();
window.__plan = { get legs() { return legs; }, get plan() { return legs[0].plan; }, get map() { return map; } };
window.__ready = true;
