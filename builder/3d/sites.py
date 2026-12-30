# Where every landmark of option 9 really stands: spot, direction, size and outline, taken from OpenStreetMap by id.
#   python -X utf8 sites.py      writes sites.js beside it (what was fetched is kept in the temp folder)
# Outlines © OpenStreetMap contributors, Open Database License.
import json, math, os, tempfile, urllib.parse, urllib.request
RAD, M = math.pi / 180, 111320
KEEP = os.path.join(tempfile.gettempdir(), 'atlas-sites-osm.json')

# F: the model is stretched to the box round this outline (h: real height; q: quarter turns so its front looks the right way;
#    w, d, dx, dz, t: when the outline's own box, middle or direction will not do)
# R: the model is built from the outlines themselves, in the frame of the first one
# Z: a frame of its own, with outlines if any.   At: a small thing with no outline: spot, turn, scale
def F(id, h, q=0, w=None, d=None, dx=0, dz=0, t=None): return dict(k='F', id=id, h=h, q=q, w=w, d=d, dx=dx, dz=dz, t=t)
def R(id, q=0, tol=.6, **rings): return dict(k='R', id=id, q=q, tol=tol, rings=rings)
def Z(lat, lon, turn, tol=.6, **rings): return dict(k='Z', at=(lat, lon, turn), tol=tol, rings=rings)
def At(lat, lon, turn, size): return dict(k='At', at=(lat, lon, turn, size))
from sites_list import SITES, CLEAR

ids = lambda v: [v] if isinstance(v, str) else list(v)
def fetch():
    have = json.load(open(KEEP, encoding='utf8')) if os.path.exists(KEEP) else {}
    want = {i for c in SITES.values() for s in c.values() for i in ids(s.get('id') or []) + [j for r in s.get('rings', {}).values() for j in ids(r)]} - set(have)
    if want:
        q = '[out:json][timeout:120];(' + ''.join(f'{t}(id:{",".join(x)});' for t, x in (('way', [i[1:] for i in want if i[0] == 'w']), ('relation', [i[1:] for i in want if i[0] == 'r'])) if x) + ');out geom;'
        with urllib.request.urlopen(urllib.request.Request('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': q}).encode(), {'User-Agent': 'atlas-sites/1.0'}), timeout=180) as r:
            for e in json.load(r)['elements']: have[e['type'][0] + str(e['id'])] = e
        json.dump(have, open(KEEP, 'w', encoding='utf8'))
        if want - set(have): raise SystemExit(f'not found: {want - set(have)}')
    return have
def join(segs):
    segs, rings = [s for s in segs if len(s) > 1], []
    while segs:
        r = segs.pop(0)
        while r[0] != r[-1]:
            for i, s in enumerate(segs):
                if s[0] == r[-1]: r = r + segs.pop(i)[1:]; break
                if s[-1] == r[-1]: r = r + segs.pop(i)[::-1][1:]; break
            else: break
        rings.append(r[:-1] if r[0] == r[-1] else r)
    return rings
def outline(e):  # [(outer, [holes])]
    ll = lambda g: [(p['lat'], p['lon']) for p in g if p]
    if e['type'] == 'way': return [(join([ll(e['geometry'])])[0], [])]
    part = lambda inner: join([ll(m['geometry']) for m in e['members'] if m['type'] == 'way' and (m['role'] == 'inner') == inner and m.get('geometry')])
    out, holes = part(False), part(True)
    return [(o, [h for h in holes if inside(h[0], o)]) for o in out]
def inside(p, r):
    hit = False
    for a, b in zip(r, r[1:] + r[:1]):
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]: hit = not hit
    return hit
def hull(ps):
    ps = sorted(set(ps)); half = lambda q: [o := [], [(lambda p: ([o.pop() for _ in iter(lambda: len(o) > 1 and (o[-1][0] - o[-2][0]) * (p[1] - o[-2][1]) - (o[-1][1] - o[-2][1]) * (p[0] - o[-2][0]) <= 0, False)], o.append(p)))(p) for p in q]][0][:-1]
    return half(ps) + half(ps[::-1])
