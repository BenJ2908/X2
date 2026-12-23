# trees, lamps, street furniture, terraces, walls, crossings, signals
from common import *; from cfg import *
import pickle,time,collections as C,zlib
from shapely.ops import substring
t0=time.time();play=shapely.box(*PLAY).buffer(150);box=shapely.box(*BOX)
N=fixnet(pickle.load(open(OUT+'net.pkl','rb')));E=N['E'];B=pickle.load(open(OUT+'bld2.pkl','rb'));W=pickle.load(open(OUT+'water.pkl','rb'));PK=pickle.load(open(OUT+'park.pkl','rb'));GR=pickle.load(open(OUT+'ground.pkl','rb'))
rng=np.random.default_rng(11);H=lambda s:(zlib.crc32(str(s).encode())%1000)/1000
import step_ground as SG
OLD=SG.OLD
gp=[];gm=[]
for (i,j),ps in GR:
    o=np.array([BOX[0]+i*100,BOX[1]+j*100])
    for m,rs,_ in ps:gp.append(shapely.Polygon(rs[0]+o,[r+o for r in rs[1:]]));gm.append(m)
gm=np.array(gm);GT=shapely.STRtree(gp)
def mat(P):
    P=np.atleast_2d(np.asarray(P,float));r=np.full(len(P),-1);a,b=GT.query(shapely.points(P),predicate='intersects');r[a]=gm[b];return r
bg=np.array([b['g'] for b in B if b['base']==0],dtype=object);BT=shapely.STRtree(bg)
def free(P,d):
    P=np.atleast_2d(np.asarray(P,float));ok=np.ones(len(P),bool);a,_=BT.query(shapely.points(P),predicate='dwithin',distance=d);ok[a]=False;return ok
RC=('motorway','trunk','primary','secondary','tertiary','residential','living_street','unclassified','service')
RD=[e for e in E if e['cl'] in RC and e['lev']==0];RT=shapely.STRtree([e['l'] for e in RD]);rw=np.array([e['w']/2 for e in RD])
def offroad(P,d):
    P=np.atleast_2d(np.asarray(P,float));ok=np.ones(len(P),bool);pt=shapely.points(P);a,b=RT.query(pt,predicate='dwithin',distance=12)
    if len(a):
        dd=shapely.distance(pt[a],np.array([RD[i]['l'] for i in b],dtype=object));bad=dd<rw[b]+d;ok[a[bad]]=False
    return ok
bay=shapely.STRtree(PK['bays'])
def offbay(P):
    P=np.atleast_2d(np.asarray(P,float));ok=np.ones(len(P),bool);a,_=bay.query(shapely.points(P),predicate='dwithin',distance=.35);ok[a]=False;return ok
inf=load('infrastructure',['geometry','class','source_tags','height','names']);ig=torrd(geoms(inf));ic=np.array(inf.column('class').to_pylist());it=[dict(s) if s else {} for s in inf.column('source_tags').to_pylist()];inn=shapely.intersects(play,ig)
# ---- lamps
lam=[];LS={'motorway':0,'trunk':38,'primary':34,'secondary':34,'tertiary':32,'residential':34,'living_street':30,'unclassified':38,'service':0,'pedestrian':26,'footway':0,'cycleway':0}
for e in E:
    st=LS.get(e['cl'],0)
    if e['lev']!=0 or not st or not e['l'].intersects(play) or e['l'].length<9:continue
    l=e['l'];L=l.length;n=max(1,int(L/st));sd=1 if H(e['name'] or 'x')>.5 else -1
    for k in range(n):
        s=(k+.5)*L/n;p=np.array(l.interpolate(s).coords[0]);q=np.array(l.interpolate(min(L,s+.5)).coords[0])-np.array(l.interpolate(max(0,s-.5)).coords[0]);q/=max(1e-6,np.hypot(*q));old=OLD.contains(shapely.Point(p))
        for side in((sd if k%2 else -sd),(-sd if k%2 else sd)):
            nn=np.array([q[1],-q[0]])*side;o=e['w']/2+(.55 if e['cl']!='pedestrian' else -.6);c=p+nn*o
            if not offbay([c])[0]:c=p+nn*(o+2.25)
            if e['cl']=='pedestrian' and not free([c],.35)[0]:c=c-nn*.5
            if not free([c],.3)[0] or (e['cl']!='pedestrian' and not offroad([c],.3)[0]) or mat([c])[0] in(-1,0,17):continue
            t=0 if old and e['cl'] not in('primary','secondary','trunk') else 2 if e['cl'] in('trunk','primary','secondary') else 1
            lam.append((c[0],c[1],np.arctan2(-nn[1],-nn[0]),t));break
