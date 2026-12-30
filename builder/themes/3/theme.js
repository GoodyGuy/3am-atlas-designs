// Option 3: the index. A precise drawn globe, a sortable table, plain type.
window.THEME = { disc: '#CF2A64', core: '#FFFFFF', mark: '#0E1E36', num: 'Instrument', cats: { stay: '#CF2A64', eat: '#D99400', do: '#16789C', drink: '#6A4CC0' }, days: ['#CF2A64', '#D99400', '#16789C', '#6A4CC0', '#2F7D4F'], tile: ['#CFDEEA', '#CF2A64', '#D99400', '#16789C', '#0E1E36', '#9FB9CD'],
  view: { lon: -8, lat: 38 },
  map: { land: '#EEF2F5', ground: '#F3F5F7', block: '#E3E8ED', blockEdge: '#BCC8D3', blockShade: '#D5DDE5', park: '#D3E6D3', wood: '#C7DDC8', sand: '#F3EBD6', green: '#DCEBDB', grass: '#E1EEDF', water: '#BFD8EA', shore: '#9FC3DC', road: '#FFFFFF', roadEdge: '#D3DBE3', main: '#FFF1CC', mainEdge: '#DCC58A', motorway: '#F7D58A', motorwayEdge: '#C9A24A', rail: '#55657D', label: '#26374F', labelSoft: '#5E6E85', halo: '#FFFFFF', waterLabel: '#2C5F84', waterHalo: 'rgba(255,255,255,.7)', station: '#0E1E36', path: '#E8EDF2', ferry: '#86AFCB', ice: '#FFFFFF', border: '#8496AB', city: '#0E1E36', parkLabel: '#3D6B42' },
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
