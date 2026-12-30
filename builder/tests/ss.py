import sys; from PIL import Image
ns=sys.argv[1].split(','); c=Image.new('RGB',((560+200+152+10)*2,272*((len(ns)+1)//2)),'#777')
for i,n in enumerate(ns):
    x=(i%2)*922; y=(i//2)*272
    for k,w,dx in [('s',560,0),('t',200,564),('p',150,768)]:
        im=Image.open(f'S{n}{k}.png').convert('RGB'); c.paste(im.resize((w,int(im.height*w/im.width))),(x+dx,y))
c.save('lk.png')
