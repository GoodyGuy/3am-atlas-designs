import { chromium } from 'playwright-core';
const [n,sel,w='1440',h='900']=process.argv.slice(2);const b=await chromium.launch({channel:'chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:1.3});
await p.goto('http://localhost:5180/'+n+'/');await p.waitForTimeout(4500);
if(sel==='top')await p.screenshot({path:'zoom.png'});else{await p.locator(sel).scrollIntoViewIfNeeded();await p.waitForTimeout(900);await p.locator(sel).screenshot({path:'zoom.png'});}await b.close();
