// Smoke, dust, splashes, confetti, sparks, tyre marks and street furniture that got loose.
import {T,G,mat,still,glows,U} from './gfx.js';
import {Inst} from './kit.js';
import {geo as propGeo,P} from './props.js';
import {floorAt} from './ground.js';
import {W,emit} from './bus.js';
const N=700,X=new Float32Array(N*16);let head=0;   // x y z size, vx vy vz grow, r g b a, life max kind rot
let A,B,C,m;const V=`in vec3 position;in vec4 iA,iB,iC;out vec2 u;out vec4 c;out vec3 vP;flat out float k;void main(){u=position.xy;k=iC.y;c=iB;float s=sin(iC.x),q=cos(iC.x);vec4 p;
 if(k>.5){vec3 a=vec3(q,sin(iC.x*2.7)*.6,s),b=vec3(-s*.6,cos(iC.x*2.7),q*.6);vP=iA.xyz+(a*position.x+b*position.y)*iA.w;p=viewMatrix*vec4(vP,1.);}else{vP=iA.xyz;p=viewMatrix*vec4(iA.xyz,1.);p.xy+=mat2(q,s,-s,q)*position.xy*iA.w;}gl_Position=projectionMatrix*p;}`;
const Fs=`in vec2 u;in vec4 c;in vec3 vP;flat in float k;void main(){float a=c.a*(k<.5?smoothstep(.35,2.2,length(vP-cameraPosition)):1.);if(k<.5){float r=length(u);if(r>1.)discard;float n=texture(uNoise,u*.13+c.rg*3.+vP.xz*.01).r;a*=smoothstep(1.,.15,r+(n-.5)*.7);}if(a<.004)discard;
 vec3 L=uSkyA*1.1+uSunC*(k>.5?.32:.20)*(1.-uEnv.x)+lamps(vP,vec3(0.,1.,0.),0.)*.9+uEnv.x*.03;vec3 q=fin(lin(c.rgb)*L,vP).rgb;o=vec4(q*a,a);}`;