def box(ps):  # smallest box round some points: centre, long side, short side, degrees of the long side
    h, best = hull(ps), None
    for a, b in zip(h, h[1:] + h[:1]):
        t = math.atan2(b[1] - a[1], b[0] - a[0]); c, s = math.cos(t), math.sin(t); u = [x * c + y * s for x, y in h]; v = [y * c - x * s for x, y in h]; w, d = max(u) - min(u), max(v) - min(v)
        if best is None or w * d < best[0]: mu, mv = (max(u) + min(u)) / 2, (max(v) + min(v)) / 2; best = (w * d, (mu * c - mv * s, mu * s + mv * c), w, d, t / RAD)
    _, c, w, d, t = best
    if d > w: w, d, t = d, w, t + 90
    return c, w, d, (t + 90) % 180 - 90
def thin(r, tol):  # Douglas-Peucker on a closed ring
    def go(a):
        if len(a) < 3: return a
        (x, y), (u, v) = a[0], a[-1]; l = math.hypot(u - x, v - y) or 1e-9; k, e = max(((i, abs((u - x) * (y - p[1]) - (x - p[0]) * (v - y)) / l if l > 1e-6 else math.dist(p, a[0])) for i, p in enumerate(a[1:-1], 1)), key=lambda z: z[1])
        return go(a[:k + 1])[:-1] + go(a[k:]) if e > tol else [a[0], a[-1]]
    i = max(range(len(r)), key=lambda i: math.dist(r[i], r[0])); return go(r[:i + 1])[:-1] + go(r[i:] + r[:1])[:-1]
area = lambda r: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1])) / 2
def site(s, E):
    if s['k'] == 'At': return {'at': list(s['at'])}
    main = ids(s.get('id') or list(s['rings'].values())[0]) if s.get('id') or s['rings'] else []
    o = s['at'][:2] if s['k'] == 'Z' else outline(E[main[0]])[0][0][0]; k = math.cos(o[0] * RAD) * M
    xy = lambda p: ((p[1] - o[1]) * k, (o[0] - p[0]) * M)
    if s['k'] == 'Z': (cx, cy), t = (0, 0), s['at'][2]
    else:
        (cx, cy), w, d, t = box([xy(p) for i in main for a, _ in outline(E[i]) for p in a]); t = s['t'] if s.get('t') is not None else (t + s['q'] + 180) % 360 - 180
        if s['q'] % 180: w, d = d, w
        c, n = math.cos(t * RAD), math.sin(t * RAD)
        if s['k'] == 'F': cx, cy = cx + s['dx'] * c - s['dz'] * n, cy + s['dx'] * n + s['dz'] * c
    at = [round(o[0] - cy / M, 6), round(o[1] + cx / k, 6), round(t, 1)]
    if s['k'] == 'F': return {'at': at + [[round(s['w'] or w, 1), round(s['d'] or d, 1), s['h']]]}
    c, n = math.cos(t * RAD), math.sin(t * RAD); mine = lambda r: [((x - cx) * c + (y - cy) * n, (y - cy) * c - (x - cx) * n) for x, y in map(xy, r)]
    def ring(r, sign): r = thin(mine(r), s['tol']); r = r if area(r) * sign > 0 else r[::-1]; return [round(v, 1) for p in r for v in p]
    return {'at': at + [1], **{n_: [x for i in ids(v) for a, hs in outline(E[i]) for x in [ring(a, 1)] + [ring(h, -1) for h in hs if abs(area(mine(h))) > 12]] for n_, v in s['rings'].items()}}
if __name__ == '__main__':
    E = fetch(); out = {c: {n: {**site(s, E), **({'clear': [[a, b, x, b, x, z, a, z] for a, x, b, z in CLEAR[n]]} if n in CLEAR else {})} for n, s in l.items()} for c, l in SITES.items()}; here = os.path.dirname(os.path.abspath(__file__))
    js = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    open(os.path.join(here, 'sites.js'), 'w', encoding='utf8', newline='\n').write("// Made by sites.py: where each landmark stands and how large it really is. at: lat, lon, turn (degrees clockwise), size: a scale, or\n// [width, depth, height] in metres. The rest are outlines in metres round that spot, x along the turn; courts run the other way round;\n// clear: more ground where the map draws no blocks of its own.\n// Outlines © OpenStreetMap contributors, Open Database License.\nexport const SITES = {\n" + ''.join(f'  {c}: {{\n' + ''.join(f'    {js(n)}: {js(v)},\n' for n, v in l.items()) + '  },\n' for c, l in out.items()) + '};\n')
    for c, l in out.items():
        for n, v in l.items(): print(c, '|', n, v['at'], {k: [len(r) // 2 for r in x] for k, x in v.items() if k != 'at'})
