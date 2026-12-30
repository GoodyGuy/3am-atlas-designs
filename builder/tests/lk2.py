import sys; from PIL import Image
ns=sys.argv[1].split(','); ids=sys.argv[2].split(','); W=620;H=388; m=196
c=Image.new('RGB',((W+m+12)*(2 if len(ids)>1 else 1),(H+6)*len(ns)*((len(ids)+1)//2)),'#777')
for a,n in enumerate(ns):
  for i,k in enumerate(ids):
    x=(i%2)*(W+m+12); y=(a*((len(ids)+1)//2)+i//2)*(H+6)
    c.paste(Image.open(f'L{n}d{k}.png').convert('RGB').resize((W,H)),(x,y)); c.paste(Image.open(f'L{n}m{k}.png').convert('RGB').resize((194,388)),(x+W+4,y))
c.save('lk.png')
