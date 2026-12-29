// Option 2: a real planet with drawn travellers going round its rim.
(() => {
  let g = null, app = null;
  window.THEME = { disc: '#FFC93C', core: '#FFFFFF', mark: '#1C1352', num: 'Bricolage', cats: { stay: '#E0336F', eat: '#F2A81D', do: '#1C8FC7', drink: '#7C4FD6' }, days: ['#E0336F', '#F2A81D', '#1C8FC7', '#7C4FD6', '#F0733C'], tile: ['#8CCBF2', '#E0336F', '#FFC93C', '#13808C', '#1C1352', '#3DB57A'],
    view: { lon: 0, lat: -14 },
    map: { land: '#8FD39B', ground: '#EFF3E3', block: '#FFF9EC', blockEdge: '#D3C6A8', blockShade: '#E2D9BF', park: '#9AD48F', wood: '#7CC583', sand: '#FFE3A3', green: '#B7E0A3', grass: '#C6E8B4', water: '#5BB3EA', shore: '#A9DBF7', road: '#FFFFFF', roadEdge: '#D9D3BC', main: '#FFE08A', mainEdge: '#D9A93A', motorway: '#FFA94D', motorwayEdge: '#C9702A', rail: '#1C1352', label: '#2B2160', labelSoft: '#5A4F8F', halo: '#FFFFFF', waterLabel: '#FFFFFF', waterHalo: 'rgba(20,90,150,.6)', station: '#1C1352', path: '#FFFFFF', ferry: '#E3F4FF', ice: '#FFFFFF', border: '#6B5FA8', city: '#1C1352', parkLabel: '#2F6B35' },
    globe(canvas, o) { g = TG.earth(canvas, o, { day: 1, stars: 0, sun: [-.42, .62, .66] });
      // The travellers stand on the rim; what stands still turns away with the planet.
      const S = {}; g.after = g => { if (!app) return; const put = (k, v) => { if (S[k] !== v) app.style.setProperty(k, S[k] = v); }; put('--R', g.R.toFixed(1) + 'px'); put('--gx', (g.cx * g.W).toFixed(1) + 'px'); put('--gy', (g.cy * g.H).toFixed(1) + 'px'); put('--turn', (((-g.lon + 540) % 360) - 180).toFixed(2) + 'deg'); }; return g; },
    place({ w, h, compact, hero }) { if (h < 520 && w > h) return { cx: .74, cy: 1.05, R: h * .72 }; const R = compact ? Math.max(w * 1.05, 420) : Math.max(w * .6, 740), top = Math.max(hero + (compact ? 112 : 142), h * (compact ? .66 : .7)); return { cx: .5, cy: (top + R) / h, R }; },
    ready(x) { app = x.app; app.style.setProperty('--s', innerWidth < 1000 ? .58 : Math.min(1.1, innerWidth / 1440)); addEventListener('resize', () => app.style.setProperty('--s', innerWidth < 1000 ? .58 : Math.min(1.1, innerWidth / 1440)));
      KIT.links(x.home); },
    banner(top) { const A = window.ART2; if (!A) return; const d = document.createElement('div'); d.className = 'arc2'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = `<span class="cl" style="left:58%;top:22%;width:150px;height:24px"></span><span class="cl" style="right:5%;top:38%;width:110px;height:18px"></span><i class="ground"></i><svg class="v" viewBox="-106 -128 212 136">${A.van}</svg><svg class="b" viewBox="-94 -192 190 199">${A.bike}</svg><svg class="s" viewBox="-54 -150 108 156">${A.sign}</svg>`; top.prepend(d); } };
})();
