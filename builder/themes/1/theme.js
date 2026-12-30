// Option 1: Earth at 3AM. A satellite Earth with its lights on; the sun can be moved.
(() => {
  let hour = 3, g = null; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, sunLon = h => -15 * (h - 12);
  window.THEME = { disc: '#FFD08A', core: '#0B1222', mark: '#FFFFFF', num: 'Hanken', cats: { stay: '#FF8FA8', eat: '#FFC76B', do: '#7DB2FF', drink: '#B79BFF' }, days: ['#FF8FA8', '#FFC76B', '#7DB2FF', '#B79BFF', '#7FE0C2'], tile: ['#101B38', '#F28B5B', '#FFD08A', '#7DB2FF', '#060A14', '#A9B8D6'],
    view: { lon: -6, lat: innerWidth < 1000 ? 44 : 36 },
    map: { land: '#0E1830', ground: '#101A33', block: '#1B2947', blockEdge: '#34476F', blockShade: '#0A1226', park: '#143A3A', wood: '#12302F', sand: '#3A3428', green: '#17403E', grass: '#153735', water: '#071021', shore: '#2A4C86', road: '#3B4C74', roadEdge: '#0C1428', main: '#A98650', mainEdge: '#2B2318', motorway: '#FFCB7D', motorwayEdge: '#4A3719', rail: '#8FA3CC', label: '#DCE6FB', labelSoft: '#A9B8D6', halo: '#0A1226', waterLabel: '#8FB4F0', waterHalo: 'rgba(4,9,20,.8)', station: '#FFD08A', path: '#2B3A5E', ferry: '#3A5C96', ice: '#C9D8F2', border: '#5B74A6', city: '#EEF3FF', parkLabel: '#8FD0B8' },
    globe(canvas, o) { g = TG.earth(canvas, o, { sunLat: 8, sunLon: sunLon(hour), day: 0, stars: 1 }); return g; },
    place({ w, h, compact, hero }) { if (!compact) return { cx: .665, cy: .8, R: Math.min(h * .72, w * .46) }; if (h < 520 && w > h) return { cx: .74, cy: .9, R: h * .72 }; const R = Math.max(w * .66, 230); return { cx: .5, cy: (hero + 26 + R) / h, R }; },
    ready({ app, home }) {
      const out = document.getElementById('t'), sl = document.getElementById('h'); let intro = calm ? 0 : performance.now();
      const set = h => { hour = h; g.look.sunLon = sunLon(h); const H = Math.floor(h) % 24, m = Math.floor((h % 1) * 12) * 5; out.textContent = `${H % 12 || 12}:${String(m).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'} in Lisbon`; };
      sl.addEventListener('input', () => { intro = 0; set(+sl.value); });
      (function f(n) { if (!intro) return; const q = Math.min(1, (n - intro) / 3200); set(.2 + 2.8 * (1 - (1 - q) ** 3)); sl.value = hour; if (q < 1) requestAnimationFrame(f); })(performance.now()); if (calm) set(3);
      KIT.links(home);
      // on phones the sun slider sits under the headline, above the globe
      const box = document.querySelector('.clock'), seat = () => { const to = innerWidth < 1000 ? document.querySelector('.hero') : app; if (box.parentElement !== to) { to.append(box); dispatchEvent(new Event('resize')); } }; seat(); addEventListener('resize', seat);
    } };
})();
