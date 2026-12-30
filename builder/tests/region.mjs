// The region view of every group on the globe, opened by its own link: is every pin and every name on the screen, and is it what you hit when you click it?
//   node tests/region.mjs 1,2,…  (0 = the main site)      OUT=<dir> keeps a picture of each region, K=desk|phone does one size
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=default', '--ignore-gpu-blocklist'] }), { B = 'http://localhost:5180/', K, OUT } = process.env; let bad = 0;
const SIZES = { desk: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true } };
for (const n of process.argv[2].split(',')) await Promise.all(Object.keys(SIZES).filter(k => !K || K === k).map(async k => {
  const p = await (await b.newContext(SIZES[k])).newPage(), url = n === '0' ? 'http://localhost:5173/' : B + n + '/', log = []; p.on('pageerror', e => log.push('ERR ' + e.message.slice(0, 120)));
  const ready = () => p.waitForFunction('window.__ready===true', null, { timeout: 40000 });
  await p.goto(url); await ready(); const todo = await p.evaluate(() => [...document.querySelectorAll('.marker.group')].map(m => m.dataset.ids.split(' ').join('.'))), seen = new Set(todo); let pins = 0;
  for (const ids of todo) {
    await p.goto('about:blank'); await p.goto(url + '#/area/' + ids); await ready(); await p.waitForFunction('__home.state==="area"&&document.querySelector(".spot")', null, { timeout: 20000 }).catch(() => log.push(ids + ' did not open')); await p.waitForTimeout(1600); await p.waitForFunction('__home.state==="area"', null, { timeout: 9000 }).catch(() => {});
    const r = await p.evaluate(() => [...document.querySelectorAll('.spot')].map(s => { const out = [], who = s.dataset.ids; for (const c of ['.pi', '.lbl']) { const q = s.querySelector(c).getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, h = document.elementFromPoint(x, y); if (!s.contains(h)) out.push(`${who} ${c} is under ${h?.closest('.spot')?.dataset.ids || h?.className || 'nothing'}`); if (c === '.lbl' && (q.left < 0 || q.right > innerWidth)) out.push(`${who} name runs off the screen`); } return { who, out }; }));
    if (r.length < 2) log.push(ids + ' shows ' + r.length + ' pins'); pins += r.length; for (const { who, out } of r) { log.push(...out); const g = who.split(' ').join('.'); if (g.includes('.') && !seen.has(g)) { seen.add(g); todo.push(g); } } if (OUT) await p.screenshot({ path: `${OUT}/r-${n}-${k}-${todo.indexOf(ids)}.jpg`, type: 'jpeg', quality: 80 }); }
  bad += log.length; console.log(n, k, todo.length, 'regions', pins, 'pins', log.length ? '\n   ' + log.join('\n   ') : 'all good'); await p.close(); }));
console.log(bad ? bad + ' PROBLEMS' : 'ALL GOOD'); await b.close();
