// Ground: draped street surfaces near the player, coarse terrain far away, water, bridges and tunnels, floor lookup.
import {D,terrain} from './data.js';
import {T,G,mat,still,U} from './gfx.js';
import {MB,YB,triangulate} from './mesh.js';
import {S,SCALE} from './tex.js';
const ROAD=new Uint8Array(40);for(const m of[0,2,3,17])ROAD[m]=1;const NAT=new Uint8Array(40);
export const SINK=.12,RK=['motorway','trunk','primary','secondary','tertiary','residential','living_street','unclassified','service'];   // class index 0..8 = drivable
const PAL=[[70,71,73],[132,58,50],[108,78,68],[108,104,99],[132,130,127],[138,136,131],[88,112,46],[70,95,43],[146,133,106],[108,104,52],[58,64,31],[60,104,41],[96,88,82],[180,157,110],[108,95,89],[120,119,116],[108,86,69],[88,84,82]];
let VSc=`const float SC[${SCALE.length}]=float[${SCALE.length}](${SCALE.map(x=>x.toFixed(2)).join(',')});`;
const SH=`
vec3 ground(vec3 p,vec3 n,int L,float sc,vec4 sf,float paint,out float ah){vec2 m=p.xz;ah=sf.a;vec3 c=sf.rgb;bool nat=L>=6&&L<=11||L==13;
 float b1=texture(uNoise,m*.0137).r,b2=texture(uNoise,m*.071+.3).g;if(nat){vec4 s2=texture(uSurf,vec3(mat2(.8,.6,-.6,.8)*m/sc*.31,float(L)));c=mix(c,s2.rgb,.45);}
 c*=.80+.40*b1;c*=.90+.2*b2;if(paint>.5)c=mix(c,vec3(.80,.80,.77)*(paint>1.5?vec3(1.,.8,.25):vec3(1.)),.55+.4*smoothstep(.35,.55,b2+sf.a*.3));return c;}
`;
const NFS=`in vec3 vP;in vec3 vN;flat in vec2 vL;flat in float vS;uniform sampler2DArray uSurf;${SH}
void main(){vec3 n=normalize(vN);int L=int(vL.x+.5);bool side=abs(n.y)<.4;vec2 m=side?vec2(dot(vP.xz,vec2(-n.z,n.x)),vP.y):vP.xz;vec4 sf=texture(uSurf,vec3(m/vS,float(L)));float ah;vec3 c=ground(vP,n,L,vS,sf,vL.y,ah);
 vec3 V=cameraPosition-vP;float dist=length(V);V/=dist;vec3 N0=n;
 if(dist<34.){float hx=dFdx(ah),hy=dFdy(ah);vec3 px=dFdx(vP),py=dFdy(vP);vec3 r1=cross(py,n),r2=cross(n,px);float det=dot(px,r1);vec3 g=sign(det)*(hx*r1+hy*r2);float a=(L==3?.030:.016)*(1.-dist/34.);n=normalize(abs(det)*n-g*a);}
 bool hard=L<=5||L>=14&&L!=30;float pud=hard?smoothstep(.60,.70,texture(uNoise,vP.xz*.021+.5).b+.16*uEnv.y-(ah-.4)*.12):0.;float wet=uEnv.y;
 float sn=uEnv.z*smoothstep(.30,.55,texture(uNoise,vP.xz*.043).r+uEnv.z*.32-(hard?.10:0.))*(side?.3:1.);
 c*=1.-(hard?.42:.22)*wet;c=mix(c,vec3(.88,.90,.94),sn);
 vec3 col=lit(lin(c),n,vP,0.,mix(1.,.72+.42*ah,step(dist,60.)));
 if(wet>.01&&!side){float w=wet*(1.-sn)*(hard?1.:.25);vec3 nr=normalize(mix(n,N0,.35+.65*pud));vec3 R=reflect(-V,nr);R.y=abs(R.y);float f=.03+.97*pow(1.-max(dot(N0,V),0.),5.);col+=(skyCol(R)*.9*svf(vP,N0,0.)+lamps(vP+R*2.5,N0,0.)*.55)*f*w*(.35+.65*pud);}
 float sp=hard&&wet<.5?pow(max(dot(reflect(-uSun,n),V),0.),26.)*.05:0.;if(sp>.002)col+=uSunC*sp*shadow(vP,N0);
 o=fin(col,vP);}`;
