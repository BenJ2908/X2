// Traffic: cars, buses and cyclists that follow the real street network, plus trains and river boats.
import {D,terrain} from './data.js';
import {U,glows,lights,G} from './gfx.js';
import {Inst} from './kit.js';
import {coach} from './cars.js';
import {edgeAt,floorAt,waterAt,SINK} from './ground.js';
import {R,Path,DRIVE,BIKE,nearest,route,okDir,other,from,LIMIT} from './roads.js';
import {ray} from './phys.js';
import {cars,mk,kill,VT,inVeh} from './veh.js';
import {phase,hash,P} from './props.js';
import {citizen,Rng} from './human.js';
import {W,inView,emit,cl,wrap,mixA} from './bus.js';
const rng=new Rng(20260612),rnd=rng.f;
const PAL=[[.10,.10,.11],[.13,.13,.14],[.36,.37,.39],[.50,.51,.52],[.72,.73,.74],[.84,.84,.83],[.12,.18,.32],[.10,.28,.44],[.50,.09,.10],[.62,.13,.10],[.18,.28,.22],[.48,.42,.33],[.74,.44,.14],[.28,.46,.52]];
export const paint=()=>PAL[rnd()*PAL.length|0];
const pickType=e=>{const c=D.e_c[e],r=rnd();if(c<=4){if(r<.05)return'bus';if(r<.11)return'truck';if(r<.20)return'van';if(r<.24)return'taxi';if(r<.26)return'police';if(r<.29)return'sport';if(r<.32)return'scooter';}else{if(r<.10)return'van';if(r<.13)return'taxi';if(r<.17)return'scooter';if(r<.18)return'sport';}const q=rnd();return q<.2?'mini':q<.55?'hatch':q<.70?'estate':q<.80?'sedan':'suv';};
const p0={},p1={},p2={};const cand=[];
/** keep traffic out of a circle, for a scene in the street; without arguments the street is open again */
let Q_=null;
export function quiet(x,z,r=26){Q_=x===undefined?null:{x,z,r};if(!Q_)return;for(const v of cars.slice())if((v.ctl==='path'||v.ctl==='hit'||v.ctl===null&&!v.keep&&!v.mine&&!v.pl)&&!v.s.boat&&Math.hypot(v.x-x,v.z-z)<r+3)kill(v);P.cg.each(x,z,r*.4,i=>P.carGone.add(i));W.propsDirty=true;}
/** can the camera see this spot? */
const seen=(x,y,z,d)=>inView(x,z,6)&&(d<40||ray(W.cx,W.cy,W.cz,x,y+1.2,z)>=1);
function spot(R0,R1,ok){cand.length=0;const a=rnd()*6.283,d=R0+(R1-R0)*rnd(),x=W.px+Math.cos(a)*d,z=W.pz+Math.sin(a)*d;R.each(x,z,30,e=>{if(ok(e))cand.push(e);});if(!cand.length)return null;const e=cand[rnd()*cand.length|0],s=D.e_len[e]*rnd();edgeAt(e,s,p0);if(Q_&&Math.hypot(p0.x-Q_.x,p0.z-Q_.z)<Q_.r+6)return null;const q=Math.hypot(p0.x-W.px,p0.z-W.pz);if(q<R0*.7||q>R1+20)return null;return{e,s,x:p0.x,y:p0.y,z:p0.z,d:q};}
/** put a vehicle on the network */
export function onPath(t,w,u,o={}){const s=VT[t],net=s.ped?BIKE:DRIVE;const P=new Path(w,u,o.rnd||rnd,o.route,net);P.ensure(20);P.at(0,p0);const v=mk(t,p0.x,p0.z,Math.atan2(-p0.dz,p0.dx),{y:p0.y,ctl:'path',path:P,col:o.col||paint(),u:o.u??4,ox:0,oz:0,oa:0,tk:rnd()*.1,vt:4,wait:0,nice:.8+rnd()*.35,...o.v});if(s.two)v.who=citizen(rnd,W.winter);v.hatC=null;pose(v,0);return v;}
function pose(v,dt){const P=v.path,s=v.s,wb=s.wb;P.step(v.u*dt,p0);P.at(wb,p1);let a=Math.atan2(-(p1.z-p0.z),p1.x-p0.x);if(Math.hypot(p1.x-p0.x,p1.z-p0.z)<wb*.3)a=v.a;
  const k=v.u*dt;if(v.ox||v.oz||v.oa){const f=Math.exp(-k*.22);v.ox*=f;v.oz*=f;v.oa*=f;if(Math.abs(v.ox)+Math.abs(v.oz)+Math.abs(v.oa)<.01)v.ox=v.oz=v.oa=0;}
  v.sq=(v.sq||0)+((v.sqT||0)-(v.sq||0))*Math.min(1,k*.16);const x=(p0.x+p1.x)/2+v.ox+Math.sin(a)*v.sq,z=(p0.z+p1.z)/2+v.oz+Math.cos(a)*v.sq,na=a+v.oa;const w=dt?wrap(na-v.a)/dt:0;v.w=v.w*.8+cl(w,-3,3)*.2;if(dt){v.vx=(x-v.x)/dt;v.vz=(z-v.z)/dt;}else v.vx=v.vz=0;v.x=x;v.z=z;v.a=na;v.spin+=k/s.R;v.sa=cl(-v.w*wb/Math.max(2,v.u),-.5,.5);
  const d=Math.hypot(x-W.px,z-W.pz);if(d<95){const c=Math.cos(na)*wb/2,q=-Math.sin(na)*wb/2,y0=v.y||p0.y,hf=floorAt(x+c,z+q,Math.max(p1.y,p0.y)+.5,.5).h,hr=floorAt(x-c,z-q,Math.max(p0.y,p1.y)+.5,.5).h;const ty=(hf+hr)/2;v.y+=(ty-v.y)*(dt?Math.min(1,dt*14):1);v.pg+=(Math.atan2(hf-hr,wb)-v.pg)*(dt?Math.min(1,dt*10):1);}else{v.y=(p0.y+p1.y)/2;v.pg=Math.atan2(p1.y-p0.y,wb);}
  v.pit=v.pg+(s.two?0:cl(v.ax*.007,-.04,.03));v.rol+=((s.two?cl(-v.w*v.u*.09,-.4,.4):cl(v.w*v.u*.008,-.06,.06))-v.rol)*Math.min(1,dt*6);}
