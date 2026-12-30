import os as _o, sys as _s, subprocess as _p
if not _s.flags.utf8_mode: raise SystemExit(_p.call([_s.executable,'-X','utf8',*_s.argv]))      # Windows reads files as UTF-8 only when told to
D=_o.path.dirname(_o.path.dirname(_o.path.abspath(__file__))).replace('\\','/')+'/'; G=_o.path.dirname(D[:-1])+'/'      # builder/ and the repo it sits in
def _site():      # the real site's repo: the folder this repo was cloned into, or a folder next to it
    up=_o.path.dirname(G[:-1])
    for p in [_o.environ.get('ATLAS_SITE',''),up]+[up+'/'+n for n in ('Mady-Wesbite-Working','mady-wesbite-working','site-repo')]:
        if p and _o.path.exists(p+'/site/js/home.js'): return p.replace('\\','/').rstrip('/')+'/'
    raise SystemExit('The real site was not found. Clone Mady-Wesbite-Working around or next to this repo, or set ATLAS_SITE.')
# The little hills with toys that stand on option 9's inner pages, and the three "how to play" toys.
import os,glob,tempfile; TMP=tempfile.mkdtemp().replace('\\','/')+'/'; BASE=os.environ.get('BASE','http://localhost:5180/')      # the folder that holds core/, served: npm run serve
from PIL import Image
OUT=D+'3d/scenes/'; os.makedirs(OUT,exist_ok=True)
SC={'destinations':[['amsterdam',-.62,1.0],['barcelona',-.3,1.25],['venice',.06,1.0],['london',.36,1.15],['budapest',.66,.95]],'plan':[['porto',-.42,1.15],['xcase',.0,.95],['madrid',.44,1.15]],'discounts':[['malaga',-.36,.95],['ericeira',.02,1.15],['alicante',.42,1.2]],'about':[['toronto',-.63,1.25],['lisbon',.6,1.05]],'work-with-me':[['stockholm',-.4,1.15],['prague',.02,1.15],['seville',.42,1.1]],'disclosure':[['krakow',-.2,1.2],['granada',.3,1.1]],'privacy':[['edinburgh',-.12,1.35],['lagos',.4,1.0]]}
import json
open(G+'scene-test.html','w').write('''<body style="margin:0;background:transparent"><canvas id="c" style="width:900px;height:400px"></canvas><script src="core/vendor/d3-array.min.js"></script><script src="core/vendor/d3-geo.min.js"></script><script type="module">
import { T, model, fir, oak, rnd, studio, finish } from './core/js/craft.js'; import { cloudShape } from './core/js/nature.js'; import { toy } from './core/js/toys.js';
const r=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true,alpha:true}); r.setPixelRatio(2); r.setSize(900,400,false); r.shadowMap.enabled=true; r.shadowMap.type=T.PCFSoftShadowMap; r.setClearColor(0,0); r.outputColorSpace=T.SRGBColorSpace; finish(studio(r)); const W=5.2,H=W*400/900,cam=new T.OrthographicCamera(-W/2,W/2,H/2,-H/2,-50,50);
const RR=4.6; window.show=(list,sky,sx=1.5)=>{ const s=new T.Scene(); s.add(new T.HemisphereLight('#fff','#B0A4E6',1.25)); const l=new T.DirectionalLight('#FFF1D8',2.2); l.position.set(-4,7,7); l.castShadow=true; l.shadow.mapSize.set(2048,2048); Object.assign(l.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:30}); l.shadow.normalBias=.02; l.shadow.radius=5; s.add(l);
 const g=new T.SphereGeometry(RR,220,160),p=g.attributes.position,v=new T.Vector3(),c=new T.Color(),d=new T.Color('#8FDD94'),col=[]; for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).normalize(); const w=Math.sin(v.x*9+1)*Math.cos(v.z*8); c.set('#6CCB80').lerp(d,.5+.5*Math.sin(v.x*14+Math.sin(v.z*11)*1.6)); col.push(c.r,c.g,c.b); v.multiplyScalar(RR*(1+w*.012)); p.setXYZ(i,v.x,v.y,v.z);} g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.computeVertexNormals(); const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.85})); m.receiveShadow=true; m.position.y=-RR; s.add(m);
 const tree=()=>model(rnd()<.45?oak(1.35,0,0,0,rnd()<.5?'#5BA967':'#79BE7C'):fir(1.6)); const put=(o,a,z,k)=>{ const x=Math.sin(a*.62)*RR,y=Math.sqrt(Math.max(0,RR*RR-x*x-z*z))-RR; o.position.set(x,y+.02,z); o.rotation.z=-a*.42; o.scale.setScalar(k); s.add(o); };
 for(const [id,a,k] of list) put(toy(id),a,.1,k*.98); for(let i=0;i<60;i++){ const a=rnd()*2.2-1.1,z=rnd()*2.6-1.9; if(z>-.5&&list.some(([,b])=>Math.abs(b-a)<.24)) continue; if(z>.2&&rnd()<.4) continue; put(tree(),a,z,.13+rnd()*.12); }
 const cloud=(x,y,k)=>{ const m=new T.Mesh(cloudShape(),new T.MeshStandardMaterial({color:'#fff',roughness:1})); m.position.set(x,y,-2); m.scale.setScalar(k); m.castShadow=false; s.add(m); }; cloud(-2.05,.78,.27); cloud(1.95,.95,.3); if(sky){ const o=toy(sky),pl=sky==='xplane'; o.position.set(pl?-.12:sx,pl?.62:.12,-1); o.scale.setScalar(pl?.46:.56); if(pl)o.rotation.y=-.45; s.add(o); }
 cam.position.set(0,2.2,9); cam.lookAt(0,0,0); cam.position.y+=.55; r.render(s,cam); }; window.ok=1;
</script></body>''')
open(D+'_sc.mjs','w').write('''import { chromium } from 'playwright-core';
const SC='''+json.dumps(SC)+''',SKY={destinations:'',plan:'xplane',discounts:'xloon',about:'','work-with-me':'',disclosure:'xloon',privacy:''};const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=default','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:900,height:400},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text()));await p.goto('''+repr(BASE+'scene-test.html')+''');await p.waitForFunction('window.ok');for(const k in SC){await p.evaluate(([a,b,x])=>show(a,b,x),[SC[k],SKY[k],k==='discounts'?-2.1:1.5]);await p.locator('#c').screenshot({path:'''+repr(TMP+'sc-')+'''+k+'.png',omitBackground:true});}await b.close();''')
os.system(f'node "{D}_sc.mjs"'); os.remove(D+'_sc.mjs')
for k in SC: Image.open(f'{TMP}sc-{k}.png').save(OUT+k+'.webp',quality=82)
os.remove(G+'scene-test.html')
