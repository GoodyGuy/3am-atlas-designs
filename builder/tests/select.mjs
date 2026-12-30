// Picking a place in the list must bring its pin into the open part of the map and light it up, wherever the map was before.
//   node tests/select.mjs [phone] main 1 2 … 16      CITIES=london,toronto (all: every live city)      TILT=1: in the 3D view      BASE and MAIN as in zooms.mjs
// Every row is tried with the movement switched off (fast), and a few with it, each time from a map that was dragged far away.
import { chromium } from 'playwright-core';
const a = process.argv.slice(2), phone = a[0] === 'phone', todo = phone ? a.slice(1) : a, BASE = process.env.BASE || 'http://localhost:5180/', MAIN = process.env.MAIN || 'http://localhost:5173/', want = process.env.CITIES || 'london,toronto';
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=default', '--ignore-gpu-blocklist'] }), size = phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 850 } };
const probe = i => { const s = document.querySelectorAll('.pin.sel'), row = document.querySelectorAll('.place')[i], name = row.querySelector('b, strong, .nm')?.textContent || row.textContent.trim().slice(0, 24); if (s.length !== 1) return `${name}: ${s.length} pins lit`; if (+s[0].dataset.i !== i) return `${name}: another pin is lit`; if (!row.classList.contains('sel')) return `${name}: its row is not marked`;
  const r = s[0].querySelector('.pi').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.3; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return `${name}: pin off the screen at ${x | 0},${y | 0}`; const top = document.elementFromPoint(x, y); if (!top?.closest('.pin.sel')) return `${name}: pin at ${x | 0},${y | 0} is under ${top?.className?.baseVal ?? top?.className}`;
  if (getComputedStyle(s[0], '::before').content === 'none') return `${name}: no ring`; const l = row.getBoundingClientRect(), o = row.closest('.places').getBoundingClientRect(); return l.right < o.left || l.left > o.right || l.bottom < o.top + 4 || l.top > o.bottom - 4 ? `${name}: its row is out of sight in the list` : ''; };
let bad = 0;
async function one(n) {
  for (const calm of [true, false]) {
    const ctx = await b.newContext({ ...size, reducedMotion: calm ? 'reduce' : 'no-preference' }), p = await ctx.newPage(), url = n === 'main' ? MAIN : BASE + n + '/', wrong = []; let done = 0; p.on('pageerror', e => wrong.push('ERR ' + e.message.slice(0, 160)));
    await p.goto(url); await p.waitForFunction('window.__ready', null, { timeout: 40000 }); const cities = want === 'all' ? await p.evaluate(async () => (await (await fetch(document.querySelector('script[src*="core/"]') ? '../core/content/index.json' : 'content/index.json')).json()).cities.filter(c => c.status === 'live').map(c => c.id)) : want.split(',');
    for (const c of calm ? cities : cities.slice(0, 1)) {
      await p.evaluate(c => __home.flyToCity(c), c); await p.waitForFunction('__home.state === "city"', null, { timeout: 30000 }); await p.waitForTimeout(300); if (process.env.TILT) { await p.evaluate(() => document.querySelector('.mapctl [data-act="tilt"]').click()); await p.waitForTimeout(calm ? 500 : 2500); } const all = await p.evaluate(() => document.querySelectorAll('.place').length);
      for (const i of calm ? Array.from({ length: all }, (_, i) => i) : [all - 1, 0, all >> 1]) {
        await p.evaluate(({ i, away }) => { const m = __home.map; if (away) m.jumpTo({ center: [m.getCenter().lng + (i % 2 ? 0.4 : -0.4), m.getCenter().lat + 0.2], zoom: 14 }); document.querySelectorAll('.place')[i].click(); }, { i, away: !calm || i % 5 === 0 });
        await p.waitForTimeout(calm ? 45 : 2300); const say = await p.evaluate(probe, i); done++; if (say) wrong.push(`${c} ${say}`);
      }
    }
    bad += wrong.length; console.log(n, calm ? 'still' : 'moving', done, 'places,', wrong.length ? `${wrong.length} WRONG\n   ` + wrong.slice(0, 6).join('\n   ') : 'all good'); await ctx.close();
  }
}
await Promise.all(Array.from({ length: 5 }, async () => { while (todo.length) { const n = todo.shift(); await one(n).catch(e => { bad++; console.log(n, 'FAILED', e.message.slice(0, 240)); }); } })); await b.close(); process.exit(bad ? 1 : 0);
