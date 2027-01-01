// The one-city planner of the designs (the main site has one for several cities; option 9 uses that, see trip() in mksite.py).
// The itinerary planner page. The planning itself is in itinerary-core.js; this file is the screen around it.
import { initPage, loadCity, saved, icon, esc } from './site.js';
import { CAT, googleMapsUrl } from './ui.js';
import { dressPage } from './decor.js';
import { showSent, hideSent, addToList } from './forms.js';
import { buildMapStyle } from './mapstyle.js';
import { dress } from './mapskin.js';
import { PACES, KINDS, DAY_COLORS, MAX_DAYS, buildPlan, scheduleDay, swapStop, removeStop, encodePlan, decodePlan, dayRouteUrl } from './itinerary-core.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const site = await initPage('plan');
dressPage('plan');
const live = site.cities.filter(c => c.status === 'live' && c.count > 0);

/* ---------- settings ---------- */
const STORE = 'mm.plan.v1';
const q = new URLSearchParams(location.search), hashCity = new URLSearchParams(location.hash.slice(1)).get('c');
let memo = {};
try { memo = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { /* nothing saved */ }
const opts = {
  city: [hashCity, q.get('city'), memo.city, live[0].id].find(id => live.some(c => c.id === id)),
  days: Math.min(MAX_DAYS, Math.max(1, memo.days | 0 || 2)), pace: PACES.some(p => p.key === memo.pace) ? memo.pace : 'balanced',
  kinds: Array.isArray(memo.kinds) && memo.kinds.length ? memo.kinds.filter(k => KINDS.includes(k)) : [...KINDS], stayId: memo.stayId || '', seed: 0,
};
let city = null, plan = null, focus = null;
const remember = () => { try { localStorage.setItem(STORE, JSON.stringify({ city: opts.city, days: opts.days, pace: opts.pace, kinds: opts.kinds, stayId: opts.stayId })); } catch { /* private mode */ } };

$('#c-city').innerHTML = live.map(c => `<option value="${c.id}"${c.id === opts.city ? ' selected' : ''}>${esc(c.name)}, ${esc(c.country)}</option>`).join('');
$('#c-pace').innerHTML = PACES.map(p => `<label title="${p.note}"><input type="radio" name="pace" value="${p.key}"${p.key === opts.pace ? ' checked' : ''}><span>${p.label}</span></label>`).join('');
$('#c-kinds').innerHTML = KINDS.map(k => `<label><input type="checkbox" name="kinds" value="${k}"${opts.kinds.includes(k) ? ' checked' : ''}><span>${icon(k, 14)}${CAT[k].label}</span></label>`).join('');
$('#d-less').innerHTML = icon('minus', 16); $('#d-more').innerHTML = icon('plus', 16);
const showDays = () => { $('#d-out').textContent = `${opts.days} day${opts.days > 1 ? 's' : ''}`; $('#d-less').disabled = opts.days <= 1; $('#d-more').disabled = opts.days >= MAX_DAYS; };

/* ---------- map ---------- */
let map = null, markers = [];
function ensureMap() {
  if (map) return;
  map = new maplibregl.Map({ container: 'pmap', style: buildMapStyle(), center: city.center, zoom: 12, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, renderWorldCopies: false });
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
  if (!map || !map.getSource('routes')) return;
  for (const m of markers) m.remove(); markers = [];
  const by = new Map(city.places.map(p => [p.id, p])), stay = plan.stayId ? by.get(plan.stayId) : null, feats = [], b = new maplibregl.LngLatBounds();
  const add = (p, html, cls, c) => { const el = document.createElement('div'); el.className = 'pnum ' + cls; el.style.setProperty('--c', c); el.innerHTML = html; el.title = p.name;
    markers.push(new maplibregl.Marker({ element: el }).setLngLat([p.lon, p.lat]).addTo(map)); b.extend([p.lon, p.lat]); return el; };
  if (stay) add(stay, icon('stay', 16), 'stay', '#fff');
  plan.days.forEach((ids, d) => {
    const c = DAY_COLORS[d % DAY_COLORS.length], pts = ids.map(id => by.get(id));
    pts.forEach((p, i) => { add(p, String(i + 1), '', c).dataset.key = `${d}:${i}`; });
    const line = [stay, ...pts].filter(Boolean).map(p => [p.lon, p.lat]);
    if (line.length > 1) feats.push({ type: 'Feature', properties: { color: c }, geometry: { type: 'LineString', coordinates: line } });
  });
  map.getSource('routes').setData({ type: 'FeatureCollection', features: feats });
  if (!b.isEmpty()) map.fitBounds(b, { padding: 56, maxZoom: 15, duration: 700 });
}
function highlight(key) {
  focus = key;
  $$('.stop').forEach(el => el.classList.toggle('on', el.dataset.key === key));
  $$('.pnum').forEach(el => el.classList.toggle('on', el.dataset.key === key));
}

/* ---------- plan ---------- */
function render() {
  const total = plan.days.flat().length, pool = city.places.filter(p => p.cat !== 'stay' && !p.trip).length;
  $('#plan-title').textContent = plan.days.length ? `${plan.days.length} day${plan.days.length > 1 ? 's' : ''} in ${city.name}` : `Nothing to plan in ${city.name} yet`;
  const mine = saved.forCity(city.id).filter(id => plan.days.flat().includes(id)).length;
  const notes = [`${total} stops from Mady’s map.`];
  if (mine) notes.push(`${mine} from your saved pins.`);
  if (plan.days.length < opts.days && plan.days.length) notes.push(`${city.name} has enough pins for ${plan.days.length} full day${plan.days.length > 1 ? 's' : ''} so far. More are on the way.`);
  $('#plan-note').textContent = notes.join(' ');
  const stay = plan.stayId ? city.places.find(p => p.id === plan.stayId) : null;
  let html = '';
  if (stay) {
    const deal = stay.affiliate && stay.affiliate.url;
    html += `<div class="staybox panel"><span class="dot">${icon('stay', 20)}</span><div><b>${esc(stay.name)}</b><small>${esc(stay.area)}. Each day starts from here.</small></div>
      ${deal ? `<a class="btn" href="${esc(stay.affiliate.url)}" target="_blank" rel="sponsored noopener">Book with Mady’s link</a>` : stay.website ? `<a class="btn quiet" href="${esc(stay.website)}" target="_blank" rel="noopener">Visit website</a>` : ''}</div>`;
  }
  plan.days.forEach((ids, d) => {
    const s = scheduleDay(city, ids, plan.stayId), c = DAY_COLORS[d % DAY_COLORS.length], route = dayRouteUrl(city, ids, plan.stayId);
    html += `<section class="day panel" style="--c:${c}"><header><h3><i></i>Day ${d + 1}: ${esc(s.area)}</h3><span class="sum">${s.stops.length} stops, about ${s.walkKm.toFixed(1)} km on foot${s.rideLegs ? `, ${s.rideLegs} short ride${s.rideLegs > 1 ? 's' : ''}` : ''}</span>
      ${route ? `<a class="route" href="${esc(route)}" target="_blank" rel="noopener">Open route in Google Maps</a>` : ''}</header><ol class="stops">` +
      s.stops.map((x, i) => {
        const p = x.place, deal = p.affiliate && (p.affiliate.url || p.affiliate.code);
        return `${x.leg ? `<li class="legline" aria-hidden="true">${esc(x.leg.text)}${x.fromStay && stay ? ` from ${esc(stay.name)}` : ''}</li>` : ''}
          <li class="stop" data-key="${d}:${i}"><span class="num">${i + 1}</span><span class="when">${esc(x.time)}</span>
          <div class="what"><button type="button" class="go">${esc(p.name)}</button><small><span class="kind" style="--k:${CAT[p.cat].color}">${icon(p.cat, 12)}${CAT[p.cat].label}</span>${esc(p.area)}${p.price ? ', ' + esc(p.price) : ''}${deal ? '<span class="deal">Mady’s link</span>' : ''}
            <a href="index.html#/${city.id}/${p.id}">Details</a><a href="${esc(googleMapsUrl(p))}" target="_blank" rel="noopener">Google Maps</a></small></div>
          <div class="tools"><button type="button" class="swap" aria-label="Swap ${esc(p.name)} for another ${CAT[p.cat].label.toLowerCase()} pin" title="Swap for another">${icon('shuffle', 16)}</button><button type="button" class="drop" aria-label="Remove ${esc(p.name)}" title="Remove">${icon('x', 15)}</button></div></li>`;
      }).join('') + `</ol></section>`;
  });
  if (!plan.days.length) html += `<div class="empty panel">Tick at least one of Do, Eat or Drink to build a plan.</div>`;
  $('#plan').innerHTML = html;
  $('#send').hidden = !plan.days.length;
  history.replaceState(null, '', `${location.pathname}#${encodePlan(plan)}`);
  drawMap();
}
function rebuild() {
  plan = buildPlan(city, { days: opts.days, pace: opts.pace, kinds: opts.kinds, savedIds: saved.forCity(city.id), stayId: opts.stayId, seed: opts.seed });
  remember(); render();
}
async function setCity(id, fromLink) {
  opts.city = id; city = await loadCity(id);
  const stays = city.places.filter(p => p.cat === 'stay');
  $('#c-stay').innerHTML = stays.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('') + `<option value="none">My own place</option>`;
  if (opts.stayId !== 'none' && !stays.some(p => p.id === opts.stayId)) opts.stayId = stays[0] ? stays[0].id : 'none';
  $('#c-stay').value = opts.stayId;
  if (map) map.jumpTo({ center: city.center, zoom: 12 });
  const linked = fromLink && decodePlan(location.hash, city);
  if (linked) { plan = linked; opts.stayId = plan.stayId || 'none'; $('#c-stay').value = opts.stayId; render(); } else rebuild();
  ensureMap();
}

/* ---------- events ---------- */
$('#controls').addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'city') return setCity(t.value);
  if (t.name === 'pace') opts.pace = t.value;
  if (t.name === 'kinds' && !$$('input[name=kinds]:checked').length) t.checked = true;        // a plan needs at least one kind
  if (t.name === 'kinds') opts.kinds = $$('input[name=kinds]:checked').map(i => i.value);
  if (t.id === 'c-stay') opts.stayId = t.value;
  rebuild();
});
$('#controls').addEventListener('submit', e => e.preventDefault());
$('#d-less').addEventListener('click', () => { opts.days--; showDays(); rebuild(); });
$('#d-more').addEventListener('click', () => { opts.days++; showDays(); rebuild(); });
$('#shuffle').addEventListener('click', () => { opts.seed = (opts.seed + 1) % 1000; rebuild(); });
$('#plan').addEventListener('click', e => {
  const li = e.target.closest('.stop'); if (!li) return;
  const [d, i] = li.dataset.key.split(':').map(Number);
  if (e.target.closest('.swap')) { const next = swapStop(city, plan, d, i); if (next) { plan = next; render(); } else { const b = e.target.closest('.swap'); b.disabled = true; b.title = 'No other pins of this kind yet'; } return; }
  if (e.target.closest('.drop')) { plan = removeStop(city, plan, d, i); render(); return; }
  if (e.target.closest('.go')) { const p = city.places.find(x => x.id === plan.days[d][i]); highlight(li.dataset.key); if (map) map.easeTo({ center: [p.lon, p.lat], zoom: Math.max(map.getZoom(), 14.5), duration: 700 }); }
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
      body: JSON.stringify({ name, email, city: city.id, stayId: plan.stayId, days: plan.days, optIn: f.get('optIn') === 'on', website: f.get('website') || '' }) });
    const out = await r.json().catch(() => ({ ok: false, error: 'The email could not be sent just now. Please try again in a minute.' }));
    let box = listed;
    if (out.ok && out.mode === 'outbox') say('info', `Test mode: email sending is not connected yet, so the message for ${email} was saved in the outbox folder.`);
    else if (out.ok) { say('', ''); box = showSent(form, email); }
    else say('err', out.error || 'The email could not be sent just now. Please try again in a minute.');
    if (out.list) await addToList(box, email, name);
  } catch { say('err', 'The email could not be sent. Check your connection and try again.'); }
  btn.textContent = 'Email me this plan'; syncSend();
});

showDays();
await setCity(opts.city, true);
window.__plan = { get plan() { return plan; }, get map() { return map; } };
window.__ready = true;
