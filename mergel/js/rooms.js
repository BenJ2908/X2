// Rooms you can walk into: floors, walls with real openings, light worked out for every corner, glass, furniture and signs.
// A House has its own frame: u along the building, v to the left of it, y above the Maas like everywhere else.
import {T,G,U,mat,still,cast,show} from './gfx.js';
import {MB,YB,triangulate,depthMat} from './mesh.js';
import {S,SCALE} from './tex.js';
import {Inst} from './kit.js';
import {blocks} from './landmarks.js';
import {HALLS,floorAt} from './ground.js';
import {W,cl,emit} from './bus.js';
export const houses=[];
/** outside meshes that keep the sun out only while nobody is in the rooms behind them */
export const shades=[];
const VS=`in vec4 aP,aN;in vec4 aA;in vec4 aB,aC;out vec3 vP,vN;out vec2 vL;flat out int vA;flat out vec3 vB;flat out vec2 vG;flat out float vS;
const float SC[${SCALE.length}]=float[${SCALE.length}](${SCALE.map(x=>x.toFixed(2)).join(',')});
void main(){vec4 w=modelMatrix*vec4(aP.x*.02-300.,aP.y*.01-${YB}.,aP.z*.02-300.,1.);vP=w.xyz;vN=aN.xyz/127.;vL=aC.xy/128.;vG=vec2(aC.z/255.,aC.w/16.);vA=int(aA.x+.5);vS=SC[vA];vB=aB.rgb;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`in vec3 vP,vN;in vec2 vL;flat in int vA;flat in vec3 vB;flat in vec2 vG;flat in float vS;uniform sampler2DArray uSurf;uniform vec4 uFr;
void main(){peek(vP);if(vG.y>0.){o=fin(lin(vB)*vG.y*uLampC,vP);return;}
 vec3 n=normalize(vN);vec3 V=cameraPosition-vP;float dist=length(V);V/=dist;vec2 q=vP.xz-uFr.xy,l=vec2(q.x*uFr.z-q.y*uFr.w,-(q.x*uFr.w+q.y*uFr.z)),k=vec2(n.x*uFr.z-n.z*uFr.w,-(n.x*uFr.w+n.z*uFr.z));
 vec2 m=abs(n.y)>.75?l:vec2(dot(l,normalize(vec2(-k.y,k.x)+1e-5)),vP.y);vec4 sf=texture(uSurf,vec3(m/vS,float(vA)));vec3 c=sf.rgb;float ah=sf.a;
 if(vA>=${S.brick}&&vA!=${S.soil})c=mix(c,c*2.*vB,vA<=${S.brick2}?smoothstep(.2,.42,ah):1.);else c*=.55+vB*.9;c*=.95+.10*texture(uNoise,m*.061).r;
 if(dist<14.){float hx=dFdx(ah),hy=dFdy(ah);vec3 px=dFdx(vP),py=dFdy(vP);vec3 r1=cross(py,n),r2=cross(n,px);float det=dot(px,r1);vec3 g=sign(det)*(hx*r1+hy*r2);n=normalize(abs(det)*n-g*.012*(1.-dist/14.));}
 float nl=dot(n,uSun);vec3 L=uLampC*vL.x+uDayC*vL.y;vec3 col=lin(c)*(L+(nl>0.?uSunC*nl*shadow(vP,n):vec3(0.)));
 if(vG.x>0.){vec3 R=reflect(-V,n);float f=.03+.75*pow(1.-max(dot(n,V),0.),4.);col=mix(col,L*(.20+.42*smoothstep(-.1,.7,R.y)),f*vG.x);}
 o=fin(col,vP);}`;
const GF=`in vec3 vP,vN;in vec2 vL;flat in int vA;flat in vec3 vB;flat in vec2 vG;flat in float vS;uniform sampler2DArray uSurf;uniform vec4 uFr;uniform float uIns;
void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vP);if(dot(n,V)<0.)n=-n;vec3 R=reflect(-V,n);float f=.05+.95*pow(1.-max(dot(n,V),0.),5.);vec3 e=R.y>0.?skyCol(R)*mix(.4,1.,smoothstep(0.,.4,R.y)):uGndA*1.4;e=mix(e*.85,uLampC*.16,uIns);
 float a=clamp(f+vG.x,0.,.95);vec3 b=lin(vB)*(uSkyA*.7+uLampC*.12);o=vec4(tone((e*f+b*vG.x)/max(a,.001))*a,a);}`;
/** the building mesh of a room: the four spare bytes of a corner hold lamp light, daylight, gloss and glow */
class RB extends MB{
  constructor(ox,oz,cap){super(ox,oz,cap);this.gl=0;this.em=0;}
  v(x,y,z,nx,ny,nz,u=0){const i=super.v(x,y,z,nx,ny,nz,u),p=i*4,K=this.K;K[p]=this.k0??90;K[p+1]=this.k1??30;K[p+2]=this.gl;K[p+3]=this.em;return i;}
  use(a){this.mat(a[0],a[1],a[2],a[3]);this.gl=Math.min(255,(a[4]||0)*255);this.em=Math.min(255,(a[5]||0)*16);return this;}
}
const clip=(P,ax,at,sg)=>{const o=[];for(let i=0,n=P.length;i<n;i++){const A=P[i],B=P[(i+1)%n],da=(A[ax]-at)*sg,db=(B[ax]-at)*sg;if(da>=0)o.push(A);if(da>0&&db<0||da<0&&db>0){const t=da/(da-db);o.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]);}}return o;};
/** break marks from a to b: the given ones, a fine step at both ends, and no gap wider than c */
function breaks(list,c,fine=.3){const l=[...new Set(list.map(x=>Math.round(x*1e3)/1e3))].sort((a,b)=>a-b),o=[l[0]];const a0=l[0],b0=l[l.length-1],L=b0-a0;if(fine&&L>fine*3){for(const x of[a0+fine,b0-fine])if(!l.some(q=>Math.abs(q-x)<.12))l.push(x);l.sort((a,b)=>a-b);}
  for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i];if(b-a<.004)continue;const n=Math.max(1,Math.ceil((b-a)/c-.05));for(let k=1;k<=n;k++)o.push(a+(b-a)*k/n);}return o;}
const inside=(p,u,v)=>{let c=false;for(let i=0,n=p.length,j=n-1;i<n;j=i++){const a=p[i],b=p[j];if((a[1]>v)!==(b[1]>v)&&u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
/** the outline moved out by e */
const grow=(p,e)=>p.map((b,i)=>{const a=p[(i+p.length-1)%p.length],c=p[(i+1)%p.length],k=(q,w)=>{const L=Math.hypot(w[0]-q[0],w[1]-q[1])||1;return[(w[1]-q[1])/L,-(w[0]-q[0])/L];},m=k(a,b),n=k(b,c),d=Math.max(.35,1+m[0]*n[0]+m[1]*n[1]);return[b[0]+(m[0]+n[0])/d*e,b[1]+(m[1]+n[1])/d*e];});
export const rect=(u0,u1,v0,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
const WHITE=[S.plain,.90,.89,.86],STEEL=[S.metal,.16,.18,.20],PANEL=[S.plain,1,.98,.93,0,3.2];
export class House{
  constructor(id,name,ox,oz,deg){Object.assign(this,{id,name,ox,oz,a:deg*Math.PI/180,rooms:[],ops:[],parts:[],slides:[],spots:[],nav:[],signs:[],doors:[],live:false});this.c=Math.cos(this.a);this.s=Math.sin(this.a);
    this.hall={x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,fl:[],cut:[]};this.mat=mat(VS,FS,{uFr:{value:new T.Vector4(ox,oz,this.c,this.s)}});this.gmat=mat(VS,GF,{uFr:{value:new T.Vector4(ox,oz,this.c,this.s)},uIns:{value:0}},{blend:'pre',side:T.DoubleSide,noShadow:1});houses.push(this);}
  P(u,v,y){return[this.ox+u*this.c-v*this.s,y,this.oz-(u*this.s+v*this.c)];}
  L(x,z){const dx=x-this.ox,dz=z-this.oz;return[dx*this.c-dz*this.s,-(dx*this.s+dz*this.c)];}
  /** a piece of the house that is drawn or left out as a whole; R = from how far it is visible */
  part(name,R=40){const p={name,R,m:new RB(this.ox,this.oz,8192),g:new RB(this.ox,this.oz,256),furn:new Map(),rg:[],b:[1e9,1e9,1e9,-1e9,-1e9,-1e9],vis:false,cur:null};this.parts.push(p);this.p=p;return p;}
  in(r){const p=this.p,m=p.m;if(p.cur)p.cur.i1=m.n;p.cur={r,i0:m.n,i1:1e9};p.rg.push(p.cur);this.r=r;return r;}
  // ---- shapes, points as [u,v,y]
  quad(a,b,c,d,mt,cell=1.1){const m=this.p.m;m.use(mt);const lu=Math.max(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),Math.hypot(c[0]-d[0],c[1]-d[1],c[2]-d[2])),lv=Math.max(Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]),Math.hypot(c[0]-b[0],c[1]-b[1],c[2]-b[2]));this.patch((s,t)=>[0,1,2].map(k=>(a[k]*(1-s)+b[k]*s)*(1-t)+(d[k]*(1-s)+c[k]*s)*t),Math.max(1,Math.ceil(lu/cell-.1)),Math.max(1,Math.ceil(lv/cell-.1)),null,true);}
  /** surface from a function (s,t 0..1) -> [u,v,y]; seen from the side where s goes right and t goes up */
  patch(f,nu,nv,mt,flat){const m=this.p.m;if(mt)m.use(mt);const g=[],e=1e-3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const s=i/nu,t=j/nv,p=f(s,t),P=this.P(p[0],p[1],p[2]);let A=f(Math.max(0,s-e),t),B=f(Math.min(1,s+e),t),C=f(s,Math.max(0,t-e)),E=f(s,Math.min(1,t+e));const X=this.P(...B).map((q,k)=>q-this.P(...A)[k]),Y=this.P(...E).map((q,k)=>q-this.P(...C)[k]);let n=[X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0]];const l=Math.hypot(...n)||1;g.push(m.v(P[0],P[1],P[2],n[0]/l,n[1]/l,n[2]/l));}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const o=j*(nu+1)+i,a=g[o],b=g[o+1],c=g[o+nu+2],d=g[o+nu+1];m.tri(a,b,c);m.tri(a,c,d);}}
  box(u0,u1,v0,v1,y0,y1,mt,o={}){const c=o.cell||1.2,q=(a,b,d,e,k)=>this.quad(a,b,d,e,k||mt,c),T0=o.top||mt;q([u0,v0,y0],[u1,v0,y0],[u1,v0,y1],[u0,v0,y1]);q([u1,v0,y0],[u1,v1,y0],[u1,v1,y1],[u1,v0,y1]);q([u1,v1,y0],[u0,v1,y0],[u0,v1,y1],[u1,v1,y1]);q([u0,v1,y0],[u0,v0,y0],[u0,v0,y1],[u0,v1,y1]);if(o.cap!==0)q([u0,v0,y1],[u1,v0,y1],[u1,v1,y1],[u0,v1,y1],T0);if(o.bot)q([u0,v1,y0],[u1,v1,y0],[u1,v0,y0],[u0,v0,y0]);if(o.solid)this.solid([[u0,v0],[u1,v0],[u1,v1],[u0,v1],[u0,v0]],y0,Math.max(y1,y0+.5));}
  /** a bar between two points in the wall plane: a = along, half sizes */
  bar(p,q,w,d,mt,m=this.p.m){const L=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])||1,D=[(q[0]-p[0])/L,(q[1]-p[1])/L,(q[2]-p[2])/L],h=Math.hypot(D[0],D[1]);const N=h>.3?[-D[1]/h,D[0]/h,0]:(this.bn||[0,1,0]),X=[D[1]*N[2]-D[2]*N[1],D[2]*N[0]-D[0]*N[2],D[0]*N[1]-D[1]*N[0]];const at=(e,i,j)=>this.P(e[0]+X[0]*w*i+N[0]*d*j,e[1]+X[1]*w*i+N[1]*d*j,e[2]+X[2]*w*i+N[2]*d*j);m.use(mt);for(const[i,j,k,l]of[[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1],[-1,-1,1,-1]])m.quad(at(p,i,j),at(p,k,l),at(q,k,l),at(q,i,j));m.quad(at(q,1,-1),at(q,1,1),at(q,-1,1),at(q,-1,-1));m.quad(at(p,-1,-1),at(p,-1,1),at(p,1,1),at(p,1,-1));}
  cyl(u,v,r,y0,y1,mt,n=14,cap=true){const q=[];for(let i=0;i<n;i++){const a=i/n*6.28319;q.push([u+Math.cos(a)*r,v+Math.sin(a)*r]);}for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n];this.quad([a[0],a[1],y0],[b[0],b[1],y0],[b[0],b[1],y1],[a[0],a[1],y1],mt,1.4);}if(cap)this.flat(q,y1,true,mt);}
  solid(p,y0,y1){for(let i=1;i<p.length;i++){const a=this.P(...p[i-1],0),b=this.P(...p[i],0);blocks.push([a[0],a[2],b[0],b[2],y0,y1]);}}
  /** floor to stand on. sl: a slope {a,b,h0,h1} or {fn(u,v) -> height or null, h0, h1} */
  walk(poly,h,m,room,sl){const p=poly.map(q=>{const w=this.P(q[0],q[1],0);return[w[0],w[2]];}),f={x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,p,h,m,room};for(const q of p){f.x0=Math.min(f.x0,q[0]);f.x1=Math.max(f.x1,q[0]);f.z0=Math.min(f.z0,q[1]);f.z1=Math.max(f.z1,q[1]);}if(sl&&sl.fn){f.fn=(x,z)=>{const[u,v]=this.L(x,z);return sl.fn(u,v);};}else if(sl){const a=this.P(...sl.a,0),b=this.P(...sl.b,0);Object.assign(f,{ax:a[0],az:a[2],bx:b[0],bz:b[2],h0:sl.h0,h1:sl.h1});}const H=this.hall;H.fl.push(f);H.x0=Math.min(H.x0,f.x0-.5);H.x1=Math.max(H.x1,f.x1+.5);H.z0=Math.min(H.z0,f.z0-.5);H.z1=Math.max(H.z1,f.z1+.5);
    const b=this.p.b,y0=sl?Math.min(sl.h0,sl.h1):h;b[0]=Math.min(b[0],f.x0);b[1]=Math.min(b[1],y0);b[2]=Math.min(b[2],f.z0);b[3]=Math.max(b[3],f.x1);b[4]=Math.max(b[4],sl?Math.max(sl.h0,sl.h1):h);b[5]=Math.max(b[5],f.z1);return f;}
  /** no ground here: everything above and below belongs to the rooms (convex outline) */
  dig(poly){this.hall.cut.push(poly.map(q=>{const w=this.P(q[0],q[1],0);return[w[0],w[2]];}));}
  flat(poly,y,up,mt,holes=[],cell=1.05){const m=this.p.m;m.use(mt);const V=p=>new T.Vector2(p[0],p[1]),c=poly.map(V),h=holes.map(r=>r.map(V)),all=c.concat(...h),key=new Map();const vert=p=>{const k=Math.round(p[0]*50)*100003+Math.round(p[1]*50);let i=key.get(k);if(i===undefined){const w=this.P(p[0],p[1],y);i=m.v(w[0],w[1],w[2],0,up?1:-1,0);key.set(k,i);}return i;};
    for(const t of triangulate(c,h)){let A=all[t[0]],B=all[t[1]],D=all[t[2]];if((B.x-A.x)*(D.y-A.y)-(D.x-A.x)*(B.y-A.y)<0)[B,D]=[D,B];const P0=[[A.x,A.y],[B.x,B.y],[D.x,D.y]],us=P0.map(p=>p[0]),vs=P0.map(p=>p[1]);
      for(let i=Math.floor(Math.min(...us)/cell+1e-6);i<Math.max(...us)/cell-1e-6;i++){let Q=clip(clip(P0,0,i*cell,1),0,(i+1)*cell,-1);if(Q.length<3)continue;for(let j=Math.floor(Math.min(...vs)/cell+1e-6);j<Math.max(...vs)/cell-1e-6;j++){const R=clip(clip(Q,1,j*cell,1),1,(j+1)*cell,-1);if(R.length<3)continue;const f=vert(R[0]);let l=vert(R[1]);for(let k=2;k<R.length;k++){const q=vert(R[k]);if(q!==l&&q!==f&&l!==f)up?m.tri(f,l,q):m.tri(f,q,l);l=q;}}}}}
  /** a hole in the walls along the line a-b. kind: win, door, glass (a pane down to the floor), arch (nothing in it) */
  open(a,b,y0,y1,kind='arch',o={}){const q={a,b,y0,y1,kind,o,off:[],L:Math.hypot(b[0]-a[0],b[1]-a[1])};q.d=[(b[0]-a[0])/q.L,(b[1]-a[1])/q.L];q.n=[-q.d[1],q.d[0]];this.ops.push(q);return q;}
  /** poly: the inner corners, counter-clockwise. o: f,w,c materials (floor, wall, ceiling), wm {edge:material}, skip [edges without a wall], dado [height,material], hole [stairwells], chole [holes in the ceiling only] */
  room(name,poly,y,h,o={}){const r=this.in({name,house:this,part:this.p,poly,y,h,o,lamps:[],wins:[],lum:o.lum??1,amb:o.amb??.42});this.rooms.push(r);const e=.03,cu=poly.reduce((s,p)=>s+p[0],0)/poly.length,cv=poly.reduce((s,p)=>s+p[1],0)/poly.length;r.cu=cu;r.cv=cv;
    if(o.f){this.flat(grow(o.fp||poly,e),y,true,o.f,o.hole);if(!o.nowalk)this.walk(o.fp||poly,y,o.f[0],r);}
    if(o.c)this.flat(grow(o.cp||poly,e),y+h,false,o.c,o.chole||[]);
    for(let k=0;k<poly.length;k++)if(!o.skip||!o.skip.includes(k))this.wall(r,k);
    if(o.lamps)this.lamps(r,o.lamps);return r;}
  wall(r,k){const m=this.p.m,n=r.poly.length,a=r.poly[k],b=r.poly[(k+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.02)return;const d=[(b[0]-a[0])/L,(b[1]-a[1])/L],nn=[-d[1],d[0]],y=r.y,Y=r.y+r.h,A=[];
    for(const o of this.ops){if(o.y1<=y+.02||o.y0>=Y-.02||Math.abs(o.d[0]*d[0]+o.d[1]*d[1])<.985)continue;const mu=(o.a[0]+o.b[0])/2-a[0],mv=(o.a[1]+o.b[1])/2-a[1];if(Math.abs(mu*nn[0]+mv*nn[1])>(o.o.tol??.42))continue;let s0=(o.a[0]-a[0])*d[0]+(o.a[1]-a[1])*d[1],s1=(o.b[0]-a[0])*d[0]+(o.b[1]-a[1])*d[1];if(s0>s1)[s0,s1]=[s1,s0];if(s1<.05||s0>L-.05)continue;s0=Math.max(0,s0);s1=Math.min(L,s1);
      A.push({o,s0,s1,y0:Math.max(o.y0,y),y1:Math.min(o.y1,Y)});const mid=(s0+s1)/2;o.off.push((a[0]+d[0]*mid-o.a[0])*o.n[0]+(a[1]+d[1]*mid-o.a[1])*o.n[1]);(o.rs||(o.rs=[])).push(r);if(o.kind==='win'||o.kind==='glass')r.wins.push(o);}
    const da=r.o.dado,base=r.o.wm&&r.o.wm[k]||r.o.w;if(!base)return;const us=breaks([0,L,...A.flatMap(q=>[q.s0,q.s1])],1.1),ys=breaks([y,Y,...(da?[y+da[0]]:[]),...A.flatMap(q=>[q.y0,q.y1])],1.1);
    const grid=mt=>{m.use(mt);const key=new Map();return(i,j)=>{const q=i*999+j;let v=key.get(q);if(v===undefined){const p=this.P(a[0]+d[0]*us[i],a[1]+d[1]*us[i],ys[j]+(j?0:-.02)),w=this.P(a[0]+d[0]*us[i]+nn[0],a[1]+d[1]*us[i]+nn[1],ys[j]);v=m.v(p[0],p[1],p[2],w[0]-p[0],0,w[2]-p[2]);key.set(q,v);}return v;};};
    for(const low of da?[1,0]:[0]){const g=grid(low?da[1]:base);for(let j=0;j<ys.length-1;j++){const ym=(ys[j]+ys[j+1])/2;if(da&&(ym<y+da[0])!==!!low)continue;for(let i=0;i<us.length-1;i++){const um=(us[i]+us[i+1])/2;if(A.some(q=>um>q.s0&&um<q.s1&&ym>q.y0&&ym<q.y1))continue;const p=g(i+1,j),q=g(i,j),e=g(i,j+1),f=g(i+1,j+1);m.tri(p,q,e);m.tri(p,e,f);}}}
    // what stops you: the wall around the openings, and the panes
    const cs=[...new Set([0,L,...A.flatMap(q=>[q.s0,q.s1])])].sort((p,q)=>p-q);for(let i=0;i<cs.length-1;i++){if(cs[i+1]-cs[i]<.02)continue;const um=(cs[i]+cs[i+1])/2,h=A.filter(q=>um>q.s0&&um<q.s1).sort((p,q)=>p.y0-q.y0);const put=(p,q)=>{if(q-p>.03)this.solid([[a[0]+d[0]*cs[i],a[1]+d[1]*cs[i]],[a[0]+d[0]*cs[i+1],a[1]+d[1]*cs[i+1]]],p,q);};let t=y;for(const q of h){put(t,q.y0);if(q.o.kind==='win'||q.o.kind==='glass')put(q.y0,q.y1);t=q.y1;}put(t,Y);}}
  /** the inside of an opening: jambs, head, sill, and what stands in it */
  dress(q){if(!q.rs)return;const o=q.o,r=q.rs[0],m=r.part.m;this.p=r.part;this.in(r);let d0=Math.min(...q.off),d1=Math.max(...q.off);if(o.out!==undefined){d0=Math.min(d0,o.out);d1=Math.max(d1,o.out);}else if(d1-d0<.02&&!o.thin){d0-=.06;d1+=.06;}
    const at=(s,t,y)=>[q.a[0]+q.d[0]*s+q.n[0]*t,q.a[1]+q.d[1]*s+q.n[1]*t,y],L=q.L,mt=o.rm||r.o.trim||WHITE,y0=q.y0,y1=q.y1;
    if(d1-d0>.03){this.quad(at(0,d0,y0),at(0,d1,y0),at(0,d1,y1),at(0,d0,y1),mt);this.quad(at(L,d1,y0),at(L,d0,y0),at(L,d0,y1),at(L,d1,y1),mt);this.quad(at(0,d1,y1),at(L,d1,y1),at(L,d0,y1),at(0,d0,y1),mt);this.quad(at(0,d0,y0),at(L,d0,y0),at(L,d1,y0),at(0,d1,y0),q.kind==='win'?o.sill||mt:o.f||r.o.f||r.o.ff||mt);}
    if(q.kind!=='win'&&q.kind!=='glass'){const f=this.walk([at(0,d0-.08,0),at(L,d0-.08,0),at(L,d1+.08,0),at(0,d1+.08,0)].map(p=>[p[0],p[1]]),y0,(o.f||r.o.f||r.o.ff||mt)[0],r);q.fl=f;const w=[];for(const x of q.rs)if(!w.includes(x))w.push(x);q.link=w;}
    const fr=o.fr||(q.kind==='door'?[S.plain,.86,.85,.82]:STEEL),t=o.at??(q.kind==='win'?(o.out!==undefined?o.out*.72+(o.out<0?d1:d0)*.28:(d0+d1)/2):(d0+d1)/2),bn=this.bn;this.bn=[q.n[0],q.n[1],0];
    const bar=(s0,h0,s1,h1,w,d=.035)=>this.bar(at(s0,t,h0),at(s1,t,h1),w,d,fr);
    const pane=(s0,s1,h0,h1,a=0,c=[.25,.40,.38])=>{const g=r.part.g;g.use([S.plain,...c,a]);const P=[at(s0,t,h0),at(s1,t,h0),at(s1,t,h1),at(s0,t,h1)].map(p=>this.P(...p));g.quad(...P);};
    if(q.kind==='win'||q.kind==='glass'){const w=o.w||.045,nx=o.nx||1,ny=o.ny||1;bar(0,y0+w,L,y0+w,w);bar(0,y1-w,L,y1-w,w);bar(w,y0,w,y1,w);bar(L-w,y0,L-w,y1,w);for(let i=1;i<nx;i++)bar(L*i/nx,y0,L*i/nx,y1,o.mw||.02,.025);for(let j=1;j<ny;j++){const h=o.yy?o.yy[j-1]:y0+(y1-y0)*j/ny;bar(0,h,L,h,o.mw||.02,.025);}
      if(o.stain)o.stain(this,q,at,t);else pane(0,L,y0,y1,o.tint||0);}
    if(o.arch){const k=Math.sign((q.off.reduce((x,y)=>x+y,0)/q.off.length)-t)||1,R=L/2,n=10,f=s=>y1-R+Math.sqrt(Math.max(0,R*R-(s-R)*(s-R))),T1=t+k*.05;for(let i=0;i<n;i++){const s0=L*(1-Math.cos(Math.PI*i/n))/2,s1=L*(1-Math.cos(Math.PI*(i+1)/n))/2,A=at(s0,T1,f(s0)),B=at(s1,T1,f(s1)),C=at(s1,T1,y1),E=at(s0,T1,y1);this.quad(A,B,C,E,mt,9);this.quad(B,A,E,C,mt,9);}}
    if(q.kind==='door'){for(const[dd,sg]of[[d0,-1],[d1,1]])if(o.out===undefined||Math.abs(dd-o.out)>.02){const c=.07,e=dd+sg*.02;for(const[s0,h0,s1,h1]of[[-c/2,y0,-c/2,y1+c],[L+c/2,y0,L+c/2,y1+c],[0,y1+c/2,L,y1+c/2]])this.bar(at(s0,e,h0),at(s1,e,h1),c/2+.01,.02,fr);}
      if(o.leaf){const sg=o.leaf>0?1:-1,b=sg>0?0:L,dd=(o.side??1)>0?d1:d0,g=(o.side??1)>0?1:-1,c=o.col||[S.plain,.30,.40,.52],an=(o.ang??96)*Math.PI/180,ux=q.d[0]*sg,uv=q.d[1]*sg,X=[ux*Math.cos(an)+q.n[0]*g*Math.sin(an),uv*Math.cos(an)+q.n[1]*g*Math.sin(an)],w=L-.04,p=at(b+sg*.02,dd+g*.03,0),N=[-X[1]*.022,X[0]*.022],K=(s,k,y)=>[p[0]+X[0]*s+N[0]*k,p[1]+X[1]*s+N[1]*k,y],top=y1-.02,f=(k,mm,s0,s1,h0,h1)=>k>0?this.quad(K(s1,k,h0),K(s0,k,h0),K(s0,k,h1),K(s1,k,h1),mm,9):this.quad(K(s0,k,h0),K(s1,k,h0),K(s1,k,h1),K(s0,k,h1),mm,9);
        for(const k of[1,-1]){f(k,c,0,w,y0+.01,top);f(k*1.6,[S.metal,.62,.63,.64,.5],w-.13,w-.04,y0+1.02,y0+1.06);if(o.pane)f(k*1.2,[S.plain,.55,.62,.62,.8],.18,w-.18,y0+1.1,y1-.25);}this.quad(K(w,-1,y0),K(w,1,y0),K(w,1,top),K(w,-1,top),c,9);}}
    this.bn=bn;}
  /** two glass leaves that slide open when somebody comes near */
  slide(q,o={}){const at=(s,t,y)=>this.P(q.a[0]+q.d[0]*s+q.n[0]*t,q.a[1]+q.d[1]*s+q.n[1]*t,y),L=q.L/2,g=new RB(this.ox,this.oz,256),f=new RB(this.ox,this.oz,512),t=o.at??0,sv=this.p,bn=this.bn;this.bn=[q.n[0],q.n[1],0];const D=[q.d[0]*this.c-q.d[1]*this.s,-(q.d[0]*this.s+q.d[1]*this.c)];
    for(const sg of[-1,1]){const g=new RB(this.ox,this.oz,64),f=new RB(this.ox,this.oz,512),a=sg<0?0:L,b=sg<0?L:L*2,tt=t+.05;g.use([S.plain,.25,.4,.38,.02]);g.quad(at(a,tt,q.y0),at(b,tt,q.y0),at(b,tt,q.y1),at(a,tt,q.y1));const w=.03,B=(s0,h0,s1,h1)=>this.bar([q.a[0]+q.d[0]*s0+q.n[0]*tt,q.a[1]+q.d[1]*s0+q.n[1]*tt,h0],[q.a[0]+q.d[0]*s1+q.n[0]*tt,q.a[1]+q.d[1]*s1+q.n[1]*tt,h1],w,.02,o.fr||STEEL,f);B(a+w,q.y0,a+w,q.y1);B(b-w,q.y0,b-w,q.y1);B(a,q.y0+w,b,q.y0+w);B(a,q.y1-w,b,q.y1-w);
      const G1=g.build(G.scene,{mat:this.gmat,near:false}),F1=f.build(G.scene,{mat:this.mat,near:false});G1.renderOrder=45;for(const x of[G1,F1])x.userData.p0=[x.position.x,x.position.z];const c=at(L,0,q.y0);this.slides.push({me:[G1,F1],D,sg,L:L*.94,k:0,x:c[0],y:c[1],z:c[2],part:q.rs?q.rs[0].part:sv});}
    this.bn=bn;}
  /** hinged leaves that open when somebody comes near. o: n (1 or 2 leaves), side (which way they open), col, pane [from the edge, bottom, top], panels, back = colour of the other side */
  swing(q,o={}){const n=o.n||1,t=o.at??0,W1=q.L/n,H=q.y1-q.y0,sv=this.p,side=o.side??1,E=.026;for(let i=0;i<n;i++){const f=new RB(this.ox,this.oz,1024),s0=i?q.L:0,g=i?-1:1,K=(s,k,y)=>[q.a[0]+q.d[0]*(s0+g*s)+q.n[0]*(t+k),q.a[1]+q.d[1]*(s0+g*s)+q.n[1]*(t+k),q.y0+y],w=W1+(n>1?.002:-.006);if(o.ext){f.k0=20;f.k1=105;}this.p={m:f,g:f};
      const F=(a,b,y0,y1,k,mt)=>{const c=[K(a,k,y0),K(b,k,y0),K(b,k,y1),K(a,k,y1)];(k<0)===(g>0)?this.quad(...c,mt,9):this.quad(c[1],c[0],c[3],c[2],mt,9);};const c=o.col||[S.plain,.075,.125,.10,.4],b=o.back||c;F(0,w,.01,H-.01,E,b);F(0,w,.01,H-.01,-E,c);for(const s of[0,w]){const p=[K(s,-E,.01),K(s,E,.01),K(s,E,H-.01),K(s,-E,H-.01)];this.quad(...p,c,9);this.quad(p[1],p[0],p[3],p[2],c,9);}
      for(const[a,b,y0,y1]of o.panels||[])for(const k of[1,-1])F(a*w,b*w,y0*H,y1*H,k*(E+.012),o.pc||[c[0],c[1]*1.5,c[2]*1.5,c[3]*1.5,.3]);if(o.pane)for(const k of[1,-1])F(o.pane[0],w-o.pane[0],o.pane[1],o.pane[2],k*(E+.008),[S.plain,.30,.37,.38,1]);for(const k of[1,-1])F(w-.16,w-.05,1.0,1.045,k*(E+.045),[S.metal,.66,.66,.64,.6]);
      const M=f.build(G.scene,{mat:this.mat,near:true});this.p=sv;const h=this.P(...K(0,0,0)),c0=this.P(...K(W1*n/2,0,0));this.slides.push({me:[M],hx:h[0],hz:h[2],sw:side*g*(o.ang??92)*Math.PI/180,k:0,x:c0[0],y:q.y0,z:c0[2],near:o.near||2.3,ext:!!o.ext,part:q.rs?q.rs[0].part:sv});}}
  /** steps from [u,v] in direction deg: width w to both sides of the line, n steps up from y0 to y1 */
  stairs(u,v,deg,w,y0,y1,run,mt,o={}){const a=deg*Math.PI/180,d=[Math.cos(a),Math.sin(a)],l=[-d[1],d[0]],n=o.n||Math.round((y1-y0)/.165),h=(y1-y0)/n,t=run/n,K=(s,q,y)=>[u+d[0]*s+l[0]*q,v+d[1]*s+l[1]*q,y],H=w/2,nose=o.nose||[S.plain,.16,.17,.18];
    for(let i=0;i<n;i++){const s=i*t,b=y0+i*h;this.quad(K(s,H,b),K(s,-H,b),K(s,-H,b+h),K(s,H,b+h),o.riser||mt,1.6);this.quad(K(s,-H,b+h),K(s+t,-H,b+h),K(s+t,H,b+h),K(s,H,b+h),mt,1.6);this.quad(K(s-.006,H,b+h-.03),K(s-.006,-H,b+h-.03),K(s-.006,-H,b+h+.002),K(s-.006,H,b+h+.002),nose,9);this.quad(K(s-.006,-H,b+h+.003),K(s+.035,-H,b+h+.003),K(s+.035,H,b+h+.003),K(s-.006,H,b+h+.003),nose,9);
      for(const q of[-H,H])if(o.sides!==0){const f=o.solidSide?y0:Math.max(y0,b-.28),A=K(s,q,f),B=K(s+t,q,f),E=K(s+t,q,b+h),F=K(s,q,b+h);q<0?this.quad(A,B,E,F,o.side||mt,2):this.quad(B,A,F,E,o.side||mt,2);}}
    if(!o.solidSide&&o.sides!==0)this.quad(K(0,H,y0-.02),K(run,H,y1-h-.28),K(run,-H,y1-h-.28),K(0,-H,y0-.02),o.side||mt);
    this.walk([K(-.02,-H,0),K(run+.02,-H,0),K(run+.02,H,0),K(-.02,H,0)].map(p=>[p[0],p[1]]),0,mt[0],this.r,{a:[u,v],b:[u+d[0]*run,v+d[1]*run],h0:y0,h1:y1});
    for(const q of o.rails||[]){const m=o.rm||STEEL,e=q>0?H-.05:-H+.05;this.rail(K(0,e,y0+h),K(run,e,y1),.95,m);this.solidSl(K(0,e,y0),K(run,e,y1),1);}
    for(const q of o.walls||[]){const e=q>0?H:-H;this.solidSl(K(0,e,y0),K(run,e,y1),2.4);}return{top:K(run,0,y1),bot:K(0,0,y0)};}
  /** colliders along a slope */
  solidSl(a,b,h){const n=Math.max(1,Math.ceil(Math.abs(b[2]-a[2])/.5));for(let i=0;i<n;i++){const p=i/n,q=(i+1)/n,m=k=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k],A=m(p),B=m(q);this.solid([[A[0],A[1]],[B[0],B[1]]],Math.min(A[2],B[2]),Math.max(A[2],B[2])+h);}}
  rail(a,b,h=1,mt=STEEL,o={}){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/(o.gap||1.1))),P=(k,y)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k+y];this.bar(P(0,h),P(1,h),.025,.025,o.hand||mt);for(let i=0;i<=n;i++)this.bar(P(i/n,0),P(i/n,h),.016,.016,mt);if(o.glass){const g=this.p.g;g.use([S.plain,.25,.42,.40,.05]);g.quad(...[P(0,.08),P(1,.08),P(1,h-.06),P(0,h-.06)].map(p=>this.P(...p)));}else for(const y of[.15,.42,.69])this.bar(P(0,y*h),P(1,y*h),.007,.007,mt);if(o.solid)this.solid([[a[0],a[1]],[b[0],b[1]]],Math.min(a[2],b[2]),Math.max(a[2],b[2])+h);}
  /** ceiling lights: list of [u,v] or {du,dv} for a grid; type panel, tube, spot, none (light only) */
  lamps(r,o){const y=r.y+r.h,l=[];if(Array.isArray(o))o={at:o};if(o.at)l.push(...o.at);else{const us=r.poly.map(p=>p[0]),vs=r.poly.map(p=>p[1]),u0=Math.min(...us),u1=Math.max(...us),v0=Math.min(...vs),v1=Math.max(...vs),nu=Math.max(1,Math.round((u1-u0)/o.du)),nv=Math.max(1,Math.round((v1-v0)/o.dv));for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const u=u0+(i+.5)*(u1-u0)/nu,v=v0+(j+.5)*(v1-v0)/nv;if(inside(r.poly,u,v)&&!(r.o.chole||[]).some(h=>inside(h,u,v)))l.push([u,v]);}}
    const T0=o.type||'panel',a=(o.deg||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);for(const p of l){const h=p[2]??y;r.lamps.push([...this.P(p[0],p[1],h-.12),p[3]||1]);const q=(w,d,yy,mt)=>{const K=(i,j)=>[p[0]+c*w*i-s*d*j,p[1]+s*w*i+c*d*j,yy];this.quad(K(-1,1),K(1,1),K(1,-1),K(-1,-1),mt,9);};
      if(T0==='panel'){q(.30,.30,h-.012,PANEL);}else if(T0==='tube'){q(.80,.075,h-.03,PANEL);q(.84,.10,h-.022,[S.metal,.7,.71,.72]);}else if(T0==='spot'){q(.05,.05,h-.012,[S.plain,1,.93,.80,0,5]);q(.08,.08,h-.006,[S.metal,.75,.75,.74]);}}}
  /** furniture; def = geometry from the kit, o.c = tint, o.solid = [half length, half width, height] */
  put(def,u,v,y,deg=0,o={}){const F=this.p.furn;let l=F.get(def);if(!l)F.set(def,l=[]);const p=this.P(u,v,y);l.push([p[0],p[1],p[2],this.a+deg*Math.PI/180,o.c||[1,1,1],o.s||1,this.r]);if(o.solid){const[a,b,h]=o.solid,t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t),K=(i,j)=>[u+c*a*i-s*b*j,v+s*a*i+c*b*j];this.solid([K(-1,-1),K(1,-1),K(1,1),K(-1,1),K(-1,-1)],y,y+(h||.8));}}
  /** a picture or a text on a wall: middle at [u,v,y], facing deg, w x h metres; draw(g,W,H) paints it. em: it glows */
  sign(u,v,y,deg,w,h,draw,o={}){this.signs.push({u,v,y,a:deg*Math.PI/180,w,h,draw,o,r:o.r===undefined?this.r:o.r,part:this.p});}
  // ---- light
  /** lamps and daylight arriving at a point for a surface direction */
  light(r,x,y,z,nx,ny,nz){let L=r.amb*r.lum*(ny<-.5?1.05:1),D=r.da||0;const k=r.pw||0;for(const l of r.lamps){const dx=l[0]-x,dy=l[1]-y,dz=l[2]-z;if(dy<=.03)continue;const c=dx*nx+dy*ny+dz*nz;if(c<=0)continue;const d=dx*dx+dy*dy+dz*dz;L+=k*l[3]*c*dy/(d*(d+.5));}
    for(const w of r.wq||[]){const dx=w[0]-x,dy=w[1]-y,dz=w[2]-z,c=dx*nx+dy*ny+dz*nz;if(c<=0)continue;const e=-(dx*w[3]+dz*w[4]);if(e<=0)continue;const d=dx*dx+dy*dy+dz*dz;D+=w[5]*c*e/(d*(d+1.2));}return[L,D];}
  /** cut the openings and work out how strong the lamps are; the rest happens part by part when somebody comes near */
  finish(){for(const p of this.parts)if(p.cur){p.cur.i1=p.m.n;p.cur=null;}for(const q of this.ops)this.dress(q);for(const p of this.parts)if(p.cur){p.cur.i1=p.m.n;p.cur=null;}
    for(const r of this.rooms){ // how strong: the floor of a room gets the same light whatever its size
      const A=Math.abs(r.poly.reduce((s,p,i)=>{const q=r.poly[(i+1)%r.poly.length];return s+p[0]*q[1]-q[0]*p[1];},0))/2;r.wq=[];let W0=0;for(const q of r.wins){const[a,b]=[q.a,q.b],n=q.o.noday?0:1;if(!n)continue;const m=Math.max(1,Math.round(q.L/2.4));const s=Math.sign((r.cu-a[0])*q.n[0]+(r.cv-a[1])*q.n[1])||1,wx=(q.n[0]*this.c-q.n[1]*this.s)*s,wz=-(q.n[0]*this.s+q.n[1]*this.c)*s;for(let i=0;i<m;i++){const t=(i+.5)/m,p=this.P(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(q.y0+q.y1)/2),ar=q.L*(q.y1-q.y0)/m*(q.o.dim??1);W0+=ar;r.wq.push([p[0]+wx*.05,p[1],p[2]+wz*.05,wx,wz,ar*1.1]);}}
      r.da=Math.min(.55,W0*1.35/(2*A+r.h*Math.sqrt(A)*4+1));if(r.o.da!==undefined)r.da=r.o.da;
      r.pw=1;const am=r.amb;r.amb=0;let s=0,n=0;const us=r.poly.map(p=>p[0]),vs=r.poly.map(p=>p[1]),u0=Math.min(...us),u1=Math.max(...us),v0=Math.min(...vs),v1=Math.max(...vs);for(let i=0;i<7;i++)for(let j=0;j<7;j++){const u=u0+(i+.5)*(u1-u0)/7,v=v0+(j+.5)*(v1-v0)/7;if(!inside(r.poly,u,v))continue;const p=this.P(u,v,r.y+.02);s+=this.light(r,p[0],p[1],p[2],0,1,0)[0];n++;}r.amb=am;r.pw=s>0?(1-am)*r.lum/(s/n):0;
      r.ed=r.poly.map((a,i)=>{const b=r.poly[(i+1)%r.poly.length],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[a[0],a[1],(b[0]-a[0])/L,(b[1]-a[1])/L,L,r.o.skip&&r.o.skip.includes(i)];});}
    if(!HALLS.includes(this.hall))HALLS.push(this.hall);}
  shade(p){const sm=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);};
    {const m=p.m,{P,N,K}=m;for(const g of p.rg){const r=g.r;if(!r)continue;for(let i=g.i0;i<Math.min(g.i1,m.n);i++){const q=i*4;if(K[q+3])continue;const x=P[q]/50-300+m.ox,y=P[q+1]/100-YB,z=P[q+2]/50-300+m.oz,nx=N[q]/127,ny=N[q+1]/127,nz=N[q+2]/127;let[L,D]=this.light(r,x,y,z,nx,ny,nz);const[u,v]=this.L(x,z),nu=nx*this.c-nz*this.s,nv=-(nx*this.s+nz*this.c);let ao=1;
          for(const e of r.ed){if(e[5])continue;const du=u-e[0],dv=v-e[1],d=-du*e[3]+dv*e[2],s=du*e[2]+dv*e[3];if(s<-.3||s>e[4]+.3||d>1.1||-e[3]*nu+e[2]*nv>.9)continue;ao*=.76+.24*sm(-.05,1,d);}
          if(ny<.7&&y<r.y+.9)ao*=.80+.20*sm(-.05,.8,y-r.y);if(ny>-.7&&y>r.y+r.h-.8)ao*=.84+.16*sm(-.05,.7,r.y+r.h-y);K[q]=Math.min(255,L*ao*128);K[q+1]=Math.min(255,D*ao*128);}}}}
  /** put one part into the scene */
  make(p){if(!this.at){this.at=1;this.atlas();}this.shade(p);{p.me=[];const a=p.m.build(G.scene,{mat:this.mat,near:true,far:false});if(a){a.renderOrder=-5;p.me.push(a);}const g=p.g.build(G.scene,{mat:this.gmat,near:false});if(g){g.renderOrder=45;p.me.push(g);}p.verts=p.m.n;p.m=p.g=null;
      for(const[def,l]of p.furn){const I=new Inst(def(),l.length,{shadow:!!def.sh});I.begin();for(const f of l){const e=f[6]?code(this.light2(f[6],f[0],f[1]+.6,f[2])):0;I.add(f[0],f[1],f[2],f[3],...f[4],def.lamp||0,0,0,f[5],f[6]?2+e:0);}I.end();still(I.m);I.m.frustumCulled=false;p.me.push(I.m);}
      if(p.sg)p.me.push(p.sg);for(const x of p.me)show(x,false);p.vis=false;p.furn=null;}}
  /** everything at once */
  build(){for(const p of this.parts)if(!p.me)this.make(p);}
  light2(r,x,y,z){const a=this.light(r,x,y,z,0,1,0),b=[0,0];for(const[p,q]of[[1,0],[-1,0],[0,1],[0,-1]]){const e=this.light(r,x,y,z,p,0,q);b[0]+=e[0]/4;b[1]+=e[1]/4;}return[a[0]*.55+b[0]*.55,a[1]*.35+b[1]*.8+.02];}
  atlas(){const L=this.signs;if(!L.length)return;const W0=2048,D=170;let x=2,y=2,rh=0,hh=2;const ks=new Map();for(const s of L){if(s.o.key){const q=ks.get(s.o.key);if(q){s.r4=q.r4;s.dup=1;continue;}ks.set(s.o.key,s);}const px=s.o.px||Math.min(D,1000/Math.max(s.w,s.h)),w=Math.max(8,Math.round(s.w*px)),h=Math.max(8,Math.round(s.h*px));if(x+w+2>W0){x=2;y+=rh+3;rh=0;}s.r4=[x,y,w,h];x+=w+3;rh=Math.max(rh,h);hh=y+rh+2;}const H0=Math.min(4096,2**Math.ceil(Math.log2(hh))),c=document.createElement('canvas');c.width=W0;c.height=H0;const g=c.getContext('2d');for(const s of L){if(s.dup)continue;const[X,Y,w,h]=s.r4;g.save();g.beginPath();g.rect(X,Y,w,h);g.clip();g.translate(X,Y);g.textAlign='center';g.textBaseline='middle';s.draw(g,w,h);g.restore();}
    const tx=new T.CanvasTexture(c);tx.colorSpace=T.NoColorSpace;tx.flipY=false;tx.generateMipmaps=true;tx.minFilter=T.LinearMipmapLinearFilter;tx.anisotropy=8;
    const sm=mat(`in vec3 position;in vec3 aN;in vec2 uv;in vec2 aQ;out vec3 vP,vN;out vec2 vU;flat out vec2 vQ;void main(){vP=position;vN=aN;vU=uv;vQ=aQ;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`in vec3 vP,vN;in vec2 vU;flat in vec2 vQ;uniform sampler2D uT;void main(){vec4 t=texture(uT,vU);if(t.a<.03)discard;vec3 c=lin(t.rgb/max(t.a,.01));vec3 col=vQ.y>0.?c*uLampC*vQ.y:vQ.y<0.?c*(uDayC*-vQ.y+uLampC*.02):lit(c,normalize(vN),vP,vQ.x>1.5?-98.-vQ.x:3.,1.);vec4 q=fin(col,vP);o=vec4(q.rgb*t.a,t.a);}`,{uT:{value:tx}},{blend:'pre'});
    for(const p of this.parts){const q=L.filter(s=>s.part===p);if(!q.length)continue;const P=[],N=[],V=[],Q=[],I=[];for(const s of q){const o=P.length/3,c=Math.cos(s.a),t=Math.sin(s.a),e=s.r?code(this.light2(s.r,...this.P(s.u+c*.3,s.v+t*.3,s.y))):-2,nw=this.P(c,t,0),n0=this.P(0,0,0),flat=s.o.flat;
        for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=flat?this.P(s.u-t*s.w/2*i-c*s.h/2*j,s.v+c*s.w/2*i-t*s.h/2*j,s.y):this.P(s.u-t*s.w/2*i,s.v+c*s.w/2*i,s.y+s.h/2*j);P.push(...p);flat?N.push(0,1,0):N.push(nw[0]-n0[0],0,nw[2]-n0[2]);V.push((s.r4[0]+(i+1)/2*s.r4[2])/W0,(s.r4[1]+(1-j)/2*s.r4[3])/H0);Q.push(2+e,s.o.em||0);}I.push(o,o+1,o+2,o,o+2,o+3);if(s.o.back){for(let k=0;k<4;k++){P.push(P[(o+k)*3],P[(o+k)*3+1],P[(o+k)*3+2]);N.push(-N[(o+k)*3],-N[(o+k)*3+1],-N[(o+k)*3+2]);V.push(V[(o+k)*2],V[(o+k)*2+1]);Q.push(Q[(o+k)*2],Q[(o+k)*2+1]);}const b=o+4;I.push(b,b+2,b+1,b,b+3,b+2);}}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aN',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(V,2));g.setAttribute('aQ',new T.Float32BufferAttribute(Q,2));g.setIndex(I);g.computeBoundingSphere();const m=new T.Mesh(g,sm);m.renderOrder=16;still(m);m.visible=false;G.scene.add(m);p.sg=m;}}
}
export const code=l=>cl(Math.round(l[0]*16),0,31)+32*cl(Math.round(l[1]*16),0,31);
// ---- every frame
const F1={},now={room:null,house:null};
/** which room is this, and the light for somebody standing there: 0 outside */
export function roomOf(x,y,z){const f=floorAt(x,z,y+.15,.5,F1);return f.room&&Math.abs(f.h-y)<2.2?f.room:null;}
export function litAt(r,x,y,z){return r?2+code(r.house.light2(r,x,y+1.1,z)):0;}
/** lowest ceiling over a point in the player's room */
export const ceilAt=(r,x,z)=>r.ceil?r.ceil(...r.house.L(x,z)):r.y+r.h;
export function roomsUpdate(dt,me,peds){const r=roomOf(me.x,me.y,me.z);if(r!==W.room){W.room=r;for(const m of shades)for(const t of m.userData.tw)t.visible=!r;}me.lit=r?litAt(r,me.x,me.y,me.z):0;
  for(const H of houses){const h=H.hall,far=Math.max(h.x0-me.x,me.x-h.x1,h.z0-me.z,me.z-h.z1);const inn=r&&r.house===H;H.near=far;if(far<420&&!H.done){const p=H.parts.find(p=>!p.me&&(p.out||far<170));if(p)H.make(p);else if(far<170)H.done=true;}H.gmat.uniforms.uIns.value=inn?1:0;
    for(const p of H.parts){const b=p.b,dx=Math.max(b[0]-me.x,me.x-b[3],0),dz=Math.max(b[2]-me.z,me.z-b[5],0),dy=Math.max(b[1]-2-me.y,me.y-b[4]-6,0);const on=!!(r&&r.part===p||(inn||p.out)&&Math.hypot(dx,dz)+dy*5<(inn?Math.max(p.R,p.out||0):p.out));if(on&&!p.me)H.make(p);if(on!==p.vis){p.vis=on;for(const m of p.me)show(m,on);}}
    for(const s of H.slides){const on=far<40;let n=9;if(on){n=Math.abs(me.y-s.y)<2?Math.hypot(me.x-s.x,me.z-s.z):9;for(const p of peds)if(n>2.6&&Math.abs(p.x-s.x)<3&&Math.abs(p.z-s.z)<3&&Math.abs(p.y-s.y)<2)n=Math.min(n,Math.hypot(p.x-s.x,p.z-s.z));}const g=n<(s.near||2.6)?1:0;if(g&&!s.g)emit('door',s.sw?1:0,s.x,s.z);s.g=g;s.k+=cl(g-s.k,-dt*1.6,dt*2.2);const e=s.k*s.k*(3-2*s.k);if(s.sw){for(const m of s.me){show(m,s.ext?far<260:s.part.vis);const a=s.sw*e,c=Math.cos(a),q=Math.sin(a),X=H.ox-s.hx,Z=H.oz-s.hz;m.rotation.y=a;m.position.set(s.hx+X*c+Z*q,0,s.hz-X*q+Z*c);m.updateMatrix();m.matrixWorld.copy(m.matrix);}continue;}const k=e*s.L*s.sg;for(const m of s.me){show(m,s.part.vis);m.position.set(m.userData.p0[0]+s.D[0]*k,0,m.userData.p0[1]+s.D[1]*k);m.updateMatrix();m.matrixWorld.copy(m.matrix);}}}
}