for g,c,i in zip(ig,ic,inn):
    if c=='street_lamp' and i and not any(abs(a[0]-g.x)<8 and abs(a[1]-g.y)<8 for a in lam):lam.append((g.x,g.y,0,0 if OLD.contains(g) else 1))
lam=np.array(lam);print('lamps',len(lam),C.Counter(lam[:,3]),round(time.time()-t0,1),flush=True)
# ---- trees: kind 0 plane 1 lime 2 poplar 3 conifer 4 small 5 bush
T=[]
la=load('land',['geometry','class']);lg=torrd(geoms(la));lc=np.array(la.column('class').to_pylist())
riv=shapely.union_all([w['p'] for w in W['water'] if w['kind']=='river']);shapely.prepare(riv)
p=np.array([(g.x,g.y) for g,c in zip(lg,lc) if c=='tree' and box.contains(g)]);p=p[free(p,.8)&offroad(p,.35)];rd2=shapely.distance(shapely.points(p),riv)
for (x,y),d in zip(p,rd2):T.append((x,y,0 if d<70 or rng.random()<.3 else 1,rng.uniform(.8,1.15)))
nmap=len(T)
def jit(poly,s,pr):
    x0,y0,x1,y1=poly.bounds;X,Y=np.meshgrid(np.arange(x0,x1+s,s),np.arange(y0,y1+s,s));q=np.column_stack([X.ravel(),Y.ravel()])+rng.uniform(-.42*s,.42*s,(X.size,2));q=q[rng.random(len(q))<pr];return q[shapely.contains_xy(poly,q[:,0],q[:,1])] if len(q) else q
for g,c in zip(lg,lc):
    if c=='tree_row' and g.intersects(box):
        for k in range(int(g.length/9)+1):q=g.interpolate(k*9);T.append((q.x,q.y,1,rng.uniform(.85,1.1)))
gu=C.defaultdict(list)
for q,m in zip(gp,gm):gu[int(m)].append(q)
def scatter(m,s,pr,f,cl=1.6):
    n=0
    for q in gu[m]:
        if q.area<25:continue
        a=jit(q,s,pr)
        if len(a):
            a=a[free(a,cl)&offroad(a,.9)]
            for x,y in a:T.append((x,y,*f(x,y)));n+=1
    print(' scatter',m,n)
def woods(x,y):r=rng.random();return (2 if r<.12 else 0 if r<.5 else 1 if r<.86 else 3,rng.uniform(.75,1.25))
scatter(10,8.6,.92,woods,2.2)
scatter(7,17,.36,lambda x,y:(4 if rng.random()<.52 else 5 if rng.random()<.7 else 3,rng.uniform(.7,1.2)))
lu=load('land_use',['geometry','class']);ug=torrd(geoms(lu));park=[shapely.make_valid(g).intersection(box) for g,c in zip(ug,lu.column('class').to_pylist()) if c in('park','garden','cemetery','grass','village_green','nature_reserve') and g.intersects(box) and g.geom_type!='Point']
PT=shapely.STRtree(park)
def ingr(x,y):return (rng.choice([0,1,1,2,4]),rng.uniform(.8,1.2))
for q in gu[6]:
    if q.area<120:continue
    a=jit(q,21,.33)
    if len(a):
        a=a[free(a,3)&offroad(a,1.6)]
        for x,y in a:T.append((x,y,*ingr(x,y)))
