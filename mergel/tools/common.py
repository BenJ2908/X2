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
    return grade(trench(deepen(lengthen(quarry(N)))))

# tunnel mouths in a cliff (map frame, reach): a concrete sleeve sticks out of the rock there (js/ground.js has the same list)
SLEEVE=[(-689.1,-1690.4,6),(-680.5,-1693.8,6),(-684.7,-1681.8,5)]
def quarry(N):
    """the stairs in the ENCI quarry: from the ramp on the quarry wall a level tunnel through the rock, then stairs along the outside, then a slit up to the plateau.
    The map only knows which parts lie on an upper or lower level; the heights follow from the two ends, and what is rock and what is open air from the terrain"""
    from shapely.ops import substring
    from cfg import OUT,BOX,GRID,OX,OY
    E=N['E'];T=np.load(OUT+'terrain.npy')
    def tz(x,y):
        u=(x-BOX[0])/GRID;v=(y-BOX[1])/GRID;i=int(u);j=int(v);a=u-i;b=v-j
        return float((T[j,i]*(1-a)+T[j,i+1]*a)*(1-b)+(T[j+1,i]*(1-a)+T[j+1,i+1]*a)*b)
    nd=[min(N['nodes'],key=lambda n:(N['nodes'][n][0]-OX-x)**2+(N['nodes'][n][1]-OY-y)**2) for x,y in((-690,-1696),(-690,-1694),(-682,-1698),(-682,-1700),(-688,-1690),(-675,-1657))]
    way=[]
    for a,b in zip(nd,nd[1:]):
        k=[i for i,e in enumerate(E) if {e['a'],e['b']}=={a,b}]
        if len(k)!=1:print('quarry stairs: way not found',a,b);return N
        way.append((k[0],E[k[0]]['a']==a))
    # the two outer flights: 3 m apart, with a platform at each corner (the map has them closer together than they are wide)
    e=E[way[3][0]];ends=[N['nodes'][nd[3]][:2],N['nodes'][nd[4]][:2]];c=[tuple(ends[0])]+[(OX+x,OY-y) for x,y in((-672.3,1704.6),(-663.4,1709.4),(-661.2,1706.2),(-685.2,1695.0))]+[tuple(ends[1])]
    e['l']=shapely.LineString(c if way[3][1] else c[::-1]);e['c']=[p[:2] for p in e['l'].coords];pads=[(OX-662.3,OY-1707.8,2.7),(OX-686.5,OY-1692.9,2.3)]
    lo=next(e['p3'][0 if e['a']==nd[0] else -1][2] for e in E if nd[0] in(e['a'],e['b']) and e['lev']>0 and nd[1] not in(e['a'],e['b']));hi=tz(*N['nodes'][nd[-1]][:2])
    ln=[E[i]['l'].length for i,_ in way];v=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(np.array(c),axis=0).T))]);flat=[(v[2],v[3]),(v[4],v[5])];up=lambda s:s-sum(min(max(s-a,0),b-a) for a,b in flat);S=up(sum(ln[3:]));new=max(N['nodes'])+1;s0=0.;n=0
    for w,(i,fwd) in enumerate(way):
        e=E[i];l=e['l'] if fwd else e['l'].reverse();L=ln[w];z=(lambda s:lo) if w<3 else (lambda s,s0=s0:lo+(hi-lo)*up(s0+s)/S)
        if w>=3:s0+=L
        q=np.arange(0,L+.01,.25);R=[]
        for s in q:
            p,g=l.interpolate(max(0,s-.3)),l.interpolate(min(L,s+.3));dx,dy=g.x-p.x,g.y-p.y;h=np.hypot(dx,dy);c=l.interpolate(s);R.append(min(tz(c.x-dy/h*o,c.y+dx/h*o) for o in(-1.2,0,1.2))-z(s)>.15)
        # rock or open air: runs of at least 2 m
        cut=[0.]+[float(q[k]) for k in range(1,len(q)) if R[k]!=R[k-1]]+[L];lev=[-1 if R[min(len(q)-1,int(np.searchsorted(q,(a+b)/2)))] else 1 for a,b in zip(cut,cut[1:])];k=0
        while k<len(lev) and len(lev)>1:
            if cut[k+1]-cut[k]<2:
                if k==0:del cut[1],lev[0]
                else:del cut[k],lev[k]
                j=1
                while j<len(lev):
                    if lev[j]==lev[j-1]:del cut[j],lev[j]
                    else:j+=1
                k=0
            else:k+=1
        # the joint sits in the middle of a straight piece just outside the rock, so that both sides meet squarely
        vs=[l.project(shapely.Point(c[:2])) for c in l.coords];vs[-1]=L;md=[(a+b)/2 for a,b in zip(vs,vs[1:]) if b-a>.5]
        for k in range(1,len(cut)-1):
            q=[m for m in md if (m<=cut[k]+.05 if lev[k]<0 else m>=cut[k]-.05)]
            if q:cut[k]=max(q) if lev[k]<0 else min(q)
        # the two flights lie close above each other: a level of their own for each, or they would become one slab
        if w==3:
            c=np.array([p[:2] for p in l.coords]);d=np.diff(c,axis=0);d/=np.maximum(1e-6,np.hypot(*d.T))[:,None];t=int(np.argmin((d[1:]*d[:-1]).sum(1)))+1;cut=[0.,float(l.project(shapely.Point(c[t]))),L];lev=[2,3]
        if w==4:lev=[3 if v>0 else v for v in lev]
        end=e['b'] if fwd else e['a'];cur=e['a'] if fwd else e['b']
        for k,v in enumerate(lev):
            part=substring(l,cut[k],cut[k+1]);f=e if k==0 else dict(e);R3=sorted({round(float(r),2) for r in [part.project(shapely.Point(p[:2])) for p in part.coords[:-1]]+[part.length*r/max(1,int(np.ceil(part.length/1.5))) for r in range(1,int(np.ceil(part.length/1.5)))]});R3=[r for i,r in enumerate(R3) if i==0 or r-R3[i-1]>.05]+[part.length];P=[part.interpolate(r) for r in R3]
            if k<len(lev)-1:nx=new;N['nodes'][nx]=(P[-1].x,P[-1].y);new+=1
            else:nx=end
            f['l']=part;f['c']=[c[:2] for c in part.coords];f['lev']=v;f['p3']=[(o.x,o.y,z(cut[k]+r)) for r,o in zip(R3,P)];f['a'],f['b']=cur,nx;cur=nx;n+=1;f['apart']=v>0
            if w==3:f['pad']=pads[k]
            if k:E.append(f)
        print('quarry stairs',e['cl'],[(round(a,1),v) for a,v in zip(cut,lev)],'of',round(L,1),'m')
    return N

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

