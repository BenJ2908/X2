from common import *
# Pack the whole city into one JSON file, a line per list of numbers.
# A list is [type, count, delta, data]: data is base64 of deflated little-endian bytes; 16 and 32 bit numbers are
# split in byte planes (all low bytes first), and delta n means that each number is stored as the difference with the one n places back.
from cfg import *; import numpy as np,pickle,json,zlib,base64,time,os,shapely,hand
from scipy import ndimage as ndi
from PIL import Image,ImageDraw
t0=time.time();DST=HERE+'../data/'
L=lambda n:(fixnet if n=='net' else (lambda q:q))(pickle.load(open(OUT+n+'.pkl','rb')))
sec=[];hd={};off=0
def put(name,a,t,delta=0,planes=None):
    """t: u1 i1 u2 i2 i4 f4; delta: predict from the value `delta` places back; 16/32 bit values are split in byte planes"""
    global off
    a=np.asarray(a);n=a.size;a=a.ravel()
    if t[0]!='f':
        lo,hi={'u1':(0,255),'i1':(-128,127),'u2':(0,65535),'i2':(-32768,32767),'i4':(-2**31,2**31-1)}[t]
        a=np.round(a).astype(np.int64);assert n==0 or (a.min()>=lo and a.max()<=hi),(name,a.min(),a.max())
    if delta:
        b=a.copy();b[delta:]=a[delta:]-a[:-delta];a=b
    sz=int(t[1])
    if t[0]=='f':raw=np.asarray(a,'<f4').tobytes()
    else:
        m=a&((1<<(8*sz))-1);raw=b''.join(((m>>(8*k))&255).astype(np.uint8).tobytes() for k in range(sz))
    hd[name]=[off,n,t,delta];sec.append(raw);off+=len(raw)