const NVS=`in vec4 aP,aN;out vec3 vP;out vec3 vN;flat out vec2 vL;flat out float vS;${VSc}
void main(){vec4 w=modelMatrix*vec4(aP.x*.004-20.,aP.y*.005-${YB}.,aP.z*.004-20.,1.);vP=w.xyz;vN=aN.xyz/127.;vL=vec2(aP.w,aN.w);vS=SC[int(aP.w+.5)];gl_Position=projectionMatrix*viewMatrix*w;}`;
const FVS=`in vec3 position;in vec3 normal;out vec3 vP;out vec3 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FFS=`in vec3 vP;in vec3 vN;uniform sampler2D uMap,uMask;uniform vec4 uMapR;uniform vec2 uMaskS;
void main(){vec2 t=(vP.xz-uMapR.xy)*uMapR.zw;ivec2 k=ivec2(t.x*uMaskS.x,(1.-t.y)*uMaskS.y);if(texelFetch(uMask,ivec2(k.x,k.y),0).r>.5)discard;vec4 a=texture(uMap,t);if(a.a<.5)discard;vec3 c=a.rgb/a.a;c*=.86+.28*texture(uNoise,vP.xz*.0137).r;c=mix(c,vec3(.88,.90,.94),uEnv.z*.8);c*=1.-.25*uEnv.y;
 o=fin(lit(lin(c),normalize(vN),vP,0.,.95),vP);}`;
export let nearMat=null,markMat=null;let farMat=null,maskTex=null,mask=null;
const near=new Map();
// ---------- far terrain
export function farMap(){ // paint the whole map once, 2.5 m per pixel; alpha 0 = water or tunnel ramp
  const w=(D.box[2]-D.box[0])/2.5|0,h=(D.box[3]-D.box[1])/2.5|0,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');const[ts,nx,ny]=D.gtile,k=.04/2.5;
  const nt=nx*ny;
  for(let t=0;t<nt;t++){const ox=(t%nx)*ts/2.5,oy=h-(t/nx|0)*ts/2.5;for(let p=D.g_po[t];p<D.g_po[t+1];p++){const m=PAL[D.g_m[p]];x.fillStyle=x.strokeStyle='rgb('+m+')';x.beginPath();for(let r=D.g_ro[p];r<D.g_ro[p+1];r++){for(let v=D.g_vo[r];v<D.g_vo[r+1];v++){const a=ox+D.g_x[v]*k,b=oy-D.g_y[v]*k;v===D.g_vo[r]?x.moveTo(a,b):x.lineTo(a,b);}x.closePath();}x.fill('evenodd');x.lineWidth=.5;x.stroke();}}
  return c;
}
export function initGround(canvas){
  const[x0,y0,x1,y1]=D.box;const tx=new T.CanvasTexture(canvas);tx.flipY=false;tx.generateMipmaps=true;tx.minFilter=T.LinearMipmapLinearFilter;tx.anisotropy=4;tx.premultiplyAlpha=true;tx.colorSpace=T.NoColorSpace;
  const[ts,nx,ny]=D.gtile;mask=new Uint8Array(nx*ny);maskTex=new T.DataTexture(mask,nx,ny,T.RedFormat,T.UnsignedByteType);maskTex.unpackAlignment=1;maskTex.needsUpdate=true;
  farMat=mat(FVS,FFS,{uMap:{value:tx},uMask:{value:maskTex},uMapR:{value:new T.Vector4(x0,-y1,1/(x1-x0),1/(y1-y0))},uMaskS:{value:new T.Vector2(nx,ny)}});
  nearMat=mat(NVS,NFS,{});markMat=mat(NVS,NFS,{},{offset:-3});
  const P=500,C=20,n=P/C;for(let j=0;j*P<y1-y0;j++)for(let i=0;i*P<x1-x0;i++){const pos=[],nor=[],id=[];const w=Math.min(n,Math.round((x1-x0-i*P)/C)),h=Math.min(n,Math.round((y1-y0-j*P)/C));if(w<1||h<1)continue;
    for(let b=0;b<=h;b++)for(let a=0;a<=w;a++){const X=x0+i*P+a*C,Z=-(y0+j*P+b*C),y=terrain(X,Z);pos.push(X,y-.12,Z);nrm(X,Z,10);nor.push(N3[0],N3[1],N3[2]);}
    for(let b=0;b<h;b++)for(let a=0;a<w;a++){const q=b*(w+1)+a;id.push(q,q+1,q+w+2,q,q+w+2,q+w+1);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(id);g.computeBoundingSphere();const m=new T.Mesh(g,farMat);m.renderOrder=8;still(m);G.scene.add(m);}
  skirt();edgeTiles();
}
const N3=[0,1,0];function nrm(x,z,e=2.5){const a=terrain(x-e,z)-terrain(x+e,z),b=terrain(x,z-e)-terrain(x,z+e),l=Math.hypot(a,2*e,b);N3[0]=a/l;N3[1]=2*e/l;N3[2]=b/l;}
function skirt(){const[sx,sy,sd,sw,sh]=D.skirt,H=(X,Y)=>{let u=(X-sx)/sd,v=(Y-sy)/sd;const cu=Math.max(0,Math.min(sw-1.01,u)),cv=Math.max(0,Math.min(sh-1.01,v)),i=cu|0,j=cv|0,a=cu-i,b=cv-j,q=j*sw+i,s=D.skirt_h;const h=((s[q]*(1-a)+s[q+1]*a)*(1-b)+(s[q+sw]*(1-a)+s[q+sw+1]*a)*b)*.1;
    const out=Math.hypot(u-cu,v-cv)*sd;const f=Math.min(1,out/2500);return h*(1-f*.4)+f*(34+44*Math.sin(X*.0011+1.7)*Math.cos(Y*.0009)+18*Math.sin(X*.0031+Y*.0022)+(Y<0?30:0))*.9;};
  const[x0,y0,x1,y1]=D.box,cx=(x0+x1)/2,cy=(y0+y1)/2,hx=(x1-x0)/2,hy=(y1-y0)/2,pos=[],nor=[],id=[],A=128,R=26;
  for(let r=0;r<=R;r++)for(let a=0;a<=A;a++){const t=a/A*Math.PI*2,c=Math.cos(t),s=Math.sin(t),k=1/Math.max(Math.abs(c)/hx,Math.abs(s)/hy),d=k-12+Math.pow(r/R,2.1)*6800,X=cx+c*d,Y=cy+s*d;const h=H(X,Y),e=30,ax=H(X-e,Y)-H(X+e,Y),ay=H(X,Y-e)-H(X,Y+e),l=Math.hypot(ax,2*e,ay);pos.push(X,h-(r?0:.6),-Y);nor.push(ax/l,2*e/l,-ay/l);}
  for(let r=0;r<R;r++)for(let a=0;a<A;a++){const q=r*(A+1)+a;id.push(q,q+A+1,q+A+2,q,q+A+2,q+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(id);
  const m=new T.Mesh(g,mat(FVS,`in vec3 vP;in vec3 vN;void main(){vec2 p=vP.xz;vec2 g=floor(p/vec2(170.,130.)+texture(uNoise,p*.0004).rg*2.);float h=fract(sin(dot(g,vec2(12.98,78.23)))*43758.5);vec3 c=mix(vec3(.30,.37,.16),vec3(.47,.46,.24),h);c=mix(c,vec3(.37,.33,.20),step(.82,h));float w=smoothstep(.50,.56,texture(uNoise,p*.00055+.2).r);c=mix(c,vec3(.15,.21,.10),w);c*=.8+.4*texture(uNoise,p*.006).g;c=mix(c,vec3(.88,.90,.94),uEnv.z*(1.-w*.6)*.85);o=fin(lit(lin(c),normalize(vN),vP,30.,1.),vP);}`,{},{side:T.DoubleSide,noShadow:1}));m.frustumCulled=false;still(m);G.scene.add(m);}
// ---------- near tiles
const CL=5;
class GB{constructor(ox,oz){this.ox=ox;this.oz=oz;this.P=[];this.N=[];this.I=[];this.n=0;this.lo=1e9;this.hi=-1e9;}
  v(x,y,z,L,nx,ny,nz,f=0){this.P.push(Math.max(0,Math.min(65535,Math.round((x-this.ox+20)*250))),Math.round((y+YB)*200),Math.max(0,Math.min(65535,Math.round((z-this.oz+20)*250))),L);this.N.push(nx*127,ny*127,nz*127,f);if(y<this.lo)this.lo=y;if(y>this.hi)this.hi=y;return this.n++;}
  mesh(m,ro){if(!this.I.length)return null;const g=new T.BufferGeometry();g.setAttribute('aP',new T.BufferAttribute(new Uint16Array(this.P),4));g.setAttribute('aN',new T.BufferAttribute(new Int8Array(this.N),4));g.setIndex(new T.BufferAttribute(this.n<65536?new Uint16Array(this.I):new Uint32Array(this.I),1));g.boundingSphere=new T.Sphere(new T.Vector3(50,(this.lo+this.hi)/2,50),75+(this.hi-this.lo)/2);const o=new T.Mesh(g,m);o.position.set(this.ox,0,this.oz);o.renderOrder=ro;still(o);G.scene.add(o);return o;}}
const cb=[new Float64Array(64),new Float64Array(64)];
function clip(src,n,dst,ax,v,s){let m=0;for(let i=0;i<n;i++){const j=(i+1)%n,a=src[i*2+ax],b=src[j*2+ax],da=(a-v)*s,db=(b-v)*s;if(da>=0){dst[m*2]=src[i*2];dst[m*2+1]=src[i*2+1];m++;}if(da>0&&db<0||da<0&&db>0){let t;if(a<b){t=(v-a)/(b-a);dst[m*2+1-ax]=src[i*2+1-ax]+(src[j*2+1-ax]-src[i*2+1-ax])*t;}else{t=(v-b)/(a-b);dst[m*2+1-ax]=src[j*2+1-ax]+(src[i*2+1-ax]-src[j*2+1-ax])*t;}dst[m*2+ax]=v;m++;}}return m;}
const c0=new Float64Array(64),c1=new Float64Array(64),c2=new Float64Array(64),c3=new Float64Array(64);
/** cut a triangle by the 5 m grid; cb gets convex pieces (coordinates relative to the tile) */
function gridCut(ax,ay,bx,by,cx,cy,step,emit){const i0=Math.floor(Math.min(ax,bx,cx)/step+1e-6),i1=Math.ceil(Math.max(ax,bx,cx)/step-1e-6),j0=Math.floor(Math.min(ay,by,cy)/step+1e-6),j1=Math.ceil(Math.max(ay,by,cy)/step-1e-6);
  c0[0]=ax;c0[1]=ay;c0[2]=bx;c0[3]=by;c0[4]=cx;c0[5]=cy;if(i1-i0<=1&&j1-j0<=1){emit(c0,3);return;}
  for(let i=i0;i<i1;i++){let n=3,s=c0;if(i>i0){n=clip(s,n,c1,0,i*step,1);s=c1;}if(i<i1-1&&n>2){const d=s===c1?c2:c1;n=clip(s,n,d,0,(i+1)*step,-1);s=d;}if(n<3)continue;
    const col=s===c0?c0:s,cn=n;for(let j=j0;j<j1;j++){let q=col,k=cn;const a=q===c1?c2:c1;if(j>j0){k=clip(q,k,c3,1,j*step,1);q=c3;}if(j<j1-1&&k>2){k=clip(q,k,cb[0],1,(j+1)*step,-1);q=cb[0];}if(k>2)emit(q,k);}}}
const tv=[];
export const RS=200;
function tileData(t){const[ts,nx]=D.gtile;const ox=D.x0+(t%nx)*ts,oy=D.y0+(t/nx|0)*ts;return[ox,oy];}
/** outlines of deep rooms on this tile, in tile metres (x, north), counter-clockwise */
function cutsOf(ox,oy){const o=[];for(const H of HALLS)if(H.x1>ox&&H.x0<ox+100&&-H.z0>oy&&-H.z1<oy+100)for(const c of H.cut){let r=c.map(p=>[p[0]-ox,-p[1]-oy]),A=0;for(let i=0,n=r.length;i<n;i++){const a=r[i],b=r[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1];}if(A<0)r.reverse();if(r.some(p=>p[0]>-1&&p[0]<101)&&r.some(p=>p[1]>-1&&p[1]<101))o.push(r);}return o;}
/** hand on only what lies outside the (convex) outlines */
function carve(a,n,cuts,put,k=0){if(k===cuts.length)return put(a,n);let P=[];for(let i=0;i<n;i++)P.push([a[i*2],a[i*2+1]]);const c=cuts[k];
  for(let e=0;e<c.length&&P.length>2;e++){const p=c[e],q=c[(e+1)%c.length],dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy),d=v=>((v[0]-p[0])*dy-(v[1]-p[1])*dx)/L,out=[],inn=[];   // d > 0: outside this edge
    for(let i=0;i<P.length;i++){const A=P[i],B=P[(i+1)%P.length],da=d(A),db=d(B);if(da>=0)out.push(A);if(da<=0)inn.push(A);if(da>0&&db<0||da<0&&db>0){const t=da/(da-db),m=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t];out.push(m);inn.push(m);}}
    if(out.length>2)carve(out.flat(),out.length,cuts,put,k+1);P=inn;}}
function buildTile(t){
  const[ox,oy]=tileData(t),b=new GB(ox,-oy-100),ras=new Uint8Array(RS*RS),cuts=cutsOf(ox,oy);
  for(let p=D.g_po[t];p<D.g_po[t+1];p++){const m=D.g_m[p],r0=D.g_ro[p],r1=D.g_ro[p+1],sink=ROAD[m]?SINK:0;let q=0;const c=[],h=[];
    for(let r=r0;r<r1;r++){const a=[];for(let v=D.g_vo[r];v<D.g_vo[r+1];v++){const w=tv[q]||(tv[q]=new T.Vector2());q++;w.set(D.g_x[v]*.04,D.g_y[v]*.04);a.push(w);}r===r0?c.push(...a):h.push(a);}
    const tr=triangulate(c,h),key=new Map();
    const vert=(x,y)=>{const k=Math.round(x*200)*32768+Math.round(y*200);let i=key.get(k);if(i===undefined){const X=ox+x,Z=-(oy+y);nrm(X,Z);i=b.v(X,terrain(X,Z)-sink,Z,m,N3[0],N3[1],N3[2]);key.set(k,i);}return i;};
    const put=(a,n)=>{const f=vert(a[0],a[1]);let l=vert(a[2],a[3]);for(let i=2;i<n;i++){const k=vert(a[i*2],a[i*2+1]);if(k!==l&&k!==f&&l!==f)b.I.push(f,l,k);l=k;}},emit=cuts.length?(a,n)=>carve(a,n,cuts,put):put;
    for(const s of tr){let A=tv[s[0]],B=tv[s[1]],C=tv[s[2]];const ar=(B.x-A.x)*(C.y-A.y)-(C.x-A.x)*(B.y-A.y);if(Math.abs(ar)<1e-5)continue;if(ar<0){const w=B;B=C;C=w;}gridCut(A.x,A.y,B.x,B.y,C.x,C.y,CL,emit);raster(ras,A,B,C,m+1);}
    if(sink)for(let r=r0;r<r1;r++)for(let v=D.g_vo[r],e=D.g_vo[r+1];v<e;v++){const f=D.g_f[v];if(!f)continue;const w=v+1<e?v+1:D.g_vo[r];kerb(b,ox,oy,D.g_x[v]*.04,D.g_y[v]*.04,D.g_x[w]*.04,D.g_y[w]*.04,f);}
  }
  waterRaster(t,ox,oy,ras);for(const c of cuts)for(let j=0;j<RS;j++)for(let i=0;i<RS;i++)if(inP(c,(i+.5)/2,(j+.5)/2))ras[j*RS+i]=0;
  const o={g:b.mesh(nearMat,10),ras,t};const mk=new GB(ox,-oy-100);marks(t,mk);o.m=mk.mesh(markMat,11);return o;
}
function raster(ras,A,B,C,v){const y0=Math.max(0,Math.ceil(Math.min(A.y,B.y,C.y)*2-.5)),y1=Math.min(RS-1,Math.floor(Math.max(A.y,B.y,C.y)*2-.5));const P=[A,B,C];
  for(let j=y0;j<=y1;j++){const y=(j+.5)/2;let a=1e9,b=-1e9;for(let k=0;k<3;k++){const p=P[k],q=P[(k+1)%3];if(p.y===q.y)continue;if((y<p.y)!==(y<q.y)){const x=p.x+(q.x-p.x)*(y-p.y)/(q.y-p.y);if(x<a)a=x;if(x>b)b=x;}}const i0=Math.max(0,Math.ceil(a*2-.5)),i1=Math.min(RS-1,Math.floor(b*2-.5));for(let i=i0;i<=i1;i++)ras[j*RS+i]=v;}}
function kerb(b,ox,oy,ax,ay,bx,by,f){const L=Math.hypot(bx-ax,by-ay);if(L<.03)return;const n=Math.max(1,Math.ceil(L/3.5)),nx=(by-ay)/L,ny=-(bx-ax)/L,W=f===1?.13:.10;   // outward (towards the pavement), map frame
  const LA=f===1?S.conc:S.soil;for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,P=[[ax+(bx-ax)*t0,ay+(by-ay)*t0],[ax+(bx-ax)*t1,ay+(by-ay)*t1]].map(p=>{const X=ox+p[0],Z=-(oy+p[1]);return[X,terrain(X,Z),Z];});const[p,q]=P,u=f===1?.012:.004;
    // face looks towards the road: -(outward)
    const i0=b.v(p[0],p[1]-SINK-.03,p[2],LA,-nx,0,ny);b.v(q[0],q[1]-SINK-.03,q[2],LA,-nx,0,ny);b.v(q[0],q[1]+u,q[2],LA,-nx,0,ny);b.v(p[0],p[1]+u,p[2],LA,-nx,0,ny);b.I.push(i0,i0+2,i0+1,i0,i0+3,i0+2);
    if(f===1){const j=b.v(p[0],p[1]+u,p[2],LA,0,1,0);b.v(q[0],q[1]+u,q[2],LA,0,1,0);b.v(q[0]+nx*W,q[1]+u,q[2]-ny*W,LA,0,1,0);b.v(p[0]+nx*W,p[1]+u,p[2]-ny*W,LA,0,1,0);b.I.push(j,j+1,j+2,j,j+2,j+3,j,j+2,j+1,j,j+3,j+2);}}}
// ---------- road paint
/** painted lines away from the streets: [x0,z0,x1,z1,width] */
export const LINES=[];
let eT=null,rT=null,pT=null;const nodeRoads=[];
function edgeTiles(){const[ts,nx,ny]=D.gtile;eT=Array.from({length:nx*ny},()=>[]);rT=Array.from({length:nx*ny},()=>[]);pT=Array.from({length:nx*ny},()=>[]);D.e_len=new Float32Array(D.e_n.length);
  for(let e=0;e<D.e_n.length;e++){let L=0;const a=D.e_vo[e],b=D.e_vo[e+1];const seen=new Set();for(let v=a;v<b;v++){if(v>a)L+=Math.hypot(D.e_x[v]-D.e_x[v-1],D.e_y[v]-D.e_y[v-1])*.1;const x0=D.e_x[v]*.1,y0=D.e_y[v]*.1,x1=v+1<b?D.e_x[v+1]*.1:x0,y1=v+1<b?D.e_y[v+1]*.1:y0;const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/40));for(let k=0;k<=n;k++){const i=Math.floor((x0+(x1-x0)*k/n)/ts),j=Math.floor((y0+(y1-y0)*k/n)/ts);if(i>=0&&j>=0&&i<nx&&j<ny)seen.add(j*nx+i);}}D.e_len[e]=L;if(D.e_c[e]<9)for(const t of seen)eT[t].push(e);else if(D.e_c[e]<13)for(const t of seen)pT[t].push(e);if(D.e_c[e]===15&&!D.e_lev[e])for(const t of seen)rT[t].push(e);
    if(D.e_c[e]<8)for(const n of[D.e_a[e],D.e_b[e]])(nodeRoads[n]||(nodeRoads[n]=[])).push(e);}
  D.zT=Array.from({length:nx*ny},()=>[]);for(let i=0;i<D.z_x.length;i++){const a=Math.floor(D.z_x[i]*.1/ts),b=Math.floor(D.z_y[i]*.1/ts);if(a>=0&&b>=0&&a<nx&&b<ny)D.zT[b*nx+a].push(i);}
  D.yE=new Map();for(let i=0;i<D.y_e.length;i++)D.yE.set(D.y_e[i],i);D.sE=new Map();for(let i=0;i<D.s_e.length;i++){const l=D.sE.get(D.s_e[i]);l?l.push(i):D.sE.set(D.s_e[i],[i]);}}
/** point on edge e at distance s: writes x,y(up),z,dx,dz into o */
export function edgeAt(e,s,o){const a=D.e_vo[e],b=D.e_vo[e+1];let v=a;for(;v<b-2;v++){const l=Math.hypot(D.e_x[v+1]-D.e_x[v],D.e_y[v+1]-D.e_y[v])*.1;if(s<=l)break;s-=l;}
  const X0=D.e_x[v]*.1,Y0=D.e_y[v]*.1,X1=D.e_x[v+1]*.1,Y1=D.e_y[v+1]*.1,l=Math.hypot(X1-X0,Y1-Y0)||1e-6,t=Math.max(-.2,Math.min(1.2,s/l));o.x=D.x0+X0+(X1-X0)*t;o.z=-(D.y0+Y0+(Y1-Y0)*t);o.dx=(X1-X0)/l;o.dz=-(Y1-Y0)/l;
  const zo=D.e_zo[e];if(zo>=0){const q=zo+(v-a),tt=Math.max(0,Math.min(1,t));o.y=(D.e_z[q]*(1-tt)+D.e_z[q+1]*tt)*.01-SINK;}else o.y=terrain(o.x,o.z)-SINK;return o;}
const ea={},eb={};
function marks(t,b){const[ts,nx]=D.gtile,X0=D.x0+(t%nx)*ts,Y0=D.y0+(t/nx|0)*ts;const inT=(x,z)=>x>=X0&&x<X0+ts&&-z>=Y0&&-z<Y0+ts;
  const quad=(x,z,dx,dz,l,w,L,f,yo=0)=>{const px=-dz*w/2,pz=dx*w/2;const q=[[x-px,z-pz],[x+dx*l-px,z+dz*l-pz],[x+dx*l+px,z+dz*l+pz],[x+px,z+pz]];const o=b.n;for(const p of q)b.v(p[0],terrain(p[0],p[1])-SINK+.014+yo,p[1],L,0,1,0,f);b.I.push(o,o+2,o+1,o,o+3,o+2);};
  for(const e of eT[t]){if(D.e_lev[e])continue;const c=D.e_c[e],w=D.e_w[e]*.1,L=D.e_len[e],one=D.e_one[e];if(c>5||c===5&&w<6.4)continue;
    let s0=0,s1=L;for(const[n,st] of[[D.e_a[e],1],[D.e_b[e],0]]){const r=nodeRoads[n];if(r&&r.length>2){let m=0;for(const k of r)if(k!==e)m=Math.max(m,D.e_w[k]*.05);if(st)s0=m+1.6;else s1=L-m-1.6;}}if(s1-s0<3)continue;
    const line=(off,dash,gap,lw,L_=S.plain,f=1,yo=0)=>{for(let s=s0;s<s1-.4;s+=dash+gap){const l=Math.min(dash,s1-s);edgeAt(e,s,ea);if(!inT(ea.x,ea.z))continue;edgeAt(e,s+l,eb);const dx=eb.x-ea.x,dz=eb.z-ea.z,q=Math.hypot(dx,dz)||1;const x=ea.x-ea.dz*off,z=ea.z+ea.dx*off,x2=eb.x-eb.dz*off,z2=eb.z+eb.dx*off,l2=Math.hypot(x2-x,z2-z)||1;quad(x,z,(x2-x)/l2,(z2-z)/l2,l2+(gap?0:.03),lw,L_,f,yo);}};
    if(c<=1){const n=Math.max(1,Math.round(w/3.5));line(w/2-.35,4.5,0,.16);line(-w/2+.35,4.5,0,.16);for(let k=1;k<n;k++)line(-w/2+k*w/n,3,6,.14);}
    else if(c<=3){if(one){const n=Math.max(1,Math.round(w/3.4));for(let k=1;k<n;k++)line(-w/2+k*w/n,3,3,.12);}else{const n=Math.round(w/3.3);if(n>=4){line(.1,4.5,0,.1);line(-.1,4.5,0,.1);line(w/4,3,3,.1);line(-w/4,3,3,.1);}else line(0,3,3,.12);}line(w/2-.2,4.5,0,.1);line(-w/2+.2,4.5,0,.1);}
    else if(c===4&&w>=6.2&&!one){for(const k of[-1,1]){line(k*(w/2-.78),4.5,0,1.5,S.cyc,0);line(k*(w/2-1.58),1,1,.1,S.plain,1,.004);}}
    else if(c===5)line(0,1.2,2.4,.1);
    const st=D.sE.get(e);if(st)for(const i of st){edgeAt(e,D.s_s[i]*.1,ea);if(inT(ea.x,ea.z)){const d=D.s_d[i],hw=one?w/2:w/4,cx=one?0:d*w/4;quad(ea.x-ea.dz*(cx-hw+.15),ea.z+ea.dx*(cx-hw+.15),-ea.dz,ea.dx,hw*2-.3,.35,S.plain,1,.004);}}
    const y=D.yE.get(e);if(y!==undefined){edgeAt(e,D.y_s[y]*.1,ea);if(inT(ea.x,ea.z)){const d=D.y_d[y],hw=(one?w:w/2)-.3,o0=one?-w/2+.15:d>0?.15:-w/2+.15;for(let k=0;k<hw-.4;k+=.75){const a=o0+k,P=(s,o)=>[ea.x+ea.dx*s*d-ea.dz*o,ea.z+ea.dz*s*d+ea.dx*o];const q=[P(.3,a),P(.3,a+.5),P(-.4,a+.25)],i=b.n;for(const p of q)b.v(p[0],terrain(p[0],p[1])-SINK+.018,p[1],S.plain,0,1,0,1);b.I.push(i,i+1,i+2,i,i+2,i+1);}}}
  }
  // railway: sleepers and two raised rails per track
  for(const e of rT[t]){const L=D.e_len[e];for(let s=.3;s<L;s+=.72){edgeAt(e,s,ea);if(!inT(ea.x,ea.z))continue;const px=-ea.dz,pz=ea.dx;quad(ea.x-px*1.28,ea.z-pz*1.28,px,pz,2.56,.25,S.asph,0,SINK+.05);}
    for(let s=0;s<L-.05;s+=6){const l=Math.min(6,L-s);edgeAt(e,s,ea);if(!inT(ea.x,ea.z))continue;edgeAt(e,s+l,eb);const dx=eb.x-ea.x,dz=eb.z-ea.z,q=Math.hypot(dx,dz)||1,ux=dx/q,uz=dz/q,px=-uz,pz=ux;for(const o of[-.75,.75]){const A=[ea.x+px*o,ea.z+pz*o],B=[eb.x+px*o,eb.z+pz*o],ya=terrain(A[0],A[1]),yb=terrain(B[0],B[1]),h=.20,w=.045;const Q=(p,yy,k,a)=>b.v(p[0]+px*w*k,yy+a,p[1]+pz*w*k,S.metal,a>.1?0:px*k,a>.1?1:.2,a>.1?0:pz*k,0);
        let i=Q(A,ya,-1,h);Q(B,yb,-1,h);Q(B,yb,1,h);Q(A,ya,1,h);b.I.push(i,i+2,i+1,i,i+3,i+2);for(const k of[-1,1]){i=b.v(A[0]+px*w*k,ya,A[1]+pz*w*k,S.metal,px*k,.1,pz*k,0);b.v(B[0]+px*w*k,yb,B[1]+pz*w*k,S.metal,px*k,.1,pz*k,0);b.v(B[0]+px*w*k,yb+h,B[1]+pz*w*k,S.metal,px*k,.1,pz*k,0);b.v(A[0]+px*w*k,ya+h,A[1]+pz*w*k,S.metal,px*k,.1,pz*k,0);k>0?b.I.push(i,i+2,i+1,i,i+3,i+2):b.I.push(i,i+1,i+2,i,i+2,i+3);}}}}
  for(const[x0,z0,x1,z1,w]of LINES)if(inT((x0+x1)/2,(z0+z1)/2)){const l=Math.hypot(x1-x0,z1-z0);quad(x0,z0,(x1-x0)/l,(z1-z0)/l,l,w,S.plain,1,SINK);}
  for(const i of D.zT[t]){if(!(D.z_k[i]&1)||D.z_k[i]&2)continue;const x=D.x0+D.z_x[i]*.1,z=-(D.y0+D.z_y[i]*.1),a=D.z_a[i]/256*Math.PI*2,dx=Math.cos(a),dz=-Math.sin(a),w=D.z_w[i]*.1;const n=Math.max(2,Math.floor((w-.3)/1.0));for(let k=0;k<n;k++){const o=-w/2+(k+.5)*w/n;quad(x-dz*o-dx*1.7,z+dx*o-dz*1.7,dx,dz,3.4,.5,S.plain,1,.006);}}
}
// ---------- streaming
const q0=[];
export const nearTiles=near;
export function groundUpdate(x,z,R,budget){
  const[ts,nx,ny]=D.gtile,ci=Math.floor((x-D.x0)/ts),cj=Math.floor((-z-D.y0)/ts),k=Math.ceil(R/ts);q0.length=0;
  for(let j=cj-k;j<=cj+k;j++)for(let i=ci-k;i<=ci+k;i++){if(i<0||j<0||i>=nx||j>=ny)continue;const cx=D.x0+(i+.5)*ts-x,cz=-(D.y0+(j+.5)*ts)-z,d=Math.hypot(Math.max(0,Math.abs(cx)-ts/2),Math.max(0,Math.abs(cz)-ts/2));if(d<R){const t=j*nx+i;if(!near.has(t))q0.push([d,t]);}}
  let ch=false;if(q0.length){q0.sort((a,b)=>a[0]-b[0]);const t0=performance.now();for(const[d,t]of q0){near.set(t,buildTile(t));mask[t]=255;ch=true;if(performance.now()-t0>budget)break;}}
  for(const[t,o]of near){const cx=D.x0+(t%nx+.5)*ts-x,cz=-(D.y0+((t/nx|0)+.5)*ts)-z;if(Math.hypot(Math.max(0,Math.abs(cx)-ts/2),Math.max(0,Math.abs(cz)-ts/2))>R+70){for(const m of[o.g,o.m])if(m){G.scene.remove(m);m.geometry.dispose();}near.delete(t);mask[t]=0;ch=true;break;}}
  if(ch)maskTex.needsUpdate=true;return q0.length;
}
/** surface material under a point: 0 hole, 255 water, else layer+1, -1 not loaded */
export function surfAt(x,z){const[ts,nx]=D.gtile,u=x-D.x0,v=-z-D.y0,i=Math.floor(u/ts),j=Math.floor(v/ts),o=near.get(j*nx+i);if(!o)return -1;return o.ras[Math.min(RS-1,((v-j*ts)*2)|0)*RS+Math.min(RS-1,((u-i*ts)*2)|0)];}
// ---------- water
const W=[];
function waterPolys(){for(let p=0;p<D.w_k.length;p++){const r=[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let k=D.w_ro[p];k<D.w_ro[p+1];k++){const a=[];for(let v=D.w_vo[k];v<D.w_vo[k+1];v++){const x=D.w_x[v]*.05+D.x0,y=D.w_y[v]*.05+D.y0;a.push([x,y,D.w_z[v]*.01,D.w_f[v]]);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}r.push(a);}W.push({k:D.w_k[p],r,x0,y0,x1,y1,i:p});}}
function waterRaster(t,ox,oy,ras){for(const w of W){if(w.x1<ox||w.y1<oy||w.x0>ox+100||w.y0>oy+100)continue;for(let j=0;j<RS;j++){const y=oy+(j+.5)/2;if(y<w.y0||y>w.y1)continue;const xs=[];for(const r of w.r)for(let i=0,n=r.length;i<n;i++){const a=r[i],b=r[(i+1)%n];if((y<a[1])!==(y<b[1]))xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));}xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2){const i0=Math.max(0,Math.ceil((xs[k]-ox)*2-.5)),i1=Math.min(RS-1,Math.floor((xs[k+1]-ox)*2-.5));for(let i=i0;i<=i1;i++)if(!ras[j*RS+i])ras[j*RS+i]=255;}}}}
/** water level at a point, or null */
export function waterAt(x,z){const y=-z;for(const w of W){if(x<w.x0||x>w.x1||y<w.y0||y>w.y1)continue;let c=false;for(const r of w.r)for(let i=0,n=r.length,j=n-1;i<n;j=i++){const a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}if(c){if(w.k<3)return w.r[0][0][2];let bd=1e9,h=0;for(const r of w.r)for(const p of r){const d=(p[0]-x)**2+(p[1]-y)**2;if(d<bd){bd=d;h=p[2];}}return h;}}return null;}
/** where a line from a to b meets the 5 m height grid, 0..1: the ground mesh has its corners there too, so nothing shows between the two */
function gridSteps(a,b){const o=[0,1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(const k of[0,1]){const g0=k?D.y0:D.x0,p=(a[k]-g0)/CL,q=(b[k]-g0)/CL;if(Math.abs(q-p)<1e-6)continue;for(let i=Math.ceil(Math.min(p,q));i<=Math.floor(Math.max(p,q));i++){const t=(i-p)/(q-p);if(t*L>.15&&(1-t)*L>.15)o.push(t);}}o.sort((x,y)=>x-y);return o.filter((t,i)=>!i||t===1||(t-o[i-1])*L>.1);}
export let waterMat=null;
export function initWater(){waterPolys();const pos=[],kk=[],id=[];const mb=new MB(0,0,4);
  const banks=new Map(),bank=(x,y)=>{const i=Math.floor((x-D.x0)/600),j=Math.floor((y-D.y0)/600),k=j*20+i;let m=banks.get(k);if(!m)banks.set(k,m=new MB(D.x0+(i+.5)*600,-(D.y0+(j+.5)*600),2048));return m;};
  for(const w of W){const o=pos.length/3,c=[],h=[];w.r.forEach((r,i)=>{const a=r.map(p=>{pos.push(p[0],p[2],-p[1]);kk.push(w.k===0?1:w.k===1?.6:w.k===3?.5:.35);return new T.Vector2(p[0],p[1]);});i?h.push(a):c.push(...a);});for(const t of triangulate(c,h)){id.push(o+t[0],o+t[1],o+t[2]);}
    for(const r of w.r){const rn=r.length,bn=r.map((p,i)=>{const a=r[(i+rn-1)%rn],b=r[(i+1)%rn],l0=Math.hypot(p[0]-a[0],p[1]-a[1])||1,l1=Math.hypot(b[0]-p[0],b[1]-p[1])||1;let x=-(p[1]-a[1])/l0-(b[1]-p[1])/l1,y=(p[0]-a[0])/l0+(b[0]-p[0])/l1;const l=Math.hypot(x,y)||1;const k=Math.min(1.8,2/l);return[x/l*k,y/l*k];});for(let i=0,n=rn;i<n;i++){const a=r[i],b=r[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05||a[0]<D.box[0]+1||a[0]>D.box[2]-1||a[1]<D.box[1]+1||a[1]>D.box[3]-1&&b[1]>D.box[3]-1)continue;const m=bank(a[0],a[1]),cut=gridSteps(a,b);
      // inward normal of the land side = towards the water; ring is ccw for the outer edge so water lies left
      const nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L;for(let q=0;q<cut.length-1;q++){const s0=cut[q],s1=cut[q+1],x0=a[0]+(b[0]-a[0])*s0,y0=a[1]+(b[1]-a[1])*s0,x1=a[0]+(b[0]-a[0])*s1,y1=a[1]+(b[1]-a[1])*s1,h0=terrain(x0,-y0),h1=terrain(x1,-y1),wl=a[2],d=Math.max(h0,h1)-wl;
        if(a[3]&&d>.35){m.mat(w.k===0?S.ashlar:S.brick2,...(w.k===0?[.56,.55,.52]:[.44,.36,.31]));m.gy=wl-1;m.quad([x1,wl-1.6,-y1],[x0,wl-1.6,-y0],[x0,h0+.02,-y0],[x1,h1+.02,-y1]);m.mat(S.conc,.62,.61,.58);const e=.42;m.quad([x0,h0+.10,-y0],[x1,h1+.10,-y1],[x1-nx*e,h1+.10,-(y1-ny*e)],[x0-nx*e,h0+.10,-(y0-ny*e)]);m.quad([x1,h1-.12,-y1],[x0,h0-.12,-y0],[x0,h0+.10,-y0],[x1,h1+.10,-y1]);}
        else{const A=bn[i],B=bn[(i+1)%n],e0=Math.min(3.2,.8+Math.max(0,h0-wl)*1.1),e1=Math.min(3.2,.8+Math.max(0,h1-wl)*1.1);const ix=(s,e)=>[(A[0]+(B[0]-A[0])*s)*e,(A[1]+(B[1]-A[1])*s)*e],p=ix(s0,e0),z=ix(s1,e1);m.mat(S.grass,.5,.5,.45);m.gy=wl;m.quad([x1+z[0],wl-.5,-(y1+z[1])],[x0+p[0],wl-.5,-(y0+p[1])],[x0,h0,-y0],[x1,h1,-y1]);
          // a flap that goes under the land, for spots where the outlines of land and water differ a little
          const u=ix(s0,-1),v=ix(s1,-1);m.gy=1e3;m.quad([x1,h1,-y1],[x0,h0,-y0],[x0+u[0],terrain(x0+u[0],-(y0+u[1]))-.06,-(y0+u[1])],[x1+v[0],terrain(x1+v[0],-(y1+v[1]))-.06,-(y1+v[1])]);}}}}}
  for(const m of banks.values())m.build(G.scene,{near:false});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('k',new T.Float32BufferAttribute(kk,1));g.setIndex(id);
  waterMat=mat(`in vec3 position;in float k;out vec3 vP;out float vK;void main(){vP=position;vK=k;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  `in vec3 vP;in float vK;uniform sampler2D uRef;uniform mat4 uRefM;uniform float uRefOn;
  vec3 wn(vec2 p,float a){float t=uTime;vec2 d=vec2(0.);d+=(texture(uNoise,p*.031+vec2(-.003,.010)*t).rg-.47)*.35;d+=(texture(uNoise,p*.12+vec2(.017,.026)*t).gb-.47)*.75;d+=(texture(uNoise,p*.43+vec2(-.06,.055)*t).gb-.47)*.8;d+=(texture(uNoise,p*1.3+vec2(.12,-.10)*t).bb-.47)*.4;return normalize(vec3(d.x*a,1.,d.y*a));}
  void main(){vec3 V=cameraPosition-vP;float dist=length(V);V/=dist;float a=.30*vK/(1.+dist*.004);vec3 n=wn(vP.xz,a);float sh=shadow(vP,vec3(0.,1.,0.));vec3 R=reflect(-V,n);R.y=abs(R.y)+.01;
   float f=.025+.975*pow(1.-max(dot(n,V),0.),5.);vec3 deep=lin(mix(vec3(.20,.24,.17),vec3(.19,.255,.225),vK));vec3 am=uSkyA*.9+uSunC*(.25+.35*sh)*max(uSun.y,0.);vec3 c=deep*am;
   vec3 rc=skyCol(R);if(uRefOn>.5&&vK>.9){vec4 q=uRefM*vec4(vP,1.);vec2 u=q.xy/q.w*.5+.5+n.xz*vec2(.10,.16);vec4 r=texture(uRef,clamp(u,.002,.998));rc=mix(rc,r.rgb*r.rgb*4.,r.a);}
   c=mix(c,rc,f);float s=max(dot(reflect(-uSun,normalize(mix(vec3(0.,1.,0.),n,.8))),V),0.);c+=uSunC*(pow(s,420.)*2.2+pow(s,60.)*.10)*sh;c+=lamps(vP,vec3(0.,1.,0.),0.)*.05;vec2 g=vP.xz+n.xz*6.;c+=texture(uGl,((g+R.xz*14.)-uGlR.xy)*uGlR.zw).rgb*uEnv.w*.55*f;
   o=fin(c,vP);}`,{uRef:{value:null},uRefM:{value:new T.Matrix4()},uRefOn:{value:0}});
  const m=new T.Mesh(g,waterMat);m.frustumCulled=false;m.renderOrder=12;still(m);G.scene.add(m);G.water=m;}