# open trenches: where a street leaves a tunnel right below a quay wall or a higher street, the walls go on (map frame, length)
TRENCH=[(-100,865,27),(-150,1257,14)]
def trench(N):
    from shapely.ops import substring
    from cfg import OUT,BOX,GRID,OX,OY
    E=N['E'];T=np.load(OUT+'terrain.npy');new=max(N['nodes'])+1
    def tz(x,y):
        u=(x-BOX[0])/GRID;v=(y-BOX[1])/GRID;i=int(max(0,min(T.shape[1]-2,u)));j=int(max(0,min(T.shape[0]-2,v)));a=u-i;b=v-j
        return float((T[j,i]*(1-a)+T[j,i+1]*a)*(1-b)+(T[j+1,i]*(1-a)+T[j+1,i+1]*a)*b)
    ends={}
    for e in E:
        if e['lev']<0 and e['cl'] in CARS:ends[e['a']]=e['p3'][0];ends[e['b']]=e['p3'][-1]
    for X,Y,ln in TRENCH:
        k=0
        for e in list(E):
            if e['lev']!=0 or e['cl'] not in CARS or e['l'].length<ln+5:continue
            for nd,f in((e['a'],True),(e['b'],False)):
                if nd not in ends or np.hypot(ends[nd][0]-X-OX,ends[nd][1]-Y-OY)>9:continue
                l=e['l'];L=l.length;part=substring(l,0,ln) if f else substring(l,L-ln,L);rest=substring(l,ln,L) if f else substring(l,0,L-ln);n=int(np.ceil(ln/3));P=[part.interpolate(i/n,normalized=True) for i in range(n+1)]
                far=P[-1] if f else P[0];z0=ends[nd][2];z1=min(tz(far.x,far.y),z0+.06*ln);t=[i/n if f else 1-i/n for i in range(n+1)]
                g=dict(e);g['l']=part;g['c']=[x[:2] for x in part.coords];g['lev']=-1;g['p3']=[(p.x,p.y,z0+(z1-z0)*q) for p,q in zip(P,t)];N['nodes'][new]=(far.x,far.y);g['a'],g['b']=(nd,new) if f else (new,nd)
                e['l']=rest;e['c']=[x[:2] for x in rest.coords]
                if f:e['a']=new
                else:e['b']=new
                E.append(g);new+=1;k+=1;break
        print('trench at',X,Y,'for',k,'streets')
    return N

