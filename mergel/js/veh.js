// Everything that rolls or floats: specs, driving physics, collisions, drawing.
import {D,terrain} from './data.js';
import {U,lights,glows} from './gfx.js';
import {Inst} from './kit.js';
import {bodyGeo,wheelsOf,P,carType,carPaint,carGround,cPos,fPos,lPos,hash,SOLID,kindName} from './props.js';
import {SPEC,wheel,sloop,barge} from './cars.js';
import {floorAt,waterAt,SINK} from './ground.js';
import {contacts,HIT} from './phys.js';
import {emit,cl,wrap,W} from './bus.js';
import {knock,puff,smoke,dust,splash,spark,skid} from './fx.js';
const G0=9.81;
// L W H size, wb wheelbase, m kg, ac m/s2, vm top speed, gr grip, n shown name
export const VT={
 mini:{m:950,ac:5.6,vm:40,gr:1.08,n:'Jeker 100'},hatch:{m:1250,ac:6.2,vm:47,gr:1.05,n:'Wyck GL'},estate:{m:1450,ac:6.3,vm:50,gr:1.03,n:'Kommel Kombi'},sedan:{m:1500,ac:6.9,vm:54,gr:1.06,n:'Regout 240'},suv:{m:1750,ac:6.4,vm:46,gr:.98,n:'Louwberg 4x4'},
 sport:{m:1300,ac:9.8,vm:68,gr:1.28,n:'Sjeng GT'},van:{m:2100,ac:5.0,vm:39,gr:.95,n:'Bassin Cargo'},bus:{m:11000,ac:3.3,vm:27,gr:.9,n:'Stadsbus'},
 truck:{L:8.1,W:2.5,H:3.35,wb:5.45,R:.46,m:9000,ac:3.1,vm:27,gr:.88,n:'Maastruck'},police:{b:'estate',m:1550,ac:7.8,vm:58,gr:1.2,n:'Politie'},taxi:{b:'sedan',m:1550,ac:6.6,vm:50,gr:1.06,n:'Taxi'},
 vlaaikar:{L:2.7,W:1.26,H:1.95,wb:1.47,R:.2,m:480,ac:4.6,vm:21,gr:1.0,n:'Vlaaikar'},scooter:{L:1.75,W:.66,H:1.1,wb:1.2,R:.2,m:190,ac:5.6,vm:20,gr:1.05,two:1,n:'Toeter 45'},
 bike:{L:1.75,W:.56,H:1.1,wb:1.05,R:.34,m:95,ac:3.6,vm:10.5,gr:1.05,two:1,ped:1,n:'Fiets'},bakfiets:{L:2.7,W:.7,H:1.1,wb:1.7,R:.34,m:140,ac:2.8,vm:8.5,gr:1,two:1,ped:1,n:'Bakfiets'},
 sloop:{L:6.2,W:2.2,H:1.3,m:1100,ac:3.0,vm:12,boat:1,n:'Sloep'},barge:{L:46,W:6.6,H:5,m:9e5,ac:.3,vm:4,boat:1,n:'Maasschip'},tour:{L:32,W:5.6,H:4,m:9e4,ac:.4,vm:5,boat:1,n:'Rondvaartboot'}};
