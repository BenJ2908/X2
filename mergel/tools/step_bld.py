# buildings: merge parts, simplify, party walls, roofs, fronts, usage, signs, passages
from common import *; from cfg import *
import pickle,time,collections as C
from shapely.strtree import STRtree
from scipy import ndimage as ndi
t0=time.time();box=shapely.box(*BOX)
L2=np.load(OUT+'land2.npy');hx0,hy0,hs=174500,313800,2.0
def terr(x,y):return ndi.map_coordinates(L2,[(np.asarray(y)-hy0)/hs,(np.asarray(x)-hx0)/hs],order=1,mode='nearest')
q=load('lod13');qg=shapely.make_valid(shapely.force_2d(geoms(q,'geom')));cen=shapely.centroid(qg)
inb=shapely.contains(box,cen)&(shapely.area(qg)>1.5)
qi=np.nonzero(inb)[0];cols={c:q.column(c).to_pylist() for c in('identificatie','height','base_height','dak_type','bouwjaar','gebruiksdoel')}
p=load('pand',['identificatie','b3_h_maaiveld','b3_h_nok','b3_bouwlagen','oorspronkelijkbouwjaar','b3_opp_dak_plat','b3_opp_dak_schuin'])
pk={k[-16:]:i for i,k in enumerate(p.column('identificatie').to_pylist())};pc_={c:p.column(c).to_pylist() for c in p.schema.names}
byp=C.defaultdict(list)
for i in qi:byp[cols['identificatie'][i][-16:]].append(i)
# landmarks that get hand-made models: any pand containing one of these points
LM={}
import landmarks_list as LL
LT=STRtree(qg)
for name,pts in LL.POINTS.items():
    for x,y in pts:
        for i in LT.query(shapely.Point(x,y),predicate='intersects'):LM[cols['identificatie'][i][-16:]]=name
print('landmark pands',len(LM),C.Counter(LM.values()))
P=[]  # dict per final part
for pid,ids in byp.items():
    k=pk.get(pid);yr=(pc_['oorspronkelijkbouwjaar'][k] if k is not None else None) or cols['bouwjaar'][ids[0]] or 1960
    if yr>2030 or yr<900:yr=1960
    gl=pc_['b3_h_maaiveld'][k] if k is not None else None;nok=pc_['b3_h_nok'][k] if k is not None else None
    parts=[[qg[i],float(cols['height'][i]),qg[i].area] for i in ids]
    lm=LM.get(pid)
    if not lm and len(parts)>1:
        parts.sort(key=lambda a:-a[2]);ch=True
        while ch and len(parts)>1:
            ch=False
            for i in range(len(parts)-1,0,-1):
                best=None
                for j in range(len(parts)):
                    if j==i:continue
                    dh=abs(parts[i][1]-parts[j][1])
                    if (dh<1.0 or parts[i][2]<5) and parts[i][0].distance(parts[j][0])<.05:
                        s=parts[i][0].intersection(parts[j][0]).length
                        if s>.4 and (best is None or s>best[0]):best=(s,j)
                if best:
                    j=best[1];a,b=parts[i],parts[j];u=shapely.union(a[0],b[0])
                    if u.geom_type=='Polygon':
                        big=max(a,b,key=lambda t:t[2]);h=(a[1]*a[2]+b[1]*b[2])/(a[2]+b[2]) if abs(a[1]-b[1])<1.0 else big[1]
                        parts[j]=[u,h,u.area];parts.pop(i);ch=True;break
    for g,h,a in parts:
        g=max(getattr(g,'geoms',[g]),key=lambda t:t.area)
        if g.geom_type!='Polygon' or g.area<(2.5 if lm else 8):continue
        P.append(dict(g=shapely.Polygon(g.exterior,[r for r in g.interiors if shapely.Polygon(r).area>12]),h=h,pid=pid,yr=int(yr),use=cols['gebruiksdoel'][ids[0]] or '',dak=cols['dak_type'][ids[0]],gl=gl,nok=nok,lm=lm,fl=pc_['b3_bouwlagen'][k] if k is not None else None))