CARS=('motorway','trunk','primary','secondary','tertiary','residential','living_street','unclassified','service')
STEEP=dict(motorway=.06,trunk=.06,primary=.075,secondary=.075,tertiary=.08,residential=.11,living_street=.11,unclassified=.11,service=.15)
def reach(e):
    """how far a bridge deck reaches beyond the lanes, as in step_decks.py"""
    return .5 if e['cl'] not in('footway','path','steps','cycleway','pedestrian','track','rail') else .2 if e['cl']!='rail' else 1.6
def crossings(E,cars=False):
    """places where a street or path on the ground passes below a bridge: (lower edge, bridge edge, place on each, sine of the angle, height of the bridge there)"""
    low=[i for i,e in enumerate(E) if e['lev']==0 and (e['cl'] in CARS if cars else e['cl'] not in('rail','steps'))];T=shapely.STRtree([E[i]['l'] for i in low])
    dr=lambda l,u:(lambda m,n:np.array([n.x-m.x,n.y-m.y])/max(1e-6,np.hypot(n.x-m.x,n.y-m.y)))(l.interpolate(max(0,u-1.5)),l.interpolate(min(l.length,u+1.5)))
    for j,b in enumerate(E):
        if b['lev']<=0:continue
        g=np.array(b['p3']);cs=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(g[:,:2],axis=0).T))])
        for k in T.query(b['l'],predicate='intersects'):
            i=low[k];e=E[i]
            if {e['a'],e['b']}&{b['a'],b['b']}:continue
            q=e['l'].intersection(b['l'])
            for p in getattr(q,'geoms',[q]):
                if p.geom_type!='Point':continue
                sb=b['l'].project(p);se=e['l'].project(p);v,w=dr(b['l'],sb),dr(e['l'],se);yield i,j,se,sb,max(.3,abs(v[0]*w[1]-v[1]*w[0])),float(np.interp(sb,cs,g[:,2]))
def headroom(e,b,zb):
    """highest level of way e below bridge b"""
    return zb-(1.0 if b['cl'] in CARS else 1.2 if b['cl']=='rail' else .45)-(3.3 if e['cl'] in CARS else 2.45)