// ---------- bridges and tunnels
export const decks=[];const dH=new Map(),DC=30;
const inRings=(rs,x,y)=>{let c=false;for(const r of rs)for(let i=0,n=r.length,j=n-1;i<n;j=i++){const a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const segsOf=(d,x,y)=>{const l=dH.get(Math.floor(x/DC)*4096+Math.floor(y/DC));if(l)for(const e of l)if(e[0]===d)return e[1];return d.seg;};
export function deckH(d,x,y,cell){let bd=1e9,h=0,hit=null;const L=cell||segsOf(d,x,y);for(const s of L){const dx=s[3]-s[0],dy=s[4]-s[1],l=dx*dx+dy*dy||1e-9;let t=((x-s[0])*dx+(y-s[1])*dy)/l;t=t<0?0:t>1?1:t;const q=Math.hypot(s[0]+dx*t-x,s[1]+dy*t-y),e=Math.max(0,q-s[6])+q*.02;if(e<bd){bd=e;h=s[2]+(s[5]-s[2])*t;hit=s;}}d.hit=hit;return h;}
export const CUSTOM=new Set();   // deck indices drawn by hand
/** short ramps by hand: where a quay path meets a walkway a metre higher. [x,y,height, x,y,height, half width], north is +y */
const RAMPS=[[163.4,549.5,4.86,167.2,536.9,5.86,3.2],[177.4,515.5,4.72,168.9,530.6,5.86,2.8]];
/** tunnel mouths in a cliff [x,y,reach], north is +y: instead of an open cutting a concrete sleeve sticks out of the rock. The same list is in tools/common.py */
const SLEEVE=[[-689.1,-1690.4,6],[-680.5,-1693.8,6],[-684.7,-1681.8,5]];
const sleeved=(d,x,y)=>!!d.slv&&d.slv.some(s=>(x-s[0])**2+(y-s[1])**2<s[2]*s[2]);
export function initDecks(){const mbs=new Map(),mbOf=(x,y)=>{const i=Math.floor((x-D.x0)/500),j=Math.floor((y-D.y0)/500),k=j*20+i;let m=mbs.get(k);if(!m)mbs.set(k,m=new MB(D.x0+(i+.5)*500,-(D.y0+(j+.5)*500),4096));return m;};
  for(let i=0;i<D.d_l.length;i++){const d={i,lev:D.d_l[i],rs:[],fl:[],seg:[],es:[]};let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let r=D.d_ro[i];r<D.d_ro[i+1];r++){const a=[],f=[];for(let v=D.d_vo[r];v<D.d_vo[r+1];v++){const x=D.d_x[v]*.05+D.x0,y=D.d_y[v]*.05+D.y0;a.push([x,y]);f.push(D.d_f[v]);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}d.rs.push(a);d.fl.push(f);}
    d.big=false;for(let k=D.d_eo[i];k<D.d_eo[i+1];k++){const e=D.d_e[k];d.es.push(e);const c=D.e_c[e],w=D.e_w[e]*.05;if(c<9)d.big=true;if(c===15)d.rail=true;for(let v=D.e_vo[e],z=D.e_zo[e];v<D.e_vo[e+1]-1;v++,z++)d.seg.push([D.e_x[v]*.1+D.x0,D.e_y[v]*.1+D.y0,D.e_z[z]*.01,D.e_x[v+1]*.1+D.x0,D.e_y[v+1]*.1+D.y0,D.e_z[z+1]*.01,w,c,e]);}
    d.box=[x0,y0,x1,y1];decks.push(d);if(d.lev<0&&!d.big){d.slv=SLEEVE.filter(s=>s[0]>x0-1.5&&s[0]<x1+1.5&&s[1]>y0-1.5&&s[1]<y1+1.5);if(!d.slv.length)d.slv=null;}
    for(let a=Math.floor(x0/DC);a<=Math.floor(x1/DC);a++)for(let b=Math.floor(y0/DC);b<=Math.floor(y1/DC);b++){const S_=d.seg.filter(s=>{const e=s[6]+DC;return Math.max(s[0],s[3])>a*DC-e&&Math.min(s[0],s[3])<(a+1)*DC+e&&Math.max(s[1],s[4])>b*DC-e&&Math.min(s[1],s[4])<(b+1)*DC+e;});if(!S_.length)continue;const k=a*4096+b;let l=dH.get(k);if(!l)dH.set(k,l=[]);l.push([d,S_]);}
  }
  RAMPS.forEach((r,k)=>{const dx=r[3]-r[0],dy=r[4]-r[1],l=Math.hypot(dx,dy),nx=-dy/l*r[6],ny=dx/l*r[6],R=[[r[0]-nx,r[1]-ny],[r[3]-nx,r[4]-ny],[r[3]+nx,r[4]+ny],[r[0]+nx,r[1]+ny]],X=R.map(p=>p[0]),Y=R.map(p=>p[1]),d={i:-1-k,lev:1,ramp:r,rs:[R],fl:[[1,0,1,0]],es:[],big:false,seg:[[...r.slice(0,6),r[6],10,-1]],box:[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]};decks.push(d);for(let a=Math.floor(d.box[0]/DC);a<=Math.floor(d.box[2]/DC);a++)for(let b=Math.floor(d.box[1]/DC);b<=Math.floor(d.box[3]/DC);b++){const q=a*4096+b;let c=dH.get(q);if(!c)dH.set(q,c=[]);c.push([d,d.seg]);}});
  for(const d of decks)if(d.lev>0)joins(d);
  for(const d of decks){d.lev<0?crossings(d):drops(d);if(!CUSTOM.has(d.i))d.lev>0?bridge(d,mbOf):tunnel(d,mbOf);}
  for(const m of mbs.values())m.build(G.scene,{far:true});}
const SG=(ax,ay,bx,by,cx,cy)=>(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
/** find the streets that run over a tunnel; walls below them must not stick out. Long walls there are cut in short pieces */
function crossings(d){d.over=[];const own=new Set(d.es),nd=new Set(d.es.flatMap(e=>[D.e_a[e],D.e_b[e]])),seen=new Set(),ts=100,cov=(X,Y,z)=>z===null?terrain(X,-Y)-deckH(d,X,Y)>1.9:z-terrain(X,-Y)<1.7;
  for(let x=d.box[0]-6;x<d.box[2]+ts;x+=ts)for(let y=d.box[1]-6;y<d.box[3]+ts;y+=ts)for(const e of edgesNear(Math.min(x,d.box[2]+6),-Math.min(y,d.box[3]+6))||[]){if(seen.has(e)||own.has(e)||D.e_lev[e]<0||D.e_c[e]===15||nd.has(D.e_a[e])||nd.has(D.e_b[e]))continue;seen.add(e);const hw=D.e_w[e]*.05+.45,lv=D.e_lev[e];
    for(let v=D.e_vo[e],k=D.e_zo[e];v<D.e_vo[e+1]-1;v++,k++){const p=[D.e_x[v]*.1+D.x0,D.e_y[v]*.1+D.y0],q=[D.e_x[v+1]*.1+D.x0,D.e_y[v+1]*.1+D.y0],z=lv?(D.e_z[k]+D.e_z[k+1])*.005:null;let hit=false;
      d.rs.forEach((r,ri)=>{for(let i=0,n=r.length;i<n&&!hit;i++){if(!d.fl[ri][i])continue;const a=r[i],b=r[(i+1)%n];if(SG(a[0],a[1],b[0],b[1],p[0],p[1])*SG(a[0],a[1],b[0],b[1],q[0],q[1])<0&&SG(p[0],p[1],q[0],q[1],a[0],a[1])*SG(p[0],p[1],q[0],q[1],b[0],b[1])<0&&Math.abs((b[0]-a[0])*(q[1]-p[1])-(b[1]-a[1])*(q[0]-p[0]))>.45*Math.hypot(b[0]-a[0],b[1]-a[1])*Math.hypot(q[0]-p[0],q[1]-p[1])&&cov((a[0]+b[0])/2,(a[1]+b[1])/2,z))hit=true;}});
      const X=(p[0]+q[0])/2,Y=(p[1]+q[1])/2;if(hit)d.over.push([p[0],p[1],q[0],q[1],hw,lv?2:1,e]);}}
  if(!d.over.length)return;
  d.rs=d.rs.map((r,ri)=>{const o=[],f=[];for(let i=0,n=r.length;i<n;i++){const a=r[i],b=r[(i+1)%n],fl=d.fl[ri][i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);let k=1;if(fl&&l>2.2&&d.over.some(s=>{const m=s[4]+4;return Math.min(a[0],b[0])<Math.max(s[0],s[2])+m&&Math.max(a[0],b[0])>Math.min(s[0],s[2])-m&&Math.min(a[1],b[1])<Math.max(s[1],s[3])+m&&Math.max(a[1],b[1])>Math.min(s[1],s[3])-m;}))k=Math.min(60,Math.ceil(l/1.4));for(let j=0;j<k;j++){o.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k]);f.push(fl);}}d.fl[ri]=f;return o;});}