# street trees between parking bays
cars=PK['cars'];CT=shapely.STRtree(shapely.points(cars[:,:2]));drop=set();ns=0
for b in PK['bays']:
    c=np.array(b.exterior.coords);n=(len(c)-1)//2;a=c[:n];o=c[n:2*n][::-1];mid=(a+o)/2;L=shapely.LineString(mid)
    if H(int(L.centroid.x/60)*977+int(L.centroid.y/60))>.55:continue
    for s in np.arange(6,L.length-3,18):
        q=L.interpolate(s)
        T.append((q.x,q.y,1 if H(int(q.x/90))>.4 else 4,rng.uniform(.6,.85)));ns+=1
        for k in CT.query(q,predicate='dwithin',distance=3.1):drop.add(int(k))
cars=np.delete(cars,list(drop),0)
T=np.array(T,float);k=np.unique(np.round(T[:,:2]/2.2),axis=0,return_index=True)[1];T=T[np.sort(k)];ok=~shapely.contains_xy(shapely.union_all([w['p'] for w in W['water']]),T[:,0],T[:,1]);T=T[ok]
cut=SG.tunnel_cut();ok=~shapely.contains_xy(cut.buffer(1),T[:,0],T[:,1]);T=T[ok]
print('trees',len(T),'mapped',nmap,'street',ns,'cars left',len(cars),round(time.time()-t0,1),flush=True)
# ---- furniture
F=[]   # code,x,y,heading,var
_T=np.load(OUT+'terrain.npy');_gy,_gx=np.gradient(_T,GRID);_sl=np.hypot(_gx,_gy)
steep=lambda x,y:_sl[int(np.clip(round((y-BOX[1])/GRID),0,_sl.shape[0]-1)),int(np.clip(round((x-BOX[0])/GRID),0,_sl.shape[1]-1))]>.8     # a bench on a cliff belongs to a platform the terrain does not know
allw=shapely.STRtree([e['l'] for e in E if e['lev']==0]);ew=[e for e in E if e['lev']==0]
def face(x,y,only=None):
    pt=shapely.Point(x,y);i=allw.query_nearest(pt)[0];l=ew[i]['l'];s=l.project(pt);q=l.interpolate(s);d=np.array([q.x-x,q.y-y]);n=np.hypot(*d)
    if n<.4:a=np.array(l.interpolate(max(0,s-1)).coords[0]);b=np.array(l.interpolate(min(l.length,s+1)).coords[0]);return np.arctan2(*(b-a)[::-1])+np.pi/2
    return np.arctan2(d[1],d[0])
CODE={'bench':10,'waste_basket':11,'bicycle_parking':12,'bus_stop':13,'bollard':14,'artwork':15,'fountain':16,'post_box':17,'charging_station':18,'information':19,'drinking_water':21,'recycling':24,'lift_gate':26,'communication_tower':27,'silo':28,'storage_tank':28,'bicycle_rental':12}
for g,c,t,i in zip(ig,ic,it,inn):
    if not i or c not in CODE:continue
    q=g.centroid;x,y=q.x,q.y;v=0
    if c=='artwork' and t.get('artwork_type') in('mural','graffiti','tilework','stained_glass'):continue
    if c=='bicycle_parking':v=int(np.clip(float(t.get('capacity','10')) if str(t.get('capacity','10')).isdigit() else 10,4,40)/2)
    if c=='bus_stop':
        i2=RT.query_nearest(q)[0];e=RD[i2];l=e['l'];s=l.project(q);r=l.interpolate(s);d=np.array([x-r.x,y-r.y]);n=np.hypot(*d)
        a=np.array(l.interpolate(max(0,s-1)).coords[0]);b=np.array(l.interpolate(min(l.length,s+1)).coords[0]);dd=(b-a)/max(1e-6,np.hypot(*(b-a)))
        if n<.4:d=np.array([dd[1],-dd[0]]);n=1
        d=d/n;o=max(n,e['w']/2+2.0);x,y=r.x+d[0]*o,r.y+d[1]*o;h=np.arctan2(-d[1],-d[0])
        if not free([(x,y)],.9)[0]:v=1
        F.append((13,x,y,h,v));continue
    if not free([(x,y)],.25)[0] and c not in('silo','storage_tank','communication_tower'):continue
    if steep(x,y):print('on a cliff, left out:',c,round(x-OX),round(-(y-OY)));continue
    if c not in('lift_gate','bollard') and not offroad([(x,y)],.2)[0]:continue
    if c in('silo','storage_tank'):v=int(min(255,np.sqrt(g.area/np.pi)*10)) if g.area>1 else 30
    F.append((CODE[c],x,y,face(x,y),v))
