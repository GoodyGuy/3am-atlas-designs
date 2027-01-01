import os as _o
D=_o.path.dirname(_o.path.dirname(_o.path.abspath(__file__))).replace('\\','/')+'/'
import json,html
C=json.load(open(D+'src/cities.json')); N=json.load(open(D+'src/notes.json')); CR=json.load(open(D+'src/credits.json')); by={c['id']:c for c in C}
P='../core/img/places/'
# While Mady has no photo yet, the real site's img/mady.jpg is the black "Photo coming soon" box. The designs that redraw the photo
# (8, 10, 13) then show that box as it is; once mady.jpg is a real picture again, a rebuild redraws it in their style.
_ph=_o.path.dirname(D[:-1])+'/core/img/'
SOON=_o.path.exists(_ph+'photo-coming-soon.jpg') and open(_ph+'mady.jpg','rb').read()==open(_ph+'photo-coming-soon.jpg','rb').read()
def who(alt): return 'Photo of Mady, coming soon' if SOON else alt
def fam(name,files,wt='100 900',st=''):
    ext="unicode-range:U+0100-02BA,U+02BD-02C5,U+1E00-1E9F,U+20A0-20C0;"
    return ''.join(f'@font-face{{font-family:"{name}";font-weight:{wt};font-display:swap;{st}{ext if "ext" in f else ""}src:url("{f}") format("woff2")}}' for f in files)
def credits(ks): return ', '.join(f'<a href="{CR[k]["source"]}" target="_blank" rel="noopener">{CR[k]["place"]}</a> by {CR[k]["credit"].split(" from ")[0].replace(" [2]","")} ({CR[k]["license"]})' for k in ks)
def pic(k,alt=None,cls='',lazy=True): return f'<img src="{P}{k}.jpg" alt="{html.escape(alt or CR[k]["place"]+", "+CR[k]["city"])}"{" loading=lazy" if lazy else ""}{f" class={cls}" if cls else ""}>'
# For the departures boards (options 9 and 16): the clock each country keeps, a few words on why to go, and the order on the board.
TZ={'Canada':'America/Toronto','Portugal':'Europe/Lisbon','United Kingdom':'Europe/London','Spain':'Europe/Madrid','Netherlands':'Europe/Amsterdam','Hungary':'Europe/Budapest','Poland':'Europe/Warsaw','Czechia':'Europe/Prague','Sweden':'Europe/Stockholm','Italy':'Europe/Rome'}
GO={'alicante':'Castle and beach days','amsterdam':'Canals and brown cafés','barcelona':'Gaudí, tapas, big clubs','budapest':'Ruin bars and hot baths','edinburgh':'Old pubs and a castle','ericeira':'Surf and white streets','granada':'The Alhambra at sunset','krakow':'Pierogi and candlelight','lagos':'Golden cliffs, late nights','lisbon':'Seven hills and a sunset','london':'Markets and tiny pubs','madrid':'Rooftops and cocktails','malaga':'Picasso and grilled fish','porto':'Port cellars, river sunset','prague':'Beer gardens and castles','seville':'Orange trees, flamenco','stockholm':'Cardamom buns, islands','toronto':'Home base','venice':'Cicchetti and spritz'}
assert set(GO)=={c['id'] for c in C} and all(c['country'] in TZ for c in C),[c['country'] for c in C if c['country'] not in TZ]
ORDER=['toronto','lisbon','porto','london','barcelona','amsterdam','prague','budapest','krakow','venice','stockholm','edinburgh','madrid','seville','malaga','granada','alicante','lagos','ericeira']
assert set(ORDER)==set(GO),sorted(set(ORDER)^set(GO))
