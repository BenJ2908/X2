# water polygons with levels + land-only terrain on a 5 m grid
from common import *; from cfg import *
import pickle,time
from scipy import ndimage as ndi
from skimage.draw import polygon as skpoly
t0=time.time()
box=shapely.box(*BOX)
H=np.load(D+'t2.npy').astype(np.float32); hx0,hy0,hs=174500,313800,2.0
def samp(a,x,y):return ndi.map_coordinates(a,[(np.asarray(y)-hy0)/hs,(np.asarray(x)-hx0)/hs],order=1,mode='nearest')
w=load('water');g=torrd(geoms(w));sub=w.column('subtype').to_pylist();cls=w.column('class').to_pylist();nm=[(n or {}).get('primary') if n else None for n in w.column('names').to_pylist()]
MAAS=46.45
# Jeker long profile: monotone fall along its centre line
jk=[]
for a,s,c,n in zip(g,sub,cls,nm):
    if n and n.startswith('Jeker') and a.geom_type=='LineString':
        b=a.intersection(box.buffer(200))
        for l in getattr(b,'geoms',[b]):
            if l.geom_type=='LineString' and l.length>5:jk.append(l)
low=ndi.minimum_filter(H,5)
JP=[]
for l in jk:
    n=max(2,int(l.length/6));JP+=[(l.interpolate(i/(n-1),normalized=True)) for i in range(n)]
jx=np.array([p.x for p in JP]);jy=np.array([p.y for p in JP]);jz=samp(low,jx,jy)
# order by distance from the south-west (the stream only runs SW -> NE here)
key=(jx-174600)*.55+(jy-313900)*.83;o=np.argsort(key);jx,jy,jz=jx[o],jy[o],jz[o]
jz=ndi.median_filter(jz,31);jz=np.minimum.accumulate(jz);jz=np.maximum(ndi.gaussian_filter1d(jz,12),MAAS)
print('jeker pts',len(jx),'from',jz[0],'to',jz[-1])
from scipy.spatial import cKDTree
JT=cKDTree(np.column_stack([jx,jy]))
items=[]
for a,s,c,n in zip(g,sub,cls,nm):
    if not a.intersects(box):continue
    if a.geom_type in('Polygon','MultiPolygon'):
        if c=='fish_pass':continue
        items.append([shapely.make_valid(a).intersection(box),s,c,n])
    elif a.geom_type=='LineString' and s in('stream','canal','river') and c not in('drain','fairway','fish_pass'):
        wd=2.4 if n and 'jeker' in n.lower() else 1.1
        items.append([a.intersection(box).buffer(wd,cap_style='flat',quad_segs=2),s,c,n,1])
items.sort(key=lambda i:(len(i)>4,i[1]!='river',-i[0].area))
done=[];tree_u=None;out=[]
acc=shapely.Polygon()
for it in items:
    p=it[0].difference(acc.buffer(.05)) if not acc.is_empty else it[0]
    p=shapely.set_precision(p,.05)
    parts=[q for q in getattr(p,'geoms',[p]) if q.geom_type=='Polygon' and q.area>25]
    if not parts:continue
    acc=shapely.union(acc,shapely.union_all(parts))
    for q in parts:
        c=np.array(q.exterior.coords)[:,:2];x0,y0,x1,y1=q.bounds
        st=max(2,min(10,(q.area**.5)/10));X,Y=np.meshgrid(np.arange(x0,x1+st,st),np.arange(y0,y1+st,st));m=shapely.contains_xy(q,X.ravel(),Y.ravel());v=samp(H,X.ravel()[m],Y.ravel()[m])
        if v.size<3:v=samp(low,c[:,0],c[:,1])
        d,_=JT.query([[q.centroid.x,q.centroid.y]]+[list(k) for k in c[::max(1,len(c)//12)]])
        kind='river' if it[1]=='river' else 'canal' if it[1]=='canal' else 'pond'
        lev=float(np.percentile(v,8))
        if it[1]=='river':lev=MAAS;typ='const'
        elif np.median(d)<9 and it[1] not in('canal',):typ='jeker';kind='stream'
        elif it[1]=='stream' or len(it)>4:typ='dtm';kind='stream'
        else:typ='const'
        out.append(dict(p=q,kind=kind,typ=typ,lev=lev,name=it[3],area=q.area))
def level(o,x,y):
    if o['typ']=='const':return np.full(len(np.atleast_1d(x)),o['lev'])
    if o['typ']=='jeker':
        d,i=JT.query(np.column_stack([x,y]),k=6);w_=1/(d+1);return (jz[i]*w_).sum(1)/w_.sum(1)
    return samp(low,x,y)-.15
mask=np.zeros(H.shape,bool)
def fill(poly,m):
    x0,y0,x1,y1=poly.bounds;c0=max(0,int((x0-hx0)/hs)-1);r0=max(0,int((y0-hy0)/hs)-1);c1=min(m.shape[1],int((x1-hx0)/hs)+3);r1=min(m.shape[0],int((y1-hy0)/hs)+3)
    if c1<=c0 or r1<=r0:return
    t=np.zeros((r1-r0,c1-c0),bool)
    def ring(r,val):
        c=np.array(r.coords)[:,:2];rr,cc=skpoly((c[:,1]-hy0)/hs-r0,(c[:,0]-hx0)/hs-c0,t.shape);t[rr,cc]=val
    ring(poly.exterior,True)
    for i in poly.interiors:ring(i,False)
    m[r0:r1,c0:c1]|=t
for o in out:fill(o['p'],mask)
near=ndi.binary_dilation(mask,iterations=1)
idx=ndi.distance_transform_edt(near,return_distances=False,return_indices=True)
L=H[idx[0],idx[1]]
med=ndi.median_filter(L,size=3);sm=ndi.gaussian_filter(med,1.6)
gy,gx=np.gradient(ndi.gaussian_filter(L,1.0),hs);slope=np.hypot(gx,gy);k=np.clip((slope-.12)/.25,0,1)
L2=(sm*(1-k)+L*k).astype(np.float32);np.save(OUT+'land2.npy',L2)
xs=BOX[0]+np.arange(NX)*GRID;ys=BOX[1]+np.arange(NY)*GRID;GX,GY=np.meshgrid(xs,ys)
T=samp(ndi.uniform_filter(L2,3),GX,GY).astype(np.float32);np.save(OUT+'terrain.npy',T)
for o in out:
    c=np.array(o['p'].exterior.coords)[:,:2];o['zmin']=float(level(o,c[:,0],c[:,1]).min())
pickle.dump(dict(water=out,union=acc,jeker=(jx,jy,jz)),open(OUT+'water.pkl','wb'))
print('bodies',len(out),'terrain',T.shape,T.min(),T.max(),'time',round(time.time()-t0,1))
for o in sorted(out,key=lambda o:-o['area'])[:22]:print(o['kind'],o['typ'],round(o['area']),round(o['lev'],2),o['name'])
