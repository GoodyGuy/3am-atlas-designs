import { chromium } from 'playwright-core';
const b=await chromium.launch({channel:'chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const n of process.argv[2].split(',')) for(const [k,w,h] of [['s',1366,650],['t',820,1100],['p',360,640]]){const p=await b.newPage({viewport:{width:w,height:h}});await p.goto('http://localhost:5180/'+n+'/');await p.waitForTimeout(3600);await p.screenshot({path:`S${n}${k}.png`});await p.close();}await b.close();
