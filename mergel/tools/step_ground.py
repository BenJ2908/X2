# ground surfaces per 100 m tile: disjoint polygons by material + kerb lines; also road-conformed terrain
from common import *; from cfg import *
import mapbox_earcut as earcut
import pickle,time,sys,zlib,shapely.ops,collections as C,multiprocessing as mp
from shapely.strtree import STRtree
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
t0=time.time();box=shapely.box(*BOX);CH=100.
ASPH,CYC,KLIN,COB,TILE,SLAB,GRASS,GARD,GRAV,FIELD,WOODS,PITCH,BALL,ROCK,COURT,YARD,PLAY_,PARKG=range(18)
ROADM=(ASPH,KLIN,COB,PARKG);PAVED=(TILE,SLAB,COURT,YARD,CYC,PLAY_)
hx0,hy0,hs=174500,313800,2.0
L2=np.load(OUT+'land2.npy')
def terr(x,y):return ndi.map_coordinates(L2,[(np.asarray(y)-hy0)/hs,(np.asarray(x)-hx0)/hs],order=1,mode='nearest')
N=fixnet(pickle.load(open(OUT+'net.pkl','rb')));E=N['E'];W=pickle.load(open(OUT+'water.pkl','rb'))
bu=load('buurt');bz=dict(zip(bu.column('buurt').to_pylist(),geoms(bu,'geom')))
OLD=shapely.union_all([bz[k] for k in('Binnenstad','Jekerkwartier','Kommelkwartier','Statenkwartier','Boschstraatkwartier')]+[bz['Wyck'].intersection(shapely.box(176000,317480,178000,318400))]).buffer(1)
OLD=OLD.difference(shapely.box(176500,318230,176700,318800)).buffer(0)
def under_bridges():
    """every street or path on the ground that passes below a bridge: {bridge edge: [(s, half width)]}, {lower edge: [(s, half length, highest road level)]}"""
    U=C.defaultdict(list);B=C.defaultdict(list)
    for i,j,se,sb,sn,zb in crossings(E):
        e,b=E[i],E[j];U[j].append((sb,(e['w']/2+1.6)/sn));B[i].append((se,((b['w'] if b['cl']!='rail' else 3.2)/2+reach(b)+.8)/sn,headroom(e,b,zb)))
    return U,B
