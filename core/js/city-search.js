// A search box with a list of cities under it. Type part of a city or country, or open the list and pick.
// Arrow keys, Enter and Escape work, and accents do not matter ("malaga" finds Málaga).
export const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/gi, 'l').toLowerCase();
// Other names people type for the same place.
const ALSO = { lisbon: 'lisboa', seville: 'sevilla', prague: 'praha', venice: 'venezia', krakow: 'cracow', london: 'england', edinburgh: 'scotland',
  'United Kingdom': 'uk great britain', Netherlands: 'holland', Czechia: 'czech republic' };
// How well a city fits what was typed: 0 is best, -1 is no fit.
function fit(c, q) {
  const name = plain(c.name), more = plain(`${c.country} ${ALSO[c.id] || ''} ${ALSO[c.country] || ''}`), starts = s => s.split(/[\s-]+/).some(w => w.startsWith(q)) || s.startsWith(q);
  return name.startsWith(q) ? 0 : starts(name) ? 1 : starts(more) || more.includes(' ' + q) ? 2 : q.length > 1 && name.includes(q) ? 3 : -1;
}

// The cities that fit what was typed, best first; all of them when nothing is typed.
export function matchCities(cities, typed) {
  const q = plain(typed.trim());
  return q ? cities.map(c => [fit(c, q), c]).filter(([f]) => f >= 0).sort((a, b) => a[0] - b[0]).map(([, c]) => c) : cities;
}

// id keeps several boxes on one page apart; label is shown above the box, without it only screen readers get one.
// Returns set(name), which shows another city without picking it.
export function citySearch(root, cities, { icon, esc }, onPick, { id = 'find', label = '' } = {}) {
  root.innerHTML = `<label${label ? '' : ' class="sr"'} for="${id}-city">${label || 'Search for a city'}</label>
    <div class="find-box">${icon('search', 20)}<input id="${id}-city" type="text" role="combobox" aria-expanded="false" aria-controls="${id}-list" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="Search for a city">
      <button class="chev" type="button" tabindex="-1" aria-label="Show all cities">${icon('chev', 22)}</button></div>
    <div class="menu"><div role="listbox" id="${id}-list" aria-label="Cities"></div></div><span class="sr" role="status"></span>`;
  const input = root.querySelector('input'), menu = root.querySelector('.menu'), list = root.querySelector('[role=listbox]'), said = root.querySelector('[role=status]');
  const small = () => innerWidth < 760, isOpen = () => root.classList.contains('open');
  let shown = [], on = -1, picked = '';

  function marked(name, q) {
    const at = q ? plain(name).indexOf(q) : -1;
    return at < 0 || plain(name).length !== name.length ? esc(name) : `${esc(name.slice(0, at))}<mark>${esc(name.slice(at, at + q.length))}</mark>${esc(name.slice(at + q.length))}`;
  }
  function draw() {
    const typed = input.value.trim(), q = typed === picked ? '' : plain(typed);
    shown = matchCities(cities, q);
    list.innerHTML = shown.map((c, i) => `<div class="opt" role="option" id="${id}-${i}" data-i="${i}" aria-selected="false"><span class="on">${marked(c.name, q)}</span><span class="oc">${esc(c.country)}</span></div>`).join('')
      || `<p class="none">“${esc(typed)}” is not on the map yet. More cities are on the way.</p>`;
    said.textContent = q ? (shown.length === 1 ? '1 city' : `${shown.length} cities`) : '';
    menu.scrollTop = 0; light(q && shown.length ? 0 : -1);
  }
  function light(i) {
    on = i;
    for (const el of list.children) { const yes = +el.dataset.i === i; el.classList.toggle('is-hover', yes); if (el.dataset.i) el.setAttribute('aria-selected', String(yes)); if (yes) el.scrollIntoView({ block: 'nearest' }); }
    if (i < 0) input.removeAttribute('aria-activedescendant'); else input.setAttribute('aria-activedescendant', `${id}-${i}`);
  }
  // The list ends above the bottom of the screen, or above the phone's keyboard.
  const size = () => { const v = window.visualViewport, bottom = v ? v.offsetTop + v.height : innerHeight; menu.style.maxHeight = Math.max(190, Math.min(430, bottom - root.getBoundingClientRect().bottom - 26)) + 'px'; };
  function open() {
    if (isOpen()) return;
    draw(); root.classList.add('open'); input.setAttribute('aria-expanded', 'true');
    if (small()) root.scrollIntoView({ block: 'start' });      // leaves room for the list above the keyboard
    size();
  }
  function close() { root.classList.remove('open'); input.setAttribute('aria-expanded', 'false'); light(-1); }
  function pick(c) { if (!c) return; input.value = picked = c.name; close(); onPick(c); }

  input.addEventListener('focus', () => { input.select(); open(); });
  input.addEventListener('click', open);
  input.addEventListener('input', () => { open(); draw(); size(); });
  input.addEventListener('blur', () => { close(); if (picked) input.value = picked; });      // half a word is not a choice
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!isOpen()) return open(); const n = shown.length, d = e.key === 'ArrowDown' ? 1 : -1; if (n) light(on < 0 ? (d > 0 ? 0 : n - 1) : (on + d + n) % n); }
    else if (e.key === 'Enter') { e.preventDefault(); if (isOpen()) pick(shown[on] || (shown.length === 1 && shown[0])); else open(); }
    else if (e.key === 'Escape') { if (isOpen()) close(); else input.value = ''; }
  });
  root.addEventListener('pointerdown', e => { if (e.target.closest('.chev')) { e.preventDefault(); if (isOpen()) { close(); input.blur(); } else { input.focus(); open(); } } });
  menu.addEventListener('mousedown', e => e.preventDefault());        // a press in the list keeps the box in use
  menu.addEventListener('click', e => { const o = e.target.closest('.opt'); if (o) pick(shown[+o.dataset.i]); });
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (isOpen()) size(); });
  return name => { picked = name; if (!isOpen()) input.value = name; };
}
