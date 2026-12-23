# parking bays along streets + cars on parking lots
from common import *; from cfg import *
import pickle,time,collections as C,zlib
from shapely.ops import substring
t0=time.time();box=shapely.box(*PLAY).buffer(120)
N=fixnet(pickle.load(open(OUT+'net.pkl','rb')));E=N['E'];B=pickle.load(open(OUT+'bld2.pkl','rb'));W=pickle.load(open(OUT+'water.pkl','rb'))
rng=np.random.default_rng(7);H=lambda s:(zlib.crc32(str(s).encode())%1000)/1000
bg=np.array([b['g'] for b in B if b['base']==0],dtype=object);BT=shapely.STRtree(bg)
RC=('motorway','trunk','primary','secondary','tertiary','residential','living_street','unclassified','service')
R=[e for e in E if e['lev']==0 and (e['cl'] in RC or e['cl'] in('cycleway','rail'))]
rb=np.array([e['l'].buffer(e['w']/2 if e['cl'] in RC else 1.5 if e['cl']=='cycleway' else 3,cap_style='flat') for e in R],dtype=object);RT=shapely.STRtree(rb)
deg=C.Counter()
for e in E:
    if e['cl'] in RC:deg[e['a']]+=1;deg[e['b']]+=1
WT=shapely.STRtree([w['p'] for w in W['water']])
inf=load('infrastructure',['geometry','class']);ig=torrd(geoms(inf));ic=inf.column('class').to_pylist()
cr=shapely.STRtree([g for g,c in zip(ig,ic) if c in('crossing','bus_stop','traffic_signals')])
tr=load('land',['geometry','class']);tg=shapely.STRtree([g for g,c in zip(torrd(geoms(tr)),tr.column('class').to_pylist()) if c=='tree'])
bays=[];cars=[]
def rect(p,q,o0,o1):
    d=(q-p)/max(1e-6,np.hypot(*(q-p)));n=np.array([d[1],-d[0]]);return shapely.Polygon([p+n*o0,q+n*o0,q+n*o1,p+n*o1])
SL=6.0
for ei,e in enumerate(R):
    if e['cl'] not in('residential','unclassified','tertiary','living_street') or e['w']<3 or not e['l'].intersects(box):continue
    l=e['l'];L=l.length;s0=9 if deg[e['a']]>2 else 0;s1=L-(9 if deg[e['b']]>2 else 0);n=int((s1-s0)/SL)
    if n<1:continue
    nm=e['name'] or str(ei);h=H(nm)
    for side in(1,-1):
        if e['cl']=='tertiary' and h>.55:continue
        if e['w']<4.4 and side==(1 if h>.5 else -1):continue
        if e['cl']=='living_street' and h>.6:continue
        ok=[]
        for k in range(n):
            a=np.array(l.interpolate(s0+k*SL).coords[0]);b=np.array(l.interpolate(s0+(k+1)*SL).coords[0])
            if np.hypot(*(b-a))<SL*.985:ok.append(None);continue
            o=e['w']/2;r=rect(a,b,side*(o+.05),side*(o+3.35));r2=rect(a,b,side*(o+.15),side*(o+2.2))
            bad=len(BT.query(r,predicate='intersects')) or len(WT.query(r,predicate='intersects')) or len(cr.query(r.centroid,predicate='dwithin',distance=7.5))
            if not bad:bad=any(R[i] is not e and not(R[i]['name']==e['name'] and R[i]['cl']==e['cl'] and abs(1)==1 and rb[i].intersection(r2).area<.8) for i in RT.query(r2,predicate='intersects'))
            ok.append(None if bad else (a,b))
        k=0
        while k<n:
            if ok[k] is None:k+=1;continue
            j=k
            while j<n and ok[j] is not None:j+=1
            if j-k>=2:
                o=e['w']/2;pts=[ok[i][0] for i in range(k,j)]+[ok[j-1][1]];P=np.array(pts);d=np.gradient(P,axis=0);d/=np.hypot(d[:,0],d[:,1])[:,None];nn=np.column_stack([d[:,1],-d[:,0]])*side
                bays.append(shapely.Polygon(np.vstack([P+nn*(o-.1),(P+nn*(o+2.1))[::-1]])))
                for i in range(k,j):
                    a,b=ok[i]
                    if rng.random()<.74:
                        dd=(b-a)/SL;m=(a+b)/2+np.array([dd[1],-dd[0]])*side*(o+1.08)+dd*rng.uniform(-.35,.35);cars.append((m[0],m[1],np.arctan2(dd[1]*side,dd[0]*side)))
            k=j
print('bays',len(bays),'street cars',len(cars),round(time.time()-t0,1),flush=True)
# lots
lots=[shapely.make_valid(g) for g,c in zip(ig,ic) if c=='parking' and g.geom_type in('Polygon','MultiPolygon') and g.intersects(box)];LT=shapely.STRtree(lots);n0=len(cars);seen={}
for ei,e in enumerate(R):
    if e['cl']!='service':continue
    for li in LT.query(e['l'],predicate='intersects'):
        l=e['l'].intersection(lots[li])
        for l in getattr(l,'geoms',[l]):
            if l.geom_type!='LineString' or l.length<9:continue
            for k in range(int((l.length-4)/2.65)):
                s=2+k*2.65+1.3;a=np.array(l.interpolate(s-.3).coords[0]);b=np.array(l.interpolate(s+.3).coords[0]);d=b-a;d/=max(1e-6,np.hypot(*d));m=(a+b)/2
                for side in(1,-1):
                    nn=np.array([d[1],-d[0]])*side;c=m+nn*(e['w']/2+2.55);q=shapely.Polygon([c-d*1.0-nn*2.1,c+d*1.0-nn*2.1,c+d*1.0+nn*2.1,c-d*1.0+nn*2.1])
                    if not lots[li].buffer(.4).contains(q) or len(BT.query(q,predicate='intersects')) or any(R[i] is not e and rb[i].intersection(q).area>.3 for i in RT.query(q,predicate='intersects')):continue
                    key=(int(c[0]//2.4),int(c[1]//2.4))
                    if any((key[0]+i,key[1]+j) in seen and np.hypot(*(seen[key[0]+i,key[1]+j]-c))<2.45 for i in(-1,0,1) for j in(-1,0,1)):continue
                    if rng.random()<.6:seen[key]=c;f=1 if rng.random()<.65 else -1;cars.append((c[0],c[1],np.arctan2(nn[1]*f,nn[0]*f)))
print('lot cars',len(cars)-n0,round(time.time()-t0,1))
pickle.dump(dict(bays=bays,cars=np.array(cars)),open(OUT+'park.pkl','wb'))
