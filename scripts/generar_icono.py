"""Ícono original de la app del Atlas: aro de luz violeta/celeste (como el logo) y un latido dorado.
python3 scripts/generar_icono.py  -> img/app/icono-<n>.png, icono-mask-<n>.png, favicon.png"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S=1024
def capa(mask):
    W=S
    y,x=np.mgrid[0:W,0:W]/W-.5
    r=np.hypot(x,y)
    bg=np.zeros((W,W,4),np.float32)
    # fondo azul noche con halo violeta
    base=np.array([7,9,18],np.float32);halo=np.array([60,40,130],np.float32)
    k=np.clip(1-r/0.62,0,1)**2
    bg[...,:3]=base+halo*k[...,None]*.55;bg[...,3]=255
    im=Image.fromarray(bg.astype(np.uint8),'RGBA')
    esc=.78 if mask else 1.0  # zona segura para íconos adaptables
    R=int(S*.30*esc);c=S//2
    def aro(col,w,blur):
        L=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(L)
        d.ellipse([c-R,c-R,c+R,c+R],outline=col,width=w)
        return L.filter(ImageFilter.GaussianBlur(blur)) if blur else L
    for col,w,b in [((155,123,255,255),int(70*esc),60),((155,123,255,255),int(40*esc),22),((90,209,255,200),int(26*esc),10),((200,185,255,255),int(30*esc),0),((235,245,255,255),int(10*esc),0)]:
        im=Image.alpha_composite(im,aro(col,w,b))
    # brillo interior celeste
    L=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(L);ri=int(R*.82)
    d.ellipse([c-ri,c-ri,c+ri,c+ri],outline=(90,209,255,150),width=int(30*esc))
    im=Image.alpha_composite(im,L.filter(ImageFilter.GaussianBlur(26*esc)))
    # latido dorado que cruza el aro
    u=R/300
    pts=[(-330,0),(-120,0),(-80,-30),(-50,0),(-20,0),(10,95),(55,-215),(100,60),(130,0),(330,0)]
    P=[(c+px*u,c+py*u) for px,py in pts]
    for col,w,b in [((233,185,73,200),int(46*esc),26),((233,185,73,255),int(26*esc),6),((255,236,170,255),int(14*esc),0)]:
        L=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(L);d.line(P,fill=col,width=w,joint='curve')
        for p in (P[0],P[-1]):d.ellipse([p[0]-w/2,p[1]-w/2,p[0]+w/2,p[1]+w/2],fill=col)
        im=Image.alpha_composite(im,L.filter(ImageFilter.GaussianBlur(b)) if b else L)
    if not mask:  # esquinas redondeadas
        m=Image.new('L',(S,S),0);ImageDraw.Draw(m).rounded_rectangle([0,0,S-1,S-1],radius=int(S*.22),fill=255)
        im.putalpha(m)
    return im
a=capa(False);b=capa(True)
for n in (512,192,180):a.resize((n,n),Image.LANCZOS).save(f'img/app/icono-{n}.png',optimize=True)
for n in (512,192):b.resize((n,n),Image.LANCZOS).save(f'img/app/icono-mask-{n}.png',optimize=True)
a.resize((64,64),Image.LANCZOS).save('img/app/favicon.png',optimize=True)
a.resize((1024,1024)).save('/tmp/claude-0/s/884395726341/scratchpad/icono_grande.png')
print('ok')
