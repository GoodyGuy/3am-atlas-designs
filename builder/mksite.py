import os as _o, sys as _s, subprocess as _p
if not _s.flags.utf8_mode: raise SystemExit(_p.call([_s.executable,'-X','utf8',*_s.argv]))      # Windows reads files as UTF-8 only when told to
D=_o.path.dirname(_o.path.abspath(__file__)).replace('\\','/')+'/'; G=_o.path.dirname(D[:-1])+'/'      # builder/ and the repo it sits in
def _site():      # the real site's repo: the folder this repo was cloned into, or a folder next to it
    up=_o.path.dirname(G[:-1])
    for p in [_o.environ.get('ATLAS_SITE',''),up]+[up+'/'+n for n in ('Mady-Wesbite-Working','mady-wesbite-working','site-repo')]:
        if p and _o.path.exists(p+'/site/js/home.js'): return p.replace('\\','/').rstrip('/')+'/'
    raise SystemExit('The real site was not found. Clone Mady-Wesbite-Working around or next to this repo, or set ATLAS_SITE.')
# Builds the eight working sites in the new repo: one shared copy of the real site's engine (core/), and per design a
# folder with its pages, theme.css and theme.js. Nothing here touches the live site or its repo.
import os,re,shutil,json,sys,glob
SITE=_site(); SRC=SITE+'site/'; K=G+'core/'
def sub(s,a,b,n=1):
    assert a in s,a[:110]; return s.replace(a,b,n) if n else s.replace(a,b)