def main_terrain():
    """flatten the 5 m grid across streets so roads drive smoothly and meet decks at the right height"""
    T=np.load(OUT+'terrain.npy');at=C.defaultdict(list)
    for i,e in enumerate(E):at[e['a']].append(i);at[e['b']].append(i)
    nz={}
    for n,es in at.items():
        d=[E[i] for i in es if E[i]['lev']!=0]
        p=N['nodes'][n]
        if n in N['gn']:nz[n]=N['gn'][n]
        elif d:nz[n]=(d[0]['p3'][0] if d[0]['a']==n else d[0]['p3'][-1])[2]
        else:nz[n]=float(terr([p[0]],[p[1]])[0])
    X=[];Z=[];R=[];Q=[];U,B=under_bridges();dug=[]
    for ei,e in enumerate(E):
        if e['lev']!=0:continue
        dig=[b for b in B.get(ei,()) if float(terr([e['l'].interpolate(b[0]).x],[e['l'].interpolate(b[0]).y])[0])>b[2]+.05]
        if e['cl'] in('footway','path','steps','track','cycleway') and not B.get(ei) and not any(E[i]['lev']!=0 for n in(e['a'],e['b']) for i in at[n]):continue
        l=e['l'];n=max(2,int(l.length/3)+1);p=[l.interpolate(k/(n-1),normalized=True) for k in range(n)];x=np.array([q.x for q in p]);y=np.array([q.y for q in p])
        z=ndi.median_filter(terr(x,y),5,mode='nearest');z=ndi.gaussian_filter1d(z,2.5,mode='nearest');s=np.linspace(0,l.length,n);k=np.minimum(1,s/18);z=nz[e['a']]*(1-k)+z*k;k=np.minimum(1,(l.length-s)/18);z=nz[e['b']]*(1-k)+z*k
        if 'gz' in e:z=e['gz'].copy()      # levels from grade() in common.py
        for nd in(e['a'],e['b']):      # next to a ramp that starts at the same junction the street climbs along until they part
            for i in at[nd]:
                q=E[i]
                if q['lev']<=0 or i==ei:continue
                g=np.array(q['p3']);dl=shapely.LineString(g[:,:2]);pt=shapely.points(x,y);ds=shapely.distance(dl,pt);sp=shapely.line_locate_point(dl,pt);cs=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(g[:,:2],axis=0).T))]);zd=np.interp(sp,cs,g[:,2])
                k=np.clip(1-(ds-(e['w']+q['w'])/2-.4)/9,0,1)*(np.minimum(s,l.length-s)<70);z=z*(1-k)+np.where(np.abs(zd-z)<3.5,zd,z)*k
        if e['cl'] not in CARS:      # head room below a bridge the height model does not know about; grade() did it for the streets
            for sc,hl,zm in dig:
                q=np.maximum(0,np.abs(s-sc)-hl);z=np.minimum(z,np.maximum(zm,z-3.2)+q*.13+np.maximum(0,q-10)*.05)
        r=np.full(n,e['w']/2)
        for nd,sd in((e['a'],s),(e['b'],l.length-s)):   # where a deck lands the ground is as wide and as high as the deck
            dk=[E[i]['w']/2+.6 for i in at[nd] if E[i]['lev']>0]
            if dk:r=np.where(sd<7,np.maximum(r,max(dk)),r)
        k=np.ones(n)
        for sc,hl,_ in dig:k=np.where(np.abs(s-sc)<hl+3,9.,k);r=np.where(np.abs(s-sc)<hl+6,np.maximum(r,e['w']/2+(3.2 if e['cl'] in CARS else 1.)),r)
        for nd,sd in((e['a'],s),(e['b'],l.length-s)):      # the way down into a tunnel wins from the street above it
            if any(E[i]['lev']<0 for i in at[nd]):k=np.where(sd<13,7.,k)
        if B.get(ei):dug.append((x,y,z,s,e['w']/2+(2.4 if e['cl'] in CARS else .8),B[ei]))
        X.append(np.column_stack([x,y]));Z.append(z);R.append(r);Q.append(k)
    # solid ground below the first metres of every ramp, so nothing can slip in under it
    for ei,e in enumerate(E):
        if e['lev']<=0:continue
        g=np.array(e['p3']);cs=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(g[:,:2],axis=0).T))]);L=cs[-1]
        for nd,rev in((e['a'],0),(e['b'],1)):
            if not any(E[i]['lev']==0 for i in at[nd]):continue
            free=min([(L-sb if rev else sb)-hw for sb,hw in U.get(ei,())]+[11.])      # not where a street passes below
            if free<.5:continue
            q=np.arange(0,min(L*.5 if all(any(E[i]['lev']==0 for i in at[k]) for k in(e['a'],e['b'])) else L,free),1.5);q=L-q if rev else q;X.append(np.column_stack([np.interp(q,cs,g[:,0]),np.interp(q,cs,g[:,1])]));Z.append(np.interp(q,cs,g[:,2])-.05);R.append(np.full(len(q),e['w']/2+.3));Q.append(np.ones(len(q)))
    X=np.vstack(X);Z=np.concatenate(Z);R=np.concatenate(R);Q=np.concatenate(Q);KT=cKDTree(X)
    gx=BOX[0]+np.arange(NX)*GRID;gy=BOX[1]+np.arange(NY)*GRID;GX,GY=np.meshgrid(gx,gy);q=np.column_stack([GX.ravel(),GY.ravel()])
    d,i=KT.query(q,k=5,distance_upper_bound=16);ok=np.isfinite(d);i=np.where(ok,i,0);dd=np.where(ok,np.maximum(0,d-R[i]),99);w=Q[i]/(dd+.6)**2*ok;ws=w.sum(1);zr=(Z[i]*w).sum(1)/np.maximum(ws,1e-9);m=dd.min(1);a=np.clip(1-(m-1.6)/3.4,0,1)*(ws>0)
    t=T.ravel();T2=(t*(1-a)+zr*a).reshape(T.shape).astype(np.float32)
    # ground beside a ramp never stands a little higher than the ramp itself
    rt=STRtree([e['l'].buffer(e['w']/2+.3,cap_style='flat') for e in E if e['lev']==0 and e['cl'] in CARS]);LW=T2.copy();nl=0
    for e in E:
        if e['lev']<=0:continue
        g=np.array(e['p3']);l=shapely.LineString(g[:,:2]);cs=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(g[:,:2],axis=0).T))]);b=l.buffer((e['w'] if e['cl']!='rail' else 3.2)/2+reach(e)+3.6,cap_style='flat');x0,y0,x1,y1=b.bounds
        for j in range(max(0,int((y0-BOX[1])//GRID)),min(NY,int((y1-BOX[1])//GRID)+2)):
            for i in range(max(0,int((x0-BOX[0])//GRID)),min(NX,int((x1-BOX[0])//GRID)+2)):
                p=shapely.Point(gx[i],gy[j])
                if not b.contains(p):continue
                z=np.interp(l.project(p),cs,g[:,2])-.03
                if z<T2[j,i]<z+.75 and not len(rt.query(p,predicate='intersects')):LW[j,i]=min(LW[j,i],z);nl+=1
    # a clear way through every underpass, with steep sides
    for x,y,z,s,hw,dig in dug:
        l=shapely.LineString(np.column_stack([x,y]));x0,y0,x1,y1=l.bounds;hw+=.4
        for j in range(max(0,int((y0-9-BOX[1])//GRID)),min(NY,int((y1+9-BOX[1])//GRID)+2)):
            for i in range(max(0,int((x0-9-BOX[0])//GRID)),min(NX,int((x1+9-BOX[0])//GRID)+2)):
                p=shapely.Point(gx[i],gy[j]);d=l.distance(p)
                if d>hw+6:continue
                u=l.project(p)
                if min(abs(u-a[0])-a[1] for a in dig)>7:continue
                LW[j,i]=min(LW[j,i],np.interp(u,s,z)+max(0,d-hw)*1.1)
    T2=LW;np.save(OUT+'terrain2.npy',T2);print('terrain conformed',np.abs(T2-T).max(),'ways below bridges',len(dug),'lowered beside ramps',nl,round(time.time()-t0,1))
def mat_road(e,old):
    c=e['cl'];s=e['sf'];pv=s=='paving_stones'
    if c in('motorway','trunk','primary','secondary'):return ASPH
    if c=='tertiary':return (COB if old else KLIN) if pv else ASPH
    if c in('residential','living_street','unclassified'):
        if s=='paved':return ASPH if not old else COB if c=='living_street' else ASPH
        return COB if old else (KLIN if (pv or zlib.crc32((e['name'] or '').encode())%3) else ASPH)
    if c=='service':return KLIN if pv or (old and s!='paved') else ASPH
    return ASPH
def prep_layers():
    pt=[e['l'].interpolate(.5,normalized=True) for e in E];io=shapely.contains(OLD,pt)
    lay=[]     # (priority,mat,geom,flag)
    walk=[]
    for e,o in zip(E,io):
        if e['lev']!=0:continue
        l=e['l'];c=e['cl'];w=e['w']
        if c in('motorway','trunk','primary','secondary','tertiary','residential','living_street','unclassified','service'):
            r={'motorway':0,'trunk':0,'primary':0,'secondary':0,'tertiary':1,'residential':2,'unclassified':2,'living_street':3,'service':4}[c]
            lay.append((10+r,mat_road(e,o),l.buffer(w/2,quad_segs=3),1))
            if c in('primary','secondary','tertiary','residential','living_street','unclassified') and (e['free']<26 or o):
                lay.append((50,TILE if not o else (SLAB if c=='living_street' else TILE),l.buffer(w/2+(2.3 if c!='residential' else 1.9),quad_segs=2),2))
        elif c=='pedestrian':lay.append((40,SLAB if o else TILE,l.buffer(w/2,quad_segs=2),0))
        elif c=='cycleway':lay.append((20,CYC,l.buffer(1.35,quad_segs=2),0))
        elif c=='rail':lay.append((25,BALL,l.buffer(2.6,quad_segs=2),0))
        elif c in('footway','steps'):lay.append((42,-1,l.buffer(1.0,quad_segs=1),0))
        elif c in('path','track'):lay.append((43,GRAV,l.buffer(1.4 if c=='track' else .8,quad_segs=1),0))
    lu=load('land_use',['geometry','class','subtype']);lg=torrd(geoms(lu))
    LUM={'grass':GRASS,'park':GRASS,'garden':GRASS,'village_green':GRASS,'dog_park':GRASS,'pitch':PITCH,'cemetery':GRASS,'farmland':FIELD,'meadow':GRASS,'orchard':GRASS,'vineyard':FIELD,'flowerbed':GARD,'allotments':GARD,'quarry':ROCK,'industrial':YARD,'commercial':YARD,'retail':YARD,'playground':PLAY_,'track':PITCH,'recreation_ground':GRASS,'railway':BALL,'brownfield':FIELD,'construction':ROCK,'nature_reserve':GRASS,'static_caravan':GRASS,'camp_site':GRASS,'farmyard':YARD,'pedestrian':SLAB,'plaza':SLAB,'zoo':GRASS,'marina':TILE,'golf_course':GRASS}
    for g,c in zip(lg,lu.column('class').to_pylist()):
        if c in LUM and g.geom_type in('Polygon','MultiPolygon') and g.intersects(box):
            g=shapely.make_valid(g).intersection(box);m=LUM[c]
            if m==SLAB:lay.append((41,SLAB if OLD.contains(g.centroid) else TILE,g,0))
            else:
                pr={PITCH:60,PLAY_:60}.get(m,70)
                if m in(YARD,ROCK,FIELD,BALL) or c in('nature_reserve','park','golf_course','zoo'):pr=85
                lay.append((pr+min(9,np.log10(max(g.area,1))),m,g,0))
    la=load('land',['geometry','class']);lg=torrd(geoms(la));LM={'forest':WOODS,'wood':WOODS,'scrub':GARD,'shrubbery':GARD,'shrub':GARD,'grassland':GRASS,'grass':GRASS,'sand':ROCK,'beach':ROCK,'scree':ROCK,'bare_rock':ROCK,'wetland':GRASS}
    for g,c in zip(lg,la.column('class').to_pylist()):
        if c in LM and g.geom_type in('Polygon','MultiPolygon') and g.intersects(box):
            g=shapely.make_valid(g).intersection(box);lay.append((66 if LM[c]!=GRASS else 75,LM[c],g,0))
    for g in pickle.load(open(OUT+'park.pkl','rb'))['bays']:lay.append((45,PARKG,g,0));lay.append((50,TILE,g.buffer(1.7,quad_segs=2),2))
    inf=load('infrastructure',['geometry','class']);ig=torrd(geoms(inf))
    for g,c in zip(ig,inf.column('class').to_pylist()):
        if c=='parking' and g.geom_type in('Polygon','MultiPolygon') and g.intersects(box):lay.append((55,PARKG,shapely.make_valid(g).intersection(box),0))
        if c=='platform' and g.geom_type in('Polygon','MultiPolygon') and g.intersects(box):lay.append((15,TILE,shapely.make_valid(g).intersection(box),0))
    return lay
def cells(P,hw,tr,cond,l=None,c=.2):
    """the part of a path (points with heights, half width) where the ground passes cond(height above the path), in small squares: for cliffs"""
    P=np.asarray(P);L=shapely.LineString(P[:,:2]);d=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))]);a=(L if l is None else l).buffer(hw,cap_style='flat')
    if a.is_empty:return []
    x0,y0,x1,y1=a.bounds;X,Y=np.meshgrid(np.arange(x0+c/2,x1+c/2,c),np.arange(y0+c/2,y1+c/2,c));X=X.ravel();Y=Y.ravel();q=shapely.points(X,Y);k=shapely.intersects(a.buffer(c*.45),q);X,Y,q=X[k],Y[k],q[k]
    k=cond(tr(X,Y)-np.interp(shapely.line_locate_point(L,q),d,P[:,2]));e=c/2+.01
    return [shapely.intersection(shapely.union_all(shapely.box(X[k]-e,Y[k]-e,X[k]+e,Y[k]+e)),a)] if k.any() else []
def tunnel_cut():
    """footprints where a tunnel or trench is too shallow to be covered by the terrain"""
    T2=np.load(OUT+'terrain2.npy')
    tr=lambda x,y:ndi.map_coordinates(T2,[(np.asarray(y)-BOX[1])/GRID,(np.asarray(x)-BOX[0])/GRID],order=1,mode='nearest')
    cut=[];tun=[]
    for e in E:
        if e['lev']<0:
            p=np.array(e['p3']);need=3.0 if e['cl'] in('footway','cycleway','path','steps','pedestrian') else 4.3
            d=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T))]);n=max(2,int(d[-1]/1.0)+1);q=np.linspace(0,d[-1],n);P=np.column_stack([np.interp(q,d,p[:,k]) for k in range(3)])
            z=tr(P[:,0],P[:,1]);sh=(z-P[:,2])<need
            for sx,sy,sr in SLEEVE:      # the hole in the cliff follows the outline of the sleeve
                near=np.hypot(P[:,0]-OX-sx,P[:,1]-OY-sy)<sr
                if not near.any() or not near[[0,-1]].any() or e['cl'] in CARS:continue
                sh&=~near;c=shapely.Point(P[0 if near[0] else -1,:2]);cut+=cells(P,e['w']/2+.35,tr,lambda h:(h>-.45)&(h<2.9),shapely.intersection(shapely.LineString(P[:,:2]),c.buffer(sr)))
            tun.append((shapely.LineString(P[:,:2]),d[-1],P,e['w']/2+.9,e['a'],e['b']))
            i=0
            while i<n-1:
                if sh[i] or sh[i+1]:
                    j=i+1
                    while j<n-1 and (sh[j] and sh[j+1]):j+=1
                    cut.append(shapely.LineString(P[i:j+1,:2]).buffer(e['w']/2+.9,cap_style='flat'));i=j
                else:i+=1
    if not cut:return shapely.Polygon()
    cut=shapely.union_all(cut);shapely.prepare(cut);TT=shapely.STRtree([t[0] for t in tun]);keep=[]
    # streets that cross above an open ramp stay where they are, over their whole width, and up to a bridge that starts there
    AT=C.defaultdict(list)
    for i,e in enumerate(E):AT[e['a']].append(i);AT[e['b']].append(i)
    for e in E:
        if e['lev']!=0 or e['cl']=='rail':continue
        hw=e['w']/2+.5
        if not cut.intersects(e['l'].buffer(hw,cap_style='flat')):continue
        L=e['l'].length
        up=[any(E[i]['lev']>0 for i in AT[n]) for n in(e['a'],e['b'])]
        for s in np.arange(-hw-1 if up[0] else 0,L+(hw+1 if up[1] else 0)+.5,1.):
            c=e['l'].interpolate(min(max(s,0),L));c1=e['l'].interpolate(min(max(s,0)+.5,L));c0=e['l'].interpolate(max(0,min(s,L)-.5));dx,dy=c1.x-c0.x,c1.y-c0.y;h=np.hypot(dx,dy) or 1;v=s-min(max(s,0),L)
            for o in np.arange(-hw,hw+.01,max(.5,hw/4)):
                q=shapely.Point(c.x-dy/h*o+dx/h*v,c.y+dx/h*o+dy/h*v)
                if not cut.contains(q):continue
                t=min((tun[k] for k in TT.query(q,predicate='dwithin',distance=9)),key=lambda t:t[0].distance(q)-t[3],default=None)
                if t is None or e['a'] in t[4:] or e['b'] in t[4:]:continue
                u=t[0].project(q);u0,u1=t[0].interpolate(max(0,u-2)),t[0].interpolate(u+2);vx,vy=u1.x-u0.x,u1.y-u0.y
                if abs(dx*vy-dy*vx)<.45*h*(np.hypot(vx,vy) or 1):continue      # a lane beside the ramp, not a crossing
                zf=np.interp(t[0].project(q),np.linspace(0,t[0].length,len(t[2])),t[2][:,2])
                if float(tr([q.x],[q.y])[0])-zf>1.9:keep.append(q.buffer(max(.8,hw/5),quad_segs=2))
    print('cut',round(cut.area),'kept for crossings',round(shapely.union_all(keep).area) if keep else 0)
    if keep:cut=cut.difference(shapely.union_all(keep).buffer(3.2,quad_segs=2).buffer(-3.2,quad_segs=2))
    return cut
def deck_cut():
    """footprints of bridge ramps that lie on the ground: the deck is the only surface there"""
    T2=np.load(OUT+'terrain2.npy');tr=lambda x,y:ndi.map_coordinates(T2,[(np.asarray(y)-BOX[1])/GRID,(np.asarray(x)-BOX[0])/GRID],order=1,mode='nearest');cut=[]
    for e in E:
        if e['lev']<=0:continue
        p=np.array(e['p3']);hw=(e['w'] if e['cl']!='rail' else 3.2)/2+reach(e)-.06;d=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T))]);n=max(2,int(d[-1])+1);q=np.linspace(0,d[-1],n);P=np.column_stack([np.interp(q,d,p[:,k]) for k in range(3)])
        if e.get('apart'):cut+=cells(P,hw,tr,lambda h:h>-.42);continue
        t=np.gradient(P[:,:2],axis=0);t/=np.maximum(1e-6,np.hypot(*t.T))[:,None];ex=np.stack([tr(P[:,0]-t[:,1]*o,P[:,1]+t[:,0]*o)-P[:,2] for o in(-hw,0,hw)]);on=(ex.max(0)>-.42)&(ex.min(0)<.9);i=0
        while i<n-1:
            if on[i] and on[i+1]:
                j=i+1
                while j<n-1 and on[j+1]:j+=1
                cut.append(shapely.LineString(P[i:j+1,:2]).buffer(hw,cap_style='flat'));i=j
            else:i+=1
    c=shapely.union_all(cut);c=c.buffer(.6,join_style='mitre').buffer(-.6,join_style='mitre');print('ramps on the ground',round(c.area),'m2');return c
