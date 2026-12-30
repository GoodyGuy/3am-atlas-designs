// Option 2: a real planet with a small drawing standing in every city. The drawings are pinned to their places, so they turn with the land.
(() => {
  let g = null, app = null; const LEAD = ['lisbon', 'london', 'budapest', 'seville', 'barcelona', 'venice'];   // who stands for a group
  window.THEME = { disc: '#FFC93C', core: '#FFFFFF', mark: '#1C1352', num: 'Bricolage', cats: { stay: '#E0336F', eat: '#F2A81D', do: '#1C8FC7', drink: '#7C4FD6' }, days: ['#E0336F', '#F2A81D', '#1C8FC7', '#7C4FD6', '#F0733C'], tile: ['#8CCBF2', '#E0336F', '#FFC93C', '#13808C', '#1C1352', '#3DB57A'],
    gap: [68, 46], standIn: cs => { const A = window.ART2 || {}, c = LEAD.map(k => cs.find(c => c.id === k)).find(Boolean) || cs[0]; return A[c.id] || A.lisbon; },
    view: { lon: 4, lat: innerWidth < 1000 ? 2 : innerHeight < 780 ? -12 : -2 },
    map: { land: '#8FD39B', ground: '#EFF3E3', block: '#FFF9EC', blockEdge: '#D3C6A8', blockShade: '#E2D9BF', park: '#9AD48F', wood: '#7CC583', sand: '#FFE3A3', green: '#B7E0A3', grass: '#C6E8B4', water: '#5BB3EA', shore: '#A9DBF7', road: '#FFFFFF', roadEdge: '#D9D3BC', main: '#FFE08A', mainEdge: '#D9A93A', motorway: '#FFA94D', motorwayEdge: '#C9702A', rail: '#1C1352', label: '#2B2160', labelSoft: '#5A4F8F', halo: '#FFFFFF', waterLabel: '#FFFFFF', waterHalo: 'rgba(20,90,150,.6)', station: '#1C1352', path: '#FFFFFF', ferry: '#E3F4FF', ice: '#FFFFFF', border: '#6B5FA8', city: '#1C1352', parkLabel: '#2F6B35' },
    globe(canvas, o) { g = TG.earth(canvas, o, { day: 1, stars: 0, sun: [-.42, .62, .66] });
      // the plane needs to know where the edge of the planet is
      const S = {}; g.after = g => { if (!app) return; const put = (k, v) => { if (S[k] !== v) app.style.setProperty(k, S[k] = v); }; put('--R', g.R.toFixed(1) + 'px'); put('--gx', (g.cx * g.W).toFixed(1) + 'px'); put('--gy', (g.cy * g.H).toFixed(1) + 'px'); }; return g; },
    place({ w, h, compact, hero }) { if (h < 520 && w > h) return { cx: .74, cy: 1.05, R: h * .72 }; const R = compact ? Math.max(w * 1.12, 430) : Math.max(w * .66, 720), top = hero + (compact ? 48 : 62); return { cx: .5, cy: (top + R) / h, R }; },
    ready(x) { app = x.app; app.style.setProperty('--s', innerWidth < 1000 ? .58 : Math.min(1.1, innerWidth / 1440)); addEventListener('resize', () => app.style.setProperty('--s', innerWidth < 1000 ? .58 : Math.min(1.1, innerWidth / 1440)));
      KIT.links(x.home); },
    // One drawing per page, never the same one twice.
    banner(top, name) { const A = window.ART2; if (!A) return; const file = (location.pathname.split('/').pop() || '').replace('.html', ''), who = { destinations: 'amsterdam', plan: 'porto', discounts: 'alicante', about: 'toronto', 'work-with-me': 'prague', disclosure: 'granada', privacy: 'krakow' }[file] || 'madrid'; const d = document.createElement('div'); d.className = 'arc2'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = `<span class="cl" style="left:58%;top:22%;width:150px;height:24px"></span><span class="cl" style="right:5%;top:38%;width:110px;height:18px"></span><i class="ground"></i><div class="one2">${A[who]}</div>`; top.prepend(d); } };
})();
