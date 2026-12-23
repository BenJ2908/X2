// Mesh builder for architecture: one compact vertex format shared by buildings, landmarks, bridges and walls.
import {T,mat,DEPTH_FS,cast,still,U} from './gfx.js';
import {S,C,SCALE,SURF} from './tex.js';
export const YB=60;           // positions store y+60 m
const ringA=r=>{let s=0;for(let i=0,n=r.length,j=n-1;i<n;j=i++)s+=r[j].x*r[i].y-r[i].x*r[j].y;return Math.abs(s)/2;};
/** triangles of an outline with holes. Outlines that touch themselves can come out wrong, so the area is checked and the points are moved by a hair until it fits */
export function triangulate(c,h=[]){const all=h.length?c.concat(...h):c;let A=ringA(c);for(const r of h)A-=ringA(r);const sum=t=>{let s=0;for(const q of t){const a=all[q[0]],b=all[q[1]],d=all[q[2]];s+=Math.abs((b.x-a.x)*(d.y-a.y)-(d.x-a.x)*(b.y-a.y));}return s/2;};
  let best=T.ShapeUtils.triangulateShape(c,h),err=Math.abs(sum(best)-A);const tol=.06+A*.0015;let z=0;
  for(let k=1;k<9&&err>tol;k++){const e=.0025*k,nudge=(r,f)=>{let x=0,y=0;for(const p of r){x+=p.x/r.length;y+=p.y/r.length;}return r.map(p=>new T.Vector2(p.x+(x-p.x)*f+Math.sin(++z*12.9898+k)*e,p.y+(y-p.y)*f+Math.cos(z*78.233+k)*e));};const t=T.ShapeUtils.triangulateShape(nudge(c,0),h.map(r=>nudge(r,.0015*k))),q=Math.abs(sum(t)-A);if(q<err){best=t;err=q;}}
  return best;}
