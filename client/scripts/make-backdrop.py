# Ilova foni rasmlarini (backdrop.jpg, backdrop-wide.jpg) manba rasmdan (assets/backdrop-source.webp) qayta yasaydi: umumiy yumshatish + har piksel uchun kontrast >= 4.78 (matn #4A5B6C). Ishlatish: python3 client/scripts/make-backdrop.py
import numpy as np
from PIL import Image, ImageFilter
import os; SRC=os.path.join(os.path.dirname(__file__),'..','assets','backdrop-source.webp')
src=Image.open(SRC).convert('RGB')
BG=np.array([0xF4,0xF7,0xF8],dtype=np.float64)/255; TXT=np.array([0x4A,0x5B,0x6C],dtype=np.float64)/255
Y=np.array([0.2126,0.7152,0.0722])
def lin(c): c=np.asarray(c,dtype=np.float64); return np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4)
def srgb(l): l=np.clip(l,0,1); return np.where(l<=0.0031308,l*12.92,1.055*l**(1/2.4)-0.055)
LT=float(lin(TXT)@Y); BGL=lin(BG); LB=float(BGL@Y)
def matte(img, glob=0.35, ratio=4.8):
    l=lin(np.asarray(img,dtype=np.float64)/255); l=(1-glob)*l+glob*BGL  # umumiy yumshatish: fon bo'lib qoladi
    target=ratio*(LT+0.05)-0.05; L=l@Y
    t=np.clip((target-L)/(LB-L+1e-9),0,1); t=np.where(L<target,t,0.0)[...,None]  # faqat juda to'q piksellar yengillashadi
    l=(1-t)*l+t*BGL
    return Image.fromarray((srgb(l)*255+0.5).astype(np.uint8))
def contrast_min(img):
    L=lin(np.asarray(img,dtype=np.float64)/255)@Y; return (L.min()+0.05)/(LT+0.05), (LT+0.05)/(L.max()+0.05)
def worst_ratio(img):
    L=lin(np.asarray(img,dtype=np.float64)/255)@Y; return (L.min()+0.05)/(LT+0.05) if L.min()>LT else (LT+0.05)/(L.min()+0.05)
wide=matte(src); wide.save(os.path.join(os.path.dirname(__file__),'..','assets','backdrop-wide.jpg'),quality=84,optimize=True); print('wide',wide.size,'eng yomon kontrast',round(worst_ratio(wide),2))
PW,PH=720,1280; a=np.asarray(src,dtype=np.float64)
top=a[8:40,600:1100].mean(axis=(0,1)); mid=a[300:500,600:1100].mean(axis=(0,1)); bot=a[900:935,600:1100].mean(axis=(0,1))
canvas=np.zeros((PH,PW,3))
for y in range(PH):
    t=y/(PH-1); canvas[y,:]=(top*(1-t/0.45)+mid*(t/0.45)) if t<0.45 else (mid*(1-(t-0.45)/0.55)+bot*((t-0.45)/0.55))
base=Image.fromarray(canvas.astype(np.uint8))
def piece(box,scale,anchor,feather=0.5,pw=None):
    c=src.crop(box); w,h=c.size; c=c.resize((int(w*scale),int(h*scale)),Image.LANCZOS); w,h=c.size
    yy,xx=np.mgrid[0:h,0:w]; cx,cy=w/2,h*0.62
    d=np.sqrt(((xx-cx)/(w*0.52))**2+((yy-cy)/(h*0.62))**2)  # oval: markazda 1, chetga 0
    m=np.clip((1.0-d)/feather,0,1); m=m*m*(3-2*m)  # smoothstep
    mask=Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))
    x,y=anchor; x=x if x>=0 else PW-w+(x+1); y=y if y>=0 else PH-h+(y+1)
    base.paste(c,(x,y),mask)
piece((0,470,620,941),0.64,(0,-300))
piece((1060,470,1672,941),0.64,(-1,-300))
piece((40,40,330,190),0.75,(8,60),feather=0.9)   # o'sish chizig'i (tepa chap)
piece((1480,20,1672,170),0.8,(-8,60),feather=0.9) # ko'chat (tepa o'ng)
port=matte(base); port.save(os.path.join(os.path.dirname(__file__),'..','assets','backdrop.jpg'),quality=84,optimize=True); print('portrait',port.size,'eng yomon kontrast',round(worst_ratio(port),2))
import os; print(os.path.getsize(os.path.join(os.path.dirname(__file__),'..','assets','backdrop.jpg'))//1024,'KB',os.path.getsize(os.path.join(os.path.dirname(__file__),'..','assets','backdrop-wide.jpg'))//1024,'KB')
