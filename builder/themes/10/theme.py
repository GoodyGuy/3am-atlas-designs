import sys; sys.path.insert(0,D+'themes'); from lib import *
from PIL import Image, ImageDraw, ImageOps
COLOR='#2036F5'; MOD=['globe.js']
PH={'alicante':'alicante-castillo-de-santa-barbara','amsterdam':'amsterdam-zaanse-schans','barcelona':'barcelona-sagrada-familia','budapest':'budapest-hungarian-parliament','edinburgh':'edinburgh-victoria-street','ericeira':'ericeira-foz-do-lizandro','granada':'granada-the-alhambra','krakow':'krakow-main-square','lagos':'lagos-ponta-da-piedade','lisbon':'senhora-do-monte-1','london':'london-leadenhall-market','madrid':'madrid-palacio-de-cristal','malaga':'malaga-malaga-port','porto':'porto-capela-das-almas','prague':'prague-prague-castle','seville':'seville-plaza-de-espana','stockholm':'stockholm-stortorget','toronto':'cn-tower-1','venice':'venice-squero-di-san-trovaso'}
def half(k,out,W=54,H=38,c=13,mode='w'):
    im=ImageOps.autocontrast(ImageOps.fit(Image.open(G+'core/img/'+k).convert('L'),(W,H)),cutoff=2); o=Image.new('RGB',(W*c,H*c),'#2036F5'); d=ImageDraw.Draw(o); q=im.load()
    for y in range(H):
        for x in range(W):
            r=(q[x,y]/255)**1.1*c*.66
            if r>.9: X=x*c+c/2+(c/2 if y%2 else 0); Y=y*c+c/2; d.ellipse((X-r,Y-r,X+r,Y+r),fill='#FFFFFF')
    o.quantize(12).save(out,optimize=True)
import hashlib
CA=D+'3d/dots/'; os.makedirs(CA,exist_ok=True)
for k,v in PH.items():
    if not os.path.exists(CA+k+'.png'): half('places/'+v+'.jpg',CA+k+'.png')
    shutil.copy(CA+k+'.png',O+f'dots-{k}.png')
if SOON: Image.open(G+'core/img/mady.jpg').convert('L').resize((756,756),Image.LANCZOS).quantize(16).save(O+'dots-mady.png',optimize=True)
else: half('mady.jpg',O+'dots-mady.png',84,84,9)
BELOW='<section class="list10"><h2>Up close, every dot is a street</h2><ul>'+''.join(f'<li><a href="#/{c["id"]}"><b>{c["name"]}</b><span>{c["blurb"]}</span><img src="dots-{c["id"]}.png" alt="{c["name"]} drawn in dots" loading="lazy" width="702" height="494"></a></li>' for c in C)+'</ul></section><section class="how10"><h2>Three taps</h2><ol><li><b>City</b><p>Touch a red dot. The planet scatters and you land in the streets.</p></li><li><b>Place</b><p>Each pin says what it is, where it is and often why it is there.</p></li><li><b>Plan</b><p>Give <a href="plan.html">the planner</a> your days and it puts them in order.</p></li></ol></section><section class="mady10" id="meet"><img src="dots-mady.png" alt="'+who('Mady, drawn in dots')+'" loading="lazy" width="756" height="756"><div><h2>One of the dots is Mady</h2><p>It all started with a one-way ticket to Lisbon. 40 countries later, all of them solo, this map is where I keep the good stuff: the restaurants I still think about, the hostels you need to book and everything I wish I’d known before I left.</p><div class="acts"><a class="btn" href="work-with-me.html">Work with me</a><a class="btn quiet" href="about.html">More about me</a></div></div></section><p class="cred">Coastlines: Natural Earth. Dot pictures made from photos: '+credits(list(PH.values()))+'. The dot versions are shared under the same licences.</p>'
