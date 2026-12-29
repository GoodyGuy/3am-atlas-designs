// Option 6: the poster wall. A flat, screen-printed globe on a slow sunburst; in a city the places hang along the bottom like tickets.
(() => {
  let app;
  window.THEME = { disc: '#E33B2E', core: '#FFF3D6', mark: '#1B2A5C', num: 'Josefin', cats: { stay: '#E33B2E', eat: '#F2A516', do: '#1F5FB8', drink: '#7A3BA0' }, days: ['#E33B2E', '#1F5FB8', '#F2A516', '#7A3BA0', '#0F8C8F'], tile: ['#FFB53E', '#E33B2E', '#1F5FB8', '#FFF3D6', '#1B2A5C', '#0F8C8F'],
    view: { lon: -6, lat: innerWidth < 1000 ? 34 : 30 }, strip: true,
    map: { land: '#FFE9BE', ground: '#FFF0CF', block: '#FFDB97', blockEdge: '#E0A44A', blockShade: '#F3C773', park: '#9CCB86', wood: '#86BC74', sand: '#FFD27A', green: '#B5D79A', grass: '#C4DFA6', water: '#2C78C4', shore: '#7FB5E6', road: '#FFFFFF', roadEdge: '#EBC88C', main: '#FFB53E', mainEdge: '#C97A12', motorway: '#E33B2E', motorwayEdge: '#8E1B16', rail: '#1B2A5C', label: '#1B2A5C', labelSoft: '#55608A', halo: '#FFF3D6', waterLabel: '#FFF3D6', waterHalo: 'rgba(20,50,110,.6)', station: '#1B2A5C', path: '#FFFFFF', ferry: '#CFE4F8', ice: '#FFFFFF', border: '#B8741A', city: '#1B2A5C', parkLabel: '#2F6B35' },
    globe(canvas, o) { const L = window.LANDS, q = {}; return TG.drawn(canvas, o, (x, path, g) => {
      if (!g.lite) { TG.disc(x, g, g.R + Math.max(7, g.R * .03)); x.fillStyle = '#FFF3D6'; x.fill(); }
      TG.disc(x, g); x.fillStyle = '#1F5FB8'; x.fill(); path(L.rest); x.fillStyle = '#FFE9BE'; x.fill(); path(L.mine); x.fillStyle = '#FF7A45'; x.fill(); x.strokeStyle = '#FFE9BE'; x.lineWidth = 1.4; x.stroke();
      if (!g.lite) { x.save(); TG.disc(x, g); x.clip(); x.beginPath(); x.rect(g.x - g.R * 2, g.y - g.R * 2, g.R * 4, g.R * 4); x.arc(g.x - g.R * .3, g.y - g.R * .2, g.R * 1.06, 0, 7, true); x.fillStyle = 'rgba(20,28,84,.3)'; x.fill(); x.restore(); }
      if (app) for (const [k, v] of [['--R', g.R], ['--gx', g.x], ['--gy', g.y]]) { const s = v.toFixed(1) + 'px'; if (q[k] !== s) app.style.setProperty(k, q[k] = s); } }); },
    place({ w, h, compact, hero }) { app = document.querySelector('.app'); if (KIT.flat()) return { cx: .75, cy: .58, R: h * .42 }; if (!compact) return { cx: .272, cy: .54, R: Math.min(h * .415, w * .25) }; const R = Math.max(w * .47, 170); return { cx: .5, cy: (hero + 30 + R) / h, R }; },
    pads: (card, gut) => ({ left: gut + 30, right: card ? gut + 420 : 70, bottom: 270 }),
    ready(x) { app = x.app; KIT.links(x.home); x.app.addEventListener('wheel', e => { const l = e.target.closest('.places'); if (l && innerWidth >= 1000 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { l.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false }); },
    banner(top) { const d = document.createElement('div'); d.className = 'rays6'; d.setAttribute('aria-hidden', 'true'); top.prepend(d); } };
})();
