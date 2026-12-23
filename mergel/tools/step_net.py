# street + rail network: split at connectors and level changes, clip, widths from facades, deck/tunnel heights
from common import *; from cfg import *
import pickle,time,collections as C
from shapely.ops import substring
from shapely.strtree import STRtree
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
t0=time.time();box=shapely.box(*BOX)
L2=np.load(OUT+'land2.npy');hx0,hy0,hs=174500,313800,2.0
H2=np.load(D+'t2.npy')
def raw(x,y):return ndi.map_coordinates(H2,[(np.asarray(y)-hy0)/hs,(np.asarray(x)-hx0)/hs],order=1,mode='nearest')
def terr(x,y):return ndi.map_coordinates(L2,[(np.asarray(y)-hy0)/hs,(np.asarray(x)-hx0)/hs],order=1,mode='nearest')
W=pickle.load(open(OUT+'water.pkl','rb'));wat=[o for o in W['water']];wt=STRtree([o['p'] for o in wat])
s=load('segment');G=torrd(geoms(s));col={c:s.column(c).to_pylist() for c in ('id','subtype','class','subclass','names','connectors','road_surface','road_flags','rail_flags','width_rules','level_rules','access_restrictions','speed_limits')}
hit=np.nonzero(shapely.intersects(G,box))[0]
def rule(r,t,d=None):
    for x in r or []:
        b=x.get('between')
        if b is None or (b[0]-1e-9<=t<=b[1]+1e-9):return x
    return d
pieces=[]
for i in hit:
    st,cl=col['subtype'][i],col['class'][i]
    if st not in('road','rail') or cl in('unknown',None) and st=='road':continue
    if st=='rail' and cl not in('standard_gauge','unknown'):continue
    g=G[i]
    if g.geom_type!='LineString' or g.length<.5:continue
    fl=(col['road_flags'][i] or [])+(col['rail_flags'][i] or [])
    if any(v in('is_under_construction','is_abandoned','is_disused','is_indoor') for f in fl for v in f['values']):continue
    cuts={0.,1.};con={}
    for k in col['connectors'][i] or []:cuts.add(k['at']);con[round(k['at'],7)]=k['connector_id']
    for r in fl+(col['level_rules'][i] or []):
        if r['between']:cuts.update(r['between'])
    cs=sorted(cuts);nm=(col['names'][i] or {}).get('primary') if col['names'][i] else None
    ar=col['access_restrictions'][i] or [];sp=col['speed_limits'][i] or []
    def denied(h):
        for a in ar:
            w=a.get('when') or {}
            if a['access_type']=='denied' and w.get('heading')==h and not w.get('mode') and not w.get('vehicle'):return True
            if a['access_type']=='denied' and w.get('heading')==h and w.get('mode') and any('motor' in m or m=='car' for m in w['mode']):return True
        return False
    nomotor=any(a['access_type']=='denied' and not (a.get('when') or {}).get('heading') and (a.get('when') or {}).get('mode') and any('motor' in m or m=='car' for m in a['when']['mode']) for a in ar)
    alld=any(a['access_type']=='denied' and not a.get('when') for a in ar)
    one=1 if denied('backward') else -1 if denied('forward') else 0
    v=None
    for x in sp:
        if x.get('max_speed'):v=x['max_speed']['value'];break
    for a,b in zip(cs,cs[1:]):
        if (b-a)*g.length<.05:continue
        m=(a+b)/2;l=substring(g,a,b,normalized=True)
        if not l.intersects(box):continue
        lv=(rule(col['level_rules'][i],m) or {}).get('value',0);f=[v_ for q in fl if (q['between'] is None or q['between'][0]<=m<=q['between'][1]) for v_ in q['values']]
        br='is_bridge' in f;tu='is_tunnel' in f;cov='is_covered' in f
        lev=lv if (br or tu) else 0
        if br and lev<=0:lev=1
        if tu and lev>=0:lev=0;cov=True          # passage through a building at street level
        sf=(rule(col['road_surface'][i],m) or {}).get('value');wr=(rule(col['width_rules'][i],m) or {}).get('value')
        def key(t):return con.get(round(t,7)) or f'{col["id"][i]}@{t:.6f}'
        q=l.intersection(box)
        for part in getattr(q,'geoms',[q]):
            if part.geom_type!='LineString' or part.length<.3:continue
            c=[tuple(p[:2]) for p in part.coords];k0,k1=key(a),key(b)
            if part.length<l.length-.01:
                if np.hypot(c[0][0]-l.coords[0][0],c[0][1]-l.coords[0][1])>.05:k0=f'B{c[0][0]:.1f},{c[0][1]:.1f}'
                if np.hypot(c[-1][0]-l.coords[-1][0],c[-1][1]-l.coords[-1][1])>.05:k1=f'B{c[-1][0]:.1f},{c[-1][1]:.1f}'
            pieces.append(dict(st=st,cl=cl if st=='road' else 'rail',sub=col['subclass'][i],name=nm,c=c,k0=k0,k1=k1,lev=lev,cov=cov,sf=sf,wr=wr,one=one,spd=v,nomotor=nomotor or alld))