const smp=[];
function think(v,peds,pl){const P=v.path,s=v.s,B=s.L>7?3.0:4.2,u=v.u,look=u*u/(2*B)+12+s.L/2;P.ensure(look+18);let i=P.i,sd=-P.t,vm=99,stop=1e9,why=0;const lim=(v.fast||1)*v.nice*(W.wet>.5?.9:1)*(W.snow>.5?.75:1);
  // speed limits, corners, lights and give-way lines ahead
  for(let k=i;k<P.p.length&&sd<look;k++){const q=P.p[k];const L=Math.min(s.vm*.9,s.ped?5.2*v.nice:q.v*lim*(s.two?.95:1));vm=Math.min(vm,Math.sqrt(L*L+2*B*.7*Math.max(0,sd)));const ds=sd-s.L*.5+s.wb*.0-1.2;
    if(Q_&&ds>-1.5&&Math.hypot(q.x-Q_.x,q.z-Q_.z)<Q_.r){if(ds<stop){stop=ds;why=1;}}
    if(ds>-1.5&&!v.rush){if(q.sig&&!v.siren){const i=q.sig-1,f=phase(D.s_c[i],D.s_g[i],W.t);if(f===0||f===1&&ds>u*u/9){if(ds<stop){stop=ds;why=1;}}}
      else if(q.give&&!s.ped&&v.gave!==q.give){const nx=R.nx(q.give-1),nz=R.nz(q.give-1);if(ds<14){let busy=false;for(const c of cars){if(c===v||c.s.ped||c.u<1&&c.ctl!=='path')continue;const dx=nx-c.x,dz=nz-c.z,d=Math.hypot(dx,dz);if(d<26&&c.u>1.5){const ap=(dx*c.vx+dz*c.vz)/(d*c.u+.01);if(ap>.35&&d>3&&Math.abs(wrap(c.a-v.a))>.5&&Math.abs(wrap(c.a-v.a))<2.7){busy=true;break;}}}
          if(busy&&v.wait<7){if(ds<stop){stop=ds;why=2;}}else if(ds<2.5)v.gave=q.give;}}}
    const n=P.p[k+1];if(n)sd+=Math.hypot(n.x-q.x,n.z-q.z);}
  // whoever is in the way
  let bl=null;v.sqT=0;if(!(v.ghost>W.t)){const m=Math.min(9,2+Math.ceil(look/3.2)),hw=s.W/2+(s.two?.05:.18);smp.length=0;for(let k=1;k<=m;k++){P.at(s.wb/2+s.L*.5+k*3.0-2.2,p2);smp.push(p2.x,p2.z);}
    const cx=v.x+Math.cos(v.a)*look*.5,cz=v.z-Math.sin(v.a)*look*.5,rr=look*.5+8;
    const chk=(c,test,sp)=>{for(let k=0;k<m;k++)if(test(smp[k*2],smp[k*2+1])){const g=k*3.0+.5;const w=Math.sqrt(sp*sp+2*B*Math.max(0,g-1.4));if(w<vm){vm=w;if(g<8)bl=c;}if(g<1.6&&sp<.5){stop=Math.min(stop,0);why=3;bl=c;}return;}};
    for(const c of cars){if(c===v||Math.abs(c.x-cx)>rr+c.s.L||Math.abs(c.z-cz)>rr+c.s.L||Math.abs(c.y-v.y)>3)continue;if(c.s.ped&&s.ped&&c.ctl==='path')continue;if(c.ctl==='path'&&Math.cos(c.a-v.a)<-.75){const dx=c.x-v.x,dz=c.z-v.z,fw=dx*Math.cos(v.a)-dz*Math.sin(v.a);if(fw>-4&&fw<26&&Math.abs(dx*Math.sin(v.a)+dz*Math.cos(v.a))<2.9)v.sqT=c.s.ped||s.ped?.3:.75;continue;}const f=Math.cos(v.a)*c.vx-Math.sin(v.a)*c.vz;chk(c,(x,z)=>inVeh(c,x,z,hw),Math.max(0,f));}
    if(!v.rush||v.trip)for(const p of peds){if(p.off||Math.abs(p.x-cx)>rr||Math.abs(p.z-cz)>rr||Math.abs(p.y-v.y)>2.5)continue;chk(p,(x,z)=>(x-p.x)**2+(z-p.z)**2<(hw+.45)**2,0);}
    if(pl&&!pl.car&&Math.abs(pl.x-cx)<rr&&Math.abs(pl.z-cz)<rr&&Math.abs(pl.y-v.y)<2.5)chk(pl,(x,z)=>(x-pl.x)**2+(z-pl.z)**2<(hw+.6)**2,0);}
  // pull over for a siren
  const sr=pl&&pl.car&&pl.car.siren?pl.car:null;if(sr&&!s.ped&&!v.keep){const dx=sr.x-v.x,dz=sr.z-v.z,d=Math.hypot(dx,dz);if(d<58&&Math.abs(sr.y-v.y)<4&&Math.abs(dx*Math.sin(v.a)+dz*Math.cos(v.a))<15){v.sqT=Math.max(v.sqT,s.two?.4:1.3);vm=Math.min(vm,d<36?2.4:5);}}
  if(stop<1e8)vm=Math.min(vm,stop<.4?0:Math.sqrt(2*B*Math.max(0,stop-.3)));if(v.hold)vm=0;v.vt=vm;v.why=why;v.block=bl;
  // indicator
  const q=P.p[Math.min(P.p.length-1,P.i+6)];v.ind=0;if(q&&!s.two){P.at(s.wb,p1);P.at(s.wb+16,p2);const t=wrap(Math.atan2(-p2.dz,p2.dx)-Math.atan2(-p1.dz,p1.dx));if(t>.5)v.ind=-1;else if(t<-.5)v.ind=1;}}