def core():
    if os.path.exists(K): shutil.rmtree(K)
    for d in ['js','css','content','img','vendor','fonts']: shutil.copytree(SRC+d,K+d)
    os.makedirs(K+'img/earth',exist_ok=True)
    for f in ['day.webp','day2k.webp','night.webp','relief.webp']: shutil.copy(D+'assets/'+f,K+'img/earth/'+f)
    for f in glob.glob(K+'content/**/*.json',recursive=True):
        s=open(f).read(); s=s.replace('"img/','"../core/img/'); open(f,'w').write(s)
    J=K+'js/'
    def ed(f,pairs):
        s=open(J+f).read()
        for p in pairs: s=sub(s,*p)
        open(J+f,'w').write(s)
    ed('site.js',[("`content/","`../core/content/",0),("'content/","'../core/content/",0),("export function initCursor(root) {","export function initCursor(root) {\n  if (!globalThis.THEME?.cursor) return null;")])
    ed('ui.js',[("color: '#FF4F8B' },","color: T.cats?.stay || '#FF4F8B' },"),("color: '#FFC93C' },","color: T.cats?.eat || '#FFC93C' },"),("color: '#5BE7F5' },","color: T.cats?.do || '#5BE7F5' },"),("color: '#B48CFF' },","color: T.cats?.drink || '#B48CFF' },"),("export const MARKER_COLOR = '#FFC93C';","export const MARKER_COLOR = T.disc || '#FFC93C';"),("export const CATS = [","const T = globalThis.THEME || {}, CORE = T.core || '#1B0F52', MARK = T.mark || '#FFFFFF';\nexport const CATS = [")])
    s=open(J+'ui.js').read(); a,b=s.index('export function pinSVG'),s.index('export const cursorSVG'); part=s[a:b].replace('fill="#1B0F52"','fill="${CORE}"').replace('"evenodd" d="${p}"','"evenodd" d="${p}"').replace('fill="#FFFFFF" fill-rule','fill="${MARK}" fill-rule').replace('font-size="19" fill="#FFFFFF"','font-size="19" fill="${MARK}"').replace('Nunito, sans-serif','${T.num || "Nunito"}, sans-serif'); s=s[:a]+part+s[b:]
    i=s.index("['#2A1A7A'"); j=s.index(']',i)+1; s=s[:i]+"(T.tile || "+s[i:j]+")"+s[j:]; open(J+'ui.js','w').write(s)
    ed('destinations.js',[("box-shadow:0 0 0 2.5px #1B0F52","box-shadow:0 0 0 2.5px ${globalThis.THEME?.core || '#1B0F52'}")])
    ed('plan.js',[("'line-color': '#1B0F52'","'line-color': globalThis.THEME?.core || '#1B0F52'"),("const r = await fetch('/api/send-itinerary', { method: 'POST', headers: { 'Content-Type': 'application/json' },","const r = await previewSend('/api/send-itinerary', { method: 'POST', headers: { 'Content-Type': 'application/json' },"),("const say = (kind, text)","// This is a design preview without the real site's email service, so sending stops here with a clear message.\nconst previewSend = async () => ({ json: async () => ({ ok: false, error: 'This is a design preview, so no email was sent. On the real site this button emails you the plan.' }) });\nconst say = (kind, text)")])
    ed('itinerary-core.js',[("export const DAY_COLORS = [","export const DAY_COLORS = globalThis.THEME?.days || [")])
    # No totals anywhere: the designs talk about places, not about how many there are.
    ed('page.js',[("`${names.length} cities are on the map so far, from ${names[0]} to ${names.at(-1)}. The rest are being pinned city by city.`","`From ${names[0]} to ${names.at(-1)}, with more being pinned city by city.`")])
    ed('plan.js',[("`${total} stops from Mady’s ${pool} pins.`","`${total} stops from Mady’s map.`")])
    ed('destinations.js',[('<span class="chip">${c.places.length} pins</span>','')])
    ed('home.js',[('<span class="chip">${c.places.length} pins</span>',''),('Mady’s ${city.places.length} places','Mady’s places')])
    for f in ['home.js','city-search.js']:
        t=open(J+f).read(); t2=re.sub(r'<span class="np chip">\$\{c\.[^}]*\} pins</span>','',t); assert t2!=t,f; open(J+f,'w').write(t2)
    m=open(J+'mapstyle.js').read(); i=m.index('export const MAP_COLORS = {'); j=m.index('};',i)
    m=m[:i]+'export const MAP_COLORS = Object.assign('+m[i+len('export const MAP_COLORS = '):j]+'}, globalThis.THEME?.map);'+m[j+2:]
    for a,b in [("'#57D49D'","C.green || '#57D49D'"),("'#4FD79E'","C.grass || '#4FD79E'"),("'#D5FBEA'","C.path || '#D5FBEA'"),("'#C9DBFF'","C.ferry || '#C9DBFF'"),("'#F2FBFF'","C.ice || '#F2FBFF'"),("'#149E76'","C.border || '#149E76'"),("'#0A4A3D'","C.city || '#0A4A3D'"),("'#075C45'","C.parkLabel || '#075C45'"),("'rgba(140,235,190,.8)'","C.halo"),("'rgba(120,235,185,.9)'","C.halo"),("'rgba(27,60,170,.55)'","C.waterHalo || 'rgba(27,60,170,.55)'")]:
        m=sub(m,a,b,0)
    open(J+'mapstyle.js','w').write(m)
    open(J+'decor.js','w').write('''// The scenery of each design lives in its own theme.js; this file only passes it on to the engine.
const T = () => globalThis.THEME || {}, S = () => T().scene || {};
export const skyHTML = () => S().sky || '', starsHTML = () => '', orbitHTML = () => S().orbit || '', hillsHTML = () => S().hills || '', CAMP = [];
export const layCamp = () => S().lay?.(), driveOn = on => S().drive?.(on);
export function dressPage(name) { const top = document.querySelector('.page-top'); if (top) { top.dataset.page = name; T().banner?.(top, name); } }
''')
    h=open(J+'home.js').read()
    h=sub(h,"const HOME = { cx: 0.665, cy: 0.56, lon: -28, lat: 34 };","const TH = globalThis.THEME || {}, HOME = Object.assign({ cx: 0.665, cy: 0.56, lon: -28, lat: 34 }, TH.view);")
    h=sub(h,"new Globe(canvas, GLOBE_STYLE, { ...HOME, spin: 0 })","TH.globe ? TH.globe(canvas, { ...HOME }) : new Globe(canvas, GLOBE_STYLE, { ...HOME, spin: 0 })")
    h=sub(h,"  if (state === 'world' && !anim) { globe.cx = HOME.cx;","  const spot = TH.place && TH.place({ w, h, compact: compact(), hero: $('.hero').getBoundingClientRect().bottom - app.getBoundingClientRect().top });\n  if (spot) { HOME.cx = spot.cx; HOME.cy = spot.cy; globe.R0 = spot.R; }\n  if (state === 'world' && !anim) { globe.cx = HOME.cx;")
    h=sub(h,"  driveOn(s === 'world');","  driveOn(s === 'world'); TH.state?.(s, city);")
    h=sub(h,"const leftPad = () => gut() + 400, rightPad = () => (app.classList.contains('card-open') ? gut() + 420 : 70);","const pads = () => TH.pads?.(app.classList.contains('card-open'), gut()), leftPad = () => pads()?.left ?? gut() + 400, rightPad = () => pads()?.right ?? (app.classList.contains('card-open') ? gut() + 420 : 70);")
    h=sub(h,"top: 150, bottom: 110 };","top: 150, bottom: pads()?.bottom ?? 110 };")
    h=sub(h,"[(leftPad() - (gut() + 420)) / 2, 30];","TH.pads ? [(TH.pads(true, gut()).left - TH.pads(true, gut()).right) / 2, 60 - (TH.pads(true, gut()).bottom ?? 60) / 2] : [(leftPad() - (gut() + 420)) / 2, 30];")
    h=sub(h,"clamp(app.getBoundingClientRect().bottom - p.getBoundingClientRect().bottom - 28, 200, 440)","(getComputedStyle($('.menu', p)).getPropertyValue('--up').trim() ? clamp(p.getBoundingClientRect().top - app.getBoundingClientRect().top - 24, 200, 440) : clamp(app.getBoundingClientRect().bottom - p.getBoundingClientRect().bottom - 28, 200, 440))")
    h=sub(h,"r: m.size * 0.37, ...nameSize(m.el) }));","r: m.size * 0.37, ...nameSize(m.el) })).map(p => { const t = (globe.tilt || 0) * RAD, c = Math.cos(t), s = Math.sin(t); return { ...p, x: p.x * c - p.y * s, y: p.x * s + p.y * c }; });")
    h=sub(h,"function cityFlag(cs, size) {","function cityFlag(cs, size, onGlobe) {"); h=sub(h,"el = cityFlag(g.cs, size);","el = cityFlag(g.cs, size, true);")
    h=sub(h,'<span class="pi">${discSVG(one ? \'\' : cs.length, size)}</span>`;','${onGlobe && TH.standIn ? `<span class="pi mk2">${TH.standIn(cs)}</span>` : `<span class="pi">${discSVG(one ? \'\' : cs.length, size)}</span>`}`;')
    h=sub(h,': `<span class="pi">${discSVG(one ? \'\' : cs.length, size)}</span>`}`;',': !onGlobe && one && TH.areaIn ? `<span class="pi">${TH.areaIn(cs[0], size)}</span>` : `<span class="pi">${discSVG(one ? \'\' : cs.length, size)}</span>`}`;')
    h=sub(h,"    m.el.style.opacity = show.toFixed(2);","    m.el.style.opacity = show.toFixed(2); if (TH.standIn) m.el.style.zIndex = Math.round(p.y);")
    h=sub(h,"cluster(live, (small ? 34 : 46) / R)","cluster(live, (small ? TH.gap?.[1] || 34 : TH.gap?.[0] || 46) / R)")
    h=sub(h,"if (compact()) { const ol = $('.places')","if (compact() || TH.strip) { const ol = $('.places')")
    h=sub(h,"if (compact()) $('.places').scrollLeft = 0; else $('.places').scrollTop = 0;","$('.places').scrollLeft = 0; $('.places').scrollTop = 0;",0)
    h=sub(h,"window.__ready = true;","window.__ready = true;\nTH.ready?.({ home: window.__home, site, live, app, need });") if "window.__ready = true;" in h else h+"\nTH.ready?.({ home: window.__home, site, live, app, need });\n"
    for id_ in ['n-cities']: h=sub(h,f"document.getElementById('{id_}').textContent = ",f"if (document.getElementById('{id_}')) document.getElementById('{id_}').textContent = ")
    h=sub(h,"document.getElementById(b.dataset.to).scrollIntoView","document.getElementById(b.dataset.to)?.scrollIntoView")
    open(J+'home.js','w').write(h)
    for f in glob.glob(K+'css/*.css'):
        c=open(f).read(); c=re.sub(r'(?<![-\w])color: #fff(?![0-9a-fA-F])','color: var(--on, #fff)',c);
        for x,y in [('#1B0F52','var(--onc, #1B0F52)'),('#40299F','var(--chip-h, #40299F)'),('#9F92E0','var(--faint, #9F92E0)'),('#E3DCFF','var(--ink-soft)'),('#8FEBC2','var(--mapbg, #8FEBC2)'),('rgba(228, 255, 243, .88)','var(--panel)'),('#0B5B4B','var(--panel-soft)'),('rgba(34, 19, 107, .95)','var(--panel)'),('display: grid; place-items: center; background: rgba(18, 10, 61, .72); color: var(--on, #fff)','display: grid; place-items: center; background: rgba(12, 12, 24, .72); color: #fff'),('.pick-x:hover { background: var(--chip); color: var(--on, #fff)','.pick-x:hover { background: var(--chip); color: var(--ink)'),('.stop .tools button:hover { color: var(--on, #fff)','.stop .tools button:hover { color: var(--ink)')]: c=c.replace(x,y)
        open(f,'w').write(c)
    open(K+'css/adapter.css','w').write(open(D+'themes/adapter.css').read())
    shutil.copy(D+'themes/globes.js',J+'globes.js'); shutil.copy(D+'themes/theme-kit.js',J+'theme-kit.js'); shutil.copy(D+'3d/kit3d.js',J+'kit3d.js'); shutil.copy(D+'3d/toys.js',J+'toys.js'); shutil.copy(D+'3d/landmarks.js',J+'landmarks.js'); shutil.copy(D+'3d/three.js',K+'vendor/three.js'); shutil.copy(D+'src/cities.json',K+'js/cities.tmp'); os.remove(K+'js/cities.tmp'); open(J+'cities.js','w').write('window.CITIES='+json.dumps([{k:c[k] for k in ('id','name','country','lon','lat','blurb')} for c in json.load(open(D+'src/cities.json'))],ensure_ascii=False)+';'); L=open(D+'src/lands.json').read(); open(J+'lands.js','w').write('window.LANDS='+L+';\n')
    print('core',sum(os.path.getsize(os.path.join(a,f)) for a,_,fs in os.walk(K) for f in fs)//1048576,'MB')
PAGES=['index','destinations','plan','discounts','about','work-with-me','disclosure','privacy']
def option(n):
    T=D+f'themes/{n}/'; O=G+f'{n}/'
    if os.path.exists(O): shutil.rmtree(O)
    os.makedirs(O)
    ns={'__name__':'t','D':D,'G':G,'SITE':SITE,'T':T,'O':O,'shutil':shutil,'json':json,'os':os,'re':re}; exec(open(T+'theme.py').read(),ns)
    for f in ['theme.css','theme.js']: shutil.copy(T+f,O+f)
    for f in glob.glob(T+'files/*'): shutil.copy(f,O)
    for p in PAGES:
        s=open(SRC+p+'.html').read()
        s=re.sub(r'\n<meta (property|name)="(og|twitter):[^>]*>','',s); s=re.sub(r'\n<link rel="(canonical|preload)"[^>]*>','',s)
        s=re.sub(r'(href|src)="(css|js|vendor|fonts|img)/',r'\1="../core/\2/',s)
        s=re.sub(r'(<link rel="stylesheet" href="../core/css/(home|pages)\.css">)',r'\1\n<link rel="stylesheet" href="../core/css/adapter.css">\n<link rel="stylesheet" href="theme.css">',s)
        s=s.replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta name="robots" content="noindex">',1)
        k=s.index('<script type="module"'); extra='<script src="../core/js/lands.js"></script>\n' if p=='index' and ns.get('LANDS',True) else ''
        extra+='<script src="../core/js/globes.js"></script>\n'+('<script src="../core/js/cities.js"></script>\n' if ns.get('MOD') else '') if p=='index' else ''
        extra+=''.join(f'<script src="{x}"></script>\n' for x in ns.get('PRE',[]))
        s=s[:k]+extra+'<script src="../core/js/theme-kit.js"></script>\n<script src="theme.js"></script>\n'+(''.join(f'<script type="module" src="{x}"></script>\n' for x in ns.get('MOD',[])) if p=='index' else '')+s[k:]
        s=re.sub(r'<title>(.*?)</title>',lambda m:f'<title>Option {n}: {m.group(1)}</title>',s)
        s=re.sub(r'<meta name="theme-color" content="[^"]*">',f'<meta name="theme-color" content="{ns.get("COLOR","#111")}">',s)
        if p=='index':
            a=s.index('<div class="below" id="below">'); b=s.index('<footer class="site">'); s=s[:a]+'<div class="below" id="below">\n'+ns.get('BELOW','')+'\n</div>\n'+s[b:]
            if ns.get('HERO'): s=s.replace('  <div class="citybar">',ns['HERO']+'\n  <div class="citybar">',1)
            if ns.get('APP'): s=s.replace('  <div class="fx"></div>',ns['APP']+'\n  <div class="fx"></div>',1)
        if p in ('about','disclosure'):   # the pin colours differ per design, so these two sentences follow the theme
            cats=dict(re.findall(r"(stay|eat|do|drink): '(#[0-9A-Fa-f]{6})'",open(T+'theme.js').read())) or {'stay':'#FF4F8B','eat':'#FFC93C','do':'#5BE7F5','drink':'#B48CFF'}
            dot=lambda k:f'<i style="display:inline-block;width:.72em;height:.72em;border-radius:50%;margin:0 .3em 0 .1em;background:{cats[k]}"></i>'
            s=s.replace('Pink pins are places to stay, yellow is food, blue is things to do, purple is drinks.','The colour says what it is: '+dot('stay')+'places to stay, '+dot('eat')+'food, '+dot('do')+'things to do, '+dot('drink')+'drinks.').replace('shows a yellow “Mady’s link” badge','shows a “Mady’s link” badge'); assert 'Pink pins' not in s
        s=s.replace('<body>',f'<body class="t{n}">',1); open(O+p+'.html','w').write(s)
if __name__=='__main__':
    a=sys.argv[1:]
    if 'core' in a: core(); a.remove('core')
    for n in a: option(n); print('option',n)