export class MB{
  constructor(ox,oz,cap=8192){this.ox=ox;this.oz=oz;this.c=cap;this.n=0;this.P=new Uint16Array(cap*4);this.N=new Int8Array(cap*4);this.V=new Uint16Array(cap*2);this.A=new Uint8Array(cap*4);this.B=new Uint8Array(cap*4);this.K=new Uint8Array(cap*4);this.I=new Uint32Array(cap*2);this.ni=0;
    this.base=S.plain;this.win=0;this.gf=0;this.door=0;this.fl=15;this.r=128;this.g=128;this.b=128;this.s=0;this.bw=100;this.gh=170;this.fh=150;this.nf=0;this.gy=0;this.lo=1e9;this.hi=-1e9;}
  grow(){const c=this.c*2,f=(a,k)=>{const b=new a.constructor(c*k);b.set(a);return b;};this.P=f(this.P,4);this.N=f(this.N,4);this.V=f(this.V,2);this.A=f(this.A,4);this.B=f(this.B,4);this.K=f(this.K,4);this.c=c;}
  /** surface: layer name/index + tint 0..1 */
  mat(base,r=.5,g=.5,b=.5,seed=0){this.base=typeof base==='string'?S[base]:base;this.r=r*255;this.g=g*255;this.b=b*255;this.s=seed;this.win=this.gf=this.door=0;this.nf=0;this.fl=15;return this;}
  v(x,y,z,nx,ny,nz,u=0){
    if(this.n>=this.c)this.grow();const i=this.n++,p=i*4,q=i*2;
    this.P[p]=Math.max(0,Math.min(65535,(x-this.ox)*50+15000.5));this.P[p+1]=Math.max(0,Math.min(65535,(y+YB)*100+.5));this.P[p+2]=Math.max(0,Math.min(65535,(z-this.oz)*50+15000.5));
    this.N[p]=nx*127;this.N[p+1]=ny*127;this.N[p+2]=nz*127;this.N[p+3]=this.fl;
    this.V[q]=Math.max(0,Math.min(65535,u*100+.5));this.V[q+1]=Math.max(0,Math.min(65535,(y-this.gy+20)*100+.5));
    this.A[p]=this.base;this.A[p+1]=this.win;this.A[p+2]=this.gf;this.A[p+3]=this.door;this.B[p]=this.r;this.B[p+1]=this.g;this.B[p+2]=this.b;this.B[p+3]=this.s;this.K[p]=this.bw;this.K[p+1]=this.gh;this.K[p+2]=this.fh;this.K[p+3]=this.nf;
    if(y<this.lo)this.lo=y;if(y>this.hi)this.hi=y;return i;}
  tri(a,b,c){if(this.ni+3>this.I.length){const n=new Uint32Array(this.I.length*2);n.set(this.I);this.I=n;}const I=this.I;I[this.ni++]=a;I[this.ni++]=b;I[this.ni++]=c;}
  /** flat quad a,b,c,d counter-clockwise seen from outside, points are [x,y,z] */
  quad(a,b,c,d,ua=0,ub=null){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;let l=Math.hypot(nx,ny,nz);if(l<1e-7){const wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2];nx=uy*wz-uz*wy;ny=uz*wx-ux*wz;nz=ux*wy-uy*wx;l=Math.hypot(nx,ny,nz)||1;}nx/=l;ny/=l;nz/=l;const L=ub===null?ua+Math.hypot(ux,uz):ub;
    const i=this.v(a[0],a[1],a[2],nx,ny,nz,ua);this.v(b[0],b[1],b[2],nx,ny,nz,L);this.v(c[0],c[1],c[2],nx,ny,nz,L);this.v(d[0],d[1],d[2],nx,ny,nz,ua);this.tri(i,i+1,i+2);this.tri(i,i+2,i+3);}
  tr(a,b,c){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;const i=this.v(...a,nx,ny,nz);this.v(...b,nx,ny,nz);this.v(...c,nx,ny,nz);this.tri(i,i+1,i+2);}
  /** box centred at x,z with half sizes, rotated by angle a (radians, x towards z) */
  box(x,y0,y1,z,hx,hz,a=0,o={}){const c=Math.cos(a),s=Math.sin(a),p=(u,w,y)=>[x+u*c-w*s,y,z+u*s+w*c];const q=[[-hx,hz],[hx,hz],[hx,-hz],[-hx,-hz]];const t=o.taper??1;
    for(let i=0;i<4;i++){const A=q[i],B=q[(i+1)%4];this.quad(p(A[0],A[1],y0),p(B[0],B[1],y0),p(B[0]*t,B[1]*t,y1),p(A[0]*t,A[1]*t,y1));}
    if(!o.open)this.quad(p(-hx*t,hz*t,y1),p(hx*t,hz*t,y1),p(hx*t,-hz*t,y1),p(-hx*t,-hz*t,y1));if(o.bottom)this.quad(p(-hx,-hz,y0),p(hx,-hz,y0),p(hx,hz,y0),p(-hx,hz,y0));}
  /** turned body: prof = [[radius,y],...] bottom to top */
  lathe(x,z,prof,n=12,a0=0,a1=Math.PI*2,smooth=true){
    for(let k=0;k<prof.length-1;k++){const[r0,y0]=prof[k],[r1,y1]=prof[k+1],dy=y1-y0,dr=r1-r0,L=Math.hypot(dy,dr)||1,ny=-dr/L,nh=dy/L;
      if(smooth){let f=this.n;for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,c=Math.cos(a),s=Math.sin(a);this.v(x+c*r0,y0,z-s*r0,c*nh,ny,-s*nh,a*Math.max(r0,r1));this.v(x+c*r1,y1,z-s*r1,c*nh,ny,-s*nh,a*Math.max(r0,r1));}for(let i=0;i<n;i++,f+=2){this.tri(f,f+2,f+3);this.tri(f,f+3,f+1);}}
      else for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n;const p=(r,y,t)=>[x+Math.cos(t)*r,y,z-Math.sin(t)*r];this.quad(p(r0,y0,a),p(r0,y0,b),p(r1,y1,b),p(r1,y1,a),i*2*r0*Math.sin((b-a)/2));}}}
  /** extruded polygon walls (ring counter-clockwise in map space: x, -z) */
  ring(r,y0,y1,close=true){for(let i=0,n=r.length;i<(close?n:n-1);i++){const a=r[i],b=r[(i+1)%n];this.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]]);}}
  cap(r,y,up=true){const t=triangulate(r.map(p=>new T.Vector2(p[0],-p[1])),[]);const i=this.n;for(const p of r)this.v(p[0],y,p[1],0,up?1:-1,0);for(const[a,b,c]of t)up?this.tri(i+a,i+b,i+c):this.tri(i+a,i+c,i+b);}
  /** pitched roof over a rectangle: centre, half length along ridge, half width, angle, eave and ridge heights */
  gable(x,z,hl,hw,a,ye,yr,o={}){const c=Math.cos(a),s=Math.sin(a),p=(u,w,y)=>[x+u*c-w*s,y,z+u*s+w*c],h=o.hip||0;
    this.quad(p(-hl,hw,ye),p(hl,hw,ye),p(hl-h,0,yr),p(-hl+h,0,yr));this.quad(p(hl,-hw,ye),p(-hl,-hw,ye),p(-hl+h,0,yr),p(hl-h,0,yr));
    if(h>0||!o.open){if(o.gm){const k=[this.base,this.r,this.g,this.b];this.mat(...o.gm);this.tr(p(hl,hw,ye),p(hl,-hw,ye),p(hl-h,0,yr));this.tr(p(-hl,-hw,ye),p(-hl,hw,ye),p(-hl+h,0,yr));this.base=k[0];this.r=k[1];this.g=k[2];this.b=k[3];}else{this.tr(p(hl,hw,ye),p(hl,-hw,ye),p(hl-h,0,yr));this.tr(p(-hl,-hw,ye),p(-hl,hw,ye),p(-hl+h,0,yr));}}}
  geo(){const g=new T.BufferGeometry(),n=this.n;const at=(k,a,s,norm)=>g.setAttribute(k,new T.BufferAttribute(a.slice(0,n*s),s,norm));
    at('aP',this.P,4,false);at('aN',this.N,4,false);at('aU',this.V,2,false);at('aA',this.A,4,false);at('aB',this.B,4,true);at('aC',this.K,4,false);
    g.setIndex(new T.BufferAttribute(n<65536?new Uint16Array(this.I.subarray(0,this.ni)):this.I.slice(0,this.ni),1));
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<n;i++){const x=this.P[i*4]/50-300,z=this.P[i*4+2]/50-300;if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z;}
    const c=new T.Vector3((x0+x1)/2,(this.lo+this.hi)/2,(z0+z1)/2);g.boundingSphere=new T.Sphere(c,Math.hypot(x1-x0,this.hi-this.lo,z1-z0)/2+.1);return g;}
  build(scene,o={}){if(!this.ni)return null;const m=new T.Mesh(this.geo(),o.mat||cityMat());m.position.set(this.ox,0,this.oz);still(m);cast(m,depthMat(),o.near!==false,!!o.far);scene.add(m);return m;}
}
const VS=`in vec4 aP,aN;in vec2 aU;in vec4 aA;in vec4 aB,aC;out vec3 vP;out vec3 vN;out vec2 vU;flat out ivec4 vA;flat out vec4 vB,vC;flat out float vS;flat out int vF;
const float SC[${SCALE.length}]=float[${SCALE.length}](${SCALE.map(x=>x.toFixed(2)).join(',')});
void main(){vec4 w=modelMatrix*vec4(aP.x*.02-300.,aP.y*.01-${YB}.,aP.z*.02-300.,1.);vP=w.xyz;vN=aN.xyz/127.;vU=vec2(aU.x*.01,aU.y*.01-20.);vA=ivec4(aA+.5);vB=aB;vC=vec4(aC.xyz*.02,aC.w);vS=SC[vA.x];vF=int(aN.w+.5);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`const vec3 GOOD[8]=vec3[8](vec3(.74,.68,.56),vec3(.52,.20,.15),vec3(.24,.31,.38),vec3(.60,.46,.24),vec3(.30,.36,.24),vec3(.70,.66,.62),vec3(.34,.24,.18),vec3(.46,.40,.40));const vec3 BAND[12]=vec3[12](vec3(.10,.17,.14),vec3(.34,.10,.10),vec3(.10,.14,.24),vec3(.09,.09,.10),vec3(.80,.76,.66),vec3(.62,.46,.18),vec3(.22,.24,.26),vec3(.17,.28,.27),vec3(.45,.20,.13),vec3(.86,.84,.80),vec3(.26,.16,.12),vec3(.36,.40,.36));
in vec3 vP;in vec3 vN;in vec2 vU;flat in ivec4 vA;flat in vec4 vB,vC;flat in float vS;flat in int vF;uniform sampler2DArray uSurf,uFac;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 room(vec2 p,vec2 sz,vec3 d,float depth,float sd,float shop){ // simple ray-box room behind the glass
 vec3 t=vec3((d.x>0.?sz.x-p.x:-p.x)/d.x,(d.y>0.?sz.y-p.y:-p.y)/d.y,depth/max(d.z,1e-3));float m=min(min(t.x,t.y),t.z);vec3 h=vec3(p,0.)+d*m;float k=h2(vec2(sd,3.));vec3 c;
 vec3 wc=mix(vec3(.62,.55,.45),vec3(.55,.60,.60),k);if(m==t.y)c=d.y>0.?vec3(.72,.70,.66)+smoothstep(.55,.2,length(h.xz-vec2(sz.x*.5,depth*.45)))*1.6:mix(vec3(.30,.20,.13),vec3(.35,.33,.31),k);
 else{vec2 q=m==t.x?h.zy:h.xy;c=wc*(m==t.x?.8:1.);if(shop>.5){vec2 g=vec2(q.x/.27+floor(q.y/.44)*.4,q.y/.44);vec2 i=floor(g);float n=h2(i+sd*31.);vec3 gd=GOOD[int(h2(i+sd*17.+3.)*7.99)]*(.8+.3*n);c=mix(vec3(.20,.17,.14),gd*.8,step(.14,fract(g.y))*step(fract(g.y),.45+.5*h2(i+5.))*step(.10,abs(fract(g.x)-.5)*-1.+.55)*step(.22,n)*step(q.y,2.2)*step(.3,q.y));}
  else if(m==t.z){vec2 a=abs(q-vec2(sz.x*(.3+.4*k),sz.y*.55))-vec2(.35,.26);c=mix(c,GOOD[int(k*7.99)]*.8,step(max(a.x,a.y),0.));c=mix(c,vec3(.25,.18,.14)*(.6+k),step(q.y,.85)*step(abs(q.x-sz.x*.5),sz.x*.36));}}
 return c*(1.-.45*h.z/depth);}
