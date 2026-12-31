// Pieces every page shares: content loading, header, footer, the paper-plane cursor, saved pins.
import { icon, cursorSVG, esc } from './ui.js';
import { normCity, normPicks, normDiscounts } from './content-core.js';

/* ---------- content ---------- */
let sitePromise;
// Extras the site can do without: if one of these files is missing or broken, the page still works.
const optional = name => fetch(`../core/content/${name}.json`, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
// site.json holds the words and settings; index.json is the list of cities, built from the files in content/cities/.
export function loadSite() {
  sitePromise ||= Promise.all([fetch('../core/content/site.json', { cache: 'no-cache' }).then(r => r.json()), fetch('../core/content/index.json', { cache: 'no-cache' }).then(r => r.json()), optional('picks'), optional('discounts')]).then(([site, idx, picks, discounts]) => {
    site.cities = idx.cities; site.picks = normPicks(picks); site.discounts = normDiscounts(discounts);
    // The site name in the browser tab follows the one set in the content editor.
    if (site.brand) document.title = document.title.replace('The 3AM Atlas', site.brand);
    return site;
  });
  return sitePromise;
}
const cityCache = {};
export function loadCity(id) {
  // Ids, coordinates, the box around the pins and the city's middle are all worked out in content-core.js.
  cityCache[id] ||= fetch(`../core/content/cities/${id}.json`, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('No content for ' + id); return r.json(); }).then(raw => normCity(id, raw)).catch(e => { delete cityCache[id]; throw e; });          // one bad moment on the line must not shut a city for the rest of the visit
  return cityCache[id];
}

/* ---------- saved pins (kept in this browser only) ---------- */
const KEY = 'mm.saved.v1';
export const saved = {
  all() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } },
  has(cityId, placeId) { return this.all().some(s => s.c === cityId && s.p === placeId); },
  toggle(cityId, placeId) {
    const list = this.all(), i = list.findIndex(s => s.c === cityId && s.p === placeId);
    if (i >= 0) list.splice(i, 1); else list.push({ c: cityId, p: placeId });
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private mode: saving just does not persist */ }
    return i < 0;
  },
  forCity(cityId) { return this.all().filter(s => s.c === cityId).map(s => s.p); },
};

