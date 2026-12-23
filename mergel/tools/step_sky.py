# sky visibility (ambient light) on a 2.5 m grid from building heights + far ground colour map
from cfg import *; import numpy as np,pickle,time
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
t0=time.time();S=2.5;W=int((BOX[2]-BOX[0])/S);H=int((BOX[3]-BOX[1])/S)
B=pickle.load(open(OUT+'bld2.pkl','rb'));im=Image.new('F',(W*2,H*2),0);d=ImageDraw.Draw(im)
for b in sorted(B,key=lambda b:b['h']):
    if b['base']:continue
    d.polygon([((x-BOX[0])/S*2,(y-BOX[1])/S*2) for x,y in np.asarray(b['rings'][0])],fill=float(b['h'] if b['kind']!=7 else 12))
h=np.asarray(im,np.float32).reshape(H,2,W,2).max((1,3));T=np.load(OUT+'terrain2.npy');yy,xx=np.mgrid[0:H,0:W];t=ndi.map_coordinates(T,[(yy+.5)*S/GRID,(xx+.5)*S/GRID],order=1).astype(np.float32)
top=t+h;occ=h>0;vis=np.zeros_like(t);n=16;pad=26;tp=np.pad(top,pad,mode='edge')
for k in range(n):
    a=2*np.pi*k/n;m=np.zeros_like(t)
    for r in(1,1.7,2.7,4,6,9,13,19,25):
        dx,dy=int(round(np.cos(a)*r)),int(round(np.sin(a)*r));s=tp[pad+dy:pad+dy+H,pad+dx:pad+dx+W];m=np.maximum(m,(s-t-1.2)/(np.hypot(dx,dy)*S))
    vis+=1/(1+m*m)
vis/=n
# cells under buildings: take the brightest neighbour so walls sample street light, then smooth lightly
v=np.where(occ,0,vis);w=(~occ).astype(np.float32)
for r in(3,5,9):
    vv=ndi.uniform_filter(v*1.,r)/np.maximum(ndi.uniform_filter(w,r),1e-3);v=np.where((w>0),v,np.where(ndi.uniform_filter(w,r)>.01,vv,0));w=np.maximum(w,(ndi.uniform_filter(w,r)>.01).astype(np.float32))
v=np.where(w>0,v,.35);v=ndi.gaussian_filter(v,.6);Image.fromarray((np.clip(v,0,1)*255).astype(np.uint8)[::-1]).save(OUT+'sky.webp',quality=72,method=6)
import os;print('sky',W,H,os.path.getsize(OUT+'sky.webp'),round(time.time()-t0,1),'mean',v.mean(),'centre',v[int((317850-BOX[1])/S),int((176420-BOX[0])/S)])
