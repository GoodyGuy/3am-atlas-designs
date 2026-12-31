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
PLAN_EDITS=[("'line-color': '#1B0F52'","'line-color': globalThis.THEME?.core || '#1B0F52'"),("const r = await fetch('/api/send-itinerary', { method: 'POST', headers: { 'Content-Type': 'application/json' },","const r = await previewSend('/api/send-itinerary', { method: 'POST', headers: { 'Content-Type': 'application/json' },"),("const say = (kind, text)","// This is a design preview without the real site's email service, so sending stops here with a clear message.\nconst previewSend = async () => ({ json: async () => ({ ok: false, error: 'This is a design preview, so no email was sent. On the real site this button emails you the plan.' }) });\nconst say = (kind, text)"),
  ("`${total} stops from Mady’s ${pool} pins.`","`${total} stops from Mady’s map.`")]
def paint(f,to):      # the main site's fixed colours become the design's own
    c=open(f).read(); c=re.sub(r'(?<![-\w])color: #fff(?![0-9a-fA-F])','color: var(--on, #fff)',c);
    for x,y in [('#1B0F52','var(--onc, #1B0F52)'),('#40299F','var(--chip-h, #40299F)'),('#9F92E0','var(--faint, #9F92E0)'),('#E3DCFF','var(--ink-soft)'),('#5BE3AA','var(--mapbg, #5BE3AA)'),('rgba(228, 255, 243, .88)','var(--panel)'),('#0B5B4B','var(--panel-soft)'),('rgba(34, 19, 107, .95)','var(--panel)'),('display: grid; place-items: center; background: rgba(18, 10, 61, .72); color: var(--on, #fff)','display: grid; place-items: center; background: rgba(12, 12, 24, .72); color: #fff'),('.pick-x:hover { background: var(--chip); color: var(--on, #fff)','.pick-x:hover { background: var(--chip); color: var(--ink)'),('.stop .tools button:hover { color: var(--on, #fff)','.stop .tools button:hover { color: var(--ink)')]: c=c.replace(x,y)
    open(to,'w').write(c)
# The main site's trip planner (several cities, dates, a pace per city, price) for the designs that ask for it with TRIP=True
# in their theme.py. The others keep the one-city planner in core/js/plan.js. Run it after the planner on the main site changes.
def trip():
    J=K+'js/'
    def put(f,to,pairs):
        s=open(SRC+'js/'+f).read()
        for p in pairs: s=sub(s,*p)
        open(J+to,'w').write(s)
    put('content-core.js','content-core.js',[]); put('join-list.js','join-list.js',[]); put('city-search.js','city-search.js',[('<span class="np chip">${c.count} pins</span>','')])
    put('itinerary-core.js','trip-core.js',[("export const DAY_COLORS = [","export const DAY_COLORS = globalThis.THEME?.days || [")])
    put('plan.js','trip.js',PLAN_EDITS+[("'./itinerary-core.js'","'./trip-core.js'")])
    paint(SRC+'css/pages.css',K+'css/trip.css')
ONE_CITY=[('about',"your cities and dates. It lines the pins up into days that each stay in one part of town, estimates the price, and","the city and how many days you have. It lines the pins up into days that each stay in one part of town, and"),
  ('privacy','(cities, dates, pace)','(city, days, pace)'),('privacy','your trip (cities, dates and stops) are sent','the list of stops are sent')]
