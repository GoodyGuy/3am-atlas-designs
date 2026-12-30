// Destinations page: one card per live city with a small real map of its pins.
import { initPage, loadCity, icon, esc } from './site.js';
import { citySearch } from './city-search.js';
import { CATS, CAT } from './ui.js';
import { dressPage } from './decor.js';
import { buildMapStyle } from './mapstyle.js';
import { dress } from './mapskin.js';

const site = await initPage('destinations');
dressPage('destinations');
const live = site.cities.filter(c => c.status === 'live' && c.count > 0);
const cities = await Promise.all(live.map(c => loadCity(c.id)));

document.getElementById('cities').innerHTML = cities.map((c, i) => {
  const n = k => c.places.filter(p => p.cat === k).length;
  return `<article class="city panel" id="city-${c.id}"><div class="mini" id="mini-${c.id}" role="img" aria-label="Map of ${esc(c.name)} with ${c.places.length} pins"></div>
    <h3>${esc(c.name)}</h3><div class="meta"><span class="chip">${esc(c.country)}</span>${live[i].note ? `<span class="chip">${esc(live[i].note)}</span>` : ''}</div>
    <p>${esc(c.blurb)}</p>
    <div class="kinds">${CATS.filter(k => n(k.key)).map(k => `<span style="--c:${k.color}"><i></i>${n(k.key)} ${k.label.toLowerCase()}</span>`).join('')}</div>
    <div class="acts"><a class="btn" href="index.html#/${c.id}">Open the map</a><a class="btn quiet" href="plan.html?city=${c.id}">Plan my days</a></div></article>`;
}).join('') + `<article class="city panel soon"><h3>More cities are on the way</h3><p>Mady is pinning the rest of her 30+ countries city by city.</p></article>`;

citySearch(document.getElementById('find'), live, { icon, esc }, c => {
  const card = document.getElementById(`city-${c.id}`), far = Math.abs(card.getBoundingClientRect().top) > innerHeight * 2.5;
  card.scrollIntoView({ block: innerWidth < 760 ? 'start' : 'center', behavior: far || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  card.querySelector('.acts a').focus({ preventScroll: true });
  for (const el of document.querySelectorAll('.city.found')) el.classList.remove('found');
  void card.offsetWidth; card.classList.add('found');          // a yellow outline that fades, so the eye finds it
});

// Browsers only keep about 16 live maps at once, so each small map is made when its card comes near the screen and
// put away again when it leaves.
const byId = new Map(cities.map(c => [`mini-${c.id}`, c])), maps = new Map();
function openMini(el) {
  if (maps.has(el)) return;
  const c = byId.get(el.id);
  const map = dress(new maplibregl.Map({ container: el, style: buildMapStyle(), bounds: c.pinBounds, fitBoundsOptions: { padding: 28, maxZoom: 13 }, interactive: false, attributionControl: false }));
  for (const p of c.places) {
    if (p.trip) continue;
    const dot = document.createElement('div');
    dot.style.cssText = `width:12px;height:12px;border-radius:99px;background:${CAT[p.cat].color};box-shadow:0 0 0 2.5px ${globalThis.THEME?.core || '#1B0F52'}`;
    new maplibregl.Marker({ element: dot }).setLngLat([p.lon, p.lat]).addTo(map);
  }
  maps.set(el, map);
}
const near = new IntersectionObserver(es => { for (const e of es) { if (e.isIntersecting) openMini(e.target); else if (maps.has(e.target)) { maps.get(e.target).remove(); maps.delete(e.target); } } }, { rootMargin: '200px' });
for (const el of document.querySelectorAll('.mini')) near.observe(el);
await new Promise(r => setTimeout(r, 300));
await Promise.race([Promise.all([...maps.values()].map(m => new Promise(r => m.once('idle', r)))), new Promise(r => setTimeout(r, 8000))]);
window.__ready = true;