/* ---------- header and footer ---------- */
const NAV = [['index.html', 'Map', 'map'], ['destinations.html', 'Destinations', 'destinations'], ['plan.html', 'Plan a trip', 'plan'], ['discounts.html', 'Discounts', 'discounts'], ['about.html', 'About Mady', 'about']];
export function headerHTML(active, brand) {
  return `<a class="brand" href="index.html"><span class="logo">${icon('pin', 24)}</span><span>${esc(brand)}</span></a>
    <button class="navbtn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="mainnav">${icon('menu', 22)}</button>
    <nav id="mainnav" aria-label="Main">${NAV.map(([href, label, key]) => `<a href="${href}"${key === active ? ' aria-current="page"' : ''}>${label}</a>`).join('')}<a class="cta" href="work-with-me.html"${active === 'work' ? ' aria-current="page"' : ''}>Work with me</a></nav>`;
}
// Where to find Mady: her email, phone and social accounts, from site.json. Anything left blank there is not shown.
// Accounts can be typed as a name, @name or the full address.
export function contacts(site) {
  const name = v => String(v || '').trim().replace(/^https?:\/\/[^/]+\//i, '').replace(/^@/, '').replace(/[/?#].*$/, ''), out = [];
  const ig = name(site.instagram), tt = name(site.tiktok), web = String(site.website || '').trim(), mail = String(site.contactEmail || '').trim(), phone = String(site.phone || '').trim();
  if (ig) out.push({ kind: 'instagram', ic: 'camera', label: 'Instagram', text: '@' + ig + ' on Instagram', href: `https://www.instagram.com/${encodeURIComponent(ig)}/` });
  if (tt) out.push({ kind: 'tiktok', ic: 'play', label: 'TikTok', text: '@' + tt + ' on TikTok', href: `https://www.tiktok.com/@${encodeURIComponent(tt)}` });
  if (/^https?:\/\/|^[\w-]+(\.[\w-]+)+/i.test(web)) out.push({ kind: 'website', ic: 'globe', label: 'Website', text: web.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''), href: /^https?:/i.test(web) ? web : 'https://' + web });
  if (mail) out.push({ kind: 'email', ic: 'mail', label: 'Email', text: mail, href: 'mailto:' + mail });
  if (/\d/.test(phone)) out.push({ kind: 'phone', ic: 'phone', label: 'Phone', text: phone, href: 'tel:' + phone.replace(/[^\d+]/g, '') });
  return out;
}
export const reachHTML = site => contacts(site).map(c => `<a href="${esc(c.href)}" data-reach="${c.kind}"${/^(mailto|tel):/.test(c.href) ? ` aria-label="${c.label}: ${esc(c.text)}"` : ' target="_blank" rel="noopener"'}><i>${icon(c.ic, 18)}</i><span>${esc(c.text)}</span></a>`).join('');
export function footerHTML(site) {
  const reach = reachHTML(site);
  return `<div class="foot-in">
    <div><a class="brand" href="index.html"><span class="logo">${icon('pin', 22)}</span><span>${esc(site.brand)}</span></a><p>${esc(site.footerLine)}</p></div>
    ${reach ? `<div class="reach"><b>Say hi to Mady</b>${reach}</div>` : '<span></span>'}
    <nav aria-label="Footer"><a href="destinations.html">Destinations</a><a href="plan.html">Plan a trip</a><a href="discounts.html">Discounts</a><a href="about.html">About Mady</a><a href="work-with-me.html">Work with me</a><a href="disclosure.html">How links work</a><a href="privacy.html">Privacy</a></nav>
    <p class="small">Maps: <a href="https://openfreemap.org" rel="noopener">OpenFreeMap</a>, <a href="https://www.openmaptiles.org/" rel="noopener">OpenMapTiles</a>, data <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a>.</p>
  </div>`;
}
// On phones and tablets the menu folds into a button. One listener serves every page.
const navBar = () => document.querySelector('header.site, header.top');
function setNav(on) {
  const bar = navBar(); if (!bar) return;
  bar.classList.toggle('nav-open', on);
  const b = bar.querySelector('.navbtn'); if (b) b.setAttribute('aria-expanded', String(on));
}
document.addEventListener('click', e => {
  const t = e.target instanceof Element ? e.target : null; if (!t) return;
  if (t.closest('.navbtn')) setNav(!navBar().classList.contains('nav-open'));
  else if (!t.closest('#mainnav')) setNav(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });

// Standard page set-up for the content pages (everything except the map itself).
export async function initPage(active) {
  const site = await loadSite();
  const h = document.querySelector('header.site'), f = document.querySelector('footer.site');
  if (h) h.innerHTML = headerHTML(active, site.brand);
  if (f) f.innerHTML = footerHTML(site);
  initCursor(document.body);
  return site;
}

/* ---------- paper-plane cursor ----------
   Desktop mice only. It turns to face the way it is moving and leaves a short dotted trail.
   Over text fields it steps aside so the normal text cursor shows. */
const CLICKABLE = 'a,button,[role="button"],.pin,.marker,label,select,summary';
const TEXTY = 'input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,[contenteditable=""],[contenteditable="true"]';
export function initCursor(root) {
  if (!globalThis.THEME?.cursor) return null;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('has-plane');
  const el = document.createElement('div'), trail = document.createElement('div');
  el.className = 'cursor hide'; el.innerHTML = `<span class="ci">${cursorSVG()}</span>`; el.style.transformOrigin = '3px 3px';
  trail.className = 'trail'; trail.innerHTML = '<i></i>'.repeat(calm ? 0 : 10);
  root.append(trail, el);
  const dots = [...trail.children], hist = [];
  const s = { x: -100, y: -100, px: -100, py: -100, ang: -135, seen: false };
  addEventListener('pointermove', e => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    s.x = e.clientX; s.y = e.clientY; s.seen = true;
    const t = e.target instanceof Element ? e.target : null;
    el.classList.toggle('over', !!(t && t.closest(CLICKABLE)));
    el.classList.toggle('hide', !!(t && t.closest(TEXTY)));
  }, { passive: true });
  addEventListener('pointerdown', () => el.classList.add('down'));
  addEventListener('pointerup', () => el.classList.remove('down'));
  document.addEventListener('pointerleave', () => { el.classList.add('hide'); });
  function tick(now) {
    if (s.seen) {
      const dx = s.x - s.px, dy = s.y - s.py;
      if (Math.hypot(dx, dy) > 0.6 && !calm) { let d = Math.atan2(dy, dx) * 180 / Math.PI - s.ang; d = ((d + 540) % 360) - 180; s.ang += d * 0.3; }
      s.px = s.x; s.py = s.y;
      el.style.transform = `translate(${(s.x - 3).toFixed(1)}px,${(s.y - 3).toFixed(1)}px) rotate(${(s.ang + 135).toFixed(1)}deg)`;
      if (dots.length) {
        if (!hist.length || Math.hypot(s.x - hist[0].x, s.y - hist[0].y) > 15) { hist.unshift({ x: s.x, y: s.y, t: now }); if (hist.length > 11) hist.length = 11; }
        dots.forEach((d, i) => {
          const h = hist[i + 1];
          if (!h) { d.style.opacity = 0; return; }
          const age = (now - h.t) / 1000;
          d.style.opacity = (Math.max(0, 1 - age) * (1 - i / 11)).toFixed(2);
          d.style.transform = `translate(${h.x.toFixed(1)}px,${h.y.toFixed(1)}px) scale(${(1 - i / 14).toFixed(2)})`;
        });
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  return el;
}

export { icon, esc };

// Netlify's free plan puts its own badge in the bottom right corner of the live site. While it is there the page moves
// its buttons out from under it (html.badge in the stylesheets). Switched off in Netlify (Project configuration,
// General, "Powered by Netlify badge"), or hidden by the visitor, everything goes back to its place by itself.
const badge = () => { const f = document.getElementById('nl-badge-frame'); document.documentElement.classList.toggle('badge', !!f && f.offsetHeight > 0); };
new MutationObserver(badge).observe(document.body, { childList: true });
badge();