/** where a street leaves a bridge ramp sideways its edge has no wall */
function joins(d){const own=new Set(d.es),seen=new Set(),ts=100,L=[],nd=new Set();for(const e of d.es){nd.add(D.e_a[e]);nd.add(D.e_b[e]);}
  for(let x=d.box[0]-6;x<d.box[2]+ts;x+=ts)for(let y=d.box[1]-6;y<d.box[3]+ts;y+=ts)for(const pa of[0,1])for(const e of edgesNear(Math.min(x,d.box[2]+6),-Math.min(y,d.box[3]+6),pa)||[]){if(seen.has(e)||own.has(e)||D.e_lev[e]||D.e_c[e]===15)continue;seen.add(e);const lim=D.e_c[e]<9?1.35:.85;
    for(let v=D.e_vo[e];v<D.e_vo[e+1]-1;v++){const p=[D.e_x[v]*.1+D.x0,D.e_y[v]*.1+D.y0],q=[D.e_x[v+1]*.1+D.x0,D.e_y[v+1]*.1+D.y0];let hit=false;d.rs.forEach((r,ri)=>{for(let i=0,n=r.length;i<n&&!hit;i++){if(!d.fl[ri][i])continue;const a=r[i],b=r[(i+1)%n];if(SG(a[0],a[1],b[0],b[1],p[0],p[1])*SG(a[0],a[1],b[0],b[1],q[0],q[1])<0){const u=SG(p[0],p[1],q[0],q[1],a[0],a[1]),w=SG(p[0],p[1],q[0],q[1],b[0],b[1]);if(u*w<0){const t=u/(u-w),X=a[0]+(b[0]-a[0])*t,Y=a[1]+(b[1]-a[1])*t;if(Math.abs(deckH(d,X,Y)-terrain(X,-Y))<lim)hit=true;}}}});if(hit)L.push([p[0],p[1],q[0],q[1],D.e_w[e]*.05+.2,1.6]);else if(v===D.e_vo[e]&&nd.has(D.e_a[e])||v===D.e_vo[e+1]-2&&nd.has(D.e_b[e]))L.push([p[0],p[1],q[0],q[1],D.e_w[e]*.05+.2,.6]);}}   // a street that turns off right at the end of the bridge
  if(!d.ramp)for(const r of RAMPS)if(r[3]>d.box[0]&&r[3]<d.box[2]&&r[4]>d.box[1]&&r[4]<d.box[3])L.push([r[0],r[1],r[3],r[4],r[6]-.2,9]);
  if(!L.length)return;const at=(x,y)=>{let m=0;for(const s of L){if(s[5]<=m)continue;const dx=s[2]-s[0],dy=s[3]-s[1],l=dx*dx+dy*dy||1e-9;let t=((x-s[0])*dx+(y-s[1])*dy)/l;t=t<0?0:t>1?1:t;if(Math.hypot(s[0]+dx*t-x,s[1]+dy*t-y)<s[4])m=s[5];}return m;};
  d.rs=d.rs.map((r,ri)=>{const o=[],f=[];for(let i=0,n=r.length;i<n;i++){const a=r[i],b=r[(i+1)%n],fl=d.fl[ri][i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);let k=1;if(fl&&l>1.3&&L.some(s=>{const m=s[4]+2;return Math.min(a[0],b[0])<Math.max(s[0],s[2])+m&&Math.max(a[0],b[0])>Math.min(s[0],s[2])-m&&Math.min(a[1],b[1])<Math.max(s[1],s[3])+m&&Math.max(a[1],b[1])>Math.min(s[1],s[3])-m;}))k=Math.min(80,Math.ceil(l));
    for(let j=0;j<k;j++){const X=a[0]+(b[0]-a[0])*(j+.5)/k,Y=a[1]+(b[1]-a[1])*(j+.5)/k;o.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k]);f.push(fl&&Math.abs(deckH(d,X,Y)-terrain(X,-Y))<at(X,Y)?0:fl);}}d.fl[ri]=f;return o;});}
