// A city opens seen from straight above, 3D stands it up, 3D again lays it flat: node tests/flat.mjs [phone] main 1 2 … 16      (BASE and MAIN as in zooms.mjs)
import { chromium } from 'playwright-core';
const args = process.argv.slice(2), phone = args.includes('phone'), BASE = process.env.BASE || 'http://localhost:5180/', MAIN = process.env.MAIN || 'http://localhost:5173/'; let bad = 0;
const b = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox', '--ignore-gpu-blocklist'] });
for (const n of args.filter(a => a !== 'phone')) {
  const p = await b.newPage(phone ? { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } }), errs = [], got = []; p.on('pageerror', e => errs.push(e.message));
  const see = async what => { await p.waitForTimeout(400); await p.waitForFunction('!__home.map.isMoving()', null, { timeout: 30000 }); got.push([what, ...await p.evaluate(() => [Math.round(__home.map.getPitch()), document.querySelector('.mapctl [data-act="tilt"]').getAttribute('aria-pressed')])]); };
  const press = () => p.evaluate(() => document.querySelector('.mapctl [data-act="tilt"]').click()), city = c => p.waitForFunction(c => window.__home?.state === 'city' && location.hash.includes(c), c, { timeout: 90000 });
  try {
    await p.goto(n === 'main' ? MAIN : `${BASE}${n}/`); await p.waitForFunction('window.__home?.state === "world"', null, { timeout: 60000 });
    for (const c of ['lisbon', 'toronto']) { await p.evaluate(c => { __home.flyToCity(c); }, c); await city(c); await see(c); await press(); await see('3D'); await press(); await see('2D'); }
    await press(); await see('3D'); await p.evaluate(() => { __home.flyToCity('lisbon'); }); await city('lisbon'); await see('from 3D');                          // leaving one city in 3D: the next still opens flat
    await p.goto('about:blank'); await p.goto((n === 'main' ? MAIN : `${BASE}${n}/`) + '#/toronto'); await city('toronto'); await see('by link');
  } catch (e) { errs.push(e.message.slice(0, 160)); }
  const ok = !errs.length && got.length === 9 && got.every(([w, pitch, on]) => w === '3D' ? pitch > 55 && on === 'true' : pitch === 0 && on === 'false'); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, got.map(g => g.join(' ')).join(', '), errs.join('|')); await p.close();
}
console.log(bad ? bad + ' PROBLEMS' : 'FLAT GOOD'); await b.close(); process.exit(bad ? 1 : 0);