def culverts(P,K):
    """small streams pass below every street and path that crosses them"""
    P=list(P);T=STRtree(P);cut=C.defaultdict(list);n=0
    for e in E:
        if e['lev']!=0 or e['cl']=='rail':continue
        l=e['l'];hw=e['w']/2+(1.4 if e['cl'] not in('footway','path','cycleway','steps','track') else .4)
        for k in T.query(l,predicate='intersects'):
            if K[k]!='stream':continue
            for g in getattr(l.intersection(P[k]),'geoms',[l.intersection(P[k])]):
                if g.is_empty or g.geom_type!='LineString' or g.length>42:continue
                m=l.project(shapely.Point(g.coords[0])),l.project(shapely.Point(g.coords[-1]));a,b=min(m)-1.2,max(m)+1.2
                cut[k].append(shapely.ops.substring(l,max(0,a),min(l.length,b)).buffer(hw,cap_style='flat'));n+=1
    for k,v in cut.items():P[k]=shapely.make_valid(P[k].difference(shapely.union_all(v)))
    print('streams bridged at',n,'crossings');return P
def earok(q,x0,y0):
    """does the triangulation the game uses give the whole polygon back?"""
    rs=[np.round((np.array(r.coords)[:-1]-(x0,y0))/.04)*.04 for r in [q.exterior]+list(q.interiors)];V=np.vstack(rs);I=earcut.triangulate_float64(V,np.cumsum([len(r) for r in rs]).astype(np.uint32)).reshape(-1,3)
    A=V[I[:,0]];B_=V[I[:,1]];C_=V[I[:,2]];t=np.abs((B_[:,0]-A[:,0])*(C_[:,1]-A[:,1])-(C_[:,0]-A[:,0])*(B_[:,1]-A[:,1])).sum()/2
    return abs(t-q.area)<.25+.004*q.length