let sT=0;
export function trafficUpdate(dt,q,peds,pl){
  for(let i=cars.length-1;i>=0;i--){const v=cars[i];if(v.pl||v.s.boat||v.keep&&!v.trip)continue;const d=Math.hypot(v.x-W.px,v.z-W.pz);
    if(!v.keep){const lim=v.ctl==='path'?(v.s.ped?150:235):v.ctl==='cop'?1e9:260;if(d>lim||d>120&&v.ctl==='path'&&!inView(v.x,v.z,10)){if(v.parked!==undefined&&!v.moved)W.unpark&&W.unpark(v);kill(v);continue;}
    if(v.sink>7||v.dead&&v.age>30&&d>60&&!inView(v.x,v.z)){kill(v);continue;}}
    if(v.ctl==='hit'){v.thr=0;v.hb=1;v.st=0;if(v.dead||v.sink){v.ctl=null;v.lamp=0;emit('bail',v);continue;}if(W.t-v.hitT>2.4&&Math.hypot(v.vx,v.vz)<.5)rejoin(v);continue;}
    if(v.ctl!=='path')continue;
    v.tk-=dt;if(v.tk<=0){v.tk=.1;think(v,peds,pl);}
    const B=v.s.L>7?2.0:v.s.ped?1.2:2.6*(v.fast||1);const dv=v.vt-v.u;const a=dv>0?Math.min(B,dv*3):Math.max(v.why===3||v.block?-9:-6.5,dv*4);v.ax+=(a-v.ax)*Math.min(1,dt*8);v.brk=a<-1.2&&v.u>.3||v.u<.3&&v.vt<.3?1:0;v.u=Math.max(0,v.u+a*dt);
    if(v.u<.4){v.wait+=dt;if(v.why!==1){if(v.block&&v.wait>2.5&&!(v.hk>W.t)){v.hk=W.t+3+rnd()*4;if(v.block===pl||v.block===(pl&&pl.car)||rnd()<.12){v.horn=.35;emit('honk',v);}}
          if(v.wait>9&&v.block!==pl&&v.block!==(pl&&pl.car)){v.ghost=W.t+3.5;v.wait=4;}if(v.wait>5&&!v.keep&&!inView(v.x,v.z,15)&&d>70){kill(v);continue;}}}else if(v.u>1.5)v.wait=0;
    if(v.horn>0)v.horn-=dt;if(v.trip)v.trip.run+=v.u*dt;pose(v,dt);if(v.path.end&&v.path.i>=v.path.p.length-3){if(v.onEnd)v.onEnd(v);else if(v.trip){v.trip.done=true;v.vt=0;v.hold=true;}else{v.vt=0;if(!inView(v.x,v.z)||v.wait>4)kill(v);}}}
  sT-=dt;if(sT>0)return;sT=.12;let nc=0,nb=0;for(const v of cars)if(v.ctl==='path'||v.ctl==='hit'){if(v.s.ped)nb++;else nc++;}
  const nt=W.hour<6||W.hour>23?.35:W.hour<7.5||W.hour>20?.7:1;
  for(let k=0;k<3;k++){const bike=nb<q.bikes*nt*(W.winter?.5:1)&&(k===1);if(!bike&&nc>=q.traffic*nt)continue;const p=spot(bike?45:70,bike?120:190,bike?(e=>BIKE.ok(e)&&D.e_c[e]>=4):(e=>R.drive(e)&&R.main(D.e_a[e])&&(D.e_c[e]!==8||rnd()<.05)&&(D.e_c[e]<5||rnd()<.45)));if(!p)continue;if(seen(p.x,p.y,p.z,p.d)&&(p.d<150||bike))continue;
    const w=rnd()<.5?p.e+1:-(p.e+1),ww=bike||okDir(w)?w:-w;let free=true;for(const c of cars)if((c.x-p.x)**2+(c.z-p.z)**2<(bike?25:240)){free=false;break;}if(!free)continue;const t=bike?(rnd()<.10?'bakfiets':'bike'):pickType(p.e);if((t==='bus'||t==='truck')&&D.e_w[p.e]<55)continue;const u=ww>0?p.s:D.e_len[p.e]-p.s;const v=onPath(t,ww,u,{u:bike?4:Math.min(LIMIT[D.e_c[p.e]],D.e_sp[p.e]?D.e_sp[p.e]/3.6:20)*.7});if(t==='police')v.col=[.86,.87,.88];if(t==='taxi')v.col=[.12,.12,.13];if(t==='bus')v.col=[.70,.16,.14];}
}
/** somebody who drives from one place to another like everybody else. v.trip: {x,z,len,run,done}; v.hold keeps it waiting */
export function trip(t,x,z,gx,gz,o={}){const r=route(x,z,gx,gz,'drive');if(!r)return null;const w=r.edges[0],v=onPath(t,w,w>0?r.A.s:D.e_len[r.A.e]-r.A.s,{route:r.edges.slice(1),u:0,col:o.col,v:{keep:true,...o.v}});v.trip={x:gx,z:gz,len:r.len,run:0,done:false};return v;}
/** knocked off its lane: find the way back */
export function rejoin(v,goal){if(v.trip&&!v.trip.done){const r=route(v.x,v.z,v.trip.x,v.trip.z,'drive',v.y);if(r){const w=r.edges[0];return resume(v,new Path(w,w>0?r.A.s:D.e_len[r.A.e]-r.A.s,rnd,r.edges.slice(1)));}}
  const n=nearest(v.x,v.z,e=>(v.s.ped?BIKE.ok(e):R.drive(e)&&R.main(D.e_a[e])),40);if(!n){v.ctl=null;emit('bail',v);return false;}const hx=Math.cos(v.a),hz=-Math.sin(v.a),dot=hx*n.dx+hz*n.dz;let w=dot>=0?n.e+1:-(n.e+1);if(!v.s.ped&&!okDir(w))w=-w;const P=new Path(w,w>0?n.s:D.e_len[n.e]-n.s,rnd,null,v.s.ped?BIKE:DRIVE);P.goal=goal||null;return resume(v,P);}
