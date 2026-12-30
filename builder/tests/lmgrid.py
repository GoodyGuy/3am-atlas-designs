import os as _o, sys as _s, subprocess as _p
if not _s.flags.utf8_mode: raise SystemExit(_p.call([_s.executable,'-X','utf8',*_s.argv]))      # Windows reads files as UTF-8 only when told to
D=_o.path.dirname(_o.path.dirname(_o.path.abspath(__file__))).replace('\\','/')+'/'; G=_o.path.dirname(D[:-1])+'/'      # builder/ and the repo it sits in
def _site():      # the real site's repo: the folder this repo was cloned into, or a folder next to it
    up=_o.path.dirname(G[:-1])
    for p in [_o.environ.get('ATLAS_SITE',''),up]+[up+'/'+n for n in ('Mady-Wesbite-Working','mady-wesbite-working','site-repo')]:
        if p and _o.path.exists(p+'/site/js/home.js'): return p.replace('\\','/').rstrip('/')+'/'
    raise SystemExit('The real site was not found. Clone Mady-Wesbite-Working around or next to this repo, or set ATLAS_SITE.')
import os,sys
pass
open(G+'lm-test.html','w').write('''<body style="margin:0;background:#EDE7FB"><canvas id="c" style="width:300px;height:260px"></canvas><script src="core/vendor/d3-array.min.js"></script><script type="module">
import { T } from './core/js/kit3d.js'; import { LANDMARKS, landmark } from './core/js/landmarks.js';
const r=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true}); r.setPixelRatio(1); r.setSize(300,260,false); r.setClearColor('#EDE7FB',1); const s=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,-3000,3000); s.add(new T.HemisphereLight('#fff','#A58CF0',2)); const l=new T.DirectionalLight('#FFF1D6',2.3); l.position.set(-.6,.8,.5); s.add(l); let m;
window.list=Object.entries(LANDMARKS).flatMap(([k,f])=>f().map((x,i)=>[k,i,x[1]])); window.show=(k,i)=>{ if(m)s.remove(m); const L=LANDMARKS[k]()[i]; m=landmark(L); m.geometry.computeBoundingBox(); const b=m.geometry.boundingBox,w=Math.max(b.max.x-b.min.x,b.max.z-b.min.z),h=b.max.y-b.min.y,cx=(b.max.x+b.min.x)/2,cz=(b.max.z+b.min.z)/2,S=Math.max(w*.62,h*.6+w*.2); m.position.set(-cx,-(b.max.y+b.min.y)/2,-cz); s.add(m); cam.left=-S*1.15;cam.right=S*1.15;cam.top=S;cam.bottom=-S;cam.updateProjectionMatrix(); cam.position.set(.55,.62,1).multiplyScalar(500); cam.lookAt(0,0,0); r.render(s,cam); return [Math.round(w),Math.round(h)]; };
</script></body>''')
open('/tmp/lm.mjs','w').write('''import { chromium } from 'playwright-core';import fs from 'fs';
const b=await chromium.launch({channel:'chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:300,height:260}});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://localhost:5180/lm-test.html');await p.waitForFunction('window.list');const L=await p.evaluate(()=>list),only=process.argv[2]?process.argv[2].split(','):null;fs.mkdirSync('/tmp/lm',{recursive:true});const out=[];for(const [k,i,n] of L){if(only&&!only.includes(k))continue;const d=await p.evaluate(([k,i])=>show(k,i),[k,i]);const f='/tmp/lm/'+k+'-'+i+'.png';await p.locator('#c').screenshot({path:f});out.push([k,i,n,d,f]);}fs.writeFileSync('/tmp/lm/list.json',JSON.stringify(out));await b.close();''')
os.system('node /tmp/lm.mjs '+(sys.argv[1] if len(sys.argv)>1 else '')); os.remove(G+'lm-test.html')
import json; from PIL import Image,ImageDraw,ImageFont
L=json.load(open('/tmp/lm/list.json')); n=8; H=(len(L)+n-1)//n; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13); per=int(sys.argv[2]) if len(sys.argv)>2 else 72
for q in range(0,len(L),per):
    P=L[q:q+per]; c=Image.new('RGB',(n*240,((len(P)+n-1)//n)*208),'white'); d=ImageDraw.Draw(c)
    for i,(k,j,nm,dim,fl) in enumerate(P): c.paste(Image.open(fl).convert('RGB').resize((240,208)),(i%n*240,i//n*208)); d.text((i%n*240+5,i//n*208+3),f'{k[:6]} {nm} {dim[0]}x{dim[1]}',fill='#2A1A6B',font=f)
    c.save(f'lmg{q//per}.png'); print(c.size,len(P))