/** an open edge of a bridge with nothing to step on behind it gets its wall after all */
function drops(d){const F={};d.rs=d.rs.map((r,ri)=>{const o=[],f=[];for(let i=0,n=r.length;i<n;i++){const a=r[i],b=r[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d.fl[ri][i]||l<.1){o.push(a);f.push(d.fl[ri][i]);continue;}const nx=(b[1]-a[1])/l*.45,ny=-(b[0]-a[0])/l*.45,m=Math.ceil(l/.6);let was=-1;for(let k=0;k<m;k++){const x=a[0]+(b[0]-a[0])*(k+.5)/m,y=a[1]+(b[1]-a[1])*(k+.5)/m,h=deckH(d,x,y),q=floorAt(x+nx,-(y+ny),h+.3,.75,F).h<h-1?1:0;if(q===was)continue;was=q;o.push([a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m]);f.push(q);}}d.fl[ri]=f;return o;});}
/** 0 free, 1 below a street on the ground, 2 below a bridge; narrow gaps between two streets count as covered */
const under=(d,x,y,pad=0)=>{let near=-1;if(d.over)for(const s of d.over){const dx=s[2]-s[0],dy=s[3]-s[1],l=dx*dx+dy*dy||1e-9;let t=((x-s[0])*dx+(y-s[1])*dy)/l;t=t<0?0:t>1?1:t;const q=Math.hypot(s[0]+dx*t-x,s[1]+dy*t-y)-s[4];if(q<pad)return s[5];if(q<3.4){if(near>=0&&near!==s[6])return s[5];near=s[6];}}return 0;};
/** is this part of a tunnel open to the sky? */
export const openAt=(d,x,y,h=deckH(d,x,y))=>{if(d.slv&&sleeved(d,x,y))return false;const c=terrain(x,-y)-h;if(c>=(d.big?4.2:2.9))return false;const u=under(d,x,y);return!(u===2||u&&c>1.9);};
/** top of a tunnel wall between two ring points: parapet at open parts, below the ground elsewhere. The middle of the road decides which it is, as in step_ground.py (tunnel_cut) */
export function wallTop(d,a,b){const h0=deckH(d,a[0],a[1]),h1=deckH(d,b[0],b[1]),t0=terrain(a[0],-a[1]),t1=terrain(b[0],-b[1]),top=d.big?3.85:2.65,x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,h=deckH(d,x,y),s=d.hit;if(d.slv&&sleeved(d,x,y))return[h0+top+.05,h1+top+.05,0];let X=x,Y=y;if(s){const dx=s[3]-s[0],dy=s[4]-s[1];let t=((x-s[0])*dx+(y-s[1])*dy)/(dx*dx+dy*dy||1e-9);t=t<0?0:t>1?1:t;X=s[0]+dx*t;Y=s[1]+dy*t;}const op=openAt(d,x,y,h)||terrain(X,-Y)-h<3&&openAt(d,X,Y,h);return op?[Math.max(h0+.3,t0+.75),Math.max(h1+.3,t1+.75),1]:[Math.min(h0+top+.05,t0-.2),Math.min(h1+top+.05,t1-.2),0];}
const LAY=c=>c<9?S.asph:c===11?S.cyc:c===15?S.ball:S.slab;
export function surfaces(d,mbOf,fn){const c=d.rs[0].map(p=>new T.Vector2(p[0],p[1])),h=d.rs.slice(1).map(r=>r.map(p=>new T.Vector2(p[0],p[1]))),all=[...c,...h.flat()];for(const t of triangulate(c,h)){let A=all[t[0]],B=all[t[1]],C=all[t[2]];if((B.x-A.x)*(C.y-A.y)-(C.x-A.x)*(B.y-A.y)<0){const w=B;B=C;C=w;}gridCut(A.x,A.y,B.x,B.y,C.x,C.y,d.lev<0&&(d.box[2]-d.box[0])*(d.box[3]-d.box[1])<9000?3:6,(a,n)=>fn(a,n));}}
export function strips(d,m0,yo){for(const e of d.es){const c=D.e_c[e],w=D.e_w[e]*.05,L=LAY(c),n=Math.max(1,Math.ceil(D.e_len[e]/(d.lev<0?2.5:5)));let p=null;const st=c===13;for(let k=0;k<=n;k++){edgeAt(e,k/n*D.e_len[e],ea);const q=[ea.x-ea.dz*w,ea.z+ea.dx*w,ea.x+ea.dz*w,ea.z-ea.dx*w,ea.y+yo];if(p){const m=typeof m0==='function'?m0(ea.x,-ea.z):m0;const gy=d.lev<0&&!openAt(d,ea.x,-ea.z,ea.y+SINK)?1e3:ea.y;m.mat(L,.5,.5,.5);m.gy=gy;m.quad([p[0],p[4],p[1]],[q[0],q[4],q[1]],[q[2],q[4],q[3]],[p[2],p[4],p[3]]);
      if(c<4&&c!==0||c<=1){m.mat(S.plain,.95,.95,.93);m.gy=gy;const lw=.07,u=.012,mid=(a,s)=>[(a[0]+a[2])/2+(a[0]-a[2])/(2*w)*s,(a[1]+a[3])/2+(a[1]-a[3])/(2*w)*s];const ln=(s)=>{const a=mid(p,s-lw),b=mid(q,s-lw),c_=mid(q,s+lw),f=mid(p,s+lw);m.quad([a[0],p[4]+u,a[1]],[f[0],p[4]+u,f[1]],[c_[0],q[4]+u,c_[1]],[b[0],q[4]+u,b[1]]);};if(k%2&&w>2.6)ln(0);ln(w-.25);ln(-w+.25);}}p=q;}}}
