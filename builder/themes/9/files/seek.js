// A box to type in at the top of the two city lists of the map page, as on the main site.
// Enter takes the lit city, the arrows move it, and accents do not matter.
import { matchCities } from '../core/js/city-search.js';
import { icon } from '../core/js/ui.js';
import { loadSite } from '../core/js/site.js';
while (!document.querySelector('.picker .opt')) await new Promise(r => setTimeout(r, 50));      // the lists are made by home.js
const live = (await loadSite()).cities.filter(c => document.querySelector(`.picker .opt[data-id="${c.id}"]`));
for (const p of document.querySelectorAll('.picker')) {
  const menu = p.querySelector('.menu'), grp = menu.querySelector('.grp'), all = new Map([...menu.querySelectorAll('.opt')].map(o => [o.dataset.id, o])), foot = menu.querySelector('.menu-foot');
  menu.insertAdjacentHTML('afterbegin', `<label class="seek">${icon('search', 18)}<input type="text" aria-label="Search for a city" placeholder="Type a city or country" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></label>`);
  const none = Object.assign(document.createElement('p'), { className: 'none' }), box = menu.querySelector('input'); none.setAttribute('role', 'status'); foot.before(none);
  const lit = () => [...all.values()].find(o => o.classList.contains('is-hover') && !o.hidden);
  const seek = () => {
    const typed = box.value.trim(), hits = matchCities(live, typed);
    for (const o of all.values()) { o.hidden = true; o.classList.remove('is-hover'); }
    hits.forEach((c, i) => { const o = all.get(c.id); if (!o) return; o.hidden = false; o.classList.toggle('is-hover', !!typed && !i); none.before(o); });
    grp.hidden = !!typed; none.textContent = hits.length ? '' : `“${typed}” is not on the map yet.`; menu.scrollTop = 0;
  };
  p.querySelector('.picker-btn').addEventListener('click', () => { box.value = ''; seek(); setTimeout(() => { if (p.classList.contains('open') && matchMedia('(hover: hover)').matches) box.focus({ preventScroll: true }); }, 60); });      // on a phone the keyboard waits for a tap in the box
  box.addEventListener('input', seek);
  box.addEventListener('keydown', e => {
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
    e.preventDefault(); const L = [...menu.querySelectorAll('.opt')].filter(o => !o.hidden), at = L.indexOf(lit()); if (!L.length) return;
    if (e.key === 'Enter') return void L[at]?.click();
    L[at]?.classList.remove('is-hover'); const o = L[e.key === 'ArrowDown' ? (at + 1) % L.length : (at < 1 ? L.length : at) - 1]; o.classList.add('is-hover'); o.scrollIntoView({ block: 'nearest' });
  });
  // The list stays above a phone's keyboard.
  window.visualViewport?.addEventListener('resize', () => { const v = visualViewport; if (p.classList.contains('open') && !p.classList.contains('up')) menu.style.maxHeight = Math.max(200, Math.min(440, v.offsetTop + v.height - p.getBoundingClientRect().bottom - 28)) + 'px'; });
}