print('parts after merge',len(P),round(time.time()-t0,1))
# drop free-standing garden sheds
g=np.array([a['g'] for a in P],dtype=object)
T=STRtree(g);ar=shapely.area(g);keep=np.ones(len(P),bool)
for i,a in enumerate(P):
    if ar[i]<13 and not a['lm'] and a['h']<3.6:keep[i]=False
P=[a for a,k in zip(P,keep) if k];g=g[keep]
try:gs=shapely.coverage_simplify(g,.45)
except Exception as e:print('cov',e);gs=shapely.simplify(g,.2)
gs=np.array([a if (a is not None and a.geom_type=='Polygon' and a.area>2) else b for a,b in zip(gs,g)],dtype=object)
for a,s in zip(P,gs):a['g']=shapely.Polygon(shapely.geometry.polygon.orient(s,1.0))    # drop courtyards < handled by ground; keep outer ring, CCW
for a,s in zip(P,gs):
    if s.interiors and s.area<.8*shapely.Polygon(s.exterior).area:
        a['g']=shapely.geometry.polygon.orient(s,1.0)
print('kept',len(P),'verts',sum(len(a['g'].exterior.coords)-1+sum(len(r.coords)-1 for r in a['g'].interiors) for a in P),round(time.time()-t0,1))
g=np.array([a['g'] for a in P],dtype=object);T=STRtree(g)
# OSM class
b=load('building',['geometry','class','subtype']);bg=torrd(geoms(b));bc=b.column('class').to_pylist();ctr=shapely.point_on_surface(g);BT=STRtree(bg)
for i,j in zip(*BT.query(ctr,predicate='within')):P[i]['osm']=bc[j]
# edges
Ei=[];M=[];N=[];Ln=[]
for i,a in enumerate(P):
    rings=[a['g'].exterior]+list(a['g'].interiors);a['rings']=[]
    for r in rings:
        c=np.array(r.coords)[:-1];n=len(c);a['rings'].append(c);d=np.roll(c,-1,0)-c;L=np.hypot(d[:,0],d[:,1]);L[L==0]=1e-6
        for k in range(n):Ei.append(i);M.append((c[k]+c[(k+1)%n])/2);N.append((d[k,1]/L[k],-d[k,0]/L[k]));Ln.append((c[k],c[(k+1)%n],L[k]))
Ei=np.array(Ei);M=np.array(M);N=np.array(N);LL_=np.array([l[2] for l in Ln]);A=np.array([l[0] for l in Ln]);B=np.array([l[1] for l in Ln])
print('edges',len(Ei))
nb=np.full((3,len(Ei)),-1)
for s,f in enumerate((.2,.5,.8)):
    pt=A+(B-A)*f+N*.28
    for e,j in zip(*T.query(shapely.points(pt),predicate='within')):
        if j!=Ei[e] and (nb[s,e]<0 or P[j]['h']>P[nb[s,e]]['h']):nb[s,e]=j