def simple(p,x0,y0):
    """cut a polygon along the 5 m grid until it triangulates cleanly"""
    st=[(p,0)];out=[]
    while st:
        q,n=st.pop()
        if n>12 or (not len(q.interiors) and earok(q,x0,y0)):out.append(q);continue
        b=q.bounds;wide=b[2]-b[0]>b[3]-b[1];k=0 if wide else 1;o=(x0,y0)[k]
        if len(q.interiors):
            h=max(q.interiors,key=lambda r:r.length).bounds;c=(h[k]+h[k+2])/2;g=o+round((c-o)/5)*5;c=g if h[k]+.3<g<h[k+2]-.3 else c
        else:
            c=(b[k]+b[k+2])/2;g=o+round((c-o)/5)*5;c=g if b[k]+.5<g<b[k+2]-.5 else c
        e=1e7;A,B_=((shapely.box(-e,-e,c,e),shapely.box(c,-e,e,e)) if k==0 else (shapely.box(-e,-e,e,c),shapely.box(-e,c,e,e)))
        for H in(A,B_):
            r=q.intersection(H)
            for z in getattr(r,'geoms',[r]):
                if z.geom_type=='Polygon' and z.area>.02:st.append((z,n+1))
    return out
G={}
def tile(ij):
    i,j=ij;x0=BOX[0]+i*CH;y0=BOX[1]+j*CH;cb=shapely.box(x0,y0,x0+CH,y0+CH);mb=cb.buffer(9,join_style='mitre')
    lay=G['lay'];ix=G['T'].query(mb,predicate='intersects');it=sorted((lay[k][0],k) for k in ix)
    def S(g):
        try:return shapely.set_precision(g,.02)
        except Exception:return shapely.set_precision(shapely.make_valid(g).buffer(0),.02)
    def poly(g):
        if g.geom_type in('Polygon','MultiPolygon'):return g
        ps=[p for p in getattr(g,'geoms',[]) if p.geom_type in('Polygon','MultiPolygon')]
        return shapely.union_all(ps) if ps else shapely.Polygon()
    def diff(a,b):
        a=poly(a);b=poly(b)
        for f in(lambda:shapely.difference(a,b,grid_size=.02),lambda:shapely.difference(a.buffer(0),b.buffer(0),grid_size=.02),lambda:shapely.difference(a.buffer(.01).buffer(-.01),b.buffer(.01),grid_size=.05)):
            try:return poly(f())
            except Exception:pass
        return shapely.Polygon()
    def uni(a,b):
        for f in(lambda:shapely.union(a,b,grid_size=.02),lambda:shapely.union(a.buffer(0),b.buffer(0),grid_size=.02),lambda:shapely.union(a.buffer(.01),b.buffer(.01))):
            try:return poly(f())
            except Exception:pass
        return a
    wat=[G['wp'][k].intersection(cb) for k in G['WT'].query(cb,predicate='intersects')]
    used=shapely.union_all(wat) if wat else shapely.Polygon()
    if G['cut'] is not None and G['cut'].intersects(cb):used=uni(used,G['cut'].intersection(cb))
    used=S(used);out=[]
    def put(m,g):
        nonlocal used
        if g.is_empty:return
        try:g=poly(shapely.intersection(g,cb))
        except Exception:g=poly(shapely.intersection(shapely.make_valid(g).buffer(0),cb))
        g=diff(g,used)
        if g.is_empty:return
        ps=[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>.15]
        if ps:
            out.append((m,ps));used=uni(used,shapely.union_all(ps))
    # carriageways, corner radii by closing
    rd=[(p,lay[k][1],lay[k][2]) for p,k in it if lay[k][3]==1];Rall=shapely.Polygon()
    if rd:
        bym=C.OrderedDict()
        for p,m,g in rd:bym.setdefault((p,m),[]).append(g)
        U=shapely.union_all([g for _,_,g in rd]);Uc=U.buffer(3.2,quad_segs=3).buffer(-3.2,quad_segs=3);fil=Uc.difference(U)
        first=True
        mats=C.Counter()
        for (p,m),gs in bym.items():
            u=shapely.union_all(gs);mats[m]+=u.area
        fm=mats.most_common(1)[0][0]
        for (p,m),gs in bym.items():put(m,shapely.union_all(gs).simplify(.06))
        put(fm,fil.buffer(.05));Rall=diff(Uc.intersection(cb),shapely.union_all(wat) if wat else shapely.Polygon())
    # walkways: paved in town, gravel in green
    green=[lay[k][2] for p,k in it if lay[k][1] in(GRASS,WOODS,FIELD,PITCH,ROCK) and p>=60 and lay[k][2].area<2e6]
    GU=shapely.union_all([g.intersection(mb) for g in green]) if green else shapely.Polygon()
    grp=C.OrderedDict()
    for p,k in it:
        pr,m,g,f=lay[k]
        if f==1:continue
        if m==-1:
            a=g.intersection(GU) if not GU.is_empty else shapely.Polygon()
            if a.area>.55*g.area:m=GRAV
            else:m=TILE
        grp.setdefault((pr if pr>=60 else int(pr),m),[]).append(g)
    for (pr,m),gs in grp.items():
        u=shapely.union_all([g.intersection(mb) for g in gs])
        if pr==50:u=u.buffer(1.5,quad_segs=2).buffer(-1.5,quad_segs=2)
        put(m,u)
    rest=diff(cb,used)
    if not rest.is_empty:
        o=poly(rest.intersection(G['old']));put(COURT,o)
        r2=diff(rest,G['old'])
        nr=G['bt'].query(r2.buffer(0) if r2.area else r2,predicate='dwithin',distance=22) if not r2.is_empty else []
        if len(nr):
            z=shapely.union_all(G['bb'][nr]).buffer(22,quad_segs=1);put(GARD,r2.intersection(z));put(GRASS,diff(r2,z))
        else:put(GRASS,r2)
    # merge equal materials, light simplify via coverage
    ms=C.OrderedDict()
    for m,ps in out:ms.setdefault(m,[]).extend(ps)
    P=[];M=[]
    for m,ps in ms.items():
        u=shapely.union_all(ps)
        for q in getattr(u,'geoms',[u]):
            if q.geom_type=='Polygon' and q.area>.2:P.append(q);M.append(m)
    if P:
        try:
            s=shapely.coverage_simplify(np.array(P,dtype=object),.22,simplify_boundary=False);P=[a if (a is not None and a.geom_type=='Polygon' and a.is_valid and not a.is_empty) else b for a,b in zip(s,P)]
        except Exception:pass
    P2=[];M2=[]
    for p,m in zip(P,M):
        for q in simple(p,x0,y0):P2.append(q);M2.append(m)
    P=P2;M=M2
    # edge flags on carriageways: 1 kerb against paving, 2 edge against anything else, 0 none
    cutc=G['cut'].intersection(shapely.box(x0-1,y0-1,x0+CH+1,y0+CH+1)) if G['cut'] is not None else None
    if cutc is not None and cutc.is_empty:cutc=None
    T=STRtree(P);res=[]
    for p,m in zip(P,M):
        p=shapely.geometry.polygon.orient(p,1.);rs=[];fl=[]
        for r in [p.exterior]+list(p.interiors):
            c=np.array(r.coords)[:-1]
            if len(c)<3:continue
            f=np.zeros(len(c),np.uint8)
            if m in ROADM:
                n=np.roll(c,-1,0);d=n-c;L=np.maximum(1e-6,np.hypot(d[:,0],d[:,1]));q=(c+n)/2+np.column_stack([d[:,1],-d[:,0]])/L[:,None]*.13
                f[:]=2;pi=shapely.points(q);a,b=T.query(pi,predicate='within')
                for u,v in zip(a,b):f[u]=0 if M[v] in ROADM else 1 if M[v] in PAVED else 2
                if cutc is not None:f[(f==2)&shapely.contains_xy(cutc,q[:,0],q[:,1])]=0      # the street carries on as a ramp or tunnel floor
                f[(q[:,0]<x0+.02)|(q[:,0]>x0+CH-.02)|(q[:,1]<y0+.02)|(q[:,1]>y0+CH-.02)]=0
            rs.append(c-(x0,y0));fl.append(f)
        res.append((m,rs,fl))
    return ij,res