print('pieces',len(pieces),round(time.time()-t0,1))
# drop levels below -1? keep the double-deck A2; drop stray level oddities
nid={}
def node(k,p):
    if k not in nid:nid[k]=[len(nid),p]
    return nid[k][0]
for p in pieces:p['a']=node(p['k0'],p['c'][0]);p['b']=node(p['k1'],p['c'][-1])
# merge through nodes of degree 2 with equal attributes
def attr(p):return (p['st'],p['cl'],p['sub'],p['name'],p['lev'],p['cov'],p['sf'],p['wr'],p['one']!=0,p['spd'],p['nomotor'])
inc=C.defaultdict(set)
for i,p in enumerate(pieces):inc[p['a']].add(i);inc[p['b']].add(i)
dead=set()
for n in list(inc):
    e=[i for i in inc[n] if i not in dead]
    if len(e)!=2:continue
    p,q=pieces[e[0]],pieces[e[1]]
    if attr(p)!=attr(q) or p['a']==p['b'] or q['a']==q['b']:continue
    if p['b']!=n and p['a']==n:
        if q['b']==n:p,q=q,p;e=e[::-1]
    # want p.b==n and q.a==n
    def flip(z):z['c']=z['c'][::-1];z['a'],z['b']=z['b'],z['a'];z['one']=-z['one']
    if p['b']!=n:flip(p)
    if q['a']!=n:flip(q)
    if p['one']!=q['one']:continue
    p['c']=p['c']+q['c'][1:];o=q['b'];p['b']=o;dead.add(e[1]);inc[o].discard(e[1]);inc[o].add(e[0]);inc[n]=set()
E=[p for i,p in enumerate(pieces) if i not in dead]
E=[e for e in E if not(e['cl']=='service' and e['lev']<0) and not (e['cl'] in('footway','steps','path') and e['lev']<-1)]
print('edges after merge',len(E),C.Counter(e['cl'] for e in E).most_common())
# widths
DEF=dict(motorway=8.2,trunk=7.6,primary=7.2,secondary=6.8,tertiary=6.6,residential=5.4,living_street=5.0,unclassified=5.4,service=3.8,pedestrian=5.5,footway=2.0,cycleway=2.8,path=1.6,steps=2.4,track=2.8,rail=3.2)
bl=load('lod13',['geom','height']);bg=shapely.force_2d(geoms(bl,'geom'));bh=np.array(bl.column('height').to_pylist());ok=shapely.intersects(bg,box)&(bh>2.6);bg=bg[ok];BT=STRtree(bg)
pts=[];own=[]
for i,e in enumerate(E):
    l=shapely.LineString(e['c']).simplify(.2);e['l']=l
    if e['cl'] in('residential','living_street','unclassified','tertiary','secondary','service','pedestrian','primary') and e['lev']==0:
        n=max(1,int(l.length/7))
        for k in range(n):pts.append(l.interpolate((k+.5)/n,normalized=True));own.append(i)