/** what lies on this piece of a bridge or tunnel floor: the paving of the street it belongs to */
const layAt=(d,a,n)=>{if(d.big)return S.asph;let x=0,y=0;for(let k=0;k<n;k++){x+=a[k*2]/n;y+=a[k*2+1]/n;}deckH(d,x,y);const s=d.hit;if(!s)return;const dx=s[3]-s[0],dy=s[4]-s[1],l=dx*dx+dy*dy||1e-9;let t=((x-s[0])*dx+(y-s[1])*dy)/l;t=t<0?0:t>1?1:t;return Math.hypot(s[0]+dx*t-x,s[1]+dy*t-y)<s[6]+.6?LAY(s[7]):undefined;};
/** a ramp that lies on a side slope has no ground below it (step_ground.py, deck_cut): its lower side needs a wall. Returns the foot of that wall between two ring points, or null */
export function foot(d,a,b){const th=d.big?1.0:d.rail?1.2:.45,x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,h=deckH(d,x,y),s=d.hit;if(!s||terrain(x,-y)>h-th-.1)return null;
  const dx=s[3]-s[0],dy=s[4]-s[1],l=dx*dx+dy*dy||1e-9,q=Math.sqrt(l);let t=((x-s[0])*dx+(y-s[1])*dy)/l;t=t<0?0:t>1?1:t;let hi=-1e9,lo=1e9;for(const u of[-1,0,1]){const g=terrain(s[0]+dx*t-dy/q*s[6]*u,-(s[1]+dy*t+dx/q*s[6]*u))-h;hi=Math.max(hi,g);lo=Math.min(lo,g);}if(hi<-.42||lo>.9)return null;
  let f=Math.min(terrain(a[0],-a[1]),terrain(b[0],-b[1]))-.5;for(const[o,seg]of decksNear(x,-y)||[])if(o.lev<0&&inRings(o.rs,x,y))f=Math.max(f,deckH(o,x,y,seg)+(o.big?3.85:2.65));return f<h-th?f:null;}