def init():
    G['lay']=prep_layers();G['T']=STRtree([l[2] for l in G['lay']]);G['wp']=culverts([o['p'] for o in W['water']],[o['kind'] for o in W['water']]);G['WT']=STRtree(G['wp'])
    c=shapely.union(tunnel_cut(),deck_cut(),grid_size=.02);G['cut']=c if not c.is_empty else None;G['old']=OLD;shapely.prepare(OLD)
    B=pickle.load(open(OUT+'bld2.pkl','rb'));G['bb']=np.array([a['g'] for a in B],dtype=object);G['bt']=STRtree(G['bb'])
if __name__=='__main__':
    main_terrain();init();print('layers',len(G['lay']),round(time.time()-t0,1),flush=True)
    ni=int((BOX[2]-BOX[0])/CH);nj=int((BOX[3]-BOX[1])/CH);J=[(i,j) for j in range(nj) for i in range(ni)]
    if len(sys.argv)>1:J=[tuple(map(int,a.split(','))) for a in sys.argv[1:]]
    with mp.get_context('fork').Pool(4) as pool:R=pool.map(tile,J,chunksize=12)
    nv=sum(len(r) for t in R for q in t[1] for r in q[1]);print('tiles',len(R),'polys',sum(len(t[1]) for t in R),'verts',nv,'kerbs',sum(int((f==1).sum()) for t in R for q in t[1] for f in q[2]),round(time.time()-t0,1))
    A=C.Counter()
    for t in R:
        for m,rs,_ in t[1]:A[m]+=shapely.Polygon(rs[0],rs[1:]).area
    print({k:round(v/1e4,1) for k,v in A.items()})
    if len(sys.argv)<2:pickle.dump(R,open(OUT+'ground.pkl','wb'))
