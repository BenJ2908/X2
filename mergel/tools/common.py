import pyarrow.parquet as pq, shapely, numpy as np
from shapely import wkb
from pyproj import Transformer
from cfg import RAW as D
TR=Transformer.from_crs(4326,28992,always_xy=True)
def torrd(g):
    return shapely.transform(g,lambda c:np.column_stack(TR.transform(c[:,0],c[:,1])))
def load(n,cols=None):
    t=pq.read_table(D+n+'.parquet',columns=cols);return t
def geoms(t,c='geometry'):
    return shapely.from_wkb(np.array(t.column(c).to_pylist(),dtype=object))
def rd(lon,lat):return TR.transform(lon,lat)

def fixnet(N):
    """hand corrections to the network: the old Sint-Servaasbrug is one 8.8 m wide deck"""
    for e in N['E']:
        if e['lev']!=0 and e.get('name') and 'Servaasbrug' in e['name']: e['w']=8.8
    # its west end carries on over the tunnel of the Maasboulevard until it meets the street
    dn={n:p for e in N['E'] if e['lev']>0 and e.get('name') and 'Servaasbrug' in e['name'] for n,p in((e['a'],e['p3'][0]),(e['b'],e['p3'][-1]))}
    for e in N['E']:
        if e['lev']==0 and e.get('name') and 'Servaasbrug' in e['name'] and e['l'].length<8 and (e['a'] in dn or e['b'] in dn):
            z=(dn.get(e['a']) or dn.get(e['b']))[2];c=list(e['l'].coords);e['p3']=[(float(x),float(y),float(z)) for x,y in (q[:2] for q in c)];e['lev']=1;e['w']=8.8
    for e in N['E']:      # mapped as a cycleway, but most of the people on it walk
        if e['lev']>0 and e.get('name') and 'Servaasbrug' in e['name']:e['cl']='pedestrian'
    return deepen(lengthen(N))

