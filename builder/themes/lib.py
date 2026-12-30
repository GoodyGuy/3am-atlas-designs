import os as _o
D=_o.path.dirname(_o.path.dirname(_o.path.abspath(__file__))).replace('\\','/')+'/'
import json,html
C=json.load(open(D+'src/cities.json')); N=json.load(open(D+'src/notes.json')); CR=json.load(open(D+'src/credits.json')); by={c['id']:c for c in C}
P='../core/img/places/'
def fam(name,files,wt='100 900',st=''):
    ext="unicode-range:U+0100-02BA,U+02BD-02C5,U+1E00-1E9F,U+20A0-20C0;"
    return ''.join(f'@font-face{{font-family:"{name}";font-weight:{wt};font-display:swap;{st}{ext if "ext" in f else ""}src:url("{f}") format("woff2")}}' for f in files)
def credits(ks): return ', '.join(f'<a href="{CR[k]["source"]}" target="_blank" rel="noopener">{CR[k]["place"]}</a> by {CR[k]["credit"].split(" from ")[0].replace(" [2]","")} ({CR[k]["license"]})' for k in ks)
def pic(k,alt=None,cls='',lazy=True): return f'<img src="{P}{k}.jpg" alt="{html.escape(alt or CR[k]["place"]+", "+CR[k]["city"])}"{" loading=lazy" if lazy else ""}{f" class={cls}" if cls else ""}>'
