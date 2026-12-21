# Genera fondo.jpg (imagen original, hecha por código) para el modo Agrandar.
# Uso, desde la raíz del repo:  python scripts/generar_fondo.py
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import cairocffi as cairo, numpy as np, cv2, math, random
W,H=2400,1350; random.seed(7); np.random.seed(7)
cx,cy=W*0.56,H*0.56
# base: deep gradient + nebula at quarter size
q=(W//4,H//4)
yy,xx=np.mgrid[0:q[1],0:q[0]].astype(np.float32)
def blob(x,y,r,col,a):
    d=np.exp(-(((xx-x/4)**2+(yy-y/4)**2)/(2*(r/4)**2)))[...,None]
    return d*np.array(col,np.float32)*a
base=np.zeros((q[1],q[0],3),np.float32)+np.array([10,5,3],np.float32)  # BGR dark navy
base+=blob(cx,cy,H*.42,(95,30,25),.75)        # deep blue core
base+=blob(cx+W*.08,cy-H*.1,H*.3,(120,35,60),.55)  # violet
base+=blob(W*.15,H*.85,H*.35,(90,50,15),.45)  # teal-blue corner
base+=blob(W*.9,H*.15,H*.28,(110,30,80),.4)  # magenta top right
n=cv2.GaussianBlur(np.random.rand(q[1]//8,q[0]//8).astype(np.float32),(0,0),1.5)
n=cv2.resize(n,q,interpolation=cv2.INTER_CUBIC)[...,None]
base*=0.75+0.5*n
# vignette
v=np.clip(1.15-(((xx-q[0]*.56)/(q[0]*.75))**2+((yy-q[1]*.56)/(q[1]*.8))**2),0.25,1)[...,None]
base=np.clip(base*v,0,255).astype(np.uint8)
img=cv2.resize(base,(W,H),interpolation=cv2.INTER_CUBIC)

# filaments with cairo additive
surf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(surf)
c.set_operator(cairo.OPERATOR_ADD); c.set_line_cap(cairo.LINE_CAP_ROUND)
def field(x,y):
    dx,dy=x-cx,y-cy; r=math.hypot(dx,dy)+1e-3
    a=math.atan2(dy,dx)+math.pi/2
    a+=0.55*math.sin(x*.0021+y*.0013)+0.35*math.cos(y*.0031-x*.0009)
    a+=0.18*(r/(H*.5)-1)  # slight spiral
    return a
cols=[(0.55,0.75,1.0),(0.75,0.88,1.0),(0.45,0.55,1.0),(0.7,0.55,1.0),(0.95,0.97,1.0)]
for i in range(1900):
    t=random.random()*2*math.pi; r=H*random.triangular(0.30,0.95,0.42)
    x,y=cx+math.cos(t)*r*1.35,cy+math.sin(t)*r*.85
    col=random.choice(cols); al=random.uniform(.03,.12); lw=random.choice([.6,.8,1.0,1.4,2.2])
    if lw>2: al*=.6
    c.set_source_rgba(*col,al); c.set_line_width(lw); c.move_to(x,y)
    for s in range(random.randint(120,520)):
        a=field(x,y); x+=math.cos(a)*3.2; y+=math.sin(a)*3.2*.7
        c.line_to(x,y)
    c.stroke()
# sparks
for i in range(1300):
    t=random.random()*2*math.pi; r=H*random.triangular(0.25,1.0,0.45)
    x,y=cx+math.cos(t)*r*1.35,cy+math.sin(t)*r*.85
    warm=random.random()<.35; s=random.uniform(.6,2.2)
    c.set_source_rgba(*( (1,.78,.42) if warm else (.75,.9,1)),random.uniform(.35,.95))
    c.arc(x,y,s,0,7); c.fill()
# faint dot grid on lower band (perspective-ish)
for j in range(14):
    y=H*.78+j*j*2.4
    for k in range(-40,41):
        x=W/2+k*(28+j*5)
        if 0<x<W and y<H: c.set_source_rgba(.5,.7,1,.06+.01*j); c.arc(x,y,1.1,0,7); c.fill()
surf.flush()
L=np.ndarray((H,W,4),np.uint8,surf.get_data())[...,:3].copy()  # BGRA -> BGR
glow=cv2.resize(L,(W//4,H//4),interpolation=cv2.INTER_AREA)
glow=cv2.GaussianBlur(glow,(0,0),6); glow=cv2.resize(glow,(W,H),interpolation=cv2.INTER_LINEAR)
glow2=cv2.GaussianBlur(cv2.resize(L,(W//8,H//8),interpolation=cv2.INTER_AREA),(0,0),5); glow2=cv2.resize(glow2,(W,H))
out=cv2.add(img,L); out=cv2.addWeighted(out,1,glow,.9,0); out=cv2.addWeighted(out,1,glow2,.55,0)
# bokeh (quarter size blurred discs)
bk=np.zeros((H//4,W//4,3),np.uint8)
for i in range(22):
    x,y=random.randint(0,W//4),random.randint(0,H//4); r=random.randint(2,8)
    col=random.choice([(255,190,120),(255,150,170),(130,200,255)]); a=random.uniform(.08,.28)
    cv2.circle(bk,(x,y),r,tuple(int(v*a) for v in col),-1,cv2.LINE_AA)
bk=cv2.GaussianBlur(bk,(0,0),2.2); out=cv2.add(out,cv2.resize(bk,(W,H)))
# soften center so the model reads
m=np.exp(-(((xx-q[0]*.56)/(q[0]*.17))**2+((yy-q[1]*.56)/(q[1]*.26))**2))[...,None]
m=cv2.resize((1-0.6*m).astype(np.float32),(W,H))
out=(out*m[...,None] if m.ndim==2 else out*m).astype(np.uint8)
cv2.imwrite(os.path.join(ROOT,'fondo.jpg'),out,[cv2.IMWRITE_JPEG_QUALITY,86])
cv2.imwrite(os.path.join(ROOT,'fondo-preview.jpg'),cv2.resize(out,(1200,675)),[cv2.IMWRITE_JPEG_QUALITY,80])
import os;print(os.path.getsize('fondo.jpg'))