# cuttings that are newer than the height model: a street stays low between two points (map frame, height above the Maas)
CUTS=[('Rijksweg A2',(1165.5,1756.7,-1.5),(1262,1844,.1))]
def grade(N):
    """no street steeper than STEEP: humps and dips are evened out, ramps climb to a bridge in time and go down to a tunnel in time.
    Changes p3 of bridges and tunnels, and leaves the levels of all other streets in e['gz'] (a value every 3 m) and N['gn'] (junctions)."""
    from scipy import ndimage as ndi
    from scipy.sparse import csr_matrix
    from scipy.sparse.csgraph import dijkstra
    import collections as C
    from cfg import OUT,OX,OY,Y0
    E=N['E'];L2=np.load(OUT+'land2.npy');at=C.defaultdict(list)
    terr=lambda x,y:ndi.map_coordinates(L2,[(np.asarray(y)-313800)/2,(np.asarray(x)-174500)/2],order=1,mode='nearest')
    for i,e in enumerate(E):at[e['a']].append(i);at[e['b']].append(i)
    def nodez(n):
        d=[E[i] for i in at[n] if E[i]['lev']!=0]
        return (d[0]['p3'][0] if d[0]['a']==n else d[0]['p3'][-1])[2] if d else float(terr([N['nodes'][n][0]],[N['nodes'][n][1]])[0])
    # sample points; junctions are shared
    P=[];Z=[];K=[];nid={};ids={};SS={};I=[];J=[];V=[]
    def add(x,y,z,k):P.append((x,y));Z.append(z);K.append(k);return len(P)-1
    for ei,e in enumerate(E):
        if e['cl'] not in CARS:continue
        l=e['l'];kind=(e['lev']>0)-(e['lev']<0)
        if e['lev']:
            g=np.array(e['p3'],float);x,y,z=g[:,0],g[:,1],g[:,2];s=np.concatenate([[0],np.cumsum(np.hypot(np.diff(x),np.diff(y)))])
        else:
            n=max(2,int(l.length/3)+1);q=[l.interpolate(k/(n-1),normalized=True) for k in range(n)];x=np.array([o.x for o in q]);y=np.array([o.y for o in q]);s=np.linspace(0,l.length,n)
            z=ndi.gaussian_filter1d(ndi.median_filter(terr(x,y),5,mode='nearest'),2.5,mode='nearest');k=np.minimum(1,s/18);z=nodez(e['a'])*(1-k)+z*k;k=np.minimum(1,(l.length-s)/18);z=nodez(e['b'])*(1-k)+z*k
        w=[]
        for k in range(len(s)):
            nd=e['a'] if k==0 else e['b'] if k==len(s)-1 else None
            if nd is None:w.append(add(x[k],y[k],z[k],kind));continue
            if nd not in nid:nid[nd]=add(x[k],y[k],z[k],kind)
            elif kind and not K[nid[nd]]:pass
            w.append(nid[nd])
        ids[ei]=w;SS[ei]=s
        g=STEEP[e['cl']] if e.get('sub')!='link' else .08
        for a,b,d in zip(w,w[1:],np.diff(s)):I.append(a);J.append(b);V.append(max(g*d,1e-4))
    n=len(P);Z=np.array(Z);K=np.array(K)
    for nd,k in nid.items():K[k]=0      # a junction belongs to the ground, whatever starts there
    def env(src,val):
        """lowest surface over all points that is nowhere steeper than allowed and touches val at src: min over q of val(q)+climb(p,q)"""
        lo=float(np.min(val));M=csr_matrix((np.concatenate([V,V,val-lo+1.]),(np.concatenate([I,J,np.full(len(src),n)]),np.concatenate([J,I,src]))),shape=(n+1,n+1))
        return dijkstra(M,directed=True,indices=n)[:n]+lo-1.
    ground=np.nonzero(K==0)[0];up=np.nonzero(K>0)[0];z=Z.copy()
    zA=Z.copy();zA[ground]=((env(ground,Z[ground])-env(ground,-Z[ground]))/2)[ground]
    src=np.concatenate([ground,up]);z=-env(src,-np.concatenate([zA[ground],Z[up]]));z=np.where(K<0,Z,z)
    for ei,w in ids.items():
        if E[ei]['lev']>0:E[ei]['p3']=[(p[0],p[1],float(z[k])) for p,k in zip(E[ei]['p3'],w)]
    # what has to stay low: tunnels, streets below a bridge, new cuttings
    top={}
    def cap(k,v):top[k]=min(top.get(k,1e9),float(v))
    for k in np.nonzero(K<0)[0]:cap(k,Z[k])
    for i,j,se,sb,sn,zb in crossings(E,True):
        e,b=E[i],E[j];hl=((b['w'] if b['cl']!='rail' else 3.2)/2+reach(b)+.8)/sn
        for k,s in zip(ids[i],SS[i]):
            if abs(s-se)<=hl+1.5:cap(k,max(headroom(e,b,zb),z[k]-3.2))
    for nm,a,b in CUTS:
        A=np.array([a[0]+OX,a[1]+OY]);B=np.array([b[0]+OX,b[1]+OY]);d=B-A
        for ei,w in ids.items():
            if E[ei]['lev'] or E[ei]['name']!=nm:continue
            for k in w:
                t=((np.array(P[k])-A)@d)/(d@d)
                if -.02<=t<=1.02 and np.hypot(*(np.array(P[k])-A-d*t))<12:cap(k,a[2]+(b[2]-a[2])*t+Y0)
    tk=np.array(sorted(top));z=np.minimum(z,env(tk,np.array([top[k] for k in tk])))
    # hand the levels back
    N['gn']={nd:float(z[k]) for nd,k in nid.items()};m=0;big=[]
    for ei,w in ids.items():
        e=E[ei];d=np.abs(z[w]-Z[w])
        if e['lev']:e['p3']=[(p[0],p[1],float(z[k])) for p,k in zip(e['p3'],w)]
        elif d.max()>.03:e['gz']=z[w]
        if d.max()>.3:m+=1;big.append((float(d.max()),e['name'] or '-',e['lev'],int(P[w[int(d.argmax())]][0]-OX),int(P[w[int(d.argmax())]][1]-OY),round(float((z[w]-Z[w])[int(d.argmax())]),1)))
    for ei,e in enumerate(E):      # paths and rails that meet a bridge or tunnel of a street follow its new level
        if ei in ids or not e['lev']:continue
        for nd,rev in((e['a'],0),(e['b'],1)):
            if nd not in nid:continue
            dz=N['gn'][nd]-e['p3'][-1 if rev else 0][2]
            if abs(dz)<.02:continue
            g=np.array(e['p3'],float);s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(g[:,:2],axis=0).T))]);s=s[-1]-s if rev else s;g[:,2]+=dz*np.clip(1-s/max(12,abs(dz)*12),0,1);e['p3']=[tuple(map(float,r)) for r in g]
    big.sort(key=lambda b:-abs(b[0]));N['graded']=big;print('graded',m,'streets by more than 30 cm; most:',[b[1:] for b in big[:8]]);return N