# roofs
ref=C.defaultdict(float)
for a in P:ref[a['pid']]=max(ref[a['pid']],a['h'])
eidx=C.defaultdict(list)
for e,i in enumerate(Ei):eidx[i].append(e)
for i,a in enumerate(P):
    es=eidx[i];vx=vy=0.;sh=0
    for e in es:
        j=nb[1,e]
        if j>=0 and P[j]['pid']!=a['pid'] and P[j]['h']>a['h']*.55:
            d=B[e]-A[e];t=2*np.arctan2(d[1],d[0]);vx+=np.cos(t)*LL_[e];vy+=np.sin(t)*LL_[e];sh+=LL_[e]
    ob=a['g'].minimum_rotated_rectangle;oc=np.array(ob.exterior.coords)[:4];d1,d2=oc[1]-oc[0],oc[2]-oc[1];l1,l2=np.hypot(*d1),np.hypot(*d2);long_=np.arctan2(*(d1 if l1>=l2 else d2)[::-1])
    rect=a['g'].area/max(ob.area,1e-6)
    conf=np.hypot(vx,vy)/max(sh,1e-6) if sh else 0
    th=long_
    if sh>4 and conf>.55:
        th=np.arctan2(vy,vx)/2+np.pi/2
        # snap to the box axes when close
        for base in(long_,long_+np.pi/2):
            dd=(th-base+np.pi/2)%np.pi-np.pi/2
            if abs(dd)<.2:th=base
    a['th']=float(th%np.pi);a['rect']=rect
    n=np.array([-np.sin(th),np.cos(th)]);c=np.vstack(a['rings']);dv=c@n;W=(dv.max()-dv.min())/2
    h=a['h'];main=h>=ref[a['pid']]-.6;tg=float(terr([ctr[i].x],[ctr[i].y])[0])
    # the terrain source sits 2.5 m above the NAP heights of the building data; keep the ground floor close to the street
    if a['nok'] is not None:a['nok']+=2.5
    gl=min(max(a['gl']+2.5,tg-2.2),tg+1.2) if a['gl'] is not None else tg
    rr=(a['nok']-gl) if a['nok'] is not None else h+1
    ind='industrie' in a['use'] or a.get('osm') in('industrial','warehouse')
    kind=0;he=hr=h;area=a['g'].area
    church=a.get('osm') in('church','cathedral','chapel','monastery') and a['yr']<1950
    if a['dak']=='slanted' and main and area<(2600 if church else 700) and h>3.4 and not (ind and area>400) and W>1.6 and not(a['yr']>1955 and h>12.5):
        if not(h<rr<h+(7 if church else 4.6)):rr=h+min(1.6,W*.25)
        We=W if rect>.72 else min(W,7.)
        hr=rr;he=(h-.7*hr)/.3;he=min(max(he,hr-We*1.55),hr-We*.42);he=max(he,2.4)
        if he<hr-.5:
            pit=(hr-he)/We;kind=1 if rect>.72 else 2
            if sh<1 and a['yr']<1950 and rect>.8 and area>70 and not church:kind=3
            elif 1650<a['yr']<1925 and pit>1.02 and We>3.4 and not church:kind=4
        else:he=hr=h
    if church and area<170 and h>20 and rect>.7:kind=5;he=h;hr=max(rr,h+1.6*W) if main else h+1.6*W
    a.update(kind=kind,he=float(he),hr=float(hr),W=float(W),gl=float(gl),nshare=sh)
print('roof kinds',C.Counter(a['kind'] for a in P),round(time.time()-t0,1))
# party / exposed edges
typ=np.ones(len(Ei),np.uint8);ph=np.zeros(len(Ei))
top=np.array([a['gl']+a['he'] for a in P]);rid=np.array([a['gl']+a['hr'] for a in P]);fl0=np.array([a['gl'] for a in P])
full=(nb>=0).all(0)
nt=np.where(nb>=0,top[np.maximum(nb,0)],-1e9);nr=np.where(nb>=0,rid[np.maximum(nb,0)],-1e9);mt=nt.min(0);mr=nr.min(0)
own=top[Ei];ownr=rid[Ei]
hid=full&(mt>=own-.35)&(mr>=ownr-.6);par=full&~hid&(mt>fl0[Ei]+.8)
typ[hid]=0;typ[par]=3;ph[par]=np.minimum(mt[par],own[par])-fl0[Ei][par]
# fronts: walk outward until a street or another building is hit
net=pickle.load(open(OUT+'net.pkl','rb'))['E']
st=[e['l'].buffer(max(2.2,e['w']/2+1.4),cap_style='flat') for e in net if e['cl'] in('residential','living_street','pedestrian','tertiary','secondary','primary','unclassified') and e['lev']==0]
ped=[e['l'].buffer(2.2,cap_style='flat') for e in net if e['cl'] in('service','footway') and e['lev']==0 and e['name']]
SW=STRtree(st+ped);act=typ==1;front=np.zeros(len(Ei),bool);fd=np.full(len(Ei),99.)
for d in(.8,2,3.5,5.5,8,11,14.5,18):
    ix=np.nonzero(act)[0];pt=shapely.points(M[ix]+N[ix]*d)
    s=np.unique(SW.query(pt,predicate='within')[0]);front[ix[s]]=True;fd[ix[s]]=d
    bl=np.unique(T.query(pt,predicate='within')[0]);act[ix[s]]=False;act[ix[bl]]=False