for(const k in VT){const s=VT[k],b=SPEC[s.b||k];if(b)for(const q of['L','W','H','wb','R'])if(s[q]===undefined)s[q]=b[q];s.k=k;const R=s.cr=s.two?.32:s.W/2-.04,n=Math.max(2,Math.ceil((s.L-2*R)/(R*1.5))+1);s.cs=[];for(let i=0;i<n;i++)s.cs.push(-s.L/2+R+(s.L-2*R)*i/(n-1));s.I=s.m*(s.L*s.L+s.W*s.W)/12*(s.two?1.5:1);s.off=(SPEC[s.b||k]||{}).wo||0;}
export const cars=[];let ID=0;
export function mk(t,x,z,a,o={}){const s=VT[t],v={id:++ID,t,s,x,y:0,z,a,vx:0,vz:0,vy:0,w:0,pit:0,rol:0,pg:0,rg:0,sa:0,st:0,thr:0,hb:0,spin:0,air:0,hp:100,ctl:null,lamp:0,brk:0,siren:0,horn:0,rest:0,u:0,l:0,ax:0,col:[.5,.5,.5],slip:0,age:0,sink:0,...o};if(o.y===undefined)v.y=s.boat?(waterAt(x,z)??0):floorAt(x,z,o.y0??1e3,.6).h;cars.push(v);return v;}
export function kill(v){const i=cars.indexOf(v);if(i>=0)cars.splice(i,1);v.gone=true;}
/** a parked car becomes a real one */
export function wakeParked(i){const[x,z,a]=cPos(i),n=carType(i),h=a+(hash(i,5)<.5?Math.PI:0);P.carGone.add(i);W.propsDirty=true;const v=mk(n,x,z,h,{y:carGround(i,x,z),col:carPaint(i),parked:i,hb:1});return v;}
// ---- impulses. Yaw is counter-clockwise seen from above; a point at offset (ox,oz) moves with (vx+w*oz, vz-w*ox)
function wallHit(v,ox,oz,nx,nz,e,mu){const s=v.s,px=v.vx+v.w*oz,pz=v.vz-v.w*ox,vn=px*nx+pz*nz;if(vn>=0)return 0;const c=oz*nx-ox*nz,j=-(1+e)*vn/(1/s.m+c*c/s.I);v.vx+=nx*j/s.m;v.vz+=nz*j/s.m;v.w+=c*j/s.I;
  const tx=-nz,tz=nx,vt=(v.vx+v.w*oz)*tx+(v.vz-v.w*ox)*tz,ct=oz*tx-ox*tz,jt=cl(-vt/(1/s.m+ct*ct/s.I),-mu*j,mu*j);v.vx+=tx*jt/s.m;v.vz+=tz*jt/s.m;v.w+=ct*jt/s.I*.6;return -vn;}
export function hurt(v,dv,x,z,by){if(dv<2.4)return;const d=(dv-2)*(v.s.two?1.2:v.t==='truck'||v.t==='bus'?.9:v.t==='vlaaikar'?1.1:1.7)*(v.tough||1);v.hp-=d;if(v.min&&v.hp<v.min)v.hp=v.min;if(v.hp<=0&&!v.dead){v.hp=0;v.dead=true;emit('wreck',v,by);}}
const MB={bench:60,bin:35,stopB:40,bollard:120,post:110,charger:90,board:60,tap:60,table:18,parasol:26,gate:70};
function solids(v,vh){const s=v.s,R=s.cr;let hard=0;const c=Math.cos(v.a),q=-Math.sin(v.a);
  for(const o of s.cs){let px=v.x+c*o,pz=v.z+q*o;const n=contacts(px,pz,R,v.y,Math.min(1.5,s.H),.34,true);for(let k=0;k<n;k++){const kd=HIT.k[k],id=HIT.id[k],nx=HIT.nx[k],nz=HIT.nz[k],d=HIT.d[k];const sp=-(v.vx*nx+v.vz*nz);
      if(kd===4){const p=wakeParked(id);p.rest=0;continue;}
      if((kd===2||kd===3)&&!s.two&&sp>2.6){let kn,x,z,a,m;if(kd===2){[x,z,a]=lPos(id);kn=['lampA','lampB','lampC'][D.l_k[id]];m=D.l_k[id]===2?150:90;if(sp>4.5||v.t==='truck'||v.t==='bus')P.dead.add('l'+id);else kn=null;}else{kn=kindName(id);if(SOLID[kn]&&SOLID[kn][2]===1){[x,z,a]=fPos(id);m=MB[kn]||50;P.dead.add(id);}else kn=null;}
        if(kn){W.propsDirty=true;knock(kn,x,terrain(x,z),z,a,v.vx,v.vz);const f=m/(m+s.m);v.vx*=1-f;v.vz*=1-f;hurt(v,2+sp*f*3,x,z);emit('crash',v,sp*f*4+1.5,x,z,'prop');if(D.l_k[id]!==undefined&&kd===2)spark(x,v.y+1,z,10);continue;}}
      v.x+=nx*d*.96;v.z+=nz*d*.96;px+=nx*d*.96;pz+=nz*d*.96;const ox=px-nx*R-v.x,oz=pz-nz*R-v.z;const dv=wallHit(v,ox,oz,nx,nz,s.two?.05:.18,kd===0?.18:.35);if(dv>hard)hard=dv;
      if(dv>2.2){hurt(v,dv,px,pz);emit('crash',v,dv,px-nx*R,pz-nz*R,kd===1?'tree':'wall');if(dv>5)spark(px-nx*R,v.y+.5,pz-nz*R,6);}
      else if(dv>.05&&Math.hypot(v.vx,v.vz)>5&&Math.random()<.2){spark(px-nx*R,v.y+.45,pz-nz*R,1);emit('scrape',v);}}}
  return hard;}
