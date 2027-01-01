// Discounts page: one card per code, grouped by category, then the hostels to book through Mady's link. Filled in from content/discounts.json (edited in Pages CMS).
import { initPage, icon, esc } from './site.js';
import { DEAL_KINDS, slug } from './content-core.js';
import { dressPage } from './decor.js';
// A plain home page needs the code; anything longer is Mady's own tracked link, and the button says so.
const own = u => { try { const { pathname, search } = new URL(u); return pathname.length > 1 || !!search; } catch { return false; } };

const site = await initPage('discounts');
dressPage('discounts');
const live = new Map(site.cities.filter(c => c.status === 'live' && c.count > 0).map(c => [c.id, c.name]));
const groups = DEAL_KINDS.map(kind => ({ kind, id: slug(kind), deals: site.discounts.filter(d => d.kind === kind) })).filter(g => g.deals.length);
const card = d => `<article class="deal panel">
    <h3>${esc(d.name)}</h3>${d.text ? `<p>${esc(d.text)}</p>` : ''}
    <button class="deal-code" type="button" data-code="${esc(d.code)}" aria-label="Copy code ${esc(d.code)}"><span><small>Code</small><b>${esc(d.code).replaceAll('_', '_<wbr>')}</b></span><i>${icon('copy', 15)}<em>Copy</em></i></button>
    <div class="acts">${d.url ? `<a class="btn" href="${esc(d.url)}" target="_blank" rel="sponsored noopener">${own(d.url) ? 'Use Mady’s link' : 'Go to site'}</a>` : ''}${live.has(d.city) ? `<a class="btn quiet" href="index.html#/${d.city}">${icon('pin', 16)}${esc(live.get(d.city))} map</a>` : ''}</div>
  </article>`;
const stays = site.hostels, jumps = [...groups.map(g => [g.id, g.kind]), ...(stays ? [['hostel-links', stays.title]] : [])];
const stay = h => `<li class="hlink panel"><div><h3>${esc(h.name)}</h3>${h.place ? `<p>${esc(h.place)}</p>` : ''}</div>
    <div class="acts"><a class="btn" href="${esc(h.url)}" target="_blank" rel="sponsored noopener" aria-label="Book ${esc(h.name)}">Book</a>${live.has(h.city) ? `<a class="btn quiet" href="index.html#/${h.city}" aria-label="${esc(live.get(h.city))} map">${icon('pin', 16)}Map</a>` : ''}</div></li>`;
document.getElementById('deals').innerHTML = (jumps.length > 1 ? `<nav class="deal-nav" aria-label="Categories">${jumps.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('')}</nav>` : '')
  + groups.map(g => `<section class="deal-group" id="${g.id}" aria-labelledby="${g.id}-h"><h2 id="${g.id}-h">${esc(g.kind)}</h2><div class="deals">${g.deals.map(card).join('')}</div></section>`).join('')
  + (stays ? `<section class="deal-group" id="hostel-links" aria-labelledby="hostel-links-h"><h2 id="hostel-links-h">${esc(stays.title)}</h2>${stays.text ? `<p class="hlinks-text">${esc(stays.text)}</p>` : ''}<ul class="hlinks">${stays.items.map(stay).join('')}</ul></section>` : '')
  || '<p>No discount codes right now. Check back soon.</p>';
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();      // the headings were not there yet when the page opened

// Copying. Where the browser does not let a page copy, the code is selected instead, ready to copy by hand.
const said = document.getElementById('deal-said');
document.addEventListener('click', async e => {
  const b = e.target.closest('.deal-code'); if (!b) return;
  let ok = true;
  try { await navigator.clipboard.writeText(b.dataset.code); } catch { ok = false; getSelection().selectAllChildren(b.querySelector('b')); }
  const tell = (cls, ic, word) => { b.classList.toggle('done', cls); b.querySelector('i').innerHTML = `${icon(ic, 15)}<em>${word}</em>`; };
  tell(ok, ok ? 'check' : 'copy', ok ? 'Copied' : 'Selected'); said.textContent = ok ? `Code ${b.dataset.code} copied` : 'The code is selected. Copy it from there.';
  clearTimeout(b.timer); b.timer = setTimeout(() => { tell(false, 'copy', 'Copy'); said.textContent = ''; }, 2200);
});
window.__ready = true;