function bridge(d,mbOf){const th=d.big?1.0:d.rail?1.2:.45;
  surfaces(d,mbOf,(a,n)=>{const m=mbOf(a[0],a[1]);m.mat(layAt(d,a,n)??S.tile,.5,.5,.5);const i=m.n;m.gy=deckH(d,a[0],a[1])-SINK;for(let k=0;k<n;k++)m.v(a[k*2],deckH(d,a[k*2],a[k*2+1])-SINK,-a[k*2+1],0,1,0);for(let k=2;k<n;k++)m.tri(i,i+k-1,i+k);
    m.mat(S.conc,.56,.55,.53);const j=m.n;for(let k=0;k<n;k++)m.v(a[k*2],deckH(d,a[k*2],a[k*2+1])-SINK-th,-a[k*2+1],0,-1,0);for(let k=2;k<n;k++)m.tri(j,j+k,j+k-1);});
  strips(d,mbOf,.03);
  d.rs.forEach((r,ri)=>{for(let i=0,n=r.length;i<n;i++){const a=r[i],b=r[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;const m=mbOf(a[0],a[1]),h0=deckH(d,a[0],a[1]),h1=deckH(d,b[0],b[1]),f=d.fl[ri][i],up=f?.16:-SINK,ft=foot(d,a,b)??1e3;m.mat(S.conc,.60,.59,.56);m.gy=Math.min(h0,h1)-5;m.quad([a[0],Math.min(h0-SINK-th,ft),-a[1]],[b[0],Math.min(h1-SINK-th,ft),-b[1]],[b[0],h1+up,-b[1]],[a[0],h0+up,-a[1]]);
    if(f){const nx=(b[1]-a[1])/L*.28,ny=-(b[0]-a[0])/L*.28;m.quad([a[0],h0+up,-a[1]],[b[0],h1+up,-b[1]],[b[0]-nx,h1+up,-(b[1]-ny)],[a[0]-nx,h0+up,-(a[1]-ny)]);m.quad([b[0]-nx,h1-SINK,-(b[1]-ny)],[a[0]-nx,h0-SINK,-(a[1]-ny)],[a[0]-nx,h0+up,-(a[1]-ny)],[b[0]-nx,h1+up,-(b[1]-ny)]);}}});
  // piers
  if(d.big||d.rail)for(const e of d.es){if(D.e_c[e]>8&&D.e_c[e]!==15)continue;const L=D.e_len[e],w=D.e_w[e]*.05,n=Math.floor(L/27);for(let k=1;k<=n;k++){edgeAt(e,(k-.5+ (1-n%1)*0)*L/n,ea);const wl=waterAt(ea.x,ea.z),g=wl!==null?wl-5:terrain(ea.x,ea.z)-1,top=ea.y-th;if(top-Math.max(g,wl??g)<2.6||wl===null&&onRoad(ea.x,ea.z,1.6)||(decksNear(ea.x,ea.z)||[]).some(([o])=>o!==d&&o.lev>0&&inRings(o.rs,ea.x,-ea.z)&&deckH(o,ea.x,-ea.z)<ea.y-1))continue;const m=mbOf(ea.x,-ea.z);m.mat(S.conc,.60,.59,.56);m.gy=g;m.box(ea.x,g,top,ea.z,.55,Math.max(1,w*.72),Math.atan2(ea.dz,ea.dx));}}
}
/** is there a ground level road within its half width + pad? */
export function onRoad(x,z,pad){const[ts,nx]=D.gtile,t=Math.floor((-z-D.y0)/ts)*nx+Math.floor((x-D.x0)/ts);const l=eT[t];if(!l)return false;for(const e of l){if(D.e_lev[e])continue;const r=D.e_w[e]*.05+pad;for(let v=D.e_vo[e];v<D.e_vo[e+1]-1;v++){const ax=D.x0+D.e_x[v]*.1,az=-(D.y0+D.e_y[v]*.1),bx=D.x0+D.e_x[v+1]*.1,bz=-(D.y0+D.e_y[v+1]*.1),dx=bx-ax,dz=bz-az,q=dx*dx+dz*dz||1;let s=((x-ax)*dx+(z-az)*dz)/q;s=s<0?0:s>1?1:s;if(Math.hypot(ax+dx*s-x,az+dz*s-z)<r)return true;}}return false;}
export const edgesNear=(x,z,paths)=>{const[ts,nx,ny]=D.gtile,i=Math.floor((x-D.x0)/ts),j=Math.floor((-z-D.y0)/ts);return i<0||j<0||i>=nx||j>=ny?[]:(paths?pT:eT)[j*nx+i];};
function sleeve(d,s,mbOf,top){let e=-1,rev=false,bd=4;for(const i of d.es)for(const r of[0,1]){edgeAt(i,r?D.e_len[i]:0,ea);const q=Math.hypot(ea.x-s[0],-ea.z-s[1]);if(q<bd){bd=q;e=i;rev=!!r;}}if(e<0)return;
  const w=D.e_w[e]*.05+.2,o=w+.35,len=Math.min(s[2],D.e_len[e]),n=Math.ceil(len/.7),m=mbOf(s[0],s[1]);m.mat(S.conc,.62,.61,.58);let p=null;
  // a quad that faces the direction (x,y,z)
  const face=(a,b,c,f,x,y,z)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];(u[1]*v[2]-u[2]*v[1])*x+(u[2]*v[0]-u[0]*v[2])*y+(u[0]*v[1]-u[1]*v[0])*z>0?m.quad(a,b,c,f):m.quad(f,c,b,a);};
  for(let k=0;k<=n;k++){edgeAt(e,rev?D.e_len[e]-len*k/n:len*k/n,ea);const h=ea.y+SINK,rx=-ea.dz,rz=ea.dx,P=(q,y)=>[ea.x+rx*q,h+y,ea.z+rz*q],q={l0:P(-o,-.6),l1:P(-o,top+.45),r0:P(o,-.6),r1:P(o,top+.45),rx,rz};m.gy=h-4;
    if(k===0){const g=rev?1:-1,x=ea.dx*g,z=ea.dz*g;for(const t of[-1,1])face(P(o*t,-.6),P(w*t,-.6),P(w*t,top+.45),P(o*t,top+.45),x,0,z);face(P(-w,top),P(w,top),P(w,top+.45),P(-w,top+.45),x,0,z);face(P(-w,-.6),P(w,-.6),P(w,-SINK),P(-w,-SINK),x,0,z);}
    else{face(p.l0,q.l0,q.l1,p.l1,-rx,0,-rz);face(p.r0,q.r0,q.r1,p.r1,rx,0,rz);face(p.l1,q.l1,q.r1,p.r1,0,1,0);face(p.l0,q.l0,q.r0,p.r0,0,-1,0);}p=q;}}