/** car against car */
function pair(A,B){const dx=B.x-A.x,dz=B.z-A.z,rr=(A.s.L+B.s.L)*.5+.3;if(dx*dx+dz*dz>rr*rr||Math.abs(A.y-B.y)>2.4)return;const hl=B.s.L/2-.06,hw=B.s.W/2-.02,c=Math.cos(B.a),s=Math.sin(B.a),ca=Math.cos(A.a),sa=-Math.sin(A.a),R=A.s.cr;
  let bd=0,bx=0,bz=0,nx=0,nz=0;for(const o of A.s.cs){const px=A.x+ca*o,pz=A.z+sa*o,ex=px-B.x,ez=pz-B.z,u=ex*c-ez*s,v=ex*s+ez*c,cu=cl(u,-hl,hl),cv=cl(v,-hw,hw);let ou=u-cu,ov=v-cv,d=Math.hypot(ou,ov),pen;if(d>=R)continue;if(d<1e-4){const a1=hl-Math.abs(u),b1=hw-Math.abs(v);if(a1<b1){ou=Math.sign(u)||1;ov=0;pen=a1+R;}else{ou=0;ov=Math.sign(v)||1;pen=b1+R;}}else{ou/=d;ov/=d;pen=R-d;}if(pen>bd){bd=pen;nx=ou*c+ov*s;nz=-ou*s+ov*c;bx=px-nx*R;bz=pz-nz*R;}}
  if(!bd)return;const mA=A.fix?1e9:A.s.m,mB=B.fix?1e9:B.s.m,q=mB/(mA+mB);if(A.ctl!=='path'){A.x+=nx*bd*q;A.z+=nz*bd*q;}if(B.ctl!=='path'){B.x-=nx*bd*(1-q);B.z-=nz*bd*(1-q);}
  const ax=bx-A.x,az=bz-A.z,ox=bx-B.x,oz=bz-B.z;const vx=A.vx+A.w*az-B.vx-B.w*oz,vz=A.vz-A.w*ax-B.vz+B.w*ox,vn=vx*nx+vz*nz;A.touch=B.touch=W.t;if(vn>=0)return;const k1=az*nx-ax*nz,k2=oz*nx-ox*nz,IA=A.fix?1e12:A.s.I,IB=B.fix?1e12:B.s.I,j=-1.22*vn/(1/mA+1/mB+k1*k1/IA+k2*k2/IB);
  const tx=-nz,tz=nx,vt=vx*tx+vz*tz,jt=cl(-vt*.4/(1/mA+1/mB),-.3*j,.3*j);const Jx=nx*j+tx*jt,Jz=nz*j+tz*jt;A.vx+=Jx/mA;A.vz+=Jz/mA;A.w+=(az*Jx-ax*Jz)/IA;B.vx-=Jx/mB;B.vz-=Jz/mB;B.w-=(oz*Jx-ox*Jz)/IB;A.rest=B.rest=0;
  const da=j/mA,db=j/mB;if(da>.7||db>.7){if(A.ctl==='path'&&da>.55){A.ctl='hit';A.hitT=W.t;}if(B.ctl==='path'&&db>.55){B.ctl='hit';B.hitT=W.t;}emit('bump',A,B,-vn,bx,bz);}if(-vn>1.8){hurt(A,da*1.15,bx,bz,B);hurt(B,db*1.15,bx,bz,A);emit('crash',A,-vn*.8,bx,bz,'car',B);if(-vn>5)spark(bx,A.y+.5,bz,8);}}