// tyre marks
const SN=360;let sg,sp,sa,sh=0,sdirty=false;
const LK=['bench','bin','stopB','bollard','post','charger','board','tap','table','parasol','gate','lampA','lampB','lampC','signal'],loose=[],LI={};
export function initFx(){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const mk=()=>{const a=new T.InstancedBufferAttribute(new Float32Array(N*4),4);a.setUsage(T.DynamicDrawUsage);return a;};A=mk();B=mk();C=mk();g.setAttribute('iA',A);g.setAttribute('iB',B);g.setAttribute('iC',C);g.instanceCount=0;m=new T.Mesh(g,mat(V,Fs,{},{blend:'pre',side:T.DoubleSide,depthWrite:false}));m.frustumCulled=false;m.renderOrder=55;still(m);G.scene.add(m);
  sg=new T.BufferGeometry();sp=new Float32Array(SN*12);sa=new Float32Array(SN*4);const id=[];for(let i=0;i<SN;i++)id.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);sg.setAttribute('position',new T.BufferAttribute(sp,3));sg.setAttribute('aA',new T.BufferAttribute(sa,1));sg.setIndex(id);
  const sm=new T.Mesh(sg,mat(`in vec3 position;in float aA;out float a;out vec3 vP;void main(){a=aA;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`in float a;in vec3 vP;void main(){float d=length(vP-cameraPosition);float q=a*smoothstep(160.,60.,d);if(q<.01)discard;o=vec4(vec3(.02,.02,.022)*q,q);}`,{},{blend:'pre',side:T.DoubleSide,depthWrite:false,offset:-3}));sm.frustumCulled=false;sm.renderOrder=8;still(sm);G.scene.add(sm);
  for(const k of LK)LI[k]=new Inst(propGeo(k),10);}
export function puff(x,y,z,o={}){const i=(head++%N)*16,r=Math.random;X[i]=x;X[i+1]=y;X[i+2]=z;X[i+3]=o.s||.3;X[i+4]=(o.vx||0)+(r()-.5)*(o.sp??.6);X[i+5]=(o.vy??.6)+(r()-.5)*(o.sp??.6)*.5;X[i+6]=(o.vz||0)+(r()-.5)*(o.sp??.6);X[i+7]=o.g??1.1;X[i+8]=o.r??.5;X[i+9]=o.gr??.5;X[i+10]=o.b??.5;X[i+11]=o.a??.4;X[i+12]=X[i+13]=(o.l||1.4)*(.7+r()*.6);X[i+14]=o.k||0;X[i+15]=r()*6.28;}
export const smoke=(x,y,z,d=.3,a=.35)=>puff(x,y,z,{s:.35,vy:1.5,g:1.3,r:d,gr:d,b:d,a,l:2.2});
export const dust=(x,y,z,n=4,c=[.62,.56,.46])=>{for(let i=0;i<n;i++)puff(x,y+.1,z,{s:.25,vy:.6,g:1.6,r:c[0],gr:c[1],b:c[2],a:.34,l:.9,sp:2});};
export const splash=(x,y,z,n=10,p=1)=>{for(let i=0;i<n;i++)puff(x,y+.05,z,{s:.12*p,vy:2.6*p+Math.random()*1.6,g:.7,r:.86,gr:.92,b:.95,a:.6,l:.8,sp:3*p,k:2});};
const CF=[[.86,.16,.14],[.96,.76,.16],[.18,.56,.30],[.95,.93,.88],[.16,.42,.70]];   // the Maastricht carnival is red, yellow and green
export const confetti=(x,y,z,vx=0,vy=5,vz=0,n=40,sp=5)=>{for(let i=0;i<n;i++){const c=CF[Math.random()*5|0];puff(x,y,z,{s:.045+Math.random()*.03,vx:vx*(.5+Math.random()*.6),vy:vy*(.5+Math.random()*.7),vz:vz*(.5+Math.random()*.6),g:0,r:c[0],gr:c[1],b:c[2],a:1,l:4.5,sp,k:1});}};
const sparks=[];export const spark=(x,y,z,n=8)=>{for(let i=0;i<n&&sparks.length<80;i++)sparks.push({x,y,z,vx:(Math.random()-.5)*7,vy:1+Math.random()*4,vz:(Math.random()-.5)*7,l:.25+Math.random()*.4});};
/** one wheel left rubber between two points */
export function skid(x0,y0,z0,x1,y1,z1,w,a){const i=sh++%SN,dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz);if(l<.02)return;const nx=-dz/l*w,nz=dx/l*w,k=i*12;sp[k]=x0+nx;sp[k+1]=y0+.025;sp[k+2]=z0+nz;sp[k+3]=x0-nx;sp[k+4]=y0+.025;sp[k+5]=z0-nz;sp[k+6]=x1-nx;sp[k+7]=y1+.025;sp[k+8]=z1-nz;sp[k+9]=x1+nx;sp[k+10]=y1+.025;sp[k+11]=z1+nz;sa.fill(a,i*4,i*4+4);sdirty=true;}
/** a lamp post, a bin, a terrace table goes flying */
export function knock(kind,x,y,z,a,vx,vz,col,sc=1){if(!LI[kind])return;const tall=kind.startsWith('lamp')||kind==='signal'||kind==='stopB';if(loose.length>40)loose.shift();const sp=Math.hypot(vx,vz);loose.push({k:kind,x,y,z,a,p:0,r:0,vx:vx*(tall?.35:.95),vy:tall?.6:1.6+sp*.16,vz:vz*(tall?.35:.95),wp:tall?0:(Math.random()-.5)*7,wr:tall?0:(Math.random()-.5)*7,wa:(Math.random()-.5)*(tall?1:6),tall,fall:0,dir:Math.atan2(-vz,vx),t:0,c:col||[1,1,1],s:sc});emit('knock',kind,x,y,z,sp);}
export function fxUpdate(dt){let n=0;const a=A.array,b=B.array,c=C.array,g=9.8*dt;
  for(let i=0;i<N;i++){const k=i*16;if(X[k+12]<=0)continue;X[k+12]-=dt;const kd=X[k+14],f=X[k+12]/X[k+13];if(f<=0)continue;if(kd===1){X[k+5]-=g*.32;const d=Math.exp(-dt*1.6);X[k+4]*=d;X[k+6]*=d;X[k+5]=Math.max(-1.3,X[k+5]);X[k+15]+=dt*5;}else if(kd===2)X[k+5]-=g;else{const d=Math.exp(-dt*1.1);X[k+4]*=d;X[k+6]*=d;X[k+5]*=Math.exp(-dt*.5);X[k+15]+=dt*.3;}
    X[k]+=X[k+4]*dt;X[k+1]+=X[k+5]*dt;X[k+2]+=X[k+6]*dt;X[k+3]+=X[k+7]*dt*(kd===0?1:.3);if(kd===1&&X[k+1]<W.gy+.03){X[k+1]=W.gy+.03;X[k+4]=X[k+6]=X[k+5]=0;X[k+15]-=dt*5;}
    const j=n++*4;a[j]=X[k];a[j+1]=X[k+1];a[j+2]=X[k+2];a[j+3]=X[k+3];b[j]=X[k+8];b[j+1]=X[k+9];b[j+2]=X[k+10];b[j+3]=X[k+11]*(kd===1?Math.min(1,f*4):f*Math.min(1,(1-f)*9+.2));c[j]=X[k+15];c[j+1]=kd===1?1:0;}
  m.geometry.instanceCount=n;m.visible=n>0;for(const q of[A,B,C]){q.clearUpdateRanges();q.addUpdateRange(0,n*4);q.needsUpdate=true;}
  if(sdirty){sg.attributes.position.needsUpdate=true;sg.attributes.aA.needsUpdate=true;sdirty=false;}
  for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.l-=dt;if(s.l<=0){sparks.splice(i,1);continue;}s.vy-=g;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;const q=Math.min(1,s.l*4);glows.add(s.x,s.y,s.z,.11,1.0*q,.62*q,.22*q);}
  for(const k in LI)LI[k].begin();
  for(let i=loose.length-1;i>=0;i--){const o=loose[i];o.t+=dt;if(o.t>45||Math.hypot(o.x-W.px,o.z-W.pz)>220){loose.splice(i,1);continue;}
    if(o.tall){o.fall=Math.min(Math.PI/2-.02,o.fall+dt*(o.fall*3.2+.5));const f=floorAt(o.x,o.z,o.y+1).h;if(o.t<1.2){o.x+=o.vx*dt;o.z+=o.vz*dt;}o.y=f+.05;LI[o.k].add(o.x,o.y,o.z,o.dir,o.c[0],o.c[1],o.c[2],0,-o.fall,0,o.s);continue;}
    if(!o.rest){o.vy-=g;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.p+=o.wp*dt;o.r+=o.wr*dt;o.a+=o.wa*dt;const f=floorAt(o.x,o.z,o.y+.6);if(f.water){splash(o.x,f.h,o.z,12);loose.splice(i,1);continue;}if(o.y<f.h+.12){o.y=f.h+.12;if(o.vy<-1.2){o.vy*=-.35;o.wp*=.6;o.wr*=.6;o.vx*=.7;o.vz*=.7;}else{o.vy=0;const d=Math.exp(-dt*5);o.vx*=d;o.vz*=d;o.wa*=d;o.wp*=d;o.wr*=d;const q=Math.round(o.r/(Math.PI/2))*Math.PI/2;o.r+=(q-o.r)*Math.min(1,dt*8);const p=Math.round(o.p/(Math.PI/2))*Math.PI/2;o.p+=(p-o.p)*Math.min(1,dt*8);if(Math.hypot(o.vx,o.vz)<.05&&o.t>1.5)o.rest=true;}}}
    LI[o.k].add(o.x,o.y,o.z,o.a,o.c[0],o.c[1],o.c[2],0,o.p,o.r,o.s);}
  for(const k in LI)LI[k].end();}