def lengthen(N):
    """short bridges get longer until the ground beside the way below can carry their ends"""
    import collections as C
    from shapely.ops import substring
    from cfg import OUT,BOX,GRID
    E=N['E'];T=np.load(OUT+'terrain.npy')
    def tz(x,y):
        u=(x-BOX[0])/GRID;v=(y-BOX[1])/GRID;i=int(max(0,min(T.shape[1]-2,u)));j=int(max(0,min(T.shape[0]-2,v)));a=u-i;b=v-j
        return float((T[j,i]*(1-a)+T[j,i+1]*a)*(1-b)+(T[j+1,i]*(1-a)+T[j+1,i+1]*a)*b)
    at=C.defaultdict(list)
    for i,e in enumerate(E):at[e['a']].append(i);at[e['b']].append(i)
    low=[i for i,e in enumerate(E) if e['lev']==0 and e['cl'] not in('rail','steps')];tree=shapely.STRtree([E[i]['l'] for i in low]);n0=len(E);new=[max(N['nodes'])+1];cnt=[0,0.]
    def grow(nd,frm,d,z,need,lev):
        for k in list(at[nd]):
            e=E[k]
            if k==frm or e['lev']!=0 or e['cl']=='steps' or (e['cl']=='rail')!=(E[frm]['cl']=='rail'):continue
            fwd=e['a']==nd;l=e['l'];L=l.length;p,q=(l.interpolate(0),l.interpolate(min(3,L))) if fwd else (l.interpolate(L),l.interpolate(max(0,L-3)));v=np.array([q.x-p.x,q.y-p.y]);v/=max(1e-6,np.hypot(*v))
            if v@d<.55:continue
            whole=L<need+2.5;m=L if whole else need;part=substring(l,0,m) if fwd else substring(l,L-m,L);far=part.interpolate(part.length if fwd else 0);z1=min(z+.07*m,max(z-.07*m,tz(far.x,far.y)))
            c=[x[:2] for x in part.coords];s=[part.project(shapely.Point(x))/max(1e-6,part.length) for x in c];p3=[(float(x[0]),float(x[1]),float(z+(z1-z)*(t if fwd else 1-t))) for x,t in zip(c,s)];cnt[0]+=1;cnt[1]+=m
            if whole:
                e['lev']=lev;e['p3']=p3;o=e['b'] if fwd else e['a']
                if need-L>1.:grow(o,k,v,z1,need-L,lev)
                continue
            n=new[0];new[0]+=1;N['nodes'][n]=(far.x,far.y);f=dict(e);f['l']=part;f['c']=c;f['lev']=lev;f['p3']=p3;f['a'],f['b']=(nd,n) if fwd else (n,nd);r=substring(l,m,L) if fwd else substring(l,0,L-m);e['l']=r;e['c']=[x[:2] for x in r.coords]
            if fwd:e['a']=n
            else:e['b']=n
            E.append(f);j=len(E)-1;at[nd].remove(k);at[nd].append(j);at[n]+=[j,k]
    for i in range(n0):
        e=E[i]
        if e['lev']<=0 or not e.get('p3'):continue
        l=e['l'];L=l.length;x=[]
        for k in tree.query(l,predicate='intersects'):
            o=E[low[k]]
            if {o['a'],o['b']}&{e['a'],e['b']}:continue
            g=o['l'].intersection(l)
            for p in getattr(g,'geoms',[g]):
                if p.geom_type=='Point':
                    s=l.project(p);u=o['l'].project(p);dr=lambda l,u:(lambda m,n:np.array([n.x-m.x,n.y-m.y])/max(1e-6,np.hypot(n.x-m.x,n.y-m.y)))(l.interpolate(max(0,u-1.5)),l.interpolate(min(l.length,u+1.5)));v,w=dr(l,s),dr(o['l'],u)
                    x.append((s,(o['w']/2+1.6)/max(.3,abs(v[0]*w[1]-v[1]*w[0]))))
        if not x:continue
        for nd,rev in((e['a'],0),(e['b'],1)):
            if not any(E[k]['lev']==0 for k in at[nd]):continue
            free=min((L-s if rev else s)-h for s,h in x)
            if free>9.5:continue
            q,r=(l.interpolate(L),l.interpolate(max(0,L-3))) if rev else (l.interpolate(0),l.interpolate(min(3,L)));d=np.array([q.x-r.x,q.y-r.y]);d/=max(1e-6,np.hypot(*d));grow(nd,i,d,e['p3'][-1 if rev else 0][2],max(2.5,min(9.,10.5-free)),e['lev'])
    print('bridges lengthened at',cnt[0],'ends, together',round(cnt[1]),'m');return N