# squares count as street as well
lu=load('land_use',['geometry','class']);lg=torrd(geoms(lu));sq=[x for x,c in zip(lg,lu.column('class').to_pylist()) if c in('pedestrian','plaza') and x.geom_type in('Polygon','MultiPolygon')];QT=STRtree(sq)
ix=np.nonzero((typ==1)&~front)[0]
for d in(.6,2.5):front[ix[np.unique(QT.query(shapely.points(M[ix]+N[ix]*d),predicate='within')[0])]]=True
typ[(typ==1)&front]=2
print('edge types',C.Counter(typ.tolist()))
# usage of the ground floor + sign category from map places
USE=[('winkelfunctie',1),('bijeenkomstfunctie',2),('logiesfunctie',3),('kantoorfunctie',4),('industriefunctie',5),('gezondheidszorgfunctie',6),('onderwijsfunctie',7),('sportfunctie',8),('woonfunctie',9)]
CAT={'fashion_and_apparel_store':1,'shopping':1,'department_store':1,'second_hand_store':1,'restaurant':2,'casual_eatery':3,'fast_food_restaurant':4,'food_truck_stand':4,'bar':5,'brewery':5,'lounge':5,'dance_club':5,'cafe':6,'coffee_shop':6,'smoothie_juice_bar':6,'food_and_beverage_store':7,'hotel':8,'bed_and_breakfast':8,'lodging':8,'personal_or_beauty_service':9,'personal_care_and_beauty_store':9,'books_music_and_video_store':10,'library':10,'art_gallery':11,'museum':11,'arts_crafts_and_hobby_store':11,'pharmacy_and_drug_store':12,'electronics_store':13,'sporting_goods_store':14,'flowers_and_gifts_store':15,'hardware_home_and_garden_store':16,'toys_and_games_store':17,'convenience_store':18,'discount_store':18,'warehouse_club_store':18,'bank_or_credit_union':19,'financial_service':19,'real_estate_service':20,'vision_or_eye_care_clinic':21,'automotive_service':22,'vehicle_parts_store':22,'auto_dealer':22,'gas_station':23}
pl=load('place',['geometry','basic_category','confidence','operating_status']);pg=torrd(geoms(pl));pc=pl.column('basic_category').to_pylist();cf=pl.column('confidence').to_pylist();os_=pl.column('operating_status').to_pylist()
sel=[i for i in range(len(pc)) if pc[i] in CAT and cf[i]>.4 and os_[i]!='permanently_closed' and box.contains(pg[i])]
(a_,b_),dd=T.query_nearest(pg[sel],max_distance=7,return_distance=True,all_matches=False)
for x,j,d in sorted(zip(a_,b_,dd),key=lambda t:-t[2]):P[j]['cat']=CAT[pc[sel[x]]]
for a in P:
    u=[k for n,k in USE if n in a['use']];a['u']=u[0] if u else 0;a['dw']=9 in u
    if a.get('cat') and a['u'] in(0,9,4) and a['cat'] in(1,2,3,4,5,6,7,8,10):a['u']=2 if a['cat'] in(2,3,4,5,6) else 3 if a['cat']==8 else 1
    if a['u']==1 and not a.get('cat'):a['cat']=0
print('usage',C.Counter(a['u'] for a in P),'signed',sum(1 for a in P if a.get('cat')))
# passages: streets that run through a building
cor=[(k,e) for k,e in enumerate(net) if e['lev']==0 and e['cl'] not in('rail','track') and e['sub']!='parking_aisle']
CT=T.query([e['l'] for _,e in cor],predicate='intersects');pa=C.defaultdict(list)
for k,j in zip(*CT):
    e=cor[k][1];L=e['l'].intersection(g[j]).length
    if L>1.2 and P[j]['h']>3.6 and not P[j]['lm'] and P[j]['dak']!='x':pa[j].append((e['l'].buffer(min(max(e['w']/2+.5,1.3),4.2),cap_style='flat'),L,e['cl'],e['name']))
print('buildings with a passage',len(pa),[(n,c,round(L)) for v in list(pa.values())[:30] for (_,L,c,n) in v[:1]])
for j,v in pa.items():P[j]['pass']=shapely.union_all([x[0] for x in v])
e0=0
for a in P:
    a['e']=[]
    for c in a['rings']:
        n=len(c);a['e'].append((typ[e0:e0+n].copy(),ph[e0:e0+n].copy()));e0+=n
pickle.dump(P,open(OUT+'bld.pkl','wb'));print('done',round(time.time()-t0,1))