def core():
    if _p.call(['node','tools/build-content.mjs'],cwd=SITE): raise SystemExit('The list of cities could not be built.')      # the real site keeps this list out of git, so a fresh or old folder has none, or a stale one
    if os.path.exists(K): shutil.rmtree(K)
    for d in ['js','css','content','img','vendor','fonts']: shutil.copytree(SRC+d,K+d,ignore=shutil.ignore_patterns('words'))      # the page words are for the site's own editor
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
    ed('plan.js',PLAN_EDITS)
    ed('itinerary-core.js',[("export const DAY_COLORS = [","export const DAY_COLORS = globalThis.THEME?.days || [")])
    # No totals anywhere: the designs talk about places, not about how many there are.
    ed('page.js',[("`${names.length} cities are on the map so far, from ${names[0]} to ${names.at(-1)}. The rest are being pinned city by city.`","`From ${names[0]} to ${names.at(-1)}, with more being pinned city by city.`")])
    ed('destinations.js',[('<span class="chip">${c.places.length} pins</span>','')])
    ed('home.js',[('<span class="chip">${c.places.length} pins</span>',''),('Mady’s ${city.places.length} places','Mady’s places')])
    # A design can let its regions stand up (theme.lean, in degrees). A city (T.now) opens flat, as everywhere; its 3D button does the rest.
    ed('tilt.js',[("let map = null, on = false,","const LEAN = T.lean || 0;\n  let map = null, on = false, leaning = false,"),
      ("const rise = v => ['interpolate', ['linear'], ['zoom'], 13.8, 0, 15, v];","const rise = v => ['interpolate', ['linear'], ['zoom'], ...(globalThis.THEME?.lean ? [13, 0, 14.2, v] : [13.8, 0, 15, v])];"),
      ("minzoom: 13.8, filter:","minzoom: LEAN ? 13 : 13.8, filter:"),
      ("if (!on || map.getZoom() < 14.4) return;","if (!(on || leaning) || map.getZoom() < 14.4) return;"),
      ("if (q.x < 0 || q.y < 0 || q.x > W || q.y > H) return;","if (q.x < 0 || q.y < 0 || q.x > W || q.y > H) return; if (map.queryRenderedFeatures(q, { layers: ['building'] }).some(f => f.properties.model)) { mine.set(p.id, []); return; }"),
      ("if (on) for (const p of ctx.pins())","if (on || leaning) for (const p of ctx.pins())"),
      ("  function start() {\n    on = true;","""  // Standing up without going anywhere: how such a design shows a region or a whole city.
  const ready = f => map.getLayer('building-shade') ? f() : map.once('style.load', f);
  function lean(v) { if (!LEAN || v === leaning && !v) return; ready(() => { if (v) { if (on) return; leaning = true; map.setMaxPitch(STEEP); build(); show(true); hands(true); T.tilt3d?.(true, map); order(); } else { leaning = false; hands(false); show(false); T.tilt3d?.(false, map); } }); }

  function start() {
    leaning = false; on = true;"""),
      ("function stop({ move = true, ms = 900 } = {}) {\n    if (!on) return Promise.resolve();","""function stop({ move = true, ms = 900 } = {}) {
    if (LEAN && !T.now) { const was = on; on = false; leaning = true; turn(0); if (was) { mark(false); ctx.say(''); } if (!was && Math.abs(map?.getPitch() - LEAN) < 1 && Math.abs(map.getBearing()) < 1 || !map) return Promise.resolve(); lean(true); if (!move || ctx.calm()) { map.jumpTo({ pitch: LEAN, bearing: 0 }); return Promise.resolve(); } return new Promise(r => { map.easeTo({ pitch: LEAN, bearing: 0, duration: ms, essential: true }); map.once('moveend', r); }); }
    if (!on) return Promise.resolve();"""),
      ("if (!on) done(); r(); });","if (!on && !leaning) done(); r(); });"),
      ("stop, turn,","stop, turn, lean, get leaning() { return leaning; },"),
      ("map.on('move', () => { if (on) order(); });","map.on('move', () => { if (on || leaning) order(); });")])
    for f in ['home.js','city-search.js']:
        t=open(J+f).read(); t2=re.sub(r'<span class="np chip">\$\{c\.[^}]*\} pins</span>','',t); assert t2!=t,f; open(J+f,'w').write(t2)
    ed('mapskin.js',[("export const SKIN = {","export const SKIN = globalThis.THEME?.skin || {")])
    m=open(J+'mapstyle.js').read(); i=m.index('export const MAP_COLORS = {'); j=m.index('};',i)
    m=m[:i]+'export const MAP_COLORS = Object.assign('+m[i+len('export const MAP_COLORS = '):j]+'}, { slab: 0, light: 0 }, globalThis.THEME?.map);'+m[j+2:]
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
    h=sub(h,"up = below < 230 && above > below;","up = !!getComputedStyle($('.menu', p)).getPropertyValue('--up').trim() || below < 230 && above > below;")
    h=sub(h,"r: m.size * 0.37, ...nameSize(m.el) }));","r: m.size * 0.37, ...nameSize(m.el) })).map(p => { const t = (globe.tilt || 0) * RAD, c = Math.cos(t), s = Math.sin(t); return { ...p, x: p.x * c - p.y * s, y: p.x * s + p.y * c }; });")
    # theme.lean: see tilt.js above
    h=sub(h,"dragRotate: false, touchPitch: false, maxPitch: 0,","dragRotate: false, touchPitch: false, maxPitch: TH.lean ? 72 : 0,")
    h=sub(h,"  if (a > 0) map.jumpTo({ center: [cam.lon, cam.lat], zoom: Z });","  if (a > 0) map.jumpTo({ center: [cam.lon, cam.lat], zoom: Z, ...leanAt(Z) });")
    h=sub(h,"function setZoom(Z, cam, Z0) {","const leanAt = (Z = 99) => TH.lean ? { pitch: !TH.now && (tilt.leaning || Z !== 99) ? TH.lean * smooth(clamp((Z - band[1] + 0.7) / 1.7, 0, 1)) : 0, bearing: 0 } : {};\nfunction setZoom(Z, cam, Z0) {")
    h=sub(h,"zoom: cam.zoom, duration: calm.matches ? 0 : 3000,","zoom: cam.zoom, ...(TH.lean ? { pitch: 0, bearing: 0 } : {}), duration: calm.matches ? 0 : 3000,")
    h=sub(h,"  setState('flying'); globe.lite = true; globe.highlight = c.countryCode;\n  map.setMinZoom(0);","  setState('flying'); globe.lite = true; globe.highlight = c.countryCode; if (TH.lean) { TH.now = c.id; TH.around = [c.lon, c.lat]; }\n  map.setMinZoom(0);")
    h=sub(h,"setCityUI(c); removeSpots(); setState('flying'); globe.highlight = c.countryCode;","setCityUI(c); removeSpots(); setState('flying'); globe.highlight = c.countryCode; if (TH.lean) TH.now = c.id;")
    h=sub(h,"function arrive(c, cam) {","function arrive(c, cam) {\n  if (TH.lean) { TH.now = c.id; tilt.lean(false); }")
    h=sub(h,"band = [ZA, ZB];\n  map.jumpTo({ center: [cam.lon, cam.lat], zoom: cam.zoom });\n  map.setMinZoom(CITY_MIN_ZOOM);","band = [ZA, ZB];\n  map.jumpTo({ center: [cam.lon, cam.lat], zoom: cam.zoom, ...leanAt() });\n  map.setMinZoom(CITY_MIN_ZOOM);")
    h=sub(h,"  removeSpots(); removePins(); closeCard(); setState('flying'); globe.lite = true; globe.highlight = null;","  removeSpots(); removePins(); closeCard(); setState('flying'); globe.lite = true; globe.highlight = null; if (TH.lean) { TH.now = ''; TH.around = middle(cs); tilt.lean(true); }")
    h=sub(h,"zoom: cam.zoom, duration: calm.matches ? 0 : 1600, essential: true });","zoom: cam.zoom, ...leanAt(), duration: calm.matches ? 0 : 1600, essential: true });")
    h=sub(h,"  map.jumpTo({ center: [cam.lon, cam.lat], zoom: cam.zoom });\n  map.setMinZoom(Math.max(1, cam.zoom - 1.2));\n  city = null; setState('area'); addSpots(cs); settle();","""  map.jumpTo({ center: [cam.lon, cam.lat], zoom: cam.zoom });
  if (TH.lean && map.getPitch() < TH.lean - 1) { map.easeTo({ pitch: TH.lean, duration: calm.matches ? 0 : 700, essential: true }); await new Promise(r => map.once('moveend', r)); if (token !== nav) return; }
  map.setMinZoom(Math.max(1, cam.zoom - 1.2));
  city = null; setState('area'); addSpots(cs); settle();""")
    h=sub(h,"groups = cluster(cs, !compact() ? 14 : 28,","groups = cluster(cs, TH.lean ? !compact() ? 56 : 78 : !compact() ? 14 : 28,")
    h=sub(h,".forEach((o, i) => hangName(spots[i].el, pts[i], o));\n}\nfunction removeSpots()",".forEach((o, i) => { hangName(spots[i].el, pts[i], o); if (TH.lean) { const { x, w } = pts[i]; spots[i].el.style.setProperty('--dx', clamp(x, w / 2 + 6, W - w / 2 - 6) - x + 'px'); } });\n}\nfunction removeSpots()")      # names hang under the toys there: keep them on the screen
    h=sub(h,"el = cityFlag(g.cs, size);\n    el.classList.add('spot');","el = cityFlag(g.cs, size, !!TH.lean);\n    el.classList.add('spot');")      # the region's pins; the globe's come further down
    h=sub(h,"tilt.on ? 16.2 : 15.6","tilt.on || tilt.leaning ? 16.2 : 15.6")
    h=sub(h,"await tilt.stop({ ms: 450 }); const c = cityCamera(city); map.easeTo({ center: [c.lon, c.lat], zoom: c.zoom, duration: 900 });","await tilt.stop({ ms: 450 }); const c = cityCamera(city); map.easeTo({ center: [c.lon, c.lat], zoom: c.zoom, ...leanAt(), duration: 900 });")
    h=sub(h,"  if (tilt.on) await tilt.stop({ ms: 500 });","  if (tilt.on || TH.lean) await tilt.stop({ ms: 500 });")
    h=sub(h,"  globe.lite = false; globe.highlight = null; globe.k = 1; city = null;","  globe.lite = false; globe.highlight = null; globe.k = 1; city = null; if (TH.lean) { TH.now = ''; tilt.lean(false); }")
    h=sub(h,"function cityFlag(cs, size) {","function cityFlag(cs, size, onGlobe) {"); h=sub(h,"el = cityFlag(g.cs, size);","el = cityFlag(g.cs, size, true);")
    h=sub(h,'<span class="pi">${discSVG(one ? \'\' : cs.length, size)}</span>`;','${onGlobe && TH.standIn ? `<span class="pi mk2">${TH.standIn(cs)}</span>` : `<span class="pi">${discSVG(one ? \'\' : cs.length, size)}</span>`}`;')
    h=sub(h,': `<span class="pi">${discSVG(one ? \'\' : cs.length, size)}</span>`}`;',': !onGlobe && one && TH.areaIn ? `<span class="pi">${TH.areaIn(cs[0], size)}</span>` : `<span class="pi">${discSVG(one ? \'\' : cs.length, size)}</span>`}`;')
    h=sub(h,"    m.el.style.opacity = show.toFixed(2);","    m.el.style.opacity = show.toFixed(2); if (TH.standIn) m.el.style.zIndex = Math.round(p.y);")
    h=sub(h,"cluster(live, (small ? 34 : 46) / R)","cluster(live, (small ? TH.gap?.[1] || 34 : TH.gap?.[0] || 46) / R)")
    h=sub(h,"  if (lb.top < ob.top","  if (TH.strip && !compact()) ol.scrollLeft = li.offsetLeft - (ol.clientWidth - li.offsetWidth) / 2; else if (lb.top < ob.top")
    h=sub(h,"  $('.places').scrollTop = 0;","  $('.places').scrollTo(0, 0);")
    h=sub(h,"window.__ready = true;","window.__ready = true;\nTH.ready?.({ home: window.__home, site, live, app, need });") if "window.__ready = true;" in h else h+"\nTH.ready?.({ home: window.__home, site, live, app, need });\n"
    for id_ in ['n-cities']: h=sub(h,f"document.getElementById('{id_}').textContent = ",f"if (document.getElementById('{id_}')) document.getElementById('{id_}').textContent = ")
    h=sub(h,"document.getElementById(b.dataset.to).scrollIntoView","document.getElementById(b.dataset.to)?.scrollIntoView")
    open(J+'home.js','w').write(h)
    for f in glob.glob(K+'css/*.css'): paint(f,f)
    shutil.copy(D+'src/been.json',K+'content/been.json')
    open(K+'css/adapter.css','w').write(open(D+'themes/adapter.css').read())
    shutil.copy(D+'themes/globes.js',J+'globes.js'); shutil.copy(D+'themes/theme-kit.js',J+'theme-kit.js'); shutil.copy(D+'3d/kit3d.js',J+'kit3d.js'); shutil.copy(D+'3d/toys.js',J+'toys.js'); shutil.copy(D+'3d/landmarks.js',J+'landmarks.js'); shutil.copy(D+'3d/sites.js',J+'sites.js'); shutil.copy(D+'3d/cutout.js',J+'cutout.js'); shutil.copy(D+'3d/grove.js',J+'grove.js'); shutil.copy(D+'3d/craft.js',J+'craft.js'); shutil.copy(D+'3d/nature.js',J+'nature.js'); shutil.copy(D+'3d/peaks.js',J+'peaks.js'); shutil.copy(D+'3d/three.js',K+'vendor/three.js'); shutil.copy(D+'src/cities.json',K+'js/cities.tmp'); os.remove(K+'js/cities.tmp'); open(J+'cities.js','w').write('window.CITIES='+json.dumps([{k:c[k] for k in ('id','name','country','lon','lat','blurb')} for c in json.load(open(D+'src/cities.json'))],ensure_ascii=False)+';'); L=open(D+'src/lands.json').read(); open(J+'lands.js','w').write('window.LANDS='+L+';\n')
    print('core',sum(os.path.getsize(os.path.join(a,f)) for a,_,fs in os.walk(K) for f in fs)//1048576,'MB')
PAGES=['index','destinations','plan','discounts','about','work-with-me','disclosure','privacy']
def option(n,live=False):      # live: the copy that goes into the real site's repo, see live()
    T=D+f'themes/{n}/'; O=LIVE+f'{n}/' if live else G+f'{n}/'
    if os.path.exists(O): shutil.rmtree(O)
    os.makedirs(O)
    ns={'__name__':'t','D':D,'G':G,'SITE':SITE,'T':T,'O':O,'shutil':shutil,'json':json,'os':os,'re':re}; exec(open(T+'theme.py').read(),ns)
    for f in ['theme.css','theme.js']: shutil.copy(T+f,O+f)
    for f in glob.glob(T+'files/*'): shutil.copy(f,O)
    for p in PAGES+['404']*live:
        t9=p=='plan' and ns.get('TRIP'); s=open(D+'src/plan-one.html' if p=='plan' and not t9 else SRC+p+'.html').read().replace('<script type="module" src="js/models.js"></script>\n','')      # models.js: the designs bring their own 3D models
        if not ns.get('TRIP'):      # what the pages say about the planner, where it still plans one city
            for q,a,b in ONE_CITY: s=sub(s,a,b) if q==p else s
        if t9: s=s.replace('js/plan.js','js/trip.js').replace('css/pages.css','css/trip.css')
        s=re.sub(r'\n<link rel="preload"[^>]*>','',s)
        if not live: s=re.sub(r'\n<meta (property|name)="(og|twitter):[^>]*>','',s); s=re.sub(r'\n<link rel="canonical"[^>]*>','',s)
        s=re.sub(r'(href|src)="(css|js|vendor|fonts|img)/',r'\1="../core/\2/',s)
        s=re.sub(r'(<link rel="stylesheet" href="../core/css/(home|pages|trip)\.css">)',r'\1\n<link rel="stylesheet" href="../core/css/adapter.css">\n<link rel="stylesheet" href="theme.css">',s)
        if not live: s=s.replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta name="robots" content="noindex">',1)
        k=s.index('<script type="module"'); extra='<script src="../core/js/lands.js"></script>\n' if p=='index' and ns.get('LANDS',True) else ''
        extra+='<script src="../core/js/globes.js"></script>\n'+('<script src="../core/js/cities.js"></script>\n' if ns.get('MOD') else '') if p=='index' else ''
        extra+=''.join(f'<script src="{x}"></script>\n' for x in ns.get('PRE',[]))
        s=s[:k]+extra+'<script src="../core/js/theme-kit.js"></script>\n<script src="theme.js"></script>\n'+(''.join(f'<script type="module" src="{x}"></script>\n' for x in ns.get('MOD',[])) if p=='index' else '')+s[k:]
        if not live: s=re.sub(r'<title>(.*?)</title>',lambda m:f'<title>Option {n}: {m.group(1)}</title>',s)
        s=re.sub(r'<meta name="theme-color" content="[^"]*">',f'<meta name="theme-color" content="{ns.get("COLOR","#111")}">',s)
        if p=='index':
            a=s.index('<div class="below" id="below">'); b=s.index('<footer class="site">'); s=s[:a]+'<div class="below" id="below">\n'+ns.get('BELOW','')+'\n</div>\n'+s[b:]
            if ns.get('HERO'): s=s.replace('  <div class="citybar">',ns['HERO']+'\n  <div class="citybar">',1)
            if ns.get('APP'): s=s.replace('  <div class="fx"></div>',ns['APP']+'\n  <div class="fx"></div>',1)
        if p in ('about','disclosure'):   # the pin colours differ per design, so these two sentences follow the theme
            cats=dict(re.findall(r"(stay|eat|do|drink): '(#[0-9A-Fa-f]{6})'",open(T+'theme.js').read())) or {'stay':'#FF4F8B','eat':'#FFC93C','do':'#5BE7F5','drink':'#B48CFF'}
            dot=lambda k:f'<i style="display:inline-block;width:.72em;height:.72em;border-radius:50%;margin:0 .3em 0 .1em;background:{cats[k]}"></i>'
            s=s.replace('Pink pins are places to stay, yellow is food, blue is things to do, purple is drinks.','The colour says what it is: '+dot('stay')+'places to stay, '+dot('eat')+'food, '+dot('do')+'things to do, '+dot('drink')+'drinks.').replace('shows a yellow “Mady’s link” badge','shows a “Mady’s link” badge'); assert 'Pink pins' not in s
        if "photo: '" in open(T+'theme.js').read(): s=s.replace('>OpenFreeMap</a></div>','>OpenFreeMap</a>, imagery NASA</div>')
        s=s.replace('<body>',f'<body class="t{n}">',1); open(O+p+'.html','w').write(s)
# Packs all the designs into the real site's repo (designs/), so the one picked in its content editor can go live there:
# the same pages without the "Option 9" titles and the preview email, next to the parts of the engine that differ.
# tools/design.mjs in that repo lays the picked one over the site when it is published. Run it after a design changes.
LIVE=SITE+'designs/'
def live():
    from PIL import Image
    if os.path.exists(LIVE): shutil.rmtree(LIVE)
    here=lambda s: s.replace('../core/','./')
    for a,_,fs in os.walk(K):
        for f in fs:
            p=os.path.join(a,f).replace('\\','/'); rel=p[len(K):]; b=open(p,'rb').read()
            if rel.startswith('content/') and rel!='content/been.json' or rel=='js/cities.js': continue      # the real site's own content is used, and this list is made from it
            if rel.endswith(('.js','.css')):
                s=here(b.decode()).replace('\r\n','\n')
                if rel in ('js/plan.js','js/trip.js'): s=re.sub(r"\n// This is a design preview[^\n]*\nconst previewSend = [^\n]*",'',s); s=sub(s,'await previewSend(','await fetch('); assert 'previewSend' not in s
                b=s.encode()
            if os.path.exists(SRC+rel) and open(SRC+rel,'rb').read().replace(b'\r\n',b'\n')==b.replace(b'\r\n',b'\n'): continue
            os.makedirs(os.path.dirname(LIVE+'core/'+rel),exist_ok=True); open(LIVE+'core/'+rel,'wb').write(b)
    names={}; exec(next(l for l in open(D+'front.py') if l.startswith('T={')),names); L={'__file__':D+'themes/lib.py'}; exec(open(D+'themes/lib.py').read(),L)
    for n in names['T']:
        option(n,True); O=LIVE+f'{n}/'
        for f in glob.glob(O+'*'):
            if f.endswith(('.html','.js','.css')): s=open(f).read(); open(f,'w',newline='\n').write(here(s))
        if os.path.exists(G+f'shots/{n}.webp'): os.makedirs(O+'img'); Image.open(G+f'shots/{n}.webp').convert('RGB').crop((0,0,1200,630)).save(O+'img/share.jpg',quality=82)      # the picture shown when the site is shared
    json.dump([{'id':str(n),'name':t[0]} for n,t in names['T'].items()],open(LIVE+'list.json','w'),ensure_ascii=False,indent=1)
    # What the pages say about each city, so the publish step can tell those words apart and put the current ones in.
    json.dump({'zones':L['TZ'],'cities':{c['id']:{'name':c['name'],'country':c['country'],'blurb':c['blurb'],'go':L['GO'][c['id']]} for c in L['C']}},open(LIVE+'was.json','w'),ensure_ascii=False,indent=1)
    print('live',sum(os.path.getsize(os.path.join(a,f)) for a,_,fs in os.walk(LIVE) for f in fs)//1048576,'MB')
if __name__=='__main__':
    a=sys.argv[1:]; pack='live' in a
    if 'core' in a: core()
    if 'core' in a or 'trip' in a: trip()
    for n in a:
        if n.isdigit(): option(n); print('option',n)
    if pack: live()