function resume(v,P){P.ensure(25);P.at(0,p0);P.at(v.s.wb,p1);const a=Math.atan2(-(p1.z-p0.z),p1.x-p0.x);v.ox=v.x-(p0.x+p1.x)/2;v.oz=v.z-(p0.z+p1.z)/2;v.oa=wrap(v.a-a);v.path=P;v.ctl='path';v.u=0;v.vt=0;v.wait=0;v.gave=0;v.tk=0;v.hb=0;if(Math.abs(v.oa)>2.2)v.oa*=.99;return true;}
// ---------- trains on the real track
export const rail={p:[],s:[],L:0,stop:0,trains:[]};let cI,eI;
/** two ways over the rails, one for each direction, along both sides of the first island platform; trains never turn back at a switch */
export function initRail(){const adj=new Map();for(let e=0;e<D.e_n.length;e++)if(D.e_c[e]===15)for(const w of[e+1,-(e+1)]){const n=from(w);let l=adj.get(n);if(!l)adj.set(n,l=[]);l.push(w);}
  const nr=(x,z)=>{let b=-1,bd=1e18;for(const n of adj.keys()){const d=(R.nx(n)-x)**2+(R.nz(n)-z)**2;if(d<bd){bd=d;b=n;}}return b;},used=new Set(),q0={},q1={};
  const dir=(w,end)=>{const e=Math.abs(w)-1,L=D.e_len[e],k=Math.min(3,L*.5),s0=end?L-k:0,s1=end?L:k;edgeAt(e,w>0?s0:L-s0,q0);edgeAt(e,w>0?s1:L-s1,q1);const x=q1.x-q0.x,z=q1.z-q0.z,l=Math.hypot(x,z)||1;return[x/l,z/l];};
  const run=(starts,goal)=>{const dist=new Map(),pr=new Map(),q=[];for(const w of starts){dist.set(w,0);q.push([0,w]);}while(q.length){q.sort((a,b)=>b[0]-a[0]);const[d,w]=q.pop();if(d>dist.get(w))continue;if(goal(w)){const o=[w];let c=w;while(pr.has(c))o.push(c=pr.get(c));return o.reverse();}const u=dir(w,1);for(const v of adj.get(other(w))||[]){if(v===-w)continue;const t=dir(v,0);if(u[0]*t[0]+u[1]*t[1]<.7)continue;const e=Math.abs(v)-1,c=d+D.e_len[e]*(used.has(e)?4:1);if(!(dist.get(v)<=c)){dist.set(v,c);pr.set(v,w);q.push([c,v]);}}}return null;};
  const line=(r,x,z,A,B)=>{let v=-1,vd=1e9;for(let e=0;e<D.e_n.length;e++)if(D.e_c[e]===15)for(let k=0;k<D.e_len[e];k+=4){edgeAt(e,k,p0);const d=Math.hypot(p0.x-x,p0.z-z);if(d<vd){vd=d;v=e;}}const a=run(adj.get(A),w=>Math.abs(w)-1===v);if(!a)return false;const b=run([a[a.length-1]],w=>other(w)===B);if(!b)return false;r.p=[];r.s=[];let S=0,px,pz;for(const w of a.concat(b.slice(1))){const e=Math.abs(w)-1,L=D.e_len[e],m=Math.max(1,Math.ceil(L/15));used.add(e);for(let k=0;k<=m;k++){edgeAt(e,w>0?L*k/m:L-L*k/m,p0);if(px!==undefined){const d=Math.hypot(p0.x-px,p0.z-pz);if(d<.5)continue;S+=d;}px=p0.x;pz=p0.z;r.p.push([p0.x,p0.y+SINK,p0.z]);r.s.push(S);}}
    r.L=S;let bd=1e9;r.p.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[2]-z);if(d<bd){bd=d;r.stop=r.s[i];}});return true;};
  if(!line(rail,702,-880,nr(1363,-3000),nr(1510,3000)))return false;cI=new Inst(coach(false).geo(),14,{far:true});eI=new Inst(coach(true).geo(),8,{far:true});rail.trains=[{r:rail,s:rail.stop-1500,d:1,u:20,n:5,h:0}];const b={};if(line(b,719.8,-880,nr(1367,-3000),nr(1506,3000))){rail.b=b;rail.trains.push({r:b,s:b.stop+1100,d:-1,u:20,n:4,h:0});}return true;}
