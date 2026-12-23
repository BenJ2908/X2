# picture check: python gview.py X0 Y0 X1 Y1 scale out
import sys,pickle,numpy as np
from PIL import Image,ImageDraw
from cfg import *
X0,Y0,X1,Y1=map(float,sys.argv[1:5]);S=float(sys.argv[5]);out=sys.argv[6]
W=int((X1-X0)*S);H=int((Y1-Y0)*S);im=Image.new('RGB',(W,H),(70,110,150));d=ImageDraw.Draw(im)
COL=[(90,92,96),(170,80,70),(165,105,85),(130,125,118),(185,182,176),(200,192,178),(120,160,90),(140,170,105),(196,180,140),(190,190,120),(80,120,70),(100,170,110),(140,130,120),(215,195,140),(205,165,150),(160,160,165),(230,170,120),(120,120,130)]
R=pickle.load(open(OUT+'ground.pkl','rb'))
f=lambda a,ox,oy:[((x+ox-X0)*S,(Y1-(y+oy))*S) for x,y in a]
for (i,j),polys in R:
    ox=BOX[0]+i*100;oy=BOX[1]+j*100
    if ox>X1 or oy>Y1 or ox+100<X0 or oy+100<Y0:continue
    # holes are disjoint from other polys so paint big polygons first
    for m,rs,fl in sorted(polys,key=lambda p:-np.ptp(p[1][0][:,0])*np.ptp(p[1][0][:,1])):
        mk=Image.new('L',(1,1))
        d.polygon(f(rs[0],ox,oy),fill=COL[m])
    for m,rs,fl in polys:
        for r,q in zip(rs,fl):
            for k in np.nonzero(q)[0]:d.line(f([r[k],r[(k+1)%len(r)]],ox,oy),fill=(255,255,255) if q[k]==1 else (30,30,30),width=1)
B=pickle.load(open(OUT+'bld2.pkl','rb'))
kc=[(150,150,160),(190,95,75),(180,85,70),(205,120,80),(120,100,140),(60,160,120),(0,0,0),(255,0,255)]
for b in B:
    x0,y0,x1,y1=b['g'].bounds
    if x1<X0 or y1<Y0 or x0>X1 or y0>Y1:continue
    d.polygon(f(np.array(b['g'].exterior.coords),0,0),fill=kc[b['kind']])
    for r,(t,p) in zip(b['rings'],b['e']):
        r=np.asarray(r);n=len(t)
        for k in range(n):
            a=r[k];c=r[(k+1)%len(r)]
            col={0:None,1:(40,40,40),2:(255,240,0),3:(0,220,255)}[int(t[k])]
            if col:d.line(f([a,c],0,0),fill=col,width=1 if t[k]!=2 else 2)
for x,y,a in pickle.load(open(OUT+'park.pkl','rb'))['cars']:
    if X0<x<X1 and Y0<y<Y1:c,s=np.cos(a),np.sin(a);d.polygon(f([(x+c*u-s*v,y+s*u+c*v) for u,v in((2.1,.9),(-2.1,.9),(-2.1,-.9),(2.1,-.9))],0,0),fill=(20,40,160))
im.save(out)
