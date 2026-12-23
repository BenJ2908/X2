// Small prop modelling kit + GPU instancing for everything that is not architecture.
import {T,G,mat,DEPTH_FS,cast,U} from './gfx.js';
/** builds vertex coloured geometry. colour = [r,g,b] display space, code: 0 matt, 1 paint (tinted per instance), 2 glossy, 3 glass, 4 lamp (instance alpha switches it), 5 metal, 6 tint matt, 7 glowing tint (instance lamp level -1 = follows the street lights) */
export class PB{
  constructor(){this.p=[];this.n=[];this.c=[];this.i=[];this.m=[new T.Matrix4()];this.code=0;}
  push(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),typeof s==='number'?new T.Vector3(s,s,s):new T.Vector3(...s));this.m.push(this.top().clone().multiply(m));return this;}
  pop(){this.m.pop();return this;}top(){return this.m[this.m.length-1];}
  v(x,y,z,nx,ny,nz,c){const e=this.top().elements;this.p.push(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]);let a=e[0]*nx+e[4]*ny+e[8]*nz,b=e[1]*nx+e[5]*ny+e[9]*nz,d=e[2]*nx+e[6]*ny+e[10]*nz;const l=Math.hypot(a,b,d)||1;this.n.push(a/l*127,b/l*127,d/l*127,0);this.c.push(c[0]*255,c[1]*255,c[2]*255,(c[3]??this.code)*16);return this.p.length/3-1;}
  q(a,b,c,d,col){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(Math.hypot(nx,ny,nz)<1e-9){const wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2];nx=uy*wz-uz*wy;ny=uz*wx-ux*wz;nz=ux*wy-uy*wx;}const i=this.v(...a,nx,ny,nz,col);this.v(...b,nx,ny,nz,col);this.v(...c,nx,ny,nz,col);this.v(...d,nx,ny,nz,col);this.i.push(i,i+1,i+2,i,i+2,i+3);return this;}
  /** box: centre x,z; from y0 up; sizes */
  box(x,y0,z,sx,sy,sz,col,tp=1){const a=sx/2,c=sz/2,y1=y0+sy,A=a*tp,C=c*tp;this.q([x-a,y0,z+c],[x+a,y0,z+c],[x+A,y1,z+C],[x-A,y1,z+C],col);this.q([x+a,y0,z+c],[x+a,y0,z-c],[x+A,y1,z-C],[x+A,y1,z+C],col);this.q([x+a,y0,z-c],[x-a,y0,z-c],[x-A,y1,z-C],[x+A,y1,z-C],col);this.q([x-a,y0,z-c],[x-a,y0,z+c],[x-A,y1,z+C],[x-A,y1,z-C],col);this.q([x-A,y1,z+C],[x+A,y1,z+C],[x+A,y1,z-C],[x-A,y1,z-C],col);this.q([x-a,y0,z-c],[x+a,y0,z-c],[x+a,y0,z+c],[x-a,y0,z+c],col);return this;}
  /** tube between two points */
  tube(a,b,r0,r1,n,col,caps=false){const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length()||1;d.divideScalar(L);const u=Math.abs(d.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0);const s=new T.Vector3().crossVectors(d,u).normalize(),t=new T.Vector3().crossVectors(s,d);const f=this.p.length/3;
    for(let k=0;k<=n;k++){const w=k/n*Math.PI*2,c=Math.cos(w),q=Math.sin(w),nx=s.x*c+t.x*q,ny=s.y*c+t.y*q,nz=s.z*c+t.z*q;this.v(a[0]+nx*r0,a[1]+ny*r0,a[2]+nz*r0,nx,ny,nz,col);this.v(b[0]+nx*r1,b[1]+ny*r1,b[2]+nz*r1,nx,ny,nz,col);}
    for(let k=0;k<n;k++){const o=f+k*2;this.i.push(o,o+1,o+3,o,o+3,o+2);}if(caps)for(const[e,r,sg]of[[a,r0,-1],[b,r1,1]]){const o=this.v(e[0],e[1],e[2],d.x*sg,d.y*sg,d.z*sg,col);for(let k=0;k<=n;k++){const w=k/n*Math.PI*2,c=Math.cos(w),q=Math.sin(w);this.v(e[0]+(s.x*c+t.x*q)*r,e[1]+(s.y*c+t.y*q)*r,e[2]+(s.z*c+t.z*q)*r,d.x*sg,d.y*sg,d.z*sg,col);if(k)sg>0?this.i.push(o,o+k,o+k+1):this.i.push(o,o+k+1,o+k);}}return this;}
  /** bent pipe, closed at the corners */
  path(pts,r,n,col){const P=pts.map(p=>new T.Vector3(p[0],p[1],p[2])),m=P.length,f=this.p.length/3;let s=null;
    for(let i=0;i<m;i++){const a=i?P[i].clone().sub(P[i-1]).normalize():P[1].clone().sub(P[0]).normalize(),b=i<m-1?P[i+1].clone().sub(P[i]).normalize():a,d=a.clone().add(b).normalize(),e=a.clone().sub(b),w=e.length()>1e-4?Math.min(1,1/Math.max(.5,Math.sqrt((1+a.dot(b))/2))-1):0;if(w)e.normalize();
      if(s)s.addScaledVector(d,-s.dot(d)).normalize();else s=new T.Vector3().crossVectors(d,Math.abs(d.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();const t=new T.Vector3().crossVectors(s,d);
      for(let k=0;k<=n;k++){const q=k/n*Math.PI*2,c=Math.cos(q),g=Math.sin(q),x=s.x*c+t.x*g,y=s.y*c+t.y*g,z=s.z*c+t.z*g,o=(x*e.x+y*e.y+z*e.z)*w;this.v(P[i].x+(x+e.x*o)*r,P[i].y+(y+e.y*o)*r,P[i].z+(z+e.z*o)*r,x,y,z,col);}}
    for(let i=0;i<m-1;i++)for(let k=0;k<n;k++){const o=f+i*(n+1)+k,u=o+n+1;this.i.push(o,u,u+1,o,u+1,o+1);}return this;}
  /** turned body around the local y axis */
  lathe(pr,n,col){for(let k=0;k<pr.length-1;k++){const[r0,y0]=pr[k],[r1,y1]=pr[k+1],L=Math.hypot(y1-y0,r1-r0)||1,ny=(r0-r1)/L,nh=(y1-y0)/L,f=this.p.length/3,cc=pr[k][2]||col;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);this.v(r0*c,y0,-r0*s,c*nh,ny,-s*nh,cc);this.v(r1*c,y1,-r1*s,c*nh,ny,-s*nh,cc);}for(let i=0;i<n;i++){const o=f+i*2;this.i.push(o,o+2,o+3,o,o+3,o+1);}}return this;}
  ball(x,y,z,r,col,n=8,sy=1){const pr=[];for(let k=0;k<=n/2+1;k++){const a=-Math.PI/2+k/(n/2+1)*Math.PI;pr.push([Math.max(1e-4,Math.cos(a)*r),y+Math.sin(a)*r*sy]);}this.push(x,0,z);const f=this.p.length/3;this.lathe(pr,n,col);this.pop();return this;}
  disc(x,y,z,r,n,col,ax='y'){const o=ax==='y'?this.v(x,y,z,0,1,0,col):this.v(x,y,z,0,0,1,col);for(let k=0;k<=n;k++){const a=k/n*Math.PI*2;ax==='y'?this.v(x+Math.cos(a)*r,y,z-Math.sin(a)*r,0,1,0,col):this.v(x+Math.cos(a)*r,y+Math.sin(a)*r,z,0,0,1,col);if(k)this.i.push(o,o+k,o+k+1);}return this;}
  geo(){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(this.p),3));g.setAttribute('aN',new T.BufferAttribute(new Int8Array(this.n),4,true));g.setAttribute('aC',new T.BufferAttribute(new Uint8Array(this.c.map(x=>Math.max(0,Math.min(255,Math.round(x))))),4,true));g.setIndex(this.i.length&&this.p.length/3<65536?new T.BufferAttribute(new Uint16Array(this.i),1):this.i);return g;}
}
// ---------- instanced material: iA = x,y,z,heading  iB = tint rgb + lamp level  iC = pitch, roll, scale, place (0 outside, 1 tunnel, 2 + light code in a room)
export const IV=`in vec4 iA,iB,iC;
mat3 rotI(){float c=cos(iA.w),s=sin(iA.w);mat3 Y=mat3(c,0.,-s,0.,1.,0.,s,0.,c);float p=iC.x,r=iC.y;float cp=cos(p),sp=sin(p),cr=cos(r),sr=sin(r);mat3 P=mat3(cp,sp,0.,-sp,cp,0.,0.,0.,1.);mat3 R=mat3(1.,0.,0.,0.,cr,sr,0.,-sr,cr);return Y*P*R;}`;
const PVS=`in vec3 position;in vec4 aN,aC;${IV}out vec3 vP,vN;out vec4 vC;out vec3 vT;out float vH;flat out vec2 vI;
void main(){mat3 R=rotI();vec3 p=R*(position*iC.z)+iA.xyz;vP=p;vN=R*aN.xyz;vC=aC;vT=iB.rgb;vH=position.y*iC.z;vI=vec2(iB.w,iC.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const PFS=`in vec3 vP,vN;in vec4 vC;in vec3 vT;in float vH;flat in vec2 vI;
void main(){peek(vP);vec3 n=normalize(vN);int k=int(vC.a*15.94+.5);vec3 c=vC.rgb;vec3 V=normalize(cameraPosition-vP);if(k==1||k==6)c=vT*(c*2.);float LV=vI.x<0.?uEnv.w:vI.x;if(k==7){o=fin(lin(vT)*(.6+4.*LV),vP);return;}if(k==4){vec3 e=lin(c)*mix(.35,7.,LV);if(LV<.05)e=lit(lin(c),n,vP,vI.y>1.5?-98.-vI.y:vH,1.);o=fin(e,vP);return;}
 float sn=vI.y>.5?0.:uEnv.z*smoothstep(.45,.85,n.y)*(k==3?.4:1.);c=mix(c,vec3(.90,.92,.95),sn);float hg=vI.y>1.5?-98.-vI.y:vI.y>.5?-20.:vH;vec3 col=lit(lin(c),n,vP,hg,1.);
 if(k>=1&&k<=3||k==5){vec3 R=reflect(-V,n);float nv=max(dot(n,V),0.);float f0=k==3?.09:k==5?.35:.045;float f=f0+(1.-f0)*pow(1.-nv,k==3?4.:5.)*(k==2?.5:.85);vec3 e=R.y>0.?skyCol(R)*mix(.45,1.,smoothstep(0.,.35,R.y)):uGndA*(1.2+R.y);float so=vI.y>.5?.25:svf(vP,n,2.);if(vI.y>1.5)e=uLampC*mod(vI.y-2.,32.)/16.*(.35+.35*R.y)+uDayC*floor((vI.y-2.)/32.)/16.*.4;else e*=so;if(k==5)e*=lin(c)*1.6+.1;col=mix(col,e,f*(1.-sn));float sp=pow(max(dot(R,uSun),0.),k==5?40.:220.)*(k==5?.5:2.2);if(vI.y<.5&&sp>.004)col+=uSunC*sp*shadow(vP,n)*(1.-sn);if(vI.y<.5)col+=lamps(vP+R*1.5,n,1.)*f*1.3;}
 o=fin(col,vP);}`;
let pm=null,pd=null;
export const propMat=()=>pm||(pm=mat(PVS,PFS,{},{}));
export const propDepth=()=>pd||(pd=mat(`in vec3 position;${IV}void main(){gl_Position=projectionMatrix*viewMatrix*vec4(rotI()*(position*iC.z)+iA.xyz,1.);}`,DEPTH_FS,{},{plain:1,noShadow:1,side:T.DoubleSide}));
/** one instanced batch */
export class Inst{
  constructor(geo,max,o={}){this.max=max;this.n=0;const g=this.g=geo.attributes.iA?geo.clone():geo;const mk=()=>{const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4);a.setUsage(T.DynamicDrawUsage);return a;};this.A=mk();this.B=mk();this.C=mk();g.setAttribute('iA',this.A);g.setAttribute('iB',this.B);g.setAttribute('iC',this.C);g.instanceCount=0;this.m=new T.Mesh(g,o.mat||propMat());this.m.frustumCulled=false;this.m.matrixAutoUpdate=false;this.m.matrixWorldAutoUpdate=false;if(o.shadow!==false)cast(this.m,o.depth||propDepth(),true,!!o.far);if(o.order)this.m.renderOrder=o.order;G.scene.add(this.m);}
  begin(){this.n=0;}
  add(x,y,z,a,r=1,g=1,b=1,l=0,pitch=0,roll=0,s=1,w=0){if(this.n>=this.max)return -1;const i=this.n*4,A=this.A.array,B=this.B.array,C=this.C.array;A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=a;B[i]=r;B[i+1]=g;B[i+2]=b;B[i+3]=l;C[i]=pitch;C[i+1]=roll;C[i+2]=s;C[i+3]=w;return this.n++;}
  end(){this.g.instanceCount=this.n;const v=this.n>0;this.m.visible=v;for(const t of this.m.userData.tw||[])t.visible=v;for(const a of[this.A,this.B,this.C]){a.clearUpdateRanges();a.addUpdateRange(0,this.n*4);a.needsUpdate=true;}}
}
/** spatial index over point arrays (map decimetres) */
export class Grid{constructor(n,xOf,zOf,cs=40,x0,z0,w,h){this.cs=cs;this.x0=x0;this.z0=z0;this.w=Math.ceil(w/cs)+1;this.h=Math.ceil(h/cs)+1;const N=this.w*this.h,c=new Uint32Array(N+1),k=new Uint32Array(n);for(let i=0;i<n;i++){const a=Math.max(0,Math.min(this.w-1,((xOf(i)-x0)/cs)|0)),b=Math.max(0,Math.min(this.h-1,((zOf(i)-z0)/cs)|0));k[i]=b*this.w+a;c[k[i]+1]++;}for(let i=0;i<N;i++)c[i+1]+=c[i];this.o=c;const f=c.slice();this.i=new Uint32Array(n);for(let i=0;i<n;i++)this.i[f[k[i]]++]=i;}
  each(x,z,r,fn){const a0=Math.max(0,((x-r-this.x0)/this.cs)|0),a1=Math.min(this.w-1,((x+r-this.x0)/this.cs)|0),b0=Math.max(0,((z-r-this.z0)/this.cs)|0),b1=Math.min(this.h-1,((z+r-this.z0)/this.cs)|0);for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const k=b*this.w+a;for(let j=this.o[k],e=this.o[k+1];j<e;j++)fn(this.i[j]);}}}