function tunnel(d,mbOf){const top=d.big?3.85:2.65,open=(x,y,h)=>openAt(d,x,y,h),ce=(x,y,h)=>{if(d.slv&&sleeved(d,x,y))return h+top;const c=Math.min(h+top,terrain(x,-y)-.25);return under(d,x,y)?c:Math.max(c,h+top-.4);};
  surfaces(d,mbOf,(a,n)=>{const m=mbOf(a[0],a[1]);let cx=0,cy=0;const hs=[];for(let k=0;k<n;k++){cx+=a[k*2]/n;cy+=a[k*2+1]/n;hs.push(deckH(d,a[k*2],a[k*2+1]));}const cv=!open(cx,cy,deckH(d,cx,cy)),ly=layAt(d,a,n);ly===undefined?m.mat(S.conc,.42,.42,.42):m.mat(ly,.5,.5,.5);m.gy=cv?1e3:hs[0]-SINK;const i=m.n;for(let k=0;k<n;k++)m.v(a[k*2],hs[k]-SINK,-a[k*2+1],0,1,0);for(let k=2;k<n;k++)m.tri(i,i+k-1,i+k);
    if(cv){m.mat(S.conc,.50,.49,.47);m.gy=1e3;const j=m.n;for(let k=0;k<n;k++)m.v(a[k*2],ce(a[k*2],a[k*2+1],hs[k]),-a[k*2+1],0,-1,0);for(let k=2;k<n;k++)m.tri(j,j+k,j+k-1);}});
  const sv=d.es;strips(d,mbOf,.03);
  d.rs.forEach((r,ri)=>{for(let i=0,n=r.length;i<n;i++){if(!d.fl[ri][i])continue;const a=r[i],b=r[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;const m=mbOf(a[0],a[1]),h0=deckH(d,a[0],a[1]),h1=deckH(d,b[0],b[1]),t0=terrain(a[0],-a[1]),t1=terrain(b[0],-b[1]),[y0,y1,op]=wallTop(d,a,b);
    m.mat(S.conc,op?.60:.66,op?.59:.65,op?.56:.60);m.gy=op?h0-SINK:1e3;m.quad([b[0],h1-SINK-.1,-b[1]],[a[0],h0-SINK-.1,-a[1]],[a[0],y0,-a[1]],[b[0],y1,-b[1]]);
    if(op){const nx=(b[1]-a[1])/L*.55,ny=-(b[0]-a[0])/L*.55;m.quad([a[0],y0,-a[1]],[a[0]+nx,y0,-(a[1]+ny)],[b[0]+nx,y1,-(b[1]+ny)],[b[0],y1,-b[1]]);m.gy=t0;m.quad([a[0]+nx,t0-.4,-(a[1]+ny)],[b[0]+nx,t1-.4,-(b[1]+ny)],[b[0]+nx,y1,-(b[1]+ny)],[a[0]+nx,y0,-(a[1]+ny)]);}}});
  if(d.slv)for(const s of d.slv)sleeve(d,s,mbOf,top);
  // portal walls and lamps
  for(const e of d.es){const n=Math.floor(D.e_len[e]/9);let was=null;const w=D.e_w[e]*.05+.6;for(let k=0;k<=n*3;k++){edgeAt(e,k/(n*3||1)*D.e_len[e],ea);const cv=!open(ea.x,-ea.z,ea.y+SINK),m=mbOf(ea.x,-ea.z);if(was!==null&&cv!==was){const h=Math.min(ea.y+SINK+top,terrain(ea.x,ea.z)-.25),t=terrain(ea.x,ea.z)+(under(d,ea.x,-ea.z,1)?-.13:.8),px=-ea.dz*w,pz=ea.dx*w;if(t>h){m.mat(S.conc,.62,.61,.58);m.gy=h-6;for(const s of[1,-1])m.quad([ea.x-px*s,h-.1,ea.z-pz*s],[ea.x+px*s,h-.1,ea.z+pz*s],[ea.x+px*s,t,ea.z+pz*s],[ea.x-px*s,t,ea.z-pz*s]);}}was=cv;
      if(cv&&k%3===(d.slv?1:0)){m.mat(S.plain,1,1,1);m.gy=1e3;m.win=250;const h=ce(ea.x,-ea.z,ea.y+SINK)-.06,a=.14,l=1.1,px=-ea.dz*a,pz=ea.dx*a;for(const s of w>3.4?[-w*.5,w*.5]:[0]){const x=ea.x-ea.dz*s,z=ea.z+ea.dx*s;m.quad([x-ea.dx*l-px,h,z-ea.dz*l-pz],[x+ea.dx*l-px,h,z+ea.dz*l-pz],[x+ea.dx*l+px,h,z+ea.dz*l+pz],[x-ea.dx*l+px,h,z-ea.dz*l+pz]);}m.win=0;}}}
}
// ---------- floor query
const F0={h:0,m:0,deck:null,water:false,inside:false,room:null};
/** highest walkable surface not more than a step above y. The answer is one shared object unless you pass your own */
/** raised floors of landmarks in a turned frame: {x,z,c,s,u0,u1,v0,v1,h0,h1,m}, h0 at v0, h1 at v1, m what it feels like under foot */
export const PADS=[];
/** walk-in buildings: {x0,x1,z0,z1, fl:[floors], cut:[convex outlines [x,z] with nothing but rooms below the ground]}. A floor is {x0,x1,z0,z1,p:[[x,z]…],h,m,room} or a slope {…,ax,az,bx,bz,h0,h1} that climbs from a to b, or has fn(x,z) -> height or null */
export const HALLS=[];
const inP=(p,x,z)=>{let c=false;for(let i=0,n=p.length,j=n-1;i<n;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
export const hallAt=(x,z)=>{for(const H of HALLS)if(x>H.x0&&x<H.x1&&z>H.z0&&z<H.z1)return H;return null;};
export function floorAt(x,z,y,step=.75,F=F0){F.deck=null;F.water=false;F.inside=false;F.m=0;F.room=null;let best=-1e9,low=1e9,lowS=null;const s=surfAt(x,z);const t=terrain(x,z),H=hallAt(x,z),cut=!!H&&H.cut.some(c=>inP(c,x,z));
  let gnd=null,hole=cut;if(cut){}else if(s===255||s===-1&&0){const w=waterAt(x,z);gnd=w===null?t:w;if(gnd<=y+step){best=gnd;F.water=w!==null;F.m=0;}low=gnd;}
  else if(s!==0){gnd=t-(s>0&&ROAD[s-1]?SINK:0);if(gnd<=y+step){best=gnd;F.m=s-1;}low=gnd;}
  const l=dH.get(Math.floor(x/DC)*4096+Math.floor(-z/DC));if(l)for(const[d,seg]of l){const b=d.box;if(x<b[0]||x>b[2]||-z<b[1]||-z>b[3]||!inRings(d.rs,x,-z))continue;const h=deckH(d,x,-z,seg)-SINK;if(s===0&&d.lev<0&&!hole&&(sleeved(d,x,-z)||openAt(d,x,-z,h+SINK)))hole=true;if(h<=y+step&&h>best){best=h;F.deck=d;F.water=false;F.m=d.hit?LAY(d.hit[7]):S.conc;F.inside=d.lev<0&&t-h>3;}if(h<low){low=h;lowS=d;}}
  for(const p of PADS){const dx=x-p.x,dz=z-p.z;if(dx*dx+dz*dz>700)continue;const u=dx*p.c-dz*p.s,v=-dx*p.s-dz*p.c;if(u<p.u0||u>p.u1||v<p.v0||v>p.v1)continue;const h=p.h0+(p.h1-p.h0)*(v-p.v0)/(p.v1-p.v0);if(h<=y+step&&h>best){best=h;F.deck=null;F.water=false;F.inside=false;F.m=p.m;}}
  if(H)for(const p of H.fl){if(x<p.x0||x>p.x1||z<p.z0||z>p.z1||!inP(p.p,x,z))continue;let h=p.h;if(p.fn){h=p.fn(x,z);if(h===null)continue;}else if(p.h1!==undefined){const dx=p.bx-p.ax,dz=p.bz-p.az;let k=((x-p.ax)*dx+(z-p.az)*dz)/(dx*dx+dz*dz);k=k<0?0:k>1?1:k;h=p.h0+(p.h1-p.h0)*k;}if(h<=y+step&&h>best){best=h;F.deck=null;F.water=false;F.inside=false;F.m=p.m;F.room=p.room;}if(h<low){low=h;lowS=null;}}
  // no paving here: either the open cutting of a tunnel, or the edge of a ramp that lies on the ground
  if(s===0&&!hole){gnd=t-SINK;if(gnd<=y+step&&gnd>best){best=gnd;F.deck=null;F.water=false;F.inside=false;F.m=0;}if(gnd<low){low=gnd;lowS=null;}}
  if(best<-1e8){best=low>1e8?t:low;F.deck=lowS;}
  F.h=best;return F;}
export const decksNear=(x,z)=>dH.get(Math.floor(x/DC)*4096+Math.floor(-z/DC));
