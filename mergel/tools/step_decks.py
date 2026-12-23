# group bridge / tunnel edges into slabs with open ends, classify water edges
from common import *; from cfg import *
import pickle,time,collections as C
t0=time.time();N=fixnet(pickle.load(open(OUT+'net.pkl','rb')));E=N['E'];W=pickle.load(open(OUT+'water.pkl','rb'));GR=pickle.load(open(OUT+'ground.pkl','rb'))
at=C.defaultdict(list)
for i,e in enumerate(E):at[e['a']].append(i);at[e['b']].append(i)
ids=[i for i,e in enumerate(E) if e['lev']!=0];mar=lambda e:.5 if e['cl'] not in('footway','path','steps','cycleway','pedestrian','track','rail') else .2 if e['cl']!='rail' else 1.6
wid=lambda e:e['w'] if e['cl']!='rail' else 3.2
buf={i:shapely.LineString(np.array(E[i]['p3'])[:,:2]).buffer(wid(E[i])/2+mar(E[i]),cap_style='flat',join_style='round',quad_segs=3) for i in ids}
for i in ids:
    if E[i].get('pad'):x,y,r=E[i]['pad'];buf[i]=buf[i].union(shapely.Point(x,y).buffer(r,quad_segs=3))      # a landing
par={i:i for i in ids}
def fd(i):
    while par[i]!=i:i=par[i]
    return i
sg=lambda i:np.sign(E[i]['lev'])
for n,es in at.items():
    es=[i for i in es if E[i]['lev']!=0]
    for a in es:
        for b in es:
            if sg(a)==sg(b):par[fd(a)]=fd(b)
def zat(i,x,y):
    p=np.array(E[i]['p3']);l=shapely.LineString(p[:,:2]);s=l.project(shapely.Point(x,y));d=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T))]);return np.interp(s,d,p[:,2])
T=shapely.STRtree([buf[i] for i in ids])
for a in range(len(ids)):
    for b in T.query(buf[ids[a]],predicate='dwithin',distance=1.3):
        i,j=ids[a],ids[b]
        if i<j and sg(i)==sg(j) and fd(i)!=fd(j):
            # same height where they run side by side?
            q=buf[i].buffer(.7).intersection(buf[j].buffer(.7))
            if q.is_empty or q.area<6:continue
            c=q.representative_point()
            if abs(zat(i,c.x,c.y)-zat(j,c.x,c.y))<.45:par[fd(i)]=fd(j)
gr=C.defaultdict(list)
for i in ids:gr[fd(i)].append(i)
# a ramp that passes below its own bridge needs a slab of its own: split such groups by level
sub={i:fd(i) for i in ids};fam={};nsp=0
for k,es in gr.items():
    lv={E[i]['lev'] for i in es}
    if len(lv)<2:continue
    clash=any(E[i].get('apart') for i in es)
    for a in range(len(es)):
        for b in range(a+1,len(es)):
            i,j=es[a],es[b]
            if E[i]['lev']==E[j]['lev'] or not buf[i].intersects(buf[j]):continue
            q=buf[i].intersection(buf[j])
            for g in getattr(q,'geoms',[q]):
                if g.area<4:continue
                c=g.representative_point()
                if abs(zat(i,c.x,c.y)-zat(j,c.x,c.y))>2.2:clash=True
    if not clash:continue
    nsp+=1;q={i:i for i in es}
    def fq(i):
        while q[i]!=i:i=q[i]
        return i
    for a in range(len(es)):
        for b in range(a+1,len(es)):
            i,j=es[a],es[b]
            if E[i]['lev']==E[j]['lev'] and ({E[i]['a'],E[i]['b']}&{E[j]['a'],E[j]['b']} or buf[i].distance(buf[j])<1.3):q[fq(i)]=fq(j)
    for i in es:sub[i]=('s',fq(i));fam[('s',fq(i))]=k
gr=C.defaultdict(list)
for i in ids:gr[sub[i]].append(i)
print('split groups',nsp,'->',len(set(fam)))
def slab(es):
    u=shapely.union_all([buf[i] for i in es]).buffer(1.0,join_style='mitre').buffer(-1.0,join_style='mitre').simplify(.06)
    return shapely.union_all([shapely.Polygon(g.exterior,[r for r in g.interiors if shapely.Polygon(r).area>1.5]) for g in getattr(u,'geoms',[u])])      # no pinholes
def zd(es,x,y):
    b=min(es,key=lambda i:E[i]['l'].distance(shapely.Point(x,y)));return zat(b,x,y)
