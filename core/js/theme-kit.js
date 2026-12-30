// Small helpers the designs share.
window.KIT = {
  phone: () => innerWidth < 1000, calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  flat: () => innerWidth < 1000 && innerHeight < 520 && innerWidth > innerHeight,
  // Links such as #/lisbon fly there from anywhere on the page.
  links(home) { document.addEventListener('click', e => { const a = e.target.closest('.below a[href^="#/"], .fly-to'); if (!a) return; e.preventDefault(); scrollTo({ top: 0 }); const [id, place] = a.getAttribute('href').slice(2).split('/'); if (place) { history.replaceState(null, '', '#/' + id + '/' + place); location.reload(); } else home.flyToCity(id); }); },
};
KIT.time = tz => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()); } catch { return '--:--'; } };
// One word on flaps: every letter runs through the alphabet for a moment and drops into place.
KIT.flaps = (el, text, len = text.length, wait = 0) => {
  const ABC = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', t = text.toUpperCase().padEnd(len).slice(0, len); if (el.children.length !== len) el.innerHTML = [...t].map(() => '<i><b></b></i>').join(''); el.setAttribute('data-say', text);
  [...el.children].forEach((c, i) => { const b = c.firstChild, to = t[i]; clearTimeout(c._t); if (b.textContent === to || KIT.calm) { b.textContent = to; return; } let n = 3 + ((i * 7 + text.length * 3) % 6); const step = () => { b.textContent = n > 0 ? ABC[(Math.random() * ABC.length) | 0] : to; c.classList.remove('fl'); void c.offsetWidth; c.classList.add('fl'); if (n-- > 0) c._t = setTimeout(step, 62); }; c._t = setTimeout(step, wait + i * 26); });
};
// Textures for the street map, taken from the planets. Each returns a painter for one square tile: (canvas, size, dice).
KIT.tex = {
  spots: (n, colours, a, b) => (c, s, r) => { for (let i = 0; i < n; i++) { c.fillStyle = colours[i % colours.length]; c.beginPath(); c.arc(r() * s, r() * s, a + r() * (b - a), 0, 7); c.fill(); } },
  dots: (step, size, colour) => (c, s) => { c.fillStyle = colour; for (let y = 0; y < s; y += step) for (let x = 0; x < s; x += step) { c.beginPath(); c.arc(x + step * (y / step % 2 ? .75 : .25), y + step / 2, size, 0, 7); c.fill(); } },
  lines: (step, colour, w, rows) => (c, s) => { c.fillStyle = colour; for (let a = 0; a < s; a += step) { c.fillRect(0, a, s, w); if (!rows) c.fillRect(a, 0, w, s); } },
  waves: (colour, n) => (c, s, r) => { c.strokeStyle = colour; c.lineWidth = 3.4; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = r() * s, y = (i + .2 + r() * .6) * s / n, w = 11 + r() * 7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - w * .5, x + w, y); c.quadraticCurveTo(x + w * 1.5, y - w * .5, x + w * 2, y); c.stroke(); } },
  // fibres and flecks
  paper: (dark, light) => (c, s, r) => { for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s, a = r() * 6.3, l = 4 + r() * 13; c.strokeStyle = i % 2 ? dark : light; c.lineWidth = .7 + r() * .7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * .5 + r() * 4, y + Math.sin(a) * l * .5 + r() * 4, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } },
  // loose square pixels, and now and then a short row of them
  pixels: (px, colours, share) => (c, s, r) => { for (let y = 0; y < s; y += px) for (let x = 0; x < s; x += px) if (r() < share) { c.fillStyle = colours[r() < .6 ? 0 : 1]; c.fillRect(x, y, r() < .25 ? px * 3 : px, px); } },
  // rows of V-shaped stitches
  knit: (w, dark, light) => (c, s) => { c.lineCap = 'round'; for (let y = 0; y < s; y += w) for (let x = 0; x < s; x += w) for (const [col, lw, d] of [[dark, w * .42, 1.6], [light, w * .2, -.6]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x + w * .14, y + w * .1 + d); c.lineTo(x + w * .5, y + w * .78 + d); c.lineTo(x + w * .86, y + w * .1 + d); c.stroke(); } },
  // little mirrors, each catching the light a bit differently
  tiles: (n, gap, shine) => (c, s, r) => { const w = s / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = r(); c.fillStyle = v > .93 ? `rgba(255,255,255,${shine * 2.6})` : v > .5 ? `rgba(255,255,255,${shine * v})` : `rgba(0,0,0,${shine * (.6 - v)})`; c.fillRect(x * w, y * w, w, w); } c.fillStyle = gap; for (let i = 0; i < n; i++) { c.fillRect(0, i * w, s, 2); c.fillRect(i * w, 0, 2, s); } },
  // folded triangles
  facets: (n, dark, light) => (c, s, r) => { const w = s / n, P = Array.from({ length: n * n }, () => [(r() - .5) * w * .6, (r() - .5) * w * .6]), at = (x, y) => { const p = P[(y % n) * n + x % n]; return [x * w + p[0], y * w + p[1]]; }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const t of [[at(x, y), at(x + 1, y), at(x, y + 1)], [at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)]]) { const v = r(); if (v > .3 && v < .6) continue; c.globalAlpha = .35 + r() * .65; c.fillStyle = v < .3 ? dark : light; c.beginPath(); t.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.fill(); } c.globalAlpha = 1; },
  // drifts, sparkle and small firs
  snow: () => (c, s, r) => { for (let i = 0; i < 16; i++) { const x = r() * s, y = r() * s, w = 6 + r() * 14; c.fillStyle = 'rgba(150,182,208,.24)'; c.beginPath(); c.ellipse(x, y + 2, w, w * .4, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(x, y, w, w * .4, 0, 0, 7); c.fill(); } for (let i = 0; i < 9; i++) { const x = r() * s, y = r() * s, h = 9 + r() * 5; for (const [k, o] of [[1, 0], [.72, -.42]]) { c.fillStyle = i % 2 ? '#2A7F5D' : '#1F6B4E'; c.beginPath(); c.moveTo(x, y - h * .9 + o * h * .6); c.lineTo(x + h * .4 * k, y + o * h); c.lineTo(x - h * .4 * k, y + o * h); c.fill(); } } },
  // lit windows
  windows: (colours, share) => (c, s, r) => { for (let y = 6; y < s; y += 16) for (let x = 5; x < s; x += 16) if (r() < share) { c.fillStyle = colours[Math.floor(r() * colours.length)]; c.fillRect(x, y, 5, 7); } },
};
