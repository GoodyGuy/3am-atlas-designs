# The mountains of option 9: a few well-known ones, each on its real summit and in the shape it really has. Places and heights
# are from Wikidata (free to use, CC0) and are checked one by one against measured ground heights (Terrarium tiles).
#   python -X utf8 peaks.py   writes peaks.js
import io, json, math, os, tempfile, urllib.parse, urllib.request
import numpy as np; from PIL import Image
RAD, KM, TMP = math.pi / 180, 111.32, tempfile.gettempdir()
def get(url, name, **h):
    f = os.path.join(TMP, 'atlas-' + name)
    if not os.path.exists(f):
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'atlas-peaks/1.0', **h}), timeout=170) as r: d = r.read()
        open(f, 'wb').write(d)
    return open(f, 'rb').read()
Q = '''SELECT ?m (SAMPLE(?l) AS ?n) (SAMPLE(?q) AS ?c) (MAX(?x) AS ?e) (MAX(?y) AS ?p) WHERE { ?m p:P2660/psn:P2660/wikibase:quantityAmount ?y; p:P2044/psn:P2044/wikibase:quantityAmount ?x; wdt:P625 ?q. FILTER(?y >= 500 && ?x >= 800) OPTIONAL { ?m rdfs:label ?l. FILTER(LANG(?l) = "en") } } GROUP BY ?m'''
rows = json.loads(get('https://query.wikidata.org/sparql?query=' + urllib.parse.quote(Q), 'peaks.json', Accept='application/sparql-results+json'))['results']['bindings']
P = []
for r in rows:
    if not r['c']['value'].startswith('Point(') or 'n' not in r: continue
    lon, lat = map(float, r['c']['value'][6:-1].split()); P.append((float(r['p']['value']), float(r['e']['value']), lon, lat, r['n']['value']))
P.sort(reverse=True)
P += [(3357, 3357, 14.995, 37.751, 'Mount Etna'), (3776, 3776, 138.7274, 35.3606, 'Mount Fuji')]     # their heights are missing there
# where it shows (g the planet, r the map of a region, n only close by: it stands next to one of her cities), its shape, for a
# range the way it runs (degrees from east to north), its name, and @longitude where a name is used twice
PICK = [q.split(None, 3) for q in '''
g horn 0 Mount Everest
g horn 0 K2
g volcano 0 Mount Kilimanjaro
g massif 0 Denali
g massif 0 Aconcagua
g twin 20 Mount Elbrus
gr massif 0 Mont Blanc
g volcano 0 Mount Damavand
g volcano 0 Pico de Orizaba
g volcano 0 Chimborazo
g volcano 0 Mount Rainier
g volcano 0 Mount Fuji
g volcano 0 Shiveluch
g volcano 0 Mount Ruapehu
g volcano 0 Emi Koussi
g volcano 0 Llullaillaco
g table 0 Mount Roraima
g table 0 Ras Dashen
g table 0 Mulanje Massif
g table 0 Thabana Ntlenyana
g range 110 Mount Whitney
g range 135 Illimani
g range 145 Peak Pobeda, Sakha
g range 170 Puncak Jaya
g range 65 Mount Narodnaya
gr range 20 Toubkal
g twin 120 Huascarán
g twin 60 Margherita Peak
g crags 0 Fitz Roy
g crags 0 Mount Tahat
g crags 0 Mount Kinabalu
g horn 0 Aoraki / Mount Cook
g horn 0 Mount Gongga
g massif 0 Jengish Chokusu
g massif 0 Hüiten Peak
g massif 0 Mount Logan
g horn 0 Mount Robson
g dome 0 Mount Elbert
g dome 0 Pico da Bandeira
g dome 0 Pico Duarte
g dome 0 Maromokotro
g dome 0 Mount Kosciuszko
g dome 0 Mount Mitchell
r horn 0 Grossglockner
r horn 0 Matterhorn @7
r range 10 Zugspitze
r crags 0 Tre Cime di Lavaredo
r crags 0 Triglav
r volcano 0 Mount Etna
r volcano 0 Mount Vesuvius
r volcano 0 Puy de Sancy
r twin 30 Western Summit of Corno Grande
r crags 0 Monte Cinto
r dome 0 Punta La Marmora
r massif 0 Mount Olympus @22
r massif 0 Musala
r range 0 Moldoveanu Peak
r crags 0 Gerlachovský štít
r crags 0 Jezercë
r dome 0 Sněžka
r dome 0 Mont Ventoux
r range 172 Aneto
r crags 0 Torre Cerredo
r massif 0 Pico Almanzor
r range 5 Tidighin
r range 10 Lalla-Khedidja
r dome 0 Ben Nevis
r horn 0 Snowdon
r massif 0 Scafell Pike
r massif 0 Galdhøpiggen
r twin 90 Kebnekaise
n range 25 Mulhacén
n dome 0 Peñalara
n range 20 Sierra de Aitana
n dome 0 Turó de l'Home
n table 0 Torre @-7
n dome 0 Fóia
n dome 0 Babia Góra
n dome 0 Kékes
n massif 0 Cima Dodici
'''.strip().splitlines()]
near = lambda lon, lat, a, b: math.hypot((lon - a) * math.cos((lat + b) / 2 * RAD), lat - b)
land = json.loads(get('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson', 'land.json')); A = []
for f in land['features']:
    for g in [f['geometry']['coordinates']] if f['geometry']['type'] == 'Polygon' else f['geometry']['coordinates']:
        for ring in g: q = np.array(ring)[:, :2]; A.append(np.hstack([q[:-1], q[1:]]))
