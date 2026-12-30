// Option 3: the index. A precise drawn globe, a sortable table, plain type.
window.THEME = { disc: '#CF2A64', core: '#FFFFFF', mark: '#0E1E36', num: 'Instrument', cats: { stay: '#CF2A64', eat: '#D99400', do: '#16789C', drink: '#6A4CC0' }, days: ['#CF2A64', '#D99400', '#16789C', '#6A4CC0', '#2F7D4F'], tile: ['#CFDEEA', '#CF2A64', '#D99400', '#16789C', '#0E1E36', '#9FB9CD'],
  view: { lon: -8, lat: 38 },
  map: { been: '../core/content/been.json', land: '#A5BED1', rest: '#FDFEFF', ground: '#B2C8D8', block: '#DCE7EF', blockEdge: '#86A3BA', blockShade: '#95B0C5', park: '#A2C3B8', wood: '#93B8AB', sand: '#DAD9C6', green: '#ACC9BF', grass: '#B0CCC3', water: '#E3EDF5', shore: '#7F9DB5', road: '#FFFFFF', roadEdge: '#90ACC1', main: '#FFFFFF', mainEdge: '#5F7E98', motorway: '#F4F8FB', motorwayEdge: '#0E1E36', rail: '#0E1E36', label: '#0E1E36', labelSoft: '#2F4259', halo: '#E8F0F6', waterLabel: '#3C5F7C', waterHalo: 'rgba(255,255,255,.8)', station: '#CF2A64', path: '#DFE9F0', ferry: '#6E8FAA', ice: '#FFFFFF', border: '#EEF4F9', city: '#0E1E36', parkLabel: '#234A41', grid: 'rgba(60,95,130,.26)', tones: ['#E3ECF3', '#CEDCE7', '#F1F6FA'], tower: '#6F90AB', sky: '#FFFFFF', horizon: '#EAF2F8', fog: '#D5E2EC' },
    skin: { land: KIT.tex.lines(64, 'rgba(255,255,255,.2)', 1.4), sea: KIT.tex.lines(64, 'rgba(60,95,130,.13)', 1.4) },
  globe(canvas, o) { const L = window.LANDS; return TG.drawn(canvas, o, (c, path, g) => {
    TG.disc(c, g); const r = c.createRadialGradient(g.x - g.R * .35, g.y - g.R * .4, g.R * .2, g.x, g.y, g.R); r.addColorStop(0, '#EAF2F8'); r.addColorStop(1, '#CADAE7'); c.fillStyle = r; c.fill();
    if (!g.lite) { path(TG.graticule()); c.strokeStyle = 'rgba(60,95,130,.16)'; c.lineWidth = .8; c.stroke(); }
    path(L.rest); c.fillStyle = '#FDFEFF'; c.fill(); c.strokeStyle = '#C4D3E0'; c.lineWidth = .7; c.stroke(); path(L.mine); c.fillStyle = '#A5BED1'; c.fill(); c.strokeStyle = '#EEF4F9'; c.lineWidth = .9; c.stroke();
    TG.disc(c, g); c.strokeStyle = '#0E1E36'; c.lineWidth = 1.1; c.stroke(); }); },
  place({ w, h, compact, hero }) { if (h < 520 && w > h) return { cx: .73, cy: .55, R: Math.min(h * .4, w * .22) }; if (!compact) return { cx: .7, cy: .54, R: Math.min(h * .41, w * .265) }; const R = Math.min(w * .44, (h * .985 - hero - 26) / 2); return { cx: .5, cy: (hero + 26 + R) / h, R: Math.max(R, 118) }; },
  ready(x) {
    KIT.links(x.home);
    const body = document.querySelector('.index3 tbody'), rows = [...body.rows]; let by = 'name', dir = 1; const col = { name: 0, country: 1 };
    document.querySelector('.index3 thead').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; const k = b.dataset.s, num = false; dir = by === k ? -dir : num ? -1 : 1; by = k; rows.sort((p, q) => dir * (num ? p.cells[col[k]].textContent - q.cells[col[k]].textContent : p.cells[col[k]].textContent.localeCompare(q.cells[col[k]].textContent))); body.append(...rows); for (const t of document.querySelectorAll('.index3 th')) t.removeAttribute('aria-sort'); b.parentElement.setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending'); });
  } };