(ii,jj),dd=BT.query_nearest(pts,return_distance=True,all_matches=False)
dist=np.full(len(pts),99.);dist[ii]=dd;own=np.array(own)
per=C.defaultdict(list)
for o,d_ in zip(own,dist):per[o].append(d_)
for i,e in enumerate(E):
    w=e['wr'] if e['wr'] and 1<=e['wr']<=16 and e['cl'] not in('motorway','trunk') else DEF[e['cl']]
    if e['one'] and e['cl'] in('residential','living_street','unclassified','tertiary'):w-=1.4
    if e['one'] and e['cl'] in('primary','secondary'):w-=.2
    if e['sub'] in('parking_aisle','driveway'):w=3.6
    if e['sub']=='link':w=5.0
    q=99
    if per.get(i):
        q=float(np.percentile(per[i],25));side=0. if e['cl']=='pedestrian' else 1.1
        w=max(2.6,min(w,2*q-2*side)) if q>.5 else 2.6
        if e['cl']=='pedestrian':w=min(max(w,2*q-.2),9) if 1.2<q<6 else w
    e['w']=float(w);e['free']=q
# --- heights of decks and tunnels: taut-string relaxation with clearances
from scipy.sparse import csr_matrix
nodes={v[0]:v[1] for v in nid.values()}
def newnode(p):
    n=max(nodes)+1;nodes[n]=p;return n
def edgesat():
    d=C.defaultdict(list)
    for i,e in enumerate(E):d[e['a']].append(i);d[e['b']].append(i)
    return d
# short "tunnels" without real cover are street-level passages
for e in E:
    if e['lev']<0 and e['l'].length<45:
        q=e['l'].interpolate(.5,normalized=True);c=e['c'];t0_=terr([c[0][0],q.x,c[-1][0]],[c[0][1],q.y,c[-1][1]])
        if t0_[1]-(t0_[0]+t0_[2])/2<2.5:e['lev']=0;e['cov']=True
# gaps of missing bridge tags between two decks
AT=edgesat()
for e in E:
    if e['lev']==0 and e['l'].length<40 and e['cl'] not in('footway','path'):
        f=lambda n:any(E[i]['lev']>0 for i in AT[n])
        if f(e['a']) and f(e['b']):e['lev']=1
FOOT=('footway','cycleway','path','steps','pedestrian')
def anchor(nd,AT):
    ds=[E[i] for i in AT[nd] if E[i]['lev']!=0];g0=[E[i] for i in AT[nd] if E[i]['lev']==0]
    sg=1 if ds[0]['lev']>0 else -1;vals=[]
    p=nodes[nd]
    dirs=[]
    for e in ds:
        l=e['l'];L_=l.length;q=l.interpolate(min(4,L_)) if e['a']==nd else l.interpolate(max(0,L_-4))
        d=np.array([p[0]-q.x,p[1]-q.y]);n=np.hypot(*d)
        if n>.3:dirs.append(d/n)
    for e in g0:
        l=e['l'];L_=l.length
        for t in(1.5,3,4.5,6,8):
            if t<L_:
                q=l.interpolate(t if e['a']==nd else L_-t);d=np.array([q.x-p[0],q.y-p[1]])
                if not dirs or max(np.dot(d,u) for u in dirs)>0:vals.append((q.x,q.y))
    if not vals:vals=[(p[0]+u[0]*t,p[1]+u[1]*t) for u in dirs for t in(1.5,3,4.5)] or [p[:2]]
    v=raw([a[0] for a in vals],[a[1] for a in vals])
    if sg<0:return float(np.percentile(v,20))
    return float(max(np.percentile(v,75),terr([p[0]],[p[1]])[0]))
