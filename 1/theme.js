// Option 1: Earth at night. A satellite Earth with its lights on; the sun can be moved.
(() => {
  let hour = 3, g = null; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, sunLon = h => -15 * (h - 12);
  window.THEME = { disc: '#FFD08A', core: '#0B1222', mark: '#FFFFFF', num: 'Hanken', cats: { stay: '#FF8FA8', eat: '#FFC76B', do: '#7DB2FF', drink: '#B79BFF' }, days: ['#FF8FA8', '#FFC76B', '#7DB2FF', '#B79BFF', '#7FE0C2'], tile: ['#101B38', '#F28B5B', '#FFD08A', '#7DB2FF', '#060A14', '#A9B8D6'],
    view: { lon: -6, lat: innerWidth < 1000 ? 44 : 36 },
    map: { land: '#0C1634', ground: '#0C1634', block: '#1A2857', blockEdge: '#3D5390', blockShade: '#070E22', park: '#10303E', wood: '#0D2934', sand: '#2E2A38', green: '#12333F', grass: '#112F3C', water: '#050B1C', shore: '#24437F', road: '#42548C', roadEdge: '#0A1230', main: '#EBAE62', mainEdge: '#4A3217', motorway: '#FFD794', motorwayEdge: '#7A5220', glow: '#FF9A3C', rail: '#8FA3CC', label: '#E6EDFF', labelSoft: '#B4C3E6', halo: '#0A1230', waterLabel: '#8FB4F0', waterHalo: 'rgba(4,9,20,.8)', station: '#FFD08A', path: '#2F3F70', ferry: '#3A5C96', ice: '#C9D8F2', border: '#5B74A6', city: '#FFFFFF', parkLabel: '#8FD0B8', tones: ['#1B2A5C', '#141F47', '#243573'], tower: '#41589F', sky: '#04070F', horizon: '#2A4F94', fog: '#101E45', light: { color: '#C9D7FF', intensity: 0.34 } },
    skin: { photo: 'night', tone: { 'raster-saturation': -0.2, 'raster-contrast': 0.12 }, land: KIT.tex.spots(26, ['rgba(255,196,120,.75)', 'rgba(255,226,180,.5)'], 0.8, 1.9), roof: KIT.tex.windows(['rgba(255,206,122,.95)', 'rgba(255,168,84,.8)', 'rgba(255,238,205,.9)'], 0.3), fade: [0, 1] },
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
