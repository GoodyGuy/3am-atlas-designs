import os as _o, sys as _s, subprocess as _p
if not _s.flags.utf8_mode: raise SystemExit(_p.call([_s.executable,'-X','utf8',*_s.argv]))      # Windows reads files as UTF-8 only when told to
D=_o.path.dirname(_o.path.abspath(__file__)).replace('\\','/')+'/'; G=_o.path.dirname(D[:-1])+'/'      # builder/ and the repo it sits in
def _site():      # the real site's repo: the folder this repo was cloned into, or a folder next to it
    up=_o.path.dirname(G[:-1])
    for p in [_o.environ.get('ATLAS_SITE',''),up]+[up+'/'+n for n in ('Mady-Wesbite-Working','mady-wesbite-working','site-repo')]:
        if p and _o.path.exists(p+'/site/js/home.js'): return p.replace('\\','/').rstrip('/')+'/'
    raise SystemExit('The real site was not found. Clone Mady-Wesbite-Working around or next to this repo, or set ATLAS_SITE.')
import os,re,sys,subprocess
from PIL import Image
sys.argv=sys.argv; src=open(D+'front.py').read(); ns={'os':os,'G':G+''}; exec(src[src.index('T={1:'):src.index('def card')],ns); T=ns['T']
BG={1:'#0B1222',2:'#8CCBF2',3:'#E6EEF5',4:'#0E4A4F',5:'#2B1438',6:'#FFB53E',7:'#FF3E78',8:'#2A1B5E',9:'#CDBDFF',10:'#2036F5',11:'#4A0F1E',12:'#EEF1F5',13:'#BFD6B4',14:'#04342C',15:'#FFB48F',16:'#FFC800'}; FG={2:'#1C1352',3:'#0E1E36',6:'#1B2A5C',7:'#1A0A14'}
os.makedirs(D+'pdf',exist_ok=True)
for n in map(int,sys.argv[1].split(',')):
    c=lambda k:f'file://{D}cap/{n}{k}.jpg'; W,H=Image.open(D+f'cap/{n}d-below.jpg').size; f=FG.get(n,'#fff')
    full=lambda k:f'<section class="f"><img src="{c(k)}"></section>'
    h=f'''<!doctype html><meta charset="utf-8"><title>Option {n}: {T[n][0]}</title><style>@page{{size:1440px 900px;margin:0}}@page long{{size:1440px {H}px;margin:0}}*{{box-sizing:border-box}}body{{margin:0}}section{{width:1440px;height:900px;break-after:page;position:relative;overflow:hidden}}section:last-child{{break-after:auto}}img{{display:block}}.f img{{width:1440px;height:900px}}.l{{page:long;height:{H}px}}.l img{{width:1440px;height:{H}px}}.p{{background:{BG[n]};color:{f};display:flex;gap:26px;justify-content:center;align-items:center;font-family:Helvetica,Arial,sans-serif}}.p img{{width:320px;height:640px;border-radius:26px;box-shadow:0 0 0 6px #111,0 24px 50px rgba(0,0,0,.35)}}</style>'''
    h+=full('d-home')+f'<section class="l"><img src="{c("d-below")}"></section><section class="p">'+''.join(f'<img src="{c("m-"+k)}">' for k in ['home','city','card','plan'])+'</section>'+''.join(full('d-'+k) for k in ['city','three','card','plan','dest','deals'])
    open('/tmp/pdf.html','w').write(h)
    open('/tmp/pdf.mjs','w').write(f'''import {{ chromium }} from 'playwright-core';const b=await chromium.launch({{channel:'chrome',args:['--no-sandbox']}}),p=await b.newPage();await p.goto('file:///tmp/pdf.html');await p.waitForTimeout(600);await p.pdf({{path:{D+f'pdf/Option {n} - {T[n][0].replace(",","")}.pdf'!r},preferCSSPageSize:true,printBackground:true}});await b.close();''')
    subprocess.run(['node','/tmp/pdf.mjs'],check=True); print(n,os.path.getsize(D+f'pdf/Option {n} - {T[n][0].replace(",","")}.pdf')//1024,'KB',subprocess.run(['pdfinfo',D+f'pdf/Option {n} - {T[n][0]}.pdf'],capture_output=True,text=True).stdout.count('') and re.search(r'Pages:\s+(\d+)',subprocess.run(['pdfinfo',D+f'pdf/Option {n} - {T[n][0]}.pdf'],capture_output=True,text=True).stdout).group(1),'pages')
