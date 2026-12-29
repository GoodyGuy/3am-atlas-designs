// Discounts page: one card per code or link, filled in from content/discounts.json (edited in Pages CMS).
import { initPage, icon, esc } from './site.js';
import { dressPage } from './decor.js';
// A plain home page needs the code; anything longer is Mady's own tracked link, and the button says so.
const own = u => { try { const { pathname, search } = new URL(u); return pathname.length > 1 || !!search; } catch { return false; } };

const site = await initPage('discounts');
dressPage('discounts');
const live = new Map(site.cities.filter(c => c.status === 'live' && c.count > 0).map(c => [c.id, c.name]));
document.getElementById('deals').innerHTML = site.discounts.map(d => `<article class="deal panel">
    ${d.kind ? `<span class="chip">${esc(d.kind)}</span>` : ''}<h2>${esc(d.name)}</h2>${d.text ? `<p>${esc(d.text)}</p>` : ''}
    ${d.code ? `<button class="deal-code" type="button" data-code="${esc(d.code)}"><small>Code, tap to copy</small><span>${esc(d.code)}</span></button>` : ''}
    <div class="acts">${d.url ? `<a class="btn" href="${esc(d.url)}" target="_blank" rel="sponsored noopener">${own(d.url) ? 'Use Mady’s link' : 'Go to site'}</a>` : ''}${live.has(d.city) ? `<a class="btn quiet" href="index.html#/${d.city}">${icon('pin', 16)}${esc(live.get(d.city))} map</a>` : ''}</div>
  </article>`).join('') || '<p>No discounts right now. Check back soon.</p>';
document.addEventListener('click', async e => {
  const b = e.target.closest('.deal-code'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.code); b.querySelector('small').textContent = 'Copied'; } catch { b.querySelector('small').textContent = 'Press and hold to copy'; }
});
window.__ready = true;