def solve():
    AT=edgesat();S=[];link=[];sid={}
    for ei,e in enumerate(E):
        if e['lev']==0:continue
        l=e['l'];n=max(2,int(np.ceil(l.length/5))+1);ids=[]
        for k in range(n):
            p=l.interpolate(k/(n-1),normalized=True)
            if k in(0,n-1):
                nd=e['a'] if k==0 else e['b']
                if nd not in sid:
                    fx=any(E[i]['lev']==0 for i in AT[nd]) or len(AT[nd])==1
                    S.append([p.x,p.y,e['lev'],fx,ei,nd]);sid[nd]=len(S)-1
                ids.append(sid[nd])
            else:S.append([p.x,p.y,e['lev'],0,ei,-1]);ids.append(len(S)-1)
        e['ids']=ids;d=l.length/(n-1)
        for a,b in zip(ids,ids[1:]):link.append((a,b,1/max(d,.8)))
    S=np.array(S,float);xy=S[:,:2];lev=S[:,2];fix=S[:,3]>0;tz=terr(xy[:,0],xy[:,1]);z=tz.copy();KT=cKDTree(xy)
    fz=tz.copy()
    for nd,k in sid.items():
        if fix[k]:fz[k]=anchor(nd,AT)
    extra=[(a,b,.10) for a,b in KT.query_pairs(11.) if lev[a]==lev[b] and S[a,4]!=S[b,4] and not fix[a] and not fix[b]]
    A=np.array(link+extra);I=np.concatenate([A[:,0],A[:,1]]).astype(int);J=np.concatenate([A[:,1],A[:,0]]).astype(int);V=np.concatenate([A[:,2],A[:,2]])
    M=csr_matrix((V,(I,J)),shape=(len(S),len(S)));D_=np.asarray(M.sum(1)).ravel();D_[D_==0]=1
    lo=np.full(len(S),-1e9);hi=np.full(len(S),1e9);fixd=cKDTree(xy[fix]).query(xy)[0]
    P=shapely.points(xy);cls=np.array([E[int(k)]['cl'] for k in S[:,4]]);foot=np.isin(cls,FOOT)
    for a,b in zip(*wt.query(P,predicate='within')):
        if lev[a]>0:
            o=wat[b];c=1.0 if o['kind']=='stream' or o['area']<1500 else (6.0 if o['kind']=='river' else 3.4);lo[a]=max(lo[a],o['lev']+c if o['typ']=='const' else tz[a]+.1)
    up=lev>0;lo[up]=np.maximum(lo[up],tz[up]-.05)
    ground=[(i,e) for i,e in enumerate(E) if e['lev']==0 and e['cl'] in('motorway','trunk','primary','secondary','tertiary','residential','living_street','unclassified','service','rail','cycleway')]
    gt=STRtree([e['l'].buffer(max(1.2,e['w']/2-.4)) for _,e in ground])
    for a,b in zip(*gt.query(P,predicate='within')):
        if lev[a]>0 and fixd[a]>7 and not E[int(S[a,4])].get('prom'):
            c={'rail':5.4,'cycleway':2.8}.get(ground[b][1]['cl'],4.6);lo[a]=max(lo[a],tz[a]+c)
    dn=lev<0;hi[dn]=np.where(fixd[dn]>12,tz[dn]-np.where(foot[dn],2.7,4.9),1e9)
    z=np.clip(z,lo,hi);z[fix]=fz[fix]
    def relax(z,n):
        for _ in range(n):
            zn=np.clip(M.dot(z)/D_,lo,hi);zn[fix]=z[fix];z=zn
        return z
    z=relax(z,2500)
    nm_=[E[int(k)]['name'] for k in S[:,4]]
    prs=[(a,b) if lev[a]<lev[b] else (b,a) for a,b in KT.query_pairs(5.) if lev[a]!=lev[b] and S[a,4]!=S[b,4] and not(nm_[a] and nm_[a]==nm_[b] and abs(lev[a])<=2 and not str(nm_[a]).startswith('Rijksweg')) and not ({E[int(S[a,4])]['a'],E[int(S[a,4])]['b']}&{E[int(S[b,4])]['a'],E[int(S[b,4])]['b']})]
    for _ in range(2):
        for a,b in prs:
            if fix[a] and fix[b]:continue
            if lev[b]<0:
                if not fix[a]:hi[a]=min(hi[a],z[b]-5.4)
            elif lev[a]>0 and not fix[b] and min(fixd[a],fixd[b])>10:lo[b]=max(lo[b],z[a]+(5.2 if not foot[a] else 3.0))
        z=relax(z,1200)
    for e in E:
        if e['lev']!=0:e['p3']=[(float(xy[k,0]),float(xy[k,1]),float(z[k])) for k in e['ids']]
    return S,z,fix,sid