# underpasses that came out too low to drive through: a point on them (map frame) and how much deeper they must go
DEEP=[(1545,2324,2.35),(634,-977,1.05),(934,-138,.75),(1101,1936,.65)]
def deepen(N):
    from shapely.ops import substring
    import collections as C
    from cfg import OUT,BOX,GRID
    E=N['E'];T=np.load(OUT+'terrain.npy')
    def tz(x,y):
        u=(x-BOX[0])/GRID;v=(y-BOX[1])/GRID;i=int(max(0,min(T.shape[1]-2,u)));j=int(max(0,min(T.shape[0]-2,v)));a=u-i;b=v-j
        return float((T[j,i]*(1-a)+T[j,i+1]*a)*(1-b)+(T[j+1,i]*(1-a)+T[j+1,i+1]*a)*b)
    for X,Y,dz in DEEP:
        pt=shapely.Point(X+176750,Y+316900);c=[(e['l'].distance(pt),i) for i,e in enumerate(E) if e['lev']<0 and e['cl'] not in('rail','steps')];d,i=min(c);e=E[i]
        if d>6:print('deepen: nothing at',X,Y);continue
        ramp=dz/(.105 if e['cl'] in('cycleway','footway','path') else .095);at=C.defaultdict(list)
        for k,q in enumerate(E):at[q['a']].append(k);at[q['b']].append(k)
        L=e['l'].length;zone=[(4,min(L-4,40))] if L>60 else [(0,L)];lo,hi=zone[0]
        add=[]
        for nd,fwd,room in((e['b'],True,L-hi),(e['a'],False,lo)):
            need=ramp-room;cur=nd;frm=i;ln=L if fwd else 0.
            while need>1:
                best=None;l=E[frm]['l'];end=l.interpolate(l.length if E[frm]['b']==cur else 0);prv=l.interpolate(l.length-3 if E[frm]['b']==cur else min(3,l.length));v=np.array([end.x-prv.x,end.y-prv.y]);v/=max(1e-6,np.hypot(*v))
                for k in at[cur]:
                    q=E[k]
                    if k==frm or q['lev']!=0 or q['cl'] in('steps','rail'):continue
                    f=q['a']==cur;m=q['l'];p0,p1=(m.interpolate(0),m.interpolate(min(3,m.length))) if f else (m.interpolate(m.length),m.interpolate(max(0,m.length-3)));u=np.array([p1.x-p0.x,p1.y-p0.y]);u/=max(1e-6,np.hypot(*u))
                    if best is None or u@v>best[0]:best=(u@v,k,f)
                if best is None or best[0]<.6:break
                _,k,f=best;q=E[k];M=q['l'].length;whole=M<need+4;m=M if whole else need;part=substring(q['l'],0,m) if f else substring(q['l'],M-m,M);n=max(1,int(np.ceil(m/3)));P=[part.interpolate(j/n,normalized=True) for j in range(n+1)]
                p3=[[o.x,o.y,tz(o.x,o.y)] for o in P]
                if whole:
                    o=q['b'] if f else q['a'];q['lev']=e['lev'];q['p3']=p3;add.append((k,f==fwd,ln,m));frm=k
                else:
                    o=max(N['nodes'])+1;far=P[-1] if f else P[0];N['nodes'][o]=(far.x,far.y);g=dict(q);g['l']=part;g['c']=[x[:2] for x in part.coords];g['lev']=e['lev'];g['p3']=p3;g['a'],g['b']=(cur,o) if f else (o,cur);r=substring(q['l'],m,M) if f else substring(q['l'],0,M-m);q['l']=r;q['c']=[x[:2] for x in r.coords]
                    if f:q['a']=o
                    else:q['b']=o
                    E.append(g);kk=len(E)-1;at[cur].remove(k);at[cur].append(kk);at[o]+=[kk,k];add.append((kk,f==fwd,ln,m));frm=kk
                if fwd:ln+=m
                else:ln-=m
                need-=m;cur=o
        w=lambda s:1. if lo<=s<=hi else (lambda t:t*t*(3-2*t))(max(0.,1-((lo-s) if s<lo else (s-hi))/ramp))
        # end heights of the old piece carry over into the new ones, then everything goes down
        def lower(q,s0,same):
            p=np.array(q['p3'],float);d=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T))]);p[:,2]-=[dz*w(s0+x if same else s0+d[-1]-x) for x in d];q['p3']=[tuple(map(float,r)) for r in p]
        z0,z1=e['p3'][0][2],e['p3'][-1][2];lower(e,0.,True)
        for k,same,ln,m in add:
            q=E[k];out=ln>=L-.01      # beyond the b end, or before the a end
            p=q['p3'];s0=ln if out else ln-m
            j=(0 if (same if out else not same) else -1);ref=z1 if out else z0
            if abs((ln-L) if out else ln)<.01:         # touches the old piece: blend the height at the joint
                dlt=ref-p[j][2]
                for r in range(len(p)):
                    t=r/(len(p)-1);t=1-t if j==0 else t;p[r][2]+=dlt*t
            lower(q,s0,same)
        print('deeper',e.get('name'),round(L),'m, with',len(add),'ramps',[round(a[3]) for a in add])
    return N