nf=len(F)
# terraces
used={}
for bi,b in enumerate(B):
    if b.get('u')!=2 or b['base'] or not play.contains(b['g'].centroid):continue
    k0=0;h=H(b['pid'])
    for r,(t,_) in zip(b['rings'],b['e']):
        r=np.asarray(r)
        for k in range(len(r)):
            if t[k]!=2:continue
            a=r[k];q=r[(k+1)%len(r)];L=np.hypot(*(q-a))
            if L<3.4:continue
            d=(q-a)/L;nn=np.array([d[1],-d[0]])
            for row in range(3):
                for s in np.arange(1.3,L-.9,2.35):
                    if k0>=16:break
                    c=a+d*s+nn*(1.75+row*2.3)
                    if row==0 and abs(s-L/2)<.9 and L<8:continue
                    if mat([c])[0] not in(5,14,4) or not offroad([c],1.1)[0] or not offbay([c])[0] or not free([c],1.0)[0]:continue
                    if mat([c])[0]==4 and row>0:continue
                    key=(int(c[0]//2),int(c[1]//2))
                    if any((key[0]+i,key[1]+j) in used and np.hypot(*(used[key[0]+i,key[1]+j]-c))<1.95 for i in(-1,0,1) for j in(-1,0,1)):continue
                    used[key]=c;F.append((23 if row and int(s/2.35)%2==0 else 22,c[0],c[1],np.arctan2(nn[1],nn[0]),int(h*255)));k0+=1
print('furniture',nf,'terrace sets',len(F)-nf,round(time.time()-t0,1),flush=True)
# ---- walls
WL=[]
HT={'city_wall':(0,6.0),'wall':(1,2.0),'retaining_wall':(2,1.6),'fence':(3,1.5),'hedge':(4,1.2),'defensive':(5,9)}
for g,c,t,h,i in zip(ig,ic,it,inf.column('height').to_pylist(),inn):
    if not i or c not in HT:continue
    k,hh=HT[c];hh=float(h) if h else hh
    if g.geom_type=='Point':
        if c=='defensive':WL.append((5,hh,[(g.x,g.y)],3.4))
        continue
    if c=='defensive':q=g.centroid;WL.append((5,hh,[(q.x,q.y)],float(np.sqrt(max(4,g.area)/np.pi))));continue
    for l in ([g.exterior] if g.geom_type=='Polygon' else getattr(g,'geoms',[g])):
        if l.geom_type in('LineString','LinearRing') and l.length>1.5:WL.append((k,hh,[tuple(q) for q in shapely.LineString(l.coords).simplify(.12).coords],0))
print('walls',C.Counter(w[0] for w in WL),[ (round(w[3],1),w[2][0]) for w in WL if w[0]==5])
# ---- crossings, give way, signals (indices into road edges, position, direction)
ri=[i for i,e in enumerate(E) if e['cl'] in RC];RG=shapely.STRtree([E[i]['l'] for i in ri]);deg=C.defaultdict(list)
for i in ri:deg[E[i]['a']].append(i);deg[E[i]['b']].append(i)
Z=[];GW=[];sig=[]
def near(pt,d):
    a=RG.query(pt,predicate='dwithin',distance=d)
    return sorted((E[ri[k]]['l'].distance(pt),ri[k]) for k in a)
for g,c,t,i in zip(ig,ic,it,inn):
    if not i or g.geom_type!='Point':continue
    if c=='crossing':
        mk=t.get('crossing:markings') or t.get('crossing')
        n=near(g,1.5)
        if n and E[n[0][1]]['cl']!='service':
            e=E[n[0][1]];l=e['l'];s=l.project(g);a=l.interpolate(max(0,s-1.5));b=l.interpolate(min(l.length,s+1.5));Z.append((g.x,g.y,np.arctan2(b.y-a.y,b.x-a.x),e['w'],1 if mk in('zebra','marked') else 0,e['lev']))
    if c in('traffic_signals','give_way','stop') or c=='crossing' and t.get('crossing')=='traffic_signals':
        n=near(g,3.0)
        if not n:continue
        (sig if c in('traffic_signals','crossing') else GW).append((g,n,t,c))
P=np.array([(s[0].x,s[0].y) for s in sig]);par=list(range(len(P)))
def fd(i):
    while par[i]!=i:i=par[i]
    return i
for i in range(len(P)):
    for j in np.nonzero(np.hypot(*(P-P[i]).T)<34)[0]:par[fd(int(j))]=fd(i)
cl=C.defaultdict(list)
for i in range(len(P)):cl[fd(i)].append(i)
S=[];ST=set()
def stop(ei,s,dr,cid,cen):
    e=E[ei]
    if e['one']==1 and dr<0 or e['one']==-1 and dr>0:return
    if (ei,dr) in ST:return
    ST.add((ei,dr));l=e['l'];a=l.interpolate(max(0,s-1));b=l.interpolate(min(l.length,s+1));h=np.arctan2(b.y-a.y,b.x-a.x)+(0 if dr>0 else np.pi);S.append([ei,s,dr,cid,h])
for cid,ix in enumerate(cl.values()):
    cen=P[ix].mean(0)
    for i in ix:
        g,n,t,c=sig[i]
        at=[k for d,k in n if d<.6]
        nd=None
        for k in at:
            for q in('a','b'):
                p=N['nodes'][E[k][q]]
                if np.hypot(p[0]-g.x,p[1]-g.y)<.6:nd=E[k][q]
        if nd is not None and len(deg[nd])>=3 and c!='crossing':
            for k in deg[nd]:
                L=E[k]['l'].length
                if L<9:continue
                dr=1 if E[k]['b']==nd else -1;stop(k,max(1,L-7.5) if dr>0 else min(L-1,7.5),dr,cid,cen)
        else:
            for k in at[:2]:
                l=E[k]['l'];s=l.project(g);
                for dr in(1,-1):
                    e2=l.interpolate(min(l.length,s+6) if dr>0 else max(0,s-6));e1=l.interpolate(max(0,s-6) if dr>0 else min(l.length,s+6))
                    to=np.hypot(e2.x-cen[0],e2.y-cen[1])<np.hypot(e1.x-cen[0],e1.y-cen[1]) or len(ix)==1
                    if to or E[k]['one']:stop(k,np.clip(s-dr*2.6,.5,l.length-.5),dr,cid,cen)
by=C.defaultdict(list)
for s in S:by[s[3]].append(s)
for cid,ss in by.items():
    h=np.array([s[4] for s in ss]);ax=np.angle(np.exp(2j*h).mean())/2
    for s in ss:s.append(0 if abs(np.angle(np.exp(2j*(s[4]-ax)))/2)<np.pi/4 else 1)
G2=[]
for g,n,t,c in GW:
    ei=n[0][1];e=E[ei];l=e['l'];s=l.project(g);da=s;db=l.length-s
    dr=e['one'] if e['one'] else (1 if db<da else -1)
    G2.append((ei,s,dr))
print('zebra',len(Z),sum(z[4] for z in Z),'signals',len(S),'junctions',len(by),'giveway',len(G2),round(time.time()-t0,1))
# ---- nothing solid on the middle of a street or path: people on foot, bikes and small carts keep a clear lane
NW=[e for e in E if e['lev']==0 and e['cl'] not in('motorway','trunk','primary','secondary','rail','steps')];NT=shapely.STRtree([e['l'] for e in NW]);WA=shapely.union_all([w['p'] for w in W['water']]);shapely.prepare(WA)
def aside(x,y,r,lane=1.1):
    """the spot itself when it is clear, else the nearest one beside the way, or None"""
    for _ in range(4):
        pt=shapely.Point(x,y);k=NT.query(pt,predicate='dwithin',distance=r+lane)
        if not len(k):return (x,y) if free([(x,y)],r*.9)[0] and not WA.contains(pt) else None
        l=NW[min(k,key=lambda k:NW[k]['l'].distance(pt))]['l'];d=l.distance(pt);u=l.project(pt);q=l.interpolate(u);a,b=l.interpolate(max(0,u-1)),l.interpolate(min(l.length,u+1));dx,dy=b.x-a.x,b.y-a.y;n=np.hypot(dx,dy) or 1
        if d<.2:
            g=1 if H(f'{x:.1f},{y:.1f}')>.5 else -1;nx,ny=-dy/n*g,dx/n*g
            if not free([(q.x+nx*(r+lane),q.y+ny*(r+lane))],r)[0]:nx,ny=-nx,-ny
        else:nx,ny=(x-q.x)/d,(y-q.y)/d
        x,y=q.x+nx*(r+lane+.06),q.y+ny*(r+lane+.06)
    return None
RAD={10:.55,11:.28,12:.35,14:.12,15:.8,17:.35,18:.2,19:.4,21:.16,24:1.1};mv=C.Counter();F2=[]
for f in F:
    c,x,y=f[:3]
    if c in(22,23):
        if len(NT.query(shapely.Point(x,y),predicate='dwithin',distance=1.95)):mv['table gone']+=1;continue
    elif c==26:      # barriers stand open beside the road
        k=NT.query_nearest(shapely.Point(x,y),max_distance=4)
        if len(k):
            e=NW[k[0]];l=e['l'];u=l.project(shapely.Point(x,y));q=l.interpolate(u);a,b=l.interpolate(max(0,u-1)),l.interpolate(min(l.length,u+1));dx,dy=b.x-a.x,b.y-a.y;n=np.hypot(dx,dy) or 1;o=e['w']/2+.45
            sd=[g for g in(1,-1) if free([(q.x-dy/n*g*o,q.y+dx/n*g*o)],.35)[0]]
            if not sd:mv['gate gone']+=1;continue
            f=(26,q.x-dy/n*sd[0]*o,q.y+dx/n*sd[0]*o,np.arctan2(dy,dx),f[4]);mv['gate']+=1
    elif c in RAD:
        q=aside(x,y,RAD[c])
        if q is None:mv['gone']+=1;continue
        if q!=(x,y):mv['moved']+=1;f=(c,*q,*f[3:])
    F2.append(f)
F=F2
def rows(A,r,lane,nm):
    ok=np.ones(len(A),bool);a,_=NT.query(shapely.points(A[:,:2]),predicate='dwithin',distance=r+lane)
    for i in np.unique(a):
        q=aside(A[i,0],A[i,1],r,lane)
        if q is None:ok[i]=False;mv[nm+' gone']+=1
        else:A[i,:2]=q;mv[nm]+=1
    return A[ok]
T=rows(T,.25,1.1,'tree');lam=rows(lam,.1,1.,'lamp')
def carbox(c,L=4.3,W=1.85):
    u=np.array([np.cos(c[2]),np.sin(c[2])]);v=np.array([-u[1],u[0]]);p=np.asarray(c[:2]);return shapely.Polygon([p+u*L/2+v*W/2,p-u*L/2+v*W/2,p-u*L/2-v*W/2,p+u*L/2-v*W/2])
LANE=[(max(1.2,e['w']/2-.2) if e['cl']=='pedestrian' else .95 if e['cl'] in('footway','cycleway','path','track') else 1.45) for e in NW];LB=np.array([e['l'].buffer(q) for e,q in zip(NW,LANE)],dtype=object);LT=shapely.STRtree(LB)
CB=np.array([carbox(c) for c in cars],dtype=object);a,_=LT.query(CB,predicate='intersects');a=np.unique(a);mv['car gone']=len(a);cars=np.delete(cars,a,0)
print('kept clear',dict(mv),'left',len(F),'pieces',round(time.time()-t0,1))
pickle.dump(dict(trees=T,lamps=lam,cars=cars,furn=np.array(F),walls=WL,zebra=Z,sig=S,give=G2),open(OUT+'props.pkl','wb'))