U={k:slab(es) for k,es in gr.items() if sum(E[i]['l'].length for i in es)>=2.5}
# where two parts of one bridge meet at the same height only the upper one keeps the surface
for a in U:
    for b in U:
        if a==b or a not in fam or fam[a]!=fam.get(b):continue
        la,lb=E[gr[a][0]]['lev'],E[gr[b][0]]['lev']
        if (la,str(a))>=(lb,str(b)):continue
        I=U[a].intersection(U[b]);cut=[]
        for g in getattr(I,'geoms',[I]):
            if g.is_empty or g.geom_type!='Polygon' or g.area<.05:continue
            x0,y0,x1,y1=g.bounds;nx,ny=max(1,int((x1-x0)/3)),max(1,int((y1-y0)/3))
            for i in range(nx):
                for j in range(ny):
                    c=g.intersection(shapely.box(x0+(x1-x0)*i/nx,y0+(y1-y0)*j/ny,x0+(x1-x0)*(i+1)/nx,y0+(y1-y0)*(j+1)/ny))
                    if c.is_empty or c.area<.02:continue
                    p=c.representative_point()
                    if abs(zd(gr[a],p.x,p.y)-zd(gr[b],p.x,p.y))<1.5:cut.append(c.buffer(.01))
        if cut:U[a]=U[a].difference(shapely.union_all(cut)).buffer(-.15,join_style='mitre').buffer(.15,join_style='mitre')
out=[]
for key,u in U.items():
    es=gr[key];ports=[];kin=[k for k in U if k!=key and key in fam and fam.get(k)==fam[key]]
    for i in es:
        p=np.array(E[i]['p3'])[:,:2]
        for n,q,r in((E[i]['a'],p[0],p[1]),(E[i]['b'],p[-1],p[-2])):
            if any(E[k]['lev']==0 or sub[k]!=sub[i] for k in at[n] if k in par or E[k]['lev']==0) or len(at[n])==1:
                d=(q-r)/max(1e-6,np.hypot(*(q-r)));ports.append((q,d,wid(E[i])/2+mar(E[i])))
    for g in getattr(u,'geoms',[u]):
        if g.area<4:continue
        g=shapely.geometry.polygon.orient(g,1.).segmentize(2.5 if kin else 7.);rs=[];fl=[]
        for r in [g.exterior]+list(g.interiors):
            c=np.array(r.coords)[:-1];m=(c+np.roll(c,-1,0))/2;dd=np.roll(c,-1,0)-c;dd/=np.maximum(1e-6,np.hypot(*dd.T))[:,None];f=np.ones(len(c),int)
            for q,d,w in ports:
                k=m-q;al=k@d;la=np.abs(k@np.array([-d[1],d[0]]));f[(al>-.8)&(al<1.6)&(la<w+1.2)&(np.abs(dd@d)<.6)]=0
            for k in kin:
                for q in range(len(c)):
                    if f[q] and U[k].distance(shapely.Point(m[q]))<.45 and abs(zd(es,*m[q])-zd(gr[k],*m[q]))<1.5:f[q]=0
            rs.append(c);fl.append(f)
        me=[i for i in es if buf[i].intersects(g)];out.append(dict(rs=rs,fl=fl,es=me,lev=int(sg(me[0]))))
print('groups',len(out),'up',sum(o['lev']>0 for o in out),'verts',sum(len(r) for o in out for r in o['rs']),round(time.time()-t0,1))
for o in sorted(out,key=lambda o:-sum(E[i]['l'].length for i in o['es']))[:16]:print(o['lev'],round(sum(E[i]['l'].length for i in o['es'])),len(o['es']),{E[i]['name'] for i in o['es'] if E[i]['name']},C.Counter(E[i]['cl'] for i in o['es']).most_common(3),'open',sum(int((f==0).sum()) for f in o['fl']))
pickle.dump(out,open(OUT+'decks.pkl','wb'))
# water edges: 1 quay wall, 0 green bank
gp=[];gm=[]
for (i,j),ps in GR:
    o=np.array([BOX[0]+i*100,BOX[1]+j*100])
    for m,rs,_ in ps:
        if m not in(6,7,9,10,13,8):gp.append(shapely.Polygon(rs[0]+o));gm.append(m)
GT=shapely.STRtree(gp);pickle.dump(None,open(OUT+'wedge.pkl','wb'))
def paved(P):
    r=np.zeros(len(P),int);a,_=GT.query(shapely.points(P),predicate='intersects');r[a]=1;return r
F=[]
for w in W['water']:
    for g in getattr(w['p'],'geoms',[w['p']]):
        if g.geom_type!='Polygon' or g.area<4:continue
        g=shapely.geometry.polygon.orient(g.segmentize(12) if w['typ']=='jeker' else g,1.)
        for r in [g.exterior]+list(g.interiors):
            c=np.array(r.coords);c=c[:-1];n=np.roll(c,-1,0);d=n-c;L=np.maximum(1e-6,np.hypot(*d.T))[:,None];nn=np.column_stack([d[:,1],-d[:,0]])/L;m=(c+n)/2
            a=np.maximum(paved(m+nn*1.2),paved(m-nn*1.2));F.append(a)
pickle.dump(np.concatenate(F),open(OUT+'wedge.pkl','wb'));print('water edges paved',np.concatenate(F).mean(),round(time.time()-t0,1))
