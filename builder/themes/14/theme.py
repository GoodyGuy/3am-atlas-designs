import sys; sys.path.insert(0,D+'themes'); from lib import *
COLOR='#04342C'; MOD=['globe.js']
CRD=json.load(open(D+'src/credits.json')); NT=json.load(open(D+'src/notes.json'))
def drinks():
    o=[]
    for cid in ['lisbon','barcelona','budapest','prague','amsterdam','porto','madrid','krakow','london','seville']:
        for k,x in CRD.items():
            if x['cid']!=cid: continue
            m=[n for n in NT.get(cid,[]) if n[0]==x['place'] and n[1]=='drink']
            if m and x.get('why'): o.append(k); break
    return o
DR=drinks()
def rec(k,i): x=CRD[k]; return f'<a href="#/{x["cid"]}/{x["pid"]}"><figure><i style="--ph:url({P}{k}.jpg)"></i></figure><div><b>{x["city"]}</b><span>{x["place"]}</span><p>{x["why"]}</p></div></a>'
import random as _r
_g=_r.Random(3)
APP='<div class="floor" aria-hidden="true"><div>'+''.join(f'<i style="--c:{_g.choice(["#FF6BA8","#FFC861","#59D9C8","#FF6BA8","#FFC861"])};--t:{_g.choice([3,4,5,6])}s;--w:-{_g.randint(0,60)/10}s"></i>' for _ in range(16*9))+'</div></div>'
BELOW='<section class="decks"><h2>Places to be after midnight</h2><p class="lede">One bar or club from each city, picked by Mady. Put one on.</p><div class="g14">'+''.join(rec(k,i) for i,k in enumerate(DR))+'</div></section><section class="list14"><h2>Tonight’s cities</h2><p class="run">'+' '.join(f'<a href="#/{c["id"]}">{c["name"]}</a>' for c in C)+'</p></section><section class="how14"><h2>Then what?</h2><ol><li><b>Find your city</b><p>Pink tiles are Mady’s countries. Tap a pin and drop in.</p></li><li><b>Find your people</b><p>Hostels first, then dinner, then the bar with no sign.</p></li><li><b>Find your way home</b><p><a href="plan.html">The planner</a> keeps each day in one part of town.</p></li></ol></section><section class="mady14" id="meet"><figure><img src="../core/img/mady.jpg" alt="Mady" loading="lazy"></figure><div><h2>Mady is still on the dance floor</h2><p>I’m from Canada, and I’m usually either on a trip or planning the next one. I have explored 40 countries solo, and this map is where I keep the good stuff: the restaurants I still think about, the hostels you need to book and everything I wish I’d known before I left.</p><div class="acts"><a class="btn" href="work-with-me.html">Work with me</a><a class="btn quiet" href="about.html">More about me</a></div></div></section><p class="cred">Coastlines: Natural Earth. Photos: '+credits(DR)+'.</p>'
