import sys; sys.path.insert(0,D+'themes'); sys.path.insert(0,D+'3d'); from lib import *
from PIL import Image
from knit import knit
COLOR='#BFD6B4'; MOD=['globe.js']
WOOL=['#F6EBD6','#3E6FA3','#D93B66','#E9A93A','#1F5B4A','#F3B7BE','#8FB6DA','#C9A27A']
K=D+'3d/knit/'; os.makedirs(K,exist_ok=True)
def square(i,k):
    if not os.path.exists(K+k+'.webp'):
        im=Image.open(D+f'3d/toys/{k}.webp').convert('RGBA').crop((30,40,370,346)); im=im.resize((34,40),Image.LANCZOS); a=im.split()[3].point(lambda v:255 if v>150 else 0); q=im.convert('RGB').quantize(11,dither=0).convert('RGB'); bg=Image.new('RGB',(34,40),WOOL[[0,2,3,4,6,5,1,7][i%8]] if k not in ('lisbon','budapest','stockholm') else {'lisbon':'#1F5B4A','budapest':'#3E6FA3','stockholm':'#F6EBD6'}[k]); bg.paste(q,(0,0),a); knit(bg,K+k+'.webp',13,11,i+1)
    shutil.copy(K+k+'.webp',O+f'knit-{k}.webp')
for i,c in enumerate(C): square(i,c['id'])
im=Image.open(G+'core/img/mady.jpg').convert('RGB')
if SOON: im.resize((806,803),Image.LANCZOS).save(O+'knit-mady.webp',quality=90)
else: s=min(im.size); knit(im.crop((0,0,s,s)).resize((62,73),Image.LANCZOS),O+'knit-mady.webp',13,11,5)
if not os.path.exists(K+'next.webp'):
    from PIL import ImageDraw,ImageFont
    im=Image.new('RGB',(34,40),'#D93B66'); d=ImageDraw.Draw(im); d.rectangle((3,3,30,36),outline='#F6EBD6'); d.ellipse((9,9,25,27),fill='#F6EBD6'); d.polygon([(10,22),(24,22),(17,33)],fill='#F6EBD6'); d.ellipse((14,14,20,21),fill='#D93B66'); knit(im,K+'next.webp',13,11,40)
shutil.copy(K+'next.webp',O+'knit-next.webp')
BELOW='<section class="blanket"><h2>A blanket with a square for every city</h2><div class="sq">'+''.join(f'<a href="#/{c["id"]}"><img src="knit-{c["id"]}.webp" alt="" loading="lazy" width="442" height="440"><b>{c["name"]}</b></a>' for c in C)+'<a href="plan.html"><img src="knit-next.webp" alt="" loading="lazy" width="442" height="440"><b>Plan yours</b></a></div></section><section class="thread"><h2>Follow the thread</h2><svg viewBox="0 0 1200 330" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M-20 70C160 10 220 210 330 190S420 40 330 60 300 250 560 240 720 60 660 70 600 280 880 250 1060 40 980 60 960 260 1230 200"/></svg><ol><li><b>Pick a city</b><p>Spin the ball or use the list. Every pin is somewhere Mady would send a friend.</p></li><li><b>Pull on a place</b><p>Beds, breakfasts, bars and boat days, each with the reason it is there.</p></li><li><b>Tie it together</b><p><a href="plan.html">The planner</a> knits your picks into days you can walk.</p></li></ol></section><section class="mady13" id="meet"><img src="knit-mady.webp" alt="'+who('Mady, as a knitted picture')+'" loading="lazy" width="806" height="803"><div><h2>Made by hand, by Mady</h2><p>It all started at a low point, with a one-way ticket to Lisbon. Since then I have explored 40 countries solo.</p><p>This is where I keep the good stuff: the restaurants I still think about, the hostels you need to book and everything I wish I’d known before I left.</p><div class="acts"><a class="btn" href="work-with-me.html">Work with me</a><a class="btn quiet" href="about.html">More about me</a></div></div></section><p class="cred">Coastlines: Natural Earth.</p>'