// ---- driving
const wx=[1,1,-1,-1],wz=[-1,1,-1,1],hh=[0,0,0,0];
function drive(v,dt){const s=v.s,c=Math.cos(v.a),sn=Math.sin(v.a),fx=c,fz=-sn,rx=sn,rz=c;let u=v.vx*fx+v.vz*fz,l=v.vx*rx+v.vz*rz;const au=Math.abs(u),gnd=!v.air;
  let mu=s.gr*W.grip*(v.soft?.80:1);let thr=v.dead||v.sink?0:v.thr,ax=0;v.brk=0;
  if(gnd){if(thr>0){if(u<-.6){ax=11*thr;v.brk=1;}else ax=s.ac*(v.boost||1)*thr*Math.max(0,1-Math.pow(au/(s.vm*(v.boost?1.12:1)),2.2))*(s.two&&au<1?1.4:1);}
    else if(thr<0){if(u>.7){ax=(s.ped?6:s.two?9:12)*thr;v.brk=1;}else{const vr=s.ped?1.4:s.two?2:9;ax=s.ac*.62*thr*Math.max(0,1-(au/vr)**2);}}
    const mxa=mu*G0*1.15;ax=cl(ax,-mxa,mxa);let dr=.22+.0011*u*u+(thr===0?(v.pl?.7:.9):0)+(v.soft?1.1+au*.05:0);if(v.hb)dr+=(v.who||v.pl||v.ctl)?6.5*Math.min(1,mu):9;u+=ax*dt;u-=Math.sign(u)*Math.min(Math.abs(u),dr*dt);u-=G0*Math.sin(v.pg)*dt*(v.hb&&au<.6?0:.75);}
  v.ax+=(ax-v.ax)*Math.min(1,dt*7);
  // steering: a little more than the tyres can hold, so cornering stays playful
  const lim=Math.min(s.two?.72:.62,1.55*s.gr*G0*s.wb/(u*u+.01)+.016),sr=v.pl?5.2:6;v.sa+=cl(v.st*lim-v.sa,-sr*dt*.62,sr*dt*.62);if(Math.abs(v.sa)>lim)v.sa=Math.sign(v.sa)*lim;
  if(gnd){let wd=-u*Math.tan(v.sa)/s.wb;const hold=v.hb&&au>4;if(hold)wd*=1.75;const wm=mu*G0*(hold?2.2:1.5)/Math.max(2.4,au);wd=cl(wd,-wm,wm);v.w+=(wd-v.w)*(1-Math.exp(-dt*(hold?5.5:Math.abs(l)>4?6:13)));const gl=mu*G0*(hold?.50:1.55)*(s.two?1.6:1);v.slip=Math.abs(l);l-=cl(l,-gl*dt,gl*dt);if(au<.4&&Math.abs(l)<.4&&v.hb){v.w*=Math.exp(-dt*9);}}
  v.vx=fx*u+rx*l;v.vz=fz*u+rz*l;v.u=u;v.l=l;v.a+=v.w*dt;v.x+=v.vx*dt;v.z+=v.vz*dt;v.spin+=u/s.R*dt;
  // the road under the wheels
  const c2=Math.cos(v.a),s2=Math.sin(v.a),hb=s.wb/2,hw=s.two?.06:s.W*.42,nw=s.two?2:4;let hi=-1e9,wet=0,soft=0;for(let i=0;i<4;i++){if(nw===2&&i%2){hh[i]=hh[i-1];continue;}const o=wx[i]*hb,p=wz[i]*hw,X=v.x+c2*o+s2*p,Z=v.z-s2*o+c2*p,f=floorAt(X,Z,v.y+.1,.62);hh[i]=f.h;if(f.water)wet++;if(f.m>=6&&f.m<=11)soft++;if(f.h>hi)hi=f.h;if(f.h>v.y+.78&&!v.air){ // too high to climb: a quay or a cliff
      const d=Math.hypot(o,p)||1,nx=-(c2*o+s2*p)/d,nz=-(-s2*o+c2*p)/d;const dv=wallHit(v,-nx*d,-nz*d,nx,nz,.15,.3);v.x+=nx*.12;v.z+=nz*.12;hh[i]=v.y;if(dv>2.2){hurt(v,dv);emit('crash',v,dv,X,Z,'wall');}}}
  if(!v.air&&!v.s.boat){const f=floorAt(v.x,v.z,v.y+.1,.62);if(f.h>v.y+1.6){v.y=f.h;v.vy=0;hh[0]=hh[1]=hh[2]=hh[3]=f.h;}}   // never stay below the ground
  v.soft=soft*2>nw;const hf=(hh[0]+hh[1])/2,hr=(hh[2]+hh[3])/2,tg=(hf+hr)/2,pg=Math.atan2(hf-hr,s.wb),rg=s.two?0:Math.atan2((hh[0]+hh[2]-hh[1]-hh[3])/2,hw*2);
  if(wet>=nw/2&&v.y-tg<.5){if(!v.sink){v.sink=.001;splash(v.x,tg,v.z,26,1.5);emit('splash',v.x,v.z,2,v);}v.sink+=dt;v.y=tg-.25-Math.min(3.2,v.sink*.45);v.vx*=Math.exp(-dt*1.8);v.vz*=Math.exp(-dt*1.8);v.w*=Math.exp(-dt*2);v.pg+=(-.16-v.pg)*dt;v.pit=v.pg;v.air=0;if(Math.random()<dt*6)puff(v.x,tg+.05,v.z,{r:.85,gr:.9,b:.93,a:.5,s:.3,vy:.2,l:.7});return;}
  if(tg-v.y>-.03||(!v.air&&v.y-tg<.16&&v.vy>-3)){const y0=v.y;v.y+=(tg-v.y)*Math.min(1,dt*(s.two?20:17));if(v.air){const im=-v.vy;if(im>3.5){emit('land',v,im);dust(v.x,v.y,v.z,4);if(im>9)hurt(v,im*.55);}v.air=0;}v.vy=cl(u*Math.sin(pg),-8,8);const pe=Math.min(1,dt*13);v.pg+=(pg-v.pg)*pe;v.rg+=(rg-v.rg)*pe;}
  else{v.vy-=G0*dt;v.y+=v.vy*dt;v.air+=dt;if(v.y<tg)v.y=tg;v.pg+=(cl(v.vy*.03,-.4,.3)-v.pg)*Math.min(1,dt*1.5);}
  const la=v.w*u;if(s.two){const lean=cl(-la*.095,-.65,.65)*(au>1?1:au);v.rol+=(lean-v.rol)*Math.min(1,dt*9);v.pit=v.pg;}else{const k=s.H>2.5?.013:.0085;v.rol+=(v.rg+cl(la*k,-.10,.10)-v.rol)*Math.min(1,dt*7);v.pit=v.pg+cl(v.ax*.0052,-.055,.05);}
  // rubber and dust
  const sl=gnd&&!s.two&&(v.slip>3||v.hb&&au>5||v.brk&&au>9&&v.thr<-.9);if(sl&&W.wet<.5&&W.snow<.4&&!v.soft){for(const p of[-1,1]){const o=-hb,X=v.x+c2*o+s2*p*hw,Z=v.z-s2*o+c2*p*hw;const key=p<0?'kl':'kr',L=v[key];if(L&&Math.hypot(L[0]-X,L[2]-Z)<2.5)skid(L[0],L[1],L[2],X,v.y,Z,.10,Math.min(.6,.12+v.slip*.05));v[key]=[X,v.y,Z];}if(Math.random()<.35)puff(v.x-c2*hb,v.y+.1,v.z+s2*hb,{s:.3,vy:.5,g:1.5,r:.75,gr:.75,b:.75,a:.16,l:.9});}else{v.kl=v.kr=null;if(v.soft&&au>7&&gnd&&Math.random()<.25)puff(v.x-c2*hb,v.y+.1,v.z+s2*hb,{s:.3,vy:.8,g:1.4,r:.45,gr:.38,b:.26,a:.28,l:.8,sp:1.5});}
  if(v.hp<38&&!v.sink&&Math.random()<dt*(v.dead?16:7)){const o=s.L*.38;smoke(v.x+c2*o,v.y+s.H*.6,v.z-s2*o,v.dead?.09:.42,v.dead?.5:.25);}
  const B=D.play,e=60;if(v.x<B[0]-e||v.x>B[2]+e||-v.z<B[1]-e||-v.z>B[3]+e){const nx=v.x<B[0]-e?1:v.x>B[2]+e?-1:0,nz=-v.z<B[1]-e?-1:-v.z>B[3]+e?1:0;v.x+=nx*.4;v.z+=nz*.4;const vn=v.vx*nx+v.vz*nz;if(vn<0){v.vx-=1.4*vn*nx;v.vz-=1.4*vn*nz;}if(v.pl)emit('edge');}}