export const railAt=(s,o,r=rail)=>{const S=r.s;s=cl(s,0,r.L-.01);let a=0,b=S.length-1;while(b-a>1){const m=(a+b)>>1;S[m]<=s?a=m:b=m;}const p=r.p[a],q=r.p[b],t=(s-S[a])/(S[b]-S[a]||1);o.x=p[0]+(q[0]-p[0])*t;o.y=p[1]+(q[1]-p[1])*t;o.z=p[2]+(q[2]-p[2])*t;return o;};
export function railUpdate(dt){if(!cI)return;cI.begin();eI.begin();rail.cars=[];for(const t of rail.trains){const R=t.r,L=t.n*25.2,mid=t.s-t.d*L/2,to=(R.stop-mid)*t.d;let vt=24;if(t.h>0){t.h-=dt;vt=0;if(t.h<=0){t.done=true;emit('train',t,'go');}}else if(!t.done&&to>-2){vt=Math.min(24,Math.sqrt(2*.9*Math.max(0,to)));if(to<.8&&t.u<1.4){t.h=22;t.u=0;emit('train',t,'stop');}}t.u+=cl(vt-t.u,-1.3*dt,.8*dt);t.s+=t.u*t.d*dt;if(t.s>R.L+L+900||t.s<-L-900){t.done=false;t.s=t.d>0?-200:R.L+200;}
    for(let k=0;k<t.n;k++){const c=t.s-t.d*(12.6+k*25.2);if(c<14||c>R.L-14)continue;railAt(c+9,p0,R);railAt(c-9,p1,R);const x=(p0.x+p1.x)/2,y=(p0.y+p1.y)/2,z=(p0.z+p1.z)/2;let a=Math.atan2(-(p0.z-p1.z),p0.x-p1.x);const pit=Math.atan2(p0.y-p1.y,18);rail.cars.push({x,y,z,a,u:t.u*t.d});if(Math.hypot(x-W.cx,z-W.cz)>1300)continue;const fr=k===0,bk=k===t.n-1;const f=(fr&&t.d>0)||(bk&&t.d<0),lt=U.uEnv.value.w;if(fr||bk)eI.add(x,y,z,f?a:a+Math.PI,1,1,1,1,f?pit:-pit,0);else cI.add(x,y,z,a,1,1,1,1,pit,0);if(fr){const g=Math.cos(a)*t.d*13,h=-Math.sin(a)*t.d*13;glows.add(x+g,y+1.5,z+h,1.6,.9,.85,.7);if(lt>.1)lights.add(x+g,z+h,34,.5*lt,.46*lt,.36*lt,((-a+(t.d<0?Math.PI:0))%6.28318+6.28318)%6.28318);}if(lt>.2)lights.add(x,z,15,.30*lt,.24*lt,.14*lt);}}
  cI.end();eI.end();}