gx=lambda x:np.asarray(x,float)-BOX[0]
gy=lambda y:np.asarray(y,float)-BOX[1]
# ---- terrain
T=np.load(OUT+'terrain2.npy');h=np.round((T-Y0)*100).astype(np.int64);d=h.copy();d[1:]-=h[:-1];d2=d.copy();d2[:,1:]-=d[:,:-1];put('terr',d2,'i2')
tw=np.load(RAW+'t_wide.npy');sk=ndi.uniform_filter(tw,15)[7::15,7::15];put('skirt',np.round((sk-Y0)*10),'i2',1);SKI=[173300-OX+30,313600-OY+30,60.,sk.shape[1],sk.shape[0]]
# ---- buildings
B=L('bld2');TS=250.;nx=int(np.ceil((BOX[2]-BOX[0])/TS));ny=int(np.ceil((BOX[3]-BOX[1])/TS))
LM=['','servaas','jan','olv','stadhuis','helpoort','fort']
OS={None:0,'house':1,'detached':1,'residential':1,'apartments':2,'dormitory':2,'retail':3,'kiosk':3,'commercial':4,'office':4,'hotel':4,'industrial':5,'garage':6,'garages':6,'shed':6,'service':6,'roof':6,'static_caravan':6,'church':7,'cathedral':7,'chapel':7,'monastery':8,'synagogue':7,'mosque':7,'university':9,'school':9,'library':9,'public':4,'civic':4,'train_station':10,'stadium':11,'bunker':12,'farm':1,'barn':5,'boathouse':5,'parking':5,'sports_centre':4}
def tid(b):c=b['g'].centroid;return int(np.clip((c.y-BOX[1])//TS,0,ny-1))*nx+int(np.clip((c.x-BOX[0])//TS,0,nx-1))
B=[b for b in B if b['h']>1.8 and b['g'].area>3];tt=np.array([tid(b) for b in B]);o=np.lexsort((np.array([zlib.crc32(b['pid'].encode())&0xffff for b in B]),tt));B=[B[i] for i in o];tt=tt[o]
put('b_tile',np.searchsorted(tt,np.arange(nx*ny+1)),'i4',1)
put('b_nr',[len(b['rings']) for b in B],'u1');put('b_rl',[len(r) for b in B for r in b['rings']],'u2')
C2=np.vstack([np.asarray(r) for b in B for r in b['rings']]);put('b_x',np.round(gx(C2[:,0])/.02),'i4',1);put('b_y',np.round(gy(C2[:,1])/.02),'i4',1)
A=lambda f:np.array([f(b) for b in B],float)
put('b_gl',A(lambda b:(b['gl']-Y0)*100),'i2',1);put('b_he',A(lambda b:b['he']*20),'u2');put('b_hr',A(lambda b:b['hr']*20),'u2');put('b_base',A(lambda b:b['base']*10),'u1')
put('b_k',A(lambda b:b['kind']),'u1');put('b_th',A(lambda b:round((b['th']%np.pi)/np.pi*65535)),'u2');put('b_w',A(lambda b:min(65535,b['W']*50)),'u2');put('b_yr',A(lambda b:max(1000,b['yr'] or 1900)),'u2')
put('b_u',A(lambda b:b['u']|(16 if b['dw'] else 0)),'u1');put('b_cat',A(lambda b:b.get('cat') or 0),'u1');put('b_os',A(lambda b:OS.get(b.get('osm'),0)),'u1');put('b_lm',A(lambda b:LM.index(b['lm']) if b['lm'] else 0),'u1');put('b_seed',A(lambda b:zlib.crc32(b['pid'].encode())&0xffff),'u2')
put('b_et',np.concatenate([np.asarray(t) for b in B for t,_ in b['e']]),'u1');put('b_eh',np.concatenate([np.clip(np.round(np.asarray(p)*4),0,255) for b in B for _,p in b['e']]),'u1')
print('buildings',len(B),off)
# ---- ground
G=L('ground_h');G.sort(key=lambda t:(t[0][1],t[0][0]));put('g_n',[len(p) for _,p in G],'u1');PO=[q for _,p in G for q in p]
put('g_m',[q[0] for q in PO],'u1');put('g_nr',[len(q[1]) for q in PO],'u1');put('g_rl',[len(r) for q in PO for r in q[1]],'u2')
C2=np.vstack([r for q in PO for r in q[1]]);put('g_x',np.clip(np.round(C2[:,0]/.04),0,2500),'i2',1);put('g_y',np.clip(np.round(C2[:,1]/.04),0,2500),'i2',1);put('g_f',np.concatenate([f for q in PO for f in q[2]]),'u1');print('ground',off)
# ---- water
W=L('water');cut=None;ps=[];jx,jy,jz=W['jeker'];jp=np.column_stack([jx,jy])
from scipy.spatial import cKDTree
JT=cKDTree(jp);import scipy.ndimage as ndi
T2=np.load(OUT+'terrain2.npy');LOW=ndi.minimum_filter(T2,3)
lowt=lambda r:ndi.map_coordinates(LOW,[(r[:,1]-BOX[1])/GRID,(r[:,0]-BOX[0])/GRID],order=1,mode='nearest')
KK={'river':0,'canal':1,'pond':2,'stream':3}
for w in W['water']:
    for g in getattr(w['p'],'geoms',[w['p']]):
        if g.geom_type!='Polygon' or g.area<4:continue
        g=shapely.geometry.polygon.orient(g.segmentize(12) if w['typ']=='jeker' else g,1.)
        rs=[np.array(r.coords)[:-1] for r in [g.exterior]+list(g.interiors)]
        zs=[(np.minimum(jz[JT.query(r)[1]],np.maximum(Y0+.02,lowt(r)-.95)) if w['typ']=='jeker' else np.full(len(r),w['lev'] if w['lev'] is not None else 0.)) for r in rs];ps.append((KK[w['kind']],rs,zs))
put('w_k',[p[0] for p in ps],'u1');put('w_nr',[len(p[1]) for p in ps],'u1');put('w_rl',[len(r) for p in ps for r in p[1]],'u2');C2=np.vstack([r for p in ps for r in p[1]])
put('w_x',np.round(gx(C2[:,0])/.05),'i4',1);put('w_y',np.round(gy(C2[:,1])/.05),'i4',1);put('w_z',np.round((np.concatenate([z for p in ps for z in p[2]])-Y0)*100),'i2',1);put('w_f',L('wedge'),'u1');print('water',len(ps),off)
# ---- network
N=L('net');E=N['E'];hand.shift(E,N['nodes']);CL=['motorway','trunk','primary','secondary','tertiary','residential','living_street','unclassified','service','pedestrian','footway','cycleway','path','steps','track','rail']
names=sorted({e['name'] for e in E if e['name']});ni={n:i+1 for i,n in enumerate(names)}
nid=sorted(N['nodes']);nk={n:i for i,n in enumerate(nid)};q=np.array([N['nodes'][n] for n in nid]);put('n_x',np.round(gx(q[:,0])*10),'i4',1);put('n_y',np.round(gy(q[:,1])*10),'i4',1)
put('e_c',[CL.index(e['cl']) for e in E],'u1');put('e_lev',[e['lev'] for e in E],'i1');put('e_w',[min(255,round(e['w']*10)) for e in E],'u1');put('e_one',[e['one'] or 0 for e in E],'i1');put('e_nm',[ni.get(e['name'],0) for e in E],'u2',1)
put('e_a',[nk[e['a']] for e in E],'i4',1);put('e_b',[nk[e['b']] for e in E],'i4',1);put('e_fl',[(1 if e['nomotor'] else 0)|(2 if e['cov'] else 0)|(4 if (e['sf'] or '')=='paving_stones' else 0) for e in E],'u1')
sp=lambda s:int(s) if isinstance(s,(int,float)) else 0
put('e_sp',[min(255,sp(e['spd'])) for e in E],'u1')
xy=[np.array(e['p3'])[:,:2] if e['lev']!=0 else np.array(e['l'].coords) for e in E];put('e_n',[len(c) for c in xy],'u2');C2=np.vstack(xy);put('e_x',np.round(gx(C2[:,0])*10),'i4',1);put('e_y',np.round(gy(C2[:,1])*10),'i4',1)
put('e_z',np.round((np.concatenate([np.array(e['p3'])[:,2] for e in E if e['lev']!=0])-Y0)*100),'i2',1);print('net',off)
DK=L('decks');put('d_l',[d['lev'] for d in DK],'i1');put('d_nr',[len(d['rs']) for d in DK],'u1');put('d_rl',[len(r) for d in DK for r in d['rs']],'u2');C2=np.vstack([r for d in DK for r in d['rs']]);put('d_x',np.round(gx(C2[:,0])/.05),'i4',1);put('d_y',np.round(gy(C2[:,1])/.05),'i4',1);put('d_f',np.concatenate([f for d in DK for f in d['fl']]),'u1');put('d_ne',[len(d['es']) for d in DK],'u2');put('d_e',[i for d in DK for i in d['es']],'i4')
# ---- props
P=L('props')
def pts(n,a,s=10):
    a=np.asarray(a,float).reshape(-1,2);put(n+'_x',np.round(gx(a[:,0])*s),'i4',1);put(n+'_y',np.round(gy(a[:,1])*s),'i4',1)
ang=lambda h:np.round((np.asarray(h,float)%(2*np.pi))/(2*np.pi)*256).astype(int)%256
def srt(a,more=[]):
    """by place, so that they pack well; what hand.py adds comes last, so the others keep their numbers"""
    a=np.asarray(a,float);a=a[np.lexsort((a[:,0]//10,a[:,1]//100,a[:,0]//100))];return np.vstack([a,np.array(more,float)]) if len(more) else a
t=srt(P['trees'],hand.trees);pts('t',t[:,:2]);put('t_k',t[:,2],'u1');put('t_s',np.clip(t[:,3]*100,0,255),'u1')
l=srt(P['lamps'],hand.lamps);pts('l',l[:,:2]);put('l_a',ang(l[:,2]),'u1');put('l_k',l[:,3],'u1')
c=srt(P['cars'],hand.cars);pts('c',c[:,:2]);put('c_a',ang(c[:,2]),'u1')
f=np.asarray(P['furn'],float);f=np.vstack([f[np.lexsort((f[:,1]//50,f[:,2]//50,f[:,0]))],np.array(hand.furn,float)]);pts('f',f[:,1:3]);put('f_a',ang(f[:,3]),'u1');put('f_k',f[:,0],'u1');put('f_v',np.clip(f[:,4],0,255),'u1')
w=P['walls']+hand.walls;put('wl_k',[a[0] for a in w],'u1');put('wl_h',[min(255,a[1]*10) for a in w],'u1');put('wl_r',[min(255,a[3]*10) for a in w],'u1');put('wl_n',[len(a[2]) for a in w],'u2');pts('wl',np.vstack([np.array(a[2]) for a in w]))
z=np.array(P['zebra'],float);pts('z',z[:,:2]);put('z_a',ang(z[:,2]),'u1');put('z_w',np.clip(z[:,3]*10,0,255),'u1');put('z_k',z[:,4]+2*(z[:,5]!=0),'u1')
s=np.array(P['sig'],float);put('s_e',s[:,0],'i4');put('s_s',s[:,1]*10,'i4');put('s_d',s[:,2],'i1');put('s_c',s[:,3],'u1');put('s_g',s[:,5],'u1')
g=np.array(P['give'],float);put('y_e',g[:,0],'i4');put('y_s',g[:,1]*10,'i4');put('y_d',g[:,2],'i1')
# ---- neighbourhoods on a 50 m grid
import pyarrow.parquet as pq
bu=pq.read_table(RAW+'buurt.parquet');bn=bu.column('buurt').to_pylist();bg=shapely.from_wkb(np.array(bu.column('geom').to_pylist(),dtype=object));X,Y=np.meshgrid(np.arange(BOX[0]+25,BOX[2],50),np.arange(BOX[1]+25,BOX[3],50));z=np.zeros(X.shape,int)
for i,q in enumerate(bg):z[shapely.contains_xy(q,X,Y)]=i+1
put('zone',z,'u1');print('props',off)
hdr=dict(about='Maastricht for the game Mergel: buildings, ground, water, streets, bridges, trees and street furniture. Lengths in metres from (176750, 316900) in the Dutch grid.',
 sources='Overture Maps 2026-12-16 with OpenStreetMap data (c) OpenStreetMap contributors, ODbL 1.0; 3DBAG by TU Delft 3D geoinformation and 3DGI, CC BY 4.0; Mapterhorn terrain from AHN; neighbourhoods by CBS and Kadaster, CC BY 4.0; some places added by hand after aerial photographs by Beeldmateriaal Nederland, CC BY 4.0.',licence='Open Database License 1.0',
 lists='name: [type, count, delta, data]. Base64 of deflated little-endian bytes; numbers of 2 and 4 bytes in byte planes; delta n: difference with the number n places back.',
 v=2,box=[BOX[0]-OX,BOX[1]-OY,BOX[2]-OX,BOX[3]-OY],play=[PLAY[0]-OX,PLAY[1]-OY,PLAY[2]-OX,PLAY[3]-OY],grid=[GRID,NX,NY],skirt=SKI,btile=[TS,nx,ny],gtile=[100,int((BOX[2]-BOX[0])/100),int((BOX[3]-BOX[1])/100)],zdim=[50,z.shape[1],z.shape[0]],names=names,znames=bn)
J=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':'));raw=0
with open(DST+'city.json','w',encoding='utf-8') as fo:
    fo.write('{\n'+''.join(J(k)+':'+J(v)+',\n' for k,v in hdr.items())+'"sec":{\n')
    fo.write(',\n'.join(J(k)+':'+J([t,n,d,base64.b64encode(zlib.compress(b,9)).decode()]) for (k,(o_,n,t,d)),b in zip(hd.items(),sec))+'\n}}\n')
print('raw %.2f MB json %.2f MB'%(sum(map(len,sec))/1e6,os.path.getsize(DST+'city.json')/1e6),round(time.time()-t0,1))
for k,(o_,n,t,_) in sorted(hd.items(),key=lambda q:-len(zlib.compress(sec[list(hd).index(q[0])],6)))[:14]:print('  ',k,n,len(zlib.compress(sec[list(hd).index(k)],6))//1024,'KB')
