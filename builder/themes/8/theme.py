import sys; sys.path.insert(0,D+'themes'); from lib import *
from PIL import Image
COLOR='#1B1240'
PH={'alicante':'alicante-castillo-de-santa-barbara','amsterdam':'amsterdam-zaanse-schans','barcelona':'barcelona-sagrada-familia','budapest':'budapest-hungarian-parliament','edinburgh':'edinburgh-victoria-street','ericeira':'ericeira-foz-do-lizandro','granada':'granada-the-alhambra','krakow':'krakow-main-square','lagos':'lagos-praia-do-camilo','lisbon':'lisbon-alfama','london':'london-little-venice','madrid':'madrid-palacio-de-cristal','malaga':'malaga-alcazaba','porto':'porto-capela-das-almas','prague':'prague-prague-castle','seville':'seville-plaza-de-espana','stockholm':'stockholm-stortorget','toronto':'cn-tower-1','venice':'venice-squero-di-san-trovaso'}
SRC=G+'core/img/places/'
def px(src,out,w,h,n=28,sat=1.35):
    from PIL import ImageEnhance
    im=Image.open(src).convert('RGB'); W,H=im.size; r=w/h
    if W/H>r: a=int(H*r); im=im.crop(((W-a)//2,0,(W-a)//2+a,H))
    else: b=int(W/r); y=int((H-b)*.35); im=im.crop((0,y,W,y+b))
    im=ImageEnhance.Contrast(ImageEnhance.Color(im.resize((w,h),Image.LANCZOS)).enhance(sat)).enhance(1.12); im.quantize(n,dither=Image.Dither.NONE).save(out)
for k,v in PH.items(): px(SRC+v+'.jpg',O+f'px-{k}.png',88,62)
if SOON:      # the same black box, with letters made of pixels
    from PIL import ImageDraw, ImageFont
    im=Image.new('RGB',(56,56),'#000'); d=ImageDraw.Draw(im); pf=ImageFont.load_default_imagefont()
    for i,w in enumerate(['Photo','coming','soon']): d.text(((56-pf.getbbox(w)[2])//2,9+i*13),w,fill='#fff',font=pf)
    im.save(O+'px-mady.png')
else: px(G+'core/img/mady.jpg',O+'px-mady.png',56,56,22,1.15)
QU=[('venice/2-gondola-santa-sofia-traghetto','Take the 2€ gondola across the Grand Canal','Venice'),('malaga/malaga-cathedral','Climb onto the cathedral roof','Málaga'),('prague/charles-bridge','Walk Charles Bridge at sunrise, before the crowds','Prague'),('barcelona/paradiso','Find the bar behind the fridge door','Barcelona'),('madrid/parque-de-el-retiro','Row a boat in Retiro Park','Madrid'),('edinburgh/sandy-bells','Hear live folk music at Sandy Bell’s','Edinburgh'),('budapest/tram-2','Ride tram 2 along the Danube','Budapest'),('stockholm/t-centralen','See the blue cave in the metro','Stockholm'),('lisbon/feira-da-ladra','Hunt the flea market. Tuesdays and Saturdays only','Lisbon'),('krakow/plac-nowy-zapiekanki','Eat a zapiekanka from the round hall','Kraków')]
APP='<p class="pass8"><b>Passport</b> <span>empty. Go somewhere!</span></p>'
HERO=''
BELOW='<section class="q8"><div><h2>Quest log</h2><p>Real things to do, from my notes. Tick them off as you go; the log saves on this device.</p></div><ol>'+''.join(f'<li><label><input type="checkbox" data-q="{r}"><span>{t}</span></label><a href="#/{r}">{c}</a></li>' for r,t,c in QU)+'</ol></section><section class="lv8"><h2>Choose a level</h2><div>'+''.join(f'<a href="#/{c["id"]}"><img src="px-{c["id"]}.png" alt="Pixel picture of {c["name"]}" loading="lazy"><b>{c["name"]}</b><span>{c["country"]}</span></a>' for c in C)+'</div></section><section class="mady8" id="meet"><img src="px-mady.png" alt="'+who('Pixel portrait of Mady')+'"><div class="dlg"><h2>Mady wants to talk</h2><p>I’m from Canada, and I have explored 40 countries solo. This map is where I keep the good stuff: the restaurants I still think about, the hostels you need to book and everything I wish I’d known before I left.</p><div class="acts"><a class="btn" href="work-with-me.html">Work with me</a><a class="btn quiet" href="about.html">More about me</a></div></div></section><p class="cred">Globe: Natural Earth. Pixel pictures made from photos: '+credits(list(PH.values()))+'. The pixel versions are shared under the same licences.</p>'