A = np.vstack(A)
def coast(lon, lat):     # km to the sea
    k = math.cos(lat * RAD); a = (A[:, :2] - [lon, lat]) * [k, 1]; b = (A[:, 2:] - [lon, lat]) * [k, 1]; d = b - a; t = np.clip(-(a * d).sum(1) / np.maximum((d * d).sum(1), 1e-12), 0, 1); return float(np.hypot(*(a + d * t[:, None]).T).min() * KM)
def ground(lon, lat, z=10):     # the highest measured ground within some 4 km
    n = 2 ** z; x = (lon + 180) / 360 * n; y = (1 - math.asinh(math.tan(lat * RAD)) / math.pi) / 2 * n; im = np.asarray(Image.open(io.BytesIO(get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{int(x)}/{int(y)}.png', f'h{z}-{int(x)}-{int(y)}.png'))).convert('RGB')).astype(float)
    h = im[..., 0] * 256 + im[..., 1] + im[..., 2] / 256 - 32768; i, j = int(x % 1 * 256), int(y % 1 * 256); r = max(4, int(4 / (40075 * math.cos(lat * RAD) / n / 256))); return float(h[max(0, j - r):j + r + 1, max(0, i - r):i + r + 1].max())
if __name__ == '__main__':
    out = []
    for where, form, way, name in PICK:
        name, _, at = name.partition(' @'); p = next((p for p in P if p[4] == name and (not at or int(p[2]) == int(at))), None); assert p, name + ' is not in the data'
        g, sea = ground(p[2], p[3]), coast(p[2], p[3]); assert p[1] * .85 - 60 < g < p[1] * 1.2 + 150, f'{name}: {p[1]:.0f} m, but the ground there is {g:.0f} m'
        out.append([round(p[2], 3), round(p[3], 3), round(min(1.7, .25 + p[1] / 4400), 2), round(min(250, sea)), where, form, int(way), name])
    G = [o for o in out if 'g' in o[4]]; print(len(G), 'on the planet,', len(out) - sum(o[4] == 'g' for o in out), 'on the maps; closest on the planet:', min((round(near(a[0], a[1], b[0], b[1]), 1), a[7], b[7]) for a in G for b in G if a is not b))
    lakes = [f['geometry'] for f in json.loads(get('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_lakes.geojson', 'lakes.json'))['features']]; L = set()     # where the woods of a region leave the big lakes free
    for g in lakes:
        for poly in [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']:
            q = np.array(poly[0])[:, :2]
            if not (q[:, 0].max() > -14 and q[:, 0].min() < 34 and q[:, 1].max() > 34 and q[:, 1].min() < 68): continue
            for a, b in zip(q, np.roll(q, -1, 0)): L |= {(round(float(x) * 5) / 5, round(float(y) * 5) / 5) for x, y in (a + (b - a) * t for t in np.linspace(0, 1, 9))}
            for x in np.arange(q[:, 0].min(), q[:, 0].max(), .2):
                for y in np.arange(q[:, 1].min(), q[:, 1].max(), .2):
                    a, b = q, np.roll(q, -1, 0); hit = (a[:, 1] > y) != (b[:, 1] > y)
                    if (hit & (x < (b[:, 0] - a[:, 0]) * (y - a[:, 1]) / np.where(hit, b[:, 1] - a[:, 1], 1) + a[:, 0])).sum() % 2: L.add((round(x * 5) / 5, round(y * 5) / 5))
    here = os.path.dirname(os.path.abspath(__file__)); one = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    open(os.path.join(here, 'peaks.js'), 'w', encoding='utf8', newline='\n').write('// Made by peaks.py. Real summits: lon, lat, size (1 is some 3300 m), km to the sea, where it shows, shape, way it runs, name.\nexport const SUMMITS = [\n' + ''.join('  ' + one(o) + ',\n' for o in out) + '];\n// The big lakes of Europe, as points .2 degrees apart: no wood grows there.\nexport const LAKES = ' + one([v for q in sorted(L) for v in q]) + ';\n'); print(len(L), 'lake points')