function sail(v,dt){const s=v.s,c=Math.cos(v.a),sn=Math.sin(v.a);let u=v.vx*c-v.vz*sn,l=v.vx*sn+v.vz*c;const big=s.L>10;u+=(v.dead?0:v.thr>0?v.thr*s.ac*Math.max(0,1-(u/s.vm)**2):v.thr*s.ac*.7*Math.max(0,1-(u/4)**2))*dt;u-=u*(.10+.012*Math.abs(u))*dt;l-=l*Math.min(1,dt*(big?1:1.5));v.sa+=(v.st-v.sa)*Math.min(1,dt*4);v.w+=(-v.sa*cl(u,-4,9)*(big?.02:.105)-v.w)*Math.min(1,dt*2.2);v.vx=c*u+sn*l;v.vz=-sn*u+c*l;v.u=u;v.l=l;v.a+=v.w*dt;const ox=v.x,oz=v.z;v.x+=v.vx*dt;v.z+=v.vz*dt;const w0=waterAt(v.x,v.z);const t=W.t;
  if(w0!==null){v.wl=w0;}v.y=(v.wl??v.y)+Math.sin(t*1.3+v.id)*.035-(big?0:.02);v.pit=(big?0:cl(u*.011,0,.11))+Math.sin(t*1.1+v.id*2)*.008;v.rol=-v.w*(big?.03:.16)+Math.sin(t*.9+v.id)*(big?.003:.018);
  const c2=Math.cos(v.a),s2=Math.sin(v.a),q=s.W*.36;for(const o of[s.L*.46,s.L*.2,-s.L*.2,-s.L*.44])for(const p of o>s.L*.4?[0]:[-q,q]){const X=v.x+c2*o+s2*p,Z=v.z-s2*o+c2*p,w=waterAt(X,Z);const f=w===null;if(f){let nx=0,nz=0;for(let k=0;k<8;k++){const e=k*.785,ex=Math.cos(e),ez=Math.sin(e);if(waterAt(X+ex*2.2,Z+ez*2.2)!==null){nx+=ex;nz+=ez;}}let d=Math.hypot(nx,nz);if(d<.5){d=Math.hypot(o,p)||1;nx=-(c2*o+s2*p);nz=s2*o-c2*p;}nx/=d;nz/=d;if(!big&&o>0&&Math.abs(u)>.3){const e=(c2*nz+s2*nx);v.w-=(Math.abs(e)<.05?.05:e)*Math.min(1.2,Math.abs(u)*.12)*dt*6;}const dv=wallHit(v,X-v.x,Z-v.z,nx,nz,.25,.2);v.x+=nx*.08;v.z+=nz*.08;if(dv>2){hurt(v,dv*.7);emit('crash',v,dv,X,Z,'wall');}}}
  if(!big)for(const o of[s.L*.36,0,-s.L*.36]){const px=v.x+c2*o,pz=v.z-s2*o,n=contacts(px,pz,.95,v.y+.2,1.2,.1,false);for(let k=0;k<n;k++)if(HIT.k[k]===0){v.x+=HIT.nx[k]*HIT.d[k];v.z+=HIT.nz[k]*HIT.d[k];wallHit(v,px-HIT.nx[k]*.95-v.x,pz-HIT.nz[k]*.95-v.z,HIT.nx[k],HIT.nz[k],.2,.2);}}
  if(Math.abs(u)>2.2&&!v.far){const e=big?.25:.5;if(Math.random()<e)for(const p of[-1,1]){puff(v.x-c2*s.L*.45+s2*p*s.W*.3,v.y+.05,v.z+s2*s.L*.45+c2*p*s.W*.3,{s:.25,vy:.35,g:1.1,r:.88,gr:.93,b:.95,a:.35,l:1.1,sp:.9});if(!big&&u>4)puff(v.x+c2*s.L*.30+s2*p*s.W*.5,v.y+.1,v.z-s2*s.L*.30+c2*p*s.W*.5,{s:.16,vy:1.2,vx:s2*p*1.6,vz:c2*p*1.6,g:.7,r:.9,gr:.95,b:.96,a:.4,l:.6,k:2});}}}
