// Pictures of option 9 at every zoom: globe, region, city, street, for the cities named. Runs them side by side.
//   node tests/view9.mjs <outDir> [phone] city[:place] city …        ("globe" and "area" are allowed as names too)
import { chromium } from 'playwright-core';
const [out, ...rest] = process.argv.slice(2), phone = rest[0] === 'phone', jobs = phone ? rest.slice(1) : rest, BASE = process.env.BASE || 'http://localhost:5180/9/';
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=default', '--ignore-gpu-blocklist'] });
const size = phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 850 } };
async function one(j) {
  const [city, z] = j.split(':'), p = await (await b.newContext(size)).newPage(), tag = (phone ? 'p-' : '') + j.replace(':', '-'); p.on('pageerror', e => console.log(j, 'ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(j, 'console', m.text().slice(0, 160)));
  const shot = n => p.screenshot({ path: `${out}/${tag}${n}.jpg`, quality: 88, type: 'jpeg' });
  if (city === 'globe') { await p.goto(BASE); await p.waitForFunction('window.__ready'); await p.waitForTimeout(3500); await shot(''); }
  else if (city === 'area') { await p.goto(BASE + '#/area/' + z); await p.waitForFunction('window.__ready'); await p.waitForTimeout(5500); await shot(''); }
  else {
    await p.goto(BASE + '#/' + city); await p.waitForFunction('window.__ready'); await p.waitForTimeout(4500); await shot('-1city');
    if (z !== 'far') { await p.evaluate(() => document.querySelector('.mapctl [data-act="near"], .mapctl [data-act="tilt"]').click()); await p.waitForTimeout(7000); await shot('-2street'); }
  }
  await p.close(); console.log('ok', j);
}
for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(j => one(j).catch(e => console.log(j, 'FAILED', e.message.slice(0, 200)))));
await b.close();