// ---------- the river
export const river={mid:[]};
function spans(z,kind){const o=[];const y=-z;for(let p=0;p<D.w_k.length;p++){if(D.w_k[p]!==kind)continue;const xs=[];for(let k=D.w_ro[p];k<D.w_ro[p+1];k++){const a=D.w_vo[k],b=D.w_vo[k+1];for(let v=a,u=b-1;v<b;u=v++){const y0=D.w_y[u]*.05+D.y0,y1=D.w_y[v]*.05+D.y0;if((y0>y)!==(y1>y))xs.push(D.x0+(D.w_x[u]+(D.w_x[v]-D.w_x[u])*(y-y0)/(y1-y0))*.05);}}xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2)o.push([xs[k],xs[k+1]]);}return o;}
export function initBoats(){let px=20;for(let z=-880;z>-2900;z-=40){let b=null;for(const s of spans(z,0)){const m=(s[0]+s[1])/2;if(s[1]-s[0]<45)continue;if(!b||Math.abs(m-px)<Math.abs(b-px))b=m;}if(b===null||Math.abs(b-px)>70)break;px=b;river.mid.unshift([b,z]);}px=20;for(let z=-840;z<2900;z+=40){let b=null;for(const s of spans(z,0)){const m=(s[0]+s[1])/2;if(s[1]-s[0]<45)continue;if(!b||Math.abs(m-px)<Math.abs(b-px))b=m;}if(b===null||Math.abs(b-px)>70)break;px=b;river.mid.push([b,z]);}
  const n=river.mid.length;if(n<10)return;for(const[t,f,d,col]of[['barge',.12,1,[.13,.20,.30]],['barge',.72,-1,[.36,.12,.10]],['tour',.46,1,[.90,.90,.88]]]){const i=(n*f)|0,p=river.mid[i],q=river.mid[i+d];const v=mk(t,p[0]+(d>0?-14:14),p[1],Math.atan2(-(q[1]-p[1]),q[0]-p[0]),{y:waterAt(p[0],p[1])??0,ctl:'river',ri:i,rd:d,col,keep:true,fix:true});v.vx=Math.cos(v.a)*2;v.vz=-Math.sin(v.a)*2;}}
