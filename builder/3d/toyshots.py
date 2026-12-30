import os as _o, sys as _s, subprocess as _p
if not _s.flags.utf8_mode: raise SystemExit(_p.call([_s.executable,'-X','utf8',*_s.argv]))      # Windows reads files as UTF-8 only when told to
D=_o.path.dirname(_o.path.dirname(_o.path.abspath(__file__))).replace('\\','/')+'/'; G=_o.path.dirname(D[:-1])+'/'      # builder/ and the repo it sits in
def _site():      # the real site's repo: the folder this repo was cloned into, or a folder next to it
    up=_o.path.dirname(G[:-1])
    for p in [_o.environ.get('ATLAS_SITE',''),up]+[up+'/'+n for n in ('Mady-Wesbite-Working','mady-wesbite-working','site-repo')]:
        if p and _o.path.exists(p+'/site/js/home.js'): return p.replace('\\','/').rstrip('/')+'/'
    raise SystemExit('The real site was not found. Clone Mady-Wesbite-Working around or next to this repo, or set ATLAS_SITE.')
import os; os.makedirs(D+'3d/toys',exist_ok=True)
open(G+'toys-test.html','w').write('''<body style="margin:0;background:transparent"><canvas id="c" style="width:400px;height:360px"></canvas><script type="module">
import { T } from './core/js/kit3d.js'; import { TOYS, THINGS, toy } from './core/js/toys.js';
const r=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true,alpha:true}); r.setPixelRatio(2); r.setSize(400,360,false); r.shadowMap.enabled=true; r.shadowMap.type=T.PCFSoftShadowMap; const s=new T.Scene(),cam=new T.OrthographicCamera(-.86,.86,.774,-.774,-50,50); cam.position.set(2.2,1.7,5); cam.lookAt(0,0,0); s.add(new T.HemisphereLight('#fff','#C9BCF5',1.9)); const l=new T.DirectionalLight('#FFF3DC',2.6); l.position.set(-3,5,6); l.castShadow=true; l.shadow.normalBias=.01; s.add(l);
const g=new T.Mesh(new T.PlaneGeometry(6,6),new T.ShaderMaterial({transparent:true,vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 p;void main(){float d=length(p*vec2(1.,1.5));gl_FragColor=vec4(.16,.1,.42,.28*smoothstep(.78,.2,d));}'})); g.rotation.x=-Math.PI/2; g.position.y=-.5; s.add(g); let m; window.show=k=>{ if(m)s.remove(m); m=toy(k); m.position.y=-.5; s.add(m); r.render(s,cam); }; window.ids=[...Object.keys(TOYS),...Object.keys(THINGS)];
</script></body>''')
open('/tmp/ts.mjs','w').write('''import { chromium } from 'playwright-core';
const b=await chromium.launch({channel:'chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:400,height:360},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://localhost:5180/toys-test.html');await p.waitForFunction('window.ids');for(const k of await p.evaluate(()=>ids)){await p.evaluate(k=>show(k),k);await p.locator('#c').screenshot({path:'/tmp/toy-'+k+'.png',omitBackground:true});}await b.close();''')
os.system('node /tmp/ts.mjs'); from PIL import Image; import glob
for f in glob.glob('/tmp/toy-*.png'): Image.open(f).resize((400,360),Image.LANCZOS).save(D+'3d/toys/'+os.path.basename(f)[4:-4]+'.webp',quality=86)
os.remove(G+'toys-test.html'); print(len(glob.glob(D+'3d/toys/*')))
