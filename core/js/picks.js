// The small "pick of the month" card above the globe: a hostel, an eSIM, whatever Mady is promoting this month.
// It is filled in, and switched on or off, in the content editor (content/picks.json). With more than one pick it turns
// slowly from one to the next. Closing it hides it until the browser tab is closed.
import { icon, esc } from './ui.js';

const KEY = 'mm.picks.closed', TURN_MS = 8000;

export function initPicks(items, { app, hero, isCity, name, fly, copy, resized }) {
  const none = { place() {} };
  let closed = false;
  try { closed = sessionStorage.getItem(KEY) === '1'; } catch { /* private mode: it just shows again */ }
  if (closed || !items || !items.length) return none;

  const el = document.createElement('aside');
  el.className = 'pick'; el.setAttribute('aria-label', 'Mady’s picks');
  let at = 0, held = false, timer = 0;
  const draw = () => {
    const p = items[at], town = p.city && isCity(p.city) ? p.city : '';
    el.innerHTML = `<div class="pick-in"><div class="pick-txt">${p.label ? `<small>${esc(p.label)}</small>` : ''}<b>${esc(p.title)}</b>${p.text ? `<span>${esc(p.text)}</span>` : ''}</div>
      <div class="pick-act">${p.code ? `<button class="pick-code" type="button" data-pick-code="${esc(p.code)}" aria-label="Copy code ${esc(p.code)}">${esc(p.code)}${icon('copy', 13)}</button>` : ''}
        ${town ? `<button class="pick-city" type="button" data-pick-city="${town}" aria-label="See ${esc(name(town))} on the map">${icon('pin', 14)}${esc(name(town))}</button>` : ''}
        ${p.url ? `<a class="pick-go" href="${esc(p.url)}" target="_blank" rel="sponsored noopener">${esc(p.button)}</a>` : ''}</div></div>
      <button class="pick-x" type="button" aria-label="Close">${icon('x', 12)}</button>
      ${items.length > 1 ? `<div class="pick-dots">${items.map((x, i) => `<button type="button" data-pick="${i}" aria-label="Pick ${i + 1}: ${esc(x.title)}"${i === at ? ' aria-current="true"' : ''}></button>`).join('')}</div>` : ''}`;
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const turn = () => { clearInterval(timer); if (items.length > 1 && !still) timer = setInterval(() => { if (!held && !document.hidden && app.classList.contains('state-world')) { at = (at + 1) % items.length; draw(); } }, TURN_MS); };
  el.addEventListener('pointerenter', () => { held = true; }); el.addEventListener('pointerleave', () => { held = false; });
  el.addEventListener('focusin', () => { held = true; }); el.addEventListener('focusout', () => { held = false; });
  el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    e.stopPropagation();
    if (b.classList.contains('pick-x')) { clearInterval(timer); el.dataset.gone = '1'; el.remove(); try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ } resized(); return; }
    if (b.dataset.pick) { at = +b.dataset.pick; draw(); turn(); return; }
    if (b.dataset.pickCity) return fly(b.dataset.pickCity);
    if (b.dataset.pickCode) { await copy(b.dataset.pickCode); b.classList.add('done'); b.textContent = 'Copied'; setTimeout(() => { if (b.isConnected) draw(); }, 1600); }
  });
  draw(); turn();
  // Wide screens: it floats above the globe. Phones and tablets: it sits under the city picker, right above the globe.
  return { place(small) { const home = small ? hero : app; if (el.parentElement !== home && !el.dataset.gone) home.append(el); } };
}