/** a spot in the widest open part of the river at z, off (-1..1) of the way towards its banks: [x, water height] */
export function channel(z,off=0){let a=0,b=0;for(const s of spans(z,0))if(s[1]-s[0]>b-a){a=s[0];b=s[1];}const c=(a+b)/2;
  for(let q=off*(b-a)*.5;;q*=.6){const x=c+q;let ok=true;for(let k=0;k<8&&ok;k++)if(waterAt(x+Math.cos(k*.785)*10,z+Math.sin(k*.785)*10)===null)ok=false;if(ok||Math.abs(q)<1)return[x,waterAt(x,z)??0];}}
/** a line for a small boat from x,z to the latitude z1: along the open water and through the middle of the arches */
export function course(x,z,z1){const n=Math.max(2,Math.round(Math.abs(z1-z)/4)),P=[];let px=x;for(let i=1;i<=n;i++){const q=z+(z1-z)*i/n;let b=null,bc=1e9;for(const s of spans(q,0)){const w=s[1]-s[0];if(w<6)continue;const m=Math.min(w/2,17),t=cl(px,s[0]+m,s[1]-m),c=Math.abs(t-px)+(w<9?25:0);if(c<bc){bc=c;b=[t,s[0]+m,s[1]-m];}}if(!b)b=[px,px,px];px=b[0];P.push([b[0],q,b[1],b[2]]);}
  for(let k=0;k<60;k++)for(let i=0;i<P.length-1;i++){const a=i?P[i-1][0]:x;P[i][0]=cl((a+P[i+1][0])/2,P[i][2],P[i][3]);}
  return P.filter((p,i)=>i%2||i===P.length-1).map(p=>[p[0],p[1]]);}
export function boatsUpdate(dt){const M=river.mid;for(const v of cars){if(v.ctl!=='river')continue;const t=M[v.ri];const nx=M[Math.max(0,Math.min(M.length-1,v.ri+v.rd))];const ox=v.rd>0?-15:15,tx=t[0]+ox,tz=t[1],d=Math.hypot(tx-v.x,tz-v.z);if(d<34){v.ri+=v.rd;if(v.ri<3||v.ri>M.length-4){v.rd=-v.rd;v.ri=cl(v.ri,4,M.length-5);}}const a=Math.atan2(-(tz-v.z),tx-v.x);v.st=cl(-wrap(a-v.a)*1.6,-1,1);v.thr=.75*(1-.5*Math.abs(v.st));}}