void main(){vec3 n=normalize(vN);int b=vA.x;vec2 m;vec3 V=cameraPosition-vP;float dist=length(V);V/=dist;
 vec3 t=abs(n.y)>.985?vec3(1.,0.,0.):normalize(vec3(n.z,0.,-n.x));vec3 s=cross(n,t);if(abs(n.y)>.985){s=vec3(0.,0.,1.);}m=vec2(dot(vP,t),abs(n.y)<.02?vP.y:dot(vP,s));
 vec4 sf=texture(uSurf,vec3(m/vS,float(b)));vec3 tint=vB.rgb;float ah=sf.a;vec3 c=sf.rgb;
 bool wallish=b>=${S.brick}&&b!=${S.soil};float jm=b<=${S.brick2}?smoothstep(.2,.42,ah):1.;if(wallish){c=mix(c,c*2.*tint,jm);if(b<=19)c=mix(vec3(dot(c,vec3(.33))),c,.88);}else c*=.55+tint*.9;
 float hg=vU.y,ao=1.;float big=texture(uNoise,m*.031+vB.a).r;c*=.90+.20*big;
 bool wall=abs(n.y)<.4;float gl=0.;vec3 emi=vec3(0.);float ex=0.;
 if(wall){c*=1.-.16*smoothstep(1.1,0.,hg)*(1.-uEnv.z);float str=texture(uNoise,vec2(m.x*.11,m.y*.012)).g;c*=1.-.16*smoothstep(.5,.8,str);}
 vec3 N0=normalize(vN);float wm=1.;
 if(wall&&vC.w>.5&&hg>0.){float fl=hg<vC.y?0.:1.+floor((hg-vC.y)/vC.z);
  if(fl<vC.w){float fh=fl<.5?vC.y:vC.z;vec2 cl=vec2(vU.x/vC.x,fl<.5?hg/vC.y:fract((hg-vC.y)/vC.z));float bi=floor(cl.x);vec2 q=vec2(fract(cl.x),cl.y);int door=vF&15;int L=fl<.5?(int(bi)==door?vA.w:vA.z):vA.y;
   vec2 iz=1./vec2(vC.x,fh);vec2 gx=dFdx(vU)*iz,gy=dFdy(vU)*iz;
   if(L>0&&L<250){vec4 f=textureGrad(uFac,vec3(q,float(L)),gx,gy);wm=smoothstep(.62,.93,f.a);gl=1.-smoothstep(.10,.38,f.a);
    float id=h2(vec2(bi+vB.a*255.,fl*7.+vB.a*91.));
    if(gl>.02){vec3 dT=vec3(dot(-V,t),-V.y,dot(V,N0));bool shop=fl<.5&&L>=${C.shop1}&&L<=${C.cafe}||L==${C.lobby};
     float on=step(id,shop?.86:mix(.62,.12,smoothstep(23.,26.,uEnv.y>9.?0.:uCloudH)));vec3 warm=mix(vec3(1.0,.60,.26),vec3(1.0,.80,.55),h2(vec2(id,2.)));if(L==${C.curtain}||L==${C.ribbon})warm=vec3(.85,.92,1.);
     vec3 inn;if(dist<130.){float dp=shop?5.5:3.6;inn=room(q*vec2(vC.x,fh),vec2(vC.x,fh),dT,dp,id+vB.a,shop?1.:0.);}else inn=vec3(.42,.36,.30);
     float cu=shop?0.:step(.45,h2(vec2(id,5.)));if(cu>.5){float op=.16+.30*h2(vec2(id,9.));float x=abs(q.x-.5)*2.;float cm=smoothstep(op,op+.03,x);vec3 cc=mix(vec3(.80,.78,.74),GOOD[int(id*7.99)]*.7+.18,step(.72,h2(vec2(id,6.))))*(.8+.2*sin(q.x*90.));inn=mix(inn,cc*.8,cm*.92);}
     float nt=uEnv.w;vec3 day=inn*(uSkyA*.16+uSunC*.012);emi=mix(day,inn*warm*(shop?.95:.55)*on+inn*uSkyA*.12*(1.-on),nt)*gl;
     vec3 R=reflect(-V,N0);R=normalize(R+vec3(id-.5,0.,h2(vec2(id,7.))-.5)*.05);float fr=.055+.945*pow(1.-max(dot(N0,V),0.),5.);vec3 rc=R.y>0.?skyCol(R)*mix(.35,1.,smoothstep(.0,.55,R.y+hg*.02)):uGndA*1.4;emi+=rc*fr*gl*(.55+.45*svf(vP,N0,hg));ex=fr;f.rgb*=1.-gl;}
    c=mix(f.rgb,c,wm);ao*=1.;
    if(L==${C.shop1}||L==${C.shop2}||L==${C.shopd}||L==${C.cafe}||L==${C.shop3}){if(q.y>.84&&q.y<.985&&vA.z>0){vec3 bn=BAND[int(vB.a*11.99)];float e=min(q.y-.84,.985-q.y)*fh;c=mix(c,bn*(.85+.15*smoothstep(0.,.03,e)),smoothstep(.0,.008,e));wm=0.;}}
   }}}
 // bump from height
 if(dist<38.&&wm>.01){float hx=dFdx(ah),hy=dFdy(ah);vec3 px=dFdx(vP),py=dFdy(vP);vec3 r1=cross(py,n),r2=cross(n,px);float det=dot(px,r1);vec3 g=sign(det)*(hx*r1+hy*r2);float a=.016*(1.-dist/38.)*wm;n=normalize(abs(det)*n-g*a);}
 // snow and wet
 float up=clamp(N0.y,0.,1.);float sn=uEnv.z*smoothstep(.25,.75,up)*smoothstep(.25,.5,big+uEnv.z*.4);c=mix(c,vec3(.90,.92,.96),sn);c*=1.-.28*uEnv.y*(1.-sn)*(.4+.6*up);
 vec3 col=lit(lin(c)*(1.-gl),n,vP,hg,ao)+emi;if(vA.y==250)col=vec3(5.,4.6,3.8);if(vA.y==251)col=lin(tint)*mix(1.,6.,uEnv.w);
 if(uEnv.y>.01&&up>.3){vec3 R=reflect(-V,n);col+=skyCol(R)*uEnv.y*(.03+.26*pow(1.-max(dot(n,V),0.),5.));}
 o=fin(col,vP);}`;
export const uCloudH={value:20};
let cm=null,dm=null;
export function cityMat(){return cm||(cm=mat(VS,FS.replace('uniform sampler2DArray uSurf,uFac;','uniform sampler2DArray uSurf,uFac;uniform float uCloudH;'),{uCloudH}));}
export function depthMat(){return dm||(dm=mat(`in vec4 aP;void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(aP.x*.02-300.,aP.y*.01-${YB}.,aP.z*.02-300.,1.);}`,DEPTH_FS,{},{plain:1,noShadow:1,side:T.DoubleSide}));}
