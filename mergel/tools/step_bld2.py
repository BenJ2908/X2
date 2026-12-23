# split buildings over street passages into a lower part with a gap and a floating upper part
from common import *; from cfg import *
import pickle,collections as C
B=pickle.load(open(OUT+'bld.pkl','rb'));out=[];n=0
NET=[e for e in fixnet(pickle.load(open(OUT+'net.pkl','rb')))['E'] if e['lev']==0 and e['cl'] in('primary','secondary','tertiary','residential','living_street','unclassified','service')]
NT=shapely.STRtree([e['l'] for e in NET]);wide=[]
def through(b):
    """wide streets under a big building"""
    if b['h']<7 or b.get('lm'):return None
    r=[]
    for k in NT.query(b['g'],predicate='intersects'):
        q=NET[k]['l'].intersection(b['g'])
        for l in getattr(q,'geoms',[q]):
            if l.geom_type=='LineString' and l.length>5 and l.length<62:r.append((l.buffer(min(max(NET[k]['w']/2+.9,2.2),5),cap_style='square'),NET[k]['name'],l.length,NET[k]['cl']))
    return r if len(r)<5 else None
def rings(g):return [np.array(shapely.geometry.polygon.orient(g,1.).exterior.coords)[:-1]]+[np.array(r.coords)[:-1] for r in shapely.geometry.polygon.orient(g,1.).interiors]
# a low building below a bridge must not come up through the road: cut it back beside the deck and its landings
FX=fixnet(pickle.load(open(OUT+'net.pkl','rb')));BR=[]
ends={}
for e in FX['E']:
    if e['lev']>0 and e['cl'] not in('rail','steps') and e.get('p3') is not None:
        for q in('a','b'):ends.setdefault(e[q],[]).append(float((e['p3'][0] if q=='a' else e['p3'][-1])[2]))
for e in FX['E']:
    if e['cl'] in('rail','steps'):continue
    if e['lev']>0 and e.get('p3') is not None:BR.append((e['l'],e['w'],np.asarray(e['p3'],float),e['name']))
    elif e['lev']==0 and e['l'].length<30 and e['a'] in ends and e['b'] in ends:    # a short piece of street between two decks
        c=np.asarray(e['l'].coords)[:,:2];BR.append((e['l'],e['w'],np.c_[c,np.linspace(max(ends[e['a']]),max(ends[e['b']]),len(c))],e['name']))
BRT=shapely.STRtree([b[0] for b in BR]);nb=[]
def under(b):
    r=[]
    if b.get('lm'):return None
    for k in BRT.query(b['g'],predicate='intersects'):
        l,w,p3,nm=BR[k];q=l.intersection(b['g'])
        if q.length<.4:continue
        z=[p3[np.argmin(np.hypot(p3[:,0]-x,p3[:,1]-y)),2] for x,y in shapely.get_coordinates(q)]
        if b['gl']+b['h']>min(z)-.1 and b['gl']<max(z)+1.2 and b['h']<9:r.append(l.buffer(w/2+1.0,cap_style='square'));nb.append((nm,round(b['h'],1),round(q.length)))
    return shapely.union_all(r) if r else None
B1=[]
for b in B:
    u=under(b)
    if u is None:B1.append(b);continue
    low=b['g'].difference(u).simplify(.05);edges=[];P0=[]
    for r,(t,ph) in zip(b['rings'],b['e']):
        r=np.asarray(r)
        for k in range(len(r)):edges.append(shapely.LineString([r[k],r[(k+1)%len(r)]]));P0.append((int(t[k]),float(ph[k])))
    T=shapely.STRtree(edges)
    for g in getattr(low,'geoms',[low]):
        if g.geom_type!='Polygon' or g.area<12:continue
        rs=rings(g);e=[]
        for r in rs:
            t=np.zeros(len(r),int);ph=np.zeros(len(r))
            for k in range(len(r)):
                m=shapely.Point((r[k]+r[(k+1)%len(r)])/2);i=T.query_nearest(m)[0]
                if edges[i].distance(m)<.12:t[k],ph[k]=P0[i]
                else:t[k]=1
            e.append((t,ph))
        c=dict(b);c.update(g=g,rings=rs,e=e,kind=0);c.pop('pass',None);B1.append(c)
print('cut back below bridges',nb);B=B1
for b in B:
    p=b.get('pass');b['base']=0.;tw=through(b)
    if (p is None or p.is_empty) and not tw:out.append(b);continue
    ok=[]
    for q in getattr(p,'geoms',[p]) if p is not None and not p.is_empty else []:
        c=np.array(q.minimum_rotated_rectangle.exterior.coords) if q.area>.5 else None
        if c is None:continue
        s=sorted([np.hypot(*(c[1]-c[0])),np.hypot(*(c[2]-c[1]))])
        if s[0]<=8.5 and s[1]<=24 and q.area<130 and s[0]>1.2:ok.append((q,s[0]))
    for a,nm,l,c in tw or []:
        if not any(q.intersection(a).area>.6*a.area for q,_ in ok):ok.append((a,6.));wide.append((nm,c,round(l),round(b['h'],1),[round(v) for v in (a.centroid.x-176750,316900-a.centroid.y)]))
    if not ok or b['g'].area<20:out.append(b);continue
    q=shapely.union_all([a for a,_ in ok]);w=max(s for _,s in ok);base=4.3 if w>4.5 else 3.3
    inter=q.intersection(b['g']).area
    if inter<3:out.append(b);continue
    if inter>.72*b['g'].area and b['h']<base+1.5:continue           # only a canopy over the street
    low=b['g'].difference(q.buffer(.02,join_style='mitre')).simplify(.05)
    edges=[];P0=[]
    for r,(t,ph) in zip(b['rings'],b['e']):
        r=np.asarray(r)
        for k in range(len(r)):edges.append(shapely.LineString([r[k],r[(k+1)%len(r)]]));P0.append((int(t[k]),float(ph[k])))
    T=shapely.STRtree(edges)
    up=b['h']>=base+1.5
    for g in getattr(low,'geoms',[low]):
        if g.geom_type!='Polygon' or g.area<1.5:continue
        rs=rings(g);e=[]
        for r in rs:
            t=np.zeros(len(r),int);ph=np.zeros(len(r))
            for k in range(len(r)):
                m=shapely.Point((r[k]+r[(k+1)%len(r)])/2);i=T.query_nearest(m)[0]
                if edges[i].distance(m)<.12:t[k],ph[k]=P0[i]
                else:t[k]=1
            e.append((t,ph))
        c=dict(b);c.update(g=g,rings=rs,e=e,kind=0 if up else b['kind']);
        if up:c.update(h=base,he=base,hr=base,kind=7,fl=1)       # 7 = no roof drawn (upper part sits on it)
        out.append(c)
    if up:c=dict(b);c['base']=base;out.append(c)
    n+=1
print('wide passages',len(wide),wide)
print('passage buildings',n,'parts',len(B),'->',len(out))
print(C.Counter(b.get('osm') for b in out).most_common(70))
pickle.dump(out,open(OUT+'bld2.pkl','wb'))