for rnd in range(4):
    S,z,fix,sid=solve();AT=edgesat();todo=[]
    for nd,k in sid.items():
        if not fix[k]:continue
        for i in AT[nd]:
            e=E[i]
            if e['lev']<=0 or len(e['p3'])<2:continue
            p=e['p3'] if e['a']==nd else e['p3'][::-1]
            d=max(1.,np.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]));gr=(p[1][2]-p[0][2])/d
            lim=.7 if e['cl']=='steps' else .22
            if abs(gr)>lim:todo.append((nd,1 if gr>0 else -1,abs(gr)));break
    n0=len(todo);done=0
    for nd,sg,gr in todo:
        for i in list(AT[nd]):
            e=E[i]
            if e['lev']!=0:continue
            if e['cl']=='service':continue
            if e['cl'] in('footway','path','track','pedestrian') and len([j for j in AT[nd] if E[j]['lev']==0])>1:continue
            Lx=e['l'].length;cut=60 if e['cl']!='steps' else 200
            if Lx>cut+15:                      # promote only the first stretch
                l=e['l'] if e['a']==nd else shapely.LineString(e['l'].coords[::-1])
                h,t=substring(l,0,cut),substring(l,cut,Lx);m=newnode(tuple(h.coords[-1][:2]))
                f=dict(e);fwd=e['a']==nd
                far=e['b'] if fwd else e['a']
                f.update(l=t if fwd else shapely.LineString(t.coords[::-1]),a=m if fwd else far,b=far if fwd else m);f['c']=list(f['l'].coords);E.append(f)
                e.update(l=h if fwd else shapely.LineString(h.coords[::-1]),a=nd if fwd else m,b=m if fwd else nd);e['c']=list(e['l'].coords)
            e['lev']=sg;e['prom']=1;done+=1
    print('round',rnd,'steep nodes',n0,'promoted',done,flush=True)
    if not done:break
S,z,fix,sid=solve()
for e in E:
    if e['lev']!=0:
        pass
g=[]
for e in E:
    if e['lev']!=0:
        p=np.array(e['p3']);d=np.hypot(*np.diff(p[:,:2],axis=0).T);gr=np.abs(np.diff(p[:,2]))/np.maximum(d,.5);g.append((float(gr.max()),e['cl'],e['name'],e['lev'],round(e['l'].length),[round(float(v),1) for v in p[[0,len(p)//2,-1],2]],[round(v) for v in p[len(p)//2,:2]]))
g.sort(key=lambda t:-t[0])
print('steepest drivable');[print('  ',round(a[0],2),*a[1:]) for a in [q for q in g if q[1] not in('footway','path','steps','pedestrian','track')][:34]]
pickle.dump(dict(E=E,nodes=nodes),open(OUT+'net.pkl','wb'));print('time',round(time.time()-t0,1))