/** one simulation step for every vehicle that is not on rails */
export function stepVeh(dt){for(const v of cars){v.age+=dt;if(v.ctl==='path')continue;if(v.ctl===null&&!v.pl){v.thr=0;v.st=0;v.hb=1;const sp=v.vx*v.vx+v.vz*v.vz;if(v.rest>1.2&&!v.dead&&!v.sink)continue;v.rest=sp<.02&&Math.abs(v.w)<.03&&!v.air?v.rest+dt:0;}
    if(v.s.boat){sail(v,dt);continue;}const n=Math.max(1,Math.ceil(Math.hypot(v.vx,v.vz)*dt/.45));for(let k=0;k<n;k++){drive(v,dt/n);if(!v.sink&&!v.noHit)solids(v);}}
  for(let i=0;i<cars.length;i++){const A=cars[i];for(let j=i+1;j<cars.length;j++){const B=cars[j];if(A.ctl==='path'&&B.ctl==='path'||A.s.boat!==B.s.boat||A.noHit||B.noHit)continue;const r=A.s.L+B.s.L;if(Math.abs(A.x-B.x)>r||Math.abs(A.z-B.z)>r)continue;const w=Math.abs(A.u)+Math.abs(B.u);if(A.ctl===null&&!A.pl&&B.ctl===null&&!B.pl&&A.rest>1&&B.rest>1)continue;if(A.s.L<=B.s.L)pair(A,B);else pair(B,A);}}}
