# Small pictures as knitting: every pixel of a tiny picture becomes one stitch of wool.
import numpy as np
from PIL import Image
def knit(im,out,cw=13,ch=10,seed=1):
    a=np.asarray(im.convert('RGB')).astype(float)/255; H,W,_=a.shape; yy,xx=np.mgrid[0:H*ch,0:W*cw]; fx=(xx+.5)/cw; col=np.minimum(fx.astype(int),W-1); fx=fx-np.floor(fx); s=np.abs(fx-.5)*2; best=np.full(xx.shape,-1.); C=np.zeros(xx.shape+(3,)); rg=np.random.default_rng(seed); tint=1+(rg.random((H+2,W,1))-.5)*.09
    for k in (-1,0,1):
        r=(yy//ch)+k; y=(yy+.5)/ch-r            # 0 top … 1 bottom of stitch r, legs run past both ends
        ax,ay,bx,by=.80,-.42,.20,1.02; px=(s-ax)*.5*cw/ch; py=y-ay; dx=(bx-ax)*.5*cw/ch; dy=by-ay; L=dx*dx+dy*dy; t=np.clip((px*dx+py*dy)/L,.1,.9); d=np.hypot(px-t*dx,py-t*dy)/.33; h=np.sqrt(np.clip(1-d*d,0,1))*(.72+.28*np.sin(np.pi*t))
        ply=.5+.5*np.sin((t*3.1+np.where(fx<.5,1,-1)*(px-t*dx)*2.2)*2*np.pi); q=(h>best)&(d<1); rr=np.clip(r,0,H-1); best=np.where(q,h,best); lit=(.5+.55*h+.09*ply*h)[...,None]; C=np.where(q[...,None],a[rr,col]*tint[rr,col]*lit,C)
    C=np.where((best<0)[...,None],a[np.clip(yy//ch,0,H-1),col]*.36,C); C+=(rg.random(xx.shape)[...,None]-.5)*.045; Image.fromarray((np.clip(C,0,1)*255).astype('uint8')).save(out,quality=72)
