// Option 6: the poster wall. A flat, screen-printed globe on a slow sunburst; in a city the places hang along the bottom like tickets.
(() => {
  let app;
  window.THEME = { disc: '#E33B2E', core: '#FFF3D6', mark: '#1B2A5C', num: 'Josefin', cats: { stay: '#E33B2E', eat: '#F2A516', do: '#1F5FB8', drink: '#7A3BA0' }, days: ['#E33B2E', '#1F5FB8', '#F2A516', '#7A3BA0', '#0F8C8F'], tile: ['#FFB53E', '#E33B2E', '#1F5FB8', '#FFF3D6', '#1B2A5C', '#0F8C8F'],
    view: { lon: -6, lat: innerWidth < 1000 ? 34 : 30 }, strip: true,
    map: { been: '../core/content/been.json', land: '#FF7A45', rest: '#FFE9BE', ground: '#FFA477', block: '#FFE9BE', blockEdge: '#D2501F', blockShade: '#E8693B', park: '#7DB36A', wood: '#6AA55E', sand: '#FFD27A', green: '#97BD6C', grass: '#A3C475', water: '#1F5FB8', shore: '#FFE9BE', road: '#FFF3D6', roadEdge: '#EC7340', main: '#FFE9BE', mainEdge: '#C9481F', motorway: '#E33B2E', motorwayEdge: '#8E1B16', rail: '#1B2A5C', label: '#1B2A5C', labelSoft: '#2A3A72', halo: '#FFEFCE', waterLabel: '#FFF3D6', waterHalo: 'rgba(16,40,96,.7)', station: '#1B2A5C', path: '#FFF3D6', ferry: '#CFE4F8', ice: '#FFFFFF', border: '#FFE9BE', city: '#1B2A5C', parkLabel: '#1D4A24', tones: ['#FFF3D6', '#FFC480', '#FF9A66', '#FFE0A6'], tower: '#1F3C86', sky: '#FFB53E', horizon: '#FFF3D6', fog: '#FFCB86', light: { color: '#FFFFFF', intensity: 0.34 } },
    skin: { land: KIT.tex.dots(16, 1.7, 'rgba(27,42,92,.1)'), sea: KIT.tex.dots(16, 1.7, 'rgba(255,243,214,.12)') },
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