// ---- drawing
const near={},far={};let wh,wh2,boatI={};
export function initVeh(q){for(const k in VT){const s=VT[k];if(s.boat){boatI[k]=new Inst((k==='sloop'?sloop():barge(k==='tour')).geo(),k==='sloop'?14:4,{far:k!=='sloop'});continue;}near[k]=new Inst(bodyGeo(k,0).geo(),k==='bike'?q.riders||24:k==='bus'||k==='truck'?6:14);if(!s.two&&k!=='vlaaikar')far[k]=new Inst(bodyGeo(k,1).geo(),k==='bus'||k==='truck'?8:22);}wh=new Inst(wheel(.32,.21).geo(),160);wh2=new Inst(wheel(.47,.30).geo(),36);}
const HC=[1,.93,.80];
export function drawVeh(q){for(const k in near)near[k].begin();for(const k in far)far[k].begin();for(const k in boatI)boatI[k].begin();wh.begin();wh2.begin();const nt=U.uEnv.value.w,R1=q.vNear||48,T0=W.t;
  for(const v of cars){const s=v.s,d=Math.hypot(v.x-W.cx,v.z-W.cz);v.far=d>120;if(d>(s.boat?1400:q.vFar||320)||v.hide)continue;const c=v.col,k=v.t,on=v.dead?0:Math.max(nt>.25&&(v.ctl||v.pl||v.who)?1:0,v.lamp);const dm=v.dead?.35:v.hp<60?.8:1;
    if(s.boat){boatI[k].add(v.x,v.y,v.z,v.a,c[0],c[1],c[2],nt>.3?1:0,v.pit,v.rol);if(nt>.3){glows.add(v.x+Math.cos(v.a)*s.L*.4,v.y+1.6,v.z-Math.sin(v.a)*s.L*.4,.7,.3,1,.5);glows.add(v.x-Math.cos(v.a)*s.L*.42,v.y+2,v.z+Math.sin(v.a)*s.L*.42,.8,1,.9,.7);}continue;}
    const nr=(d<R1||!far[k])&&near[k].n<near[k].max;const I=nr?near[k]:far[k];if(!I)continue;const sir=v.siren?((T0*3.2)%1<.5?1:.15):on;I.add(v.x,v.y,v.z,v.a,c[0]*dm,c[1]*dm,c[2]*dm,k==='police'?sir:on,v.pit,v.rol);
    const ca=Math.cos(v.a),sa=Math.sin(v.a);if(nr&&!s.two){const tp=Math.tan(v.pg),tr=Math.tan(v.rg);for(const[x,h,r]of wheelsOf(s.b||k)){const I2=r>.4?wh2:wh,st=x>0?-v.sa:0;for(const zz of h?[-h,h]:[0])I2.add(v.x+ca*x+sa*zz,v.y+r+x*tp-zz*tr,v.z-sa*x+ca*zz,v.a+st,1,1,1,0,-v.spin*s.R/r,0,r/(r>.4?.47:.32));}}
    if(d>240)continue;const fx=ca*s.L*.5,fz=-sa*s.L*.5,hw=s.W*.34;
    if(on>.1&&nt>.02){if(s.two){glows.add(v.x+ca*.5,v.y+.9,v.z-sa*.5,.45,.9,.85,.75);if(d<100)lights.add(v.x+ca*.6,v.z-sa*.6,9,.34*nt,.32*nt,.27*nt,((-v.a)%6.28318+6.28318)%6.28318);}
      else{for(const p of[-hw,hw]){glows.add(v.x+fx*1.01+sa*p,v.y+.66+s.L*.5*Math.sin(v.pit),v.z+fz*1.01+ca*p,.85,HC[0]*nt,HC[1]*nt,HC[2]*nt);glows.add(v.x-fx*1.01+sa*p,v.y+.78,v.z-fz*1.01+ca*p,v.brk?.95:.5,(v.brk?1.3:.6)*nt,.03,.02);}if(d<110)lights.add(v.x+fx*.9,v.z+fz*.9,v.pl?26:19,.62*nt,.57*nt,.47*nt,((-v.a)%6.28318+6.28318)%6.28318);}}
    else if(v.brk&&!s.two&&d<90)for(const p of[-hw,hw])glows.add(v.x-fx*1.01+sa*p,v.y+.78,v.z-fz*1.01+ca*p,.45,.75,.02,.02);
    if(v.siren){const f=(T0*3.2)%1<.5,e=.55+.6*nt;for(const p of[-1,1]){const o=(p>0)===f;if(o){glows.add(v.x-ca*.25+sa*p*.36,v.y+s.H+.12,v.z+sa*.25+ca*p*.36,1.9,.10*e,.35*e,1.5*e);if(nt>.05)lights.add(v.x+sa*p,v.z+ca*p,17,.02,.10*nt,.62*nt);}}}
    if(v.ind&&(T0*1.6)%1<.55&&d<90)for(const e of[-1,1])glows.add(v.x+fx*e+sa*hw*v.ind*1.2,v.y+.7,v.z+fz*e+ca*hw*v.ind*1.2,.42,1,.45,.05);}
  for(const k in near)near[k].end();for(const k in far)far[k].end();for(const k in boatI)boatI[k].end();wh.end();wh2.end();}
/** is a point inside a vehicle's outline? returns side offset data */
export function inVeh(v,x,z,pad){const c=Math.cos(v.a),s=Math.sin(v.a),dx=x-v.x,dz=z-v.z,u=dx*c-dz*s,q=dx*s+dz*c;return Math.abs(u)<v.s.L/2+pad&&Math.abs(q)<v.s.W/2+pad?{u,q}:null;}
export function nearVeh(x,y,z,r,f){let b=null,bd=r;for(const v of cars){if(Math.abs(v.y-y)>2.6||f&&!f(v))continue;const c=Math.cos(v.a),s=Math.sin(v.a),dx=x-v.x,dz=z-v.z,u=Math.max(0,Math.abs(dx*c-dz*s)-v.s.L/2),q=Math.max(0,Math.abs(dx*s+dz*c)-v.s.W/2),d=Math.hypot(u,q);if(d<bd){bd=d;b=v;}}return b;}
