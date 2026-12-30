// Every zoom of a site next to its home page: globe, region, city, a place picked from the list, 3D. One wide strip per site.
//   node tests/zooms.mjs <outDir> [phone] main 1 2 … 16      BASE (options) and MAIN (the real site) can be set as environment variables
import { chromium } from 'playwright-core'; import fs from 'node:fs';
const [out, ...a] = process.argv.slice(2), phone = a[0] === 'phone', sites = phone ? a.slice(1) : a, BASE = process.env.BASE || 'http://localhost:5180/', MAIN = process.env.MAIN || 'http://localhost:5173/', CITY = process.env.CITY || 'london';
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=default', '--ignore-gpu-blocklist'] }), size = phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 850 } };
async function one(n) {
  const p = await (await b.newContext(size)).newPage(), say = (...x) => console.log(n, ...x), url = n === 'main' ? MAIN : BASE + n + '/', pics = []; p.on('pageerror', e => say('ERR', e.message.slice(0, 200)));
  const shot = async () => pics.push(await p.screenshot({ quality: 86, type: 'jpeg' })), idle = async (max = 6000) => { await p.evaluate(m => Promise.race([new Promise(r => { const M = __home.map; M.areTilesLoaded() && !M.isMoving() ? r() : M.once('idle', r); }), new Promise(r => setTimeout(r, m))]), max); await p.waitForTimeout(700); };
  await p.goto(url); await p.waitForFunction('window.__ready', null, { timeout: 40000 }); await p.waitForTimeout(3000); await shot();
  await p.evaluate(() => { __home.flyToArea(['lisbon', 'porto', 'madrid', 'seville', 'granada', 'barcelona', 'malaga', 'lagos', 'alicante', 'ericeira']); }); await p.waitForFunction('__home.state === "area"', null, { timeout: 30000 }); await idle(); await shot();
  await p.evaluate(c => { __home.flyToCity(c); }, CITY); await p.waitForFunction('__home.state === "city"', null, { timeout: 30000 }); await idle(); await shot();
  await p.evaluate(() => { [...document.querySelectorAll('.place')].slice(0, 7).at(-1).click(); }); await p.waitForTimeout(1300); await idle(4000); await shot();
  await p.evaluate(() => { document.querySelector('.card .close')?.click(); document.querySelector('.mapctl [data-act="tilt"]').click(); }); await p.waitForTimeout(2400); await idle(5000); await shot();
  if (process.env.FULL) pics.forEach((x, i) => fs.writeFileSync(`${out}/full-${n}-${i}.jpg`, x));
  const W = phone ? 390 : 720, H = phone ? 844 : 425, q = await (await b.newContext({ viewport: { width: W * (phone ? 5 : 3), height: H * (phone ? 1 : 2) } })).newPage();
  await q.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;background:#888">${pics.map(x => `<img style="width:${W}px;height:${H}px;box-sizing:border-box;border:2px solid #000" src="data:image/jpeg;base64,${x.toString('base64')}">`).join('')}</body>`); await q.waitForTimeout(150); await q.screenshot({ path: `${out}/${phone ? 'p' : 'd'}-${n}.jpg`, type: 'jpeg', quality: 85 }); await q.close(); await p.close(); say('ok');
}
const todo = [...sites]; await Promise.all(Array.from({ length: 5 }, async () => { while (todo.length) { const n = todo.shift(); await one(n).catch(e => console.log(n, 'FAILED', e.message.slice(0, 240))); } })); await b.close();
