// The people of the city: walkers on the pavements, guests on the terraces, and what they do when things go wrong.
import {D,terrain} from './data.js';
import {edgeAt,floorAt} from './ground.js';
import {R,other,from} from './roads.js';
import {contacts,HIT,ray} from './phys.js';
import {Crowd,citizen,pose,overlay,holdPhone,NJ,Rng,F,bit} from './human.js';
import {hash,P,kindName} from './props.js';
import {cars,inVeh} from './veh.js';
import {W,inView,emit,cl,wrap,mixA} from './bus.js';
import {puff} from './fx.js';
export const peds=[];const rng=new Rng(4242),rnd=rng.f;let crowd,crowdL,ID=0;
export function initPeople(q){crowd=new Crowd(q.crowdN);crowdL=new Crowd(q.crowdF,1);}
export function mkPed(x,y,z,a,o={}){const p={id:++ID,x,y,z,a,vx:0,vy:0,vz:0,look:null,j:new Float32Array(NJ),ph:rnd()*6,v:0,vt:0,ai:'stand',mode:'idle',t:0,hp:40,off:0,sd:rnd()*6,act:null,ak:0,tick:rnd()*.2,...o};if(!p.look)p.look=citizen(rnd,W.winter);pose(p.mode,{t:W.t,v:0,ph:0,sd:p.sd},p.j);peds.push(p);return p;}
export function killPed(p){const i=peds.indexOf(p);if(i>=0)peds.splice(i,1);p.gone=true;if(p.seat)taken.delete(p.seat);}
const E={},E2={};const okW=e=>{const c=D.e_c[e];return c>=3&&c<=14&&c!==11||c===2&&D.e_w[e]<90;};
const LIKE=[0,0,-1.2,-.4,0,.2,.6,0,-.9,1.6,.5,0,-.3,.1,-.6];
/** sideways offset that keeps clear of house fronts */
function sideOf(e,s,want){edgeAt(e,s,E);const nx=-E.dz,nz=E.dx,y=E.y+1;const t=ray(E.x,y,E.z,E.x+nx*want,y,E.z+nz*want);return t<1?want*Math.max(.25,t-.35/Math.abs(want||1)):want;}
function offFor(e,r){const c=D.e_c[e],w=D.e_w[e]*.05;const s=r<.5?-1:1;if(c===9||c===10||c===12||c===13||c===14||c===6&&D.e_w[e]<55)return s*Math.min(w*.8,.3+(r*37%1)*Math.max(.2,w-.4));return s*(w+.75+(r*53%1)*.9);}
function walkTarget(p){edgeAt(p.e,p.s,E);p.tx=E.x-E.dz*p.sd2;p.tz=E.z+E.dx*p.sd2;p.ty=E.y;p.dx=E.dx*p.dir;p.dz=E.dz*p.dir;}
function enter(p,w,s){p.e=Math.abs(w)-1;p.dir=w>0?1:-1;const L=D.e_len[p.e];p.s=s===undefined?(w>0?0:L):s;const side=p.sideR===undefined?(p.sideR=rnd()):p.sideR;let o=offFor(p.e,side);o=Math.abs(o)*(p.right?1:-1)*(p.dir);p.sd2=sideOf(p.e,cl(p.s+p.dir*Math.min(4,L*.4),0,L),o);walkTarget(p);}
function nextWalk(p){const w=(p.e+1)*p.dir,n=other(w);let b=0,bs=-1e9;edgeAt(p.e,p.dir>0?D.e_len[p.e]:0,E);const ix=E.dx*p.dir,iz=E.dz*p.dir;for(let j=R.o[n];j<R.o[n+1];j++){const q=R.adj[j],e=Math.abs(q)-1;if(!okW(e)||e===p.e)continue;edgeAt(e,q>0?0:D.e_len[e],E2);const h=q>0?1:-1,dot=ix*E2.dx*h+iz*E2.dz*h;let sc=rnd()*1.8+dot*.5+LIKE[D.e_c[e]];if(p.flee){const m=other(q);sc+=(Math.hypot(R.nx(m)-p.fx,R.nz(m)-p.fz)-Math.hypot(p.x-p.fx,p.z-p.fz))*.12;}if(sc>bs){bs=sc;b=q;}}if(!b)b=-w;enter(p,b);}
// ---- terraces and benches
const taken=new Set();const SA=[.4,2.6,4.4],SB=[.3,1.9,3.5,5.0];
export function seatPos(i,k){const n=kindName(i),a=D.f_a[i]/256*Math.PI*2,px=D.x0+D.f_x[i]*.1,pz=-(D.y0+D.f_y[i]*.1);let lx,lz,fx,fz,h=.0;if(n==='bench'){lx=.02;lz=k?-.45:.42;fx=1;fz=0;}else{const t=(n==='table'?SA:SB)[k],r=n==='table'?.66:.70;lx=Math.cos(t)*r;lz=Math.sin(t)*r;fx=-Math.cos(t);fz=-Math.sin(t);}
  const c=Math.cos(a),s=Math.sin(a),x=px+c*lx+s*lz,z=pz-s*lx+c*lz,X=c*fx+s*fz,Z=-s*fx+c*fz;return{x,z,y:terrain(px,pz),a:Math.atan2(-Z,X)};}
let seats=[],sX=1e9,sZ=1e9;
function findSeats(){sX=W.px;sZ=W.pz;seats.length=0;P.fg.each(W.px,W.pz,75,i=>{if(P.dead.has(i))return;const k=D.f_k[i];const n=k===22?3:k===23?4:k===10?2:0;for(let j=0;j<n;j++)seats.push([i,j]);});}
const eve=()=>W.hour>10.5&&W.hour<23.5?(W.hour>17?1:.75):W.hour>8?.3:.05;
export function spawnSeat(first){if(Math.hypot(W.px-sX,W.pz-sZ)>25)findSeats();for(let t=0;t<6;t++){if(!seats.length)return false;const[i,j]=seats[rnd()*seats.length|0],key=i*8+j;if(taken.has(key)||P.dead.has(i)||W.wet>.5&&D.f_k[i]!==23)continue;if(hash(key,21)>(D.f_k[i]===10?.35:eve()*.8))continue;const s=seatPos(i,j),d=Math.hypot(s.x-W.px,s.z-W.pz);if(!first&&(d<16||d<60&&inView(s.x,s.z)&&ray(W.cx,W.cy,W.cz,s.x,s.y+1,s.z)>=1))continue;taken.add(key);const p=mkPed(s.x,s.y,s.z,s.a,{ai:'sit',mode:'sit',seat:key,prop:i,look:citizen(new Rng(key*31+7).f,W.winter)});p.off=1;return true;}return false;}
const cand=[];
function spawnWalk(first){cand.length=0;const a=rnd()*6.283,d=first?5+rnd()*70:28+rnd()*62,x=W.px+Math.cos(a)*d,z=W.pz+Math.sin(a)*d;R.each(x,z,25,e=>{if(okW(e)){const k=LIKE[D.e_c[e]];if(rnd()<.45+k*.35)cand.push(e);}});if(!cand.length)return false;const e=cand[rnd()*cand.length|0],L=D.e_len[e],s=rnd()*L;edgeAt(e,s,E);const q=Math.hypot(E.x-W.px,E.z-W.pz);if(q>105||!first&&q<20)return false;if(!first&&inView(E.x,E.z)&&(q<85&&ray(W.cx,W.cy,W.cz,E.x,E.y+1.4,E.z)>=1))return false;
  const p=mkPed(E.x,E.y,E.z,0,{ai:'walk',mode:'walk',vt:1.05+rnd()*.55,right:rnd()<.72});p.sideR=rnd();enter(p,rnd()<.5?e+1:-(e+1),s);p.x=p.tx;p.z=p.tz;p.y=floorAt(p.x,p.z,E.y+1.2,.6).h;p.a=Math.atan2(-p.dz,p.dx);p.v=p.vt;
  const r=rnd();if(r<.10)p.mode2='phone';else if(r<.18)p.mode2='text';if(rnd()<.24){const o=mkPed(p.x+.6,p.y,p.z+.3,p.a,{ai:'with',mode:'walk',mate:p,look:citizen(rnd,W.winter),ls:rnd()<.5?-1:1});p.mate2=o;}
  if(W.wet>.5&&rnd()<.6)p.look.f+=2**F.BROLLY;return true;}
let tm=0;
export const near=(x,z,r,f)=>{let b=null,bd=r;for(const p of peds){const d=Math.hypot(p.x-x,p.z-z);if(d<bd&&(!f||f(p))){bd=d;b=p;}}return b;};
/** frighten everybody around a spot */
export function panic(x,z,r,why){let n=0;for(const p of peds){if(p.scare&&p.ai!=='down'&&Math.abs(p.y-W.py)<3&&Math.hypot(p.x-x,p.z-z)<r){p.scare(p,x,z);n++;continue;}if(p.keep||p.ai==='cop'||p.ai==='down'||p.ai==='flee')continue;const d=Math.hypot(p.x-x,p.z-z);if(d<r&&rnd()<1.1-d/r*.6){flee(p,x,z);n++;}}if(n)emit('panic',x,z,n,why);return n;}
export function flee(p,x,z,t){if(p.ai==='cop'||p.keep)return;leaveSeat(p);p.flee=1;p.fx=x;p.fz=z;p.ai='flee';p.ft=t||5+rnd()*5;p.vt=4.2+rnd()*1.6;p.mode2=null;if(p.e===undefined)attach(p);else{const w=(p.e+1)*p.dir;edgeAt(p.e,p.s,E);if((E.dx*p.dir)*(x-p.x)+(E.dz*p.dir)*(z-p.z)>0){p.dir=-p.dir;p.sd2=p.sd2;}}say(p,'flee');}
function leaveSeat(p){if(p.seat){taken.delete(p.seat);p.seat=0;}p.off=0;}
function attach(p){let b=null,bd=60;R.each(p.x,p.z,60,e=>{if(!okW(e))return;for(let k=0;k<=4;k++){edgeAt(e,D.e_len[e]*k/4,E);const d=Math.hypot(E.x-p.x,E.z-p.z);if(d<bd){bd=d;b=[e,D.e_len[e]*k/4];}}});if(!b){p.ai='stand';return false;}p.right=rnd()<.5;enter(p,rnd()<.5?b[0]+1:-(b[0]+1),b[1]);return true;}
/** the heading for somebody running straight at a target: when a car or a wall is in the way, along it for a moment */
export function around(p,a,dt){const mv=Math.hypot(p.x-(p.lx??1e9),p.z-(p.lz??1e9)),want=(p.v||0)*dt;p.lx=p.x;p.lz=p.z;if(p.rt>W.t)return a+p.side*1.5;
  p.stk=want>.03&&mv<want*.4?(p.stk||0)+dt:Math.max(0,(p.stk||0)-dt*3);if(p.stk>.2){p.stk=0;p.tries=W.t-(p.rt||-9)<1.6?(p.tries||0)+1:0;if(!p.side||p.tries>3){p.side=p.side?-p.side:p.id&1?1:-1;p.tries=0;}p.rt=W.t+.55+p.tries*.25;}return a;}
export function toWalk(p){leaveSeat(p);p.flee=0;p.ai='walk';p.vt=1.1+rnd()*.5;if(p.e===undefined)attach(p);else walkTarget(p);}
/** knocked off their feet */
export function down(p,vx,vy,vz,hurt,by){if(p.immune)return;leaveSeat(p);p.ai='down';p.mode=Math.cos(p.a)*vx-Math.sin(p.a)*vz>0?'fallf':'fall';p.vx=vx;p.vy=vy;p.vz=vz;p.dt=2.2+rnd()*1.6+Math.min(3,hurt*.04);p.hp-=hurt;p.act=null;p.by=by;emit('down',p,hurt,by);}
/** give somebody a one-off gesture */
export const act=(p,k,d=.55)=>{p.act=k;p.ak=0;p.ad=d;};
export const say=(p,k,txt)=>{if(p.sayT>W.t)return;p.sayT=W.t+3.4;emit('say',p,k,txt);};
const T=new Float32Array(NJ);
function anim(p,dt,far){const v=p.v;let m=p.mode;if(p.ai!=='down'&&p.ai!=='sit'&&!p.fixed){if(v>.25)m=v>2.7?'run':'walk';else m=p.idle||'idle';if(p.air>.12)m='air';if(p.swim)m=v>.4?'swim':'float';}
  p.ph+=v*dt*(v>2.7?2.55:3.9)/(p.look.h||1);pose(m,{t:W.t+p.sd,ph:p.ph,v,sd:p.sd,st:p.steer||0},T);p.tel=m==='phone'||m==='text'||m==='sitphone';if(p.mode2&&v>.2&&v<2.4&&m==='walk'){const k=p.mode2;if(k==='phone'){holdPhone(T,0);T[8]=-.1;p.tel=true;}else if(k==='text'){holdPhone(T,1);T[7]=.45;p.tel=true;}else if(k==='carry'){T[9]=T[12]=1.05;T[11]=T[14]=.65;T[10]=T[13]=.02;}else if(k==='hands'){T[9]=T[12]=.2;T[10]=T[13]=2.35;T[11]=T[14]=.65;}}
  if(p.act){p.ak+=dt/p.ad;if(p.ak>=1)p.act=null;else overlay(p.act,p.ak,T);}
  const k=p.act?1-Math.exp(-dt*26):p.ai==='down'?1-Math.exp(-dt*9):1-Math.exp(-dt*(v>2?22:13)),j=p.j;for(let i=0;i<NJ;i++)j[i]+=(T[i]-j[i])*k;if(p.hy!==undefined)j[8]+=(cl(p.hy,-1.1,1.1)-j[8])*Math.min(1,dt*8);}
function physics(p,dt,near){ // keep on the floor and out of things
  if(near){const n=contacts(p.x,p.z,.27,p.y,1.7,.42);for(let k=0;k<n;k++){const d=HIT.d[k];if(HIT.k[k]===3&&p.ai==='walk'&&d<.1)continue;p.x+=HIT.nx[k]*d;p.z+=HIT.nz[k]*d;if(HIT.k[k]===0&&(p.ai==='walk'||p.ai==='flee')&&p.sd2){p.sd2*=1-dt*1.2;}}
    for(const v of cars){if(v.s.boat||Math.abs(v.x-p.x)>7||Math.abs(v.z-p.z)>7||Math.abs(v.y-p.y)>2.2||v===p.car)continue;const h=inVeh(v,p.x,p.z,.28);if(!h)continue;const sp=Math.hypot(v.vx,v.vz);const c=Math.cos(v.a),s=Math.sin(v.a),dx=p.x-v.x,dz=p.z-v.z;const toward=(v.vx*dx+v.vz*dz)/(Math.hypot(dx,dz)*sp+.01);
        if(sp>2.6&&toward>-.1&&p.ai!=='down'&&!(v.s.ped&&v.ctl==='path')){const f=v.s.two?.6:1;down(p,v.vx*.72*f+(Math.random()-.5)*2,Math.min(6.5,1.6+sp*.24),v.vz*.72*f+(Math.random()-.5)*2,sp*2.6*f,v);const m=70/(70+v.s.m);v.vx*=1-m;v.vz*=1-m;emit('hitped',p,v,sp);}
        else{const eu=v.s.L/2+.28-Math.abs(h.u),eq=v.s.W/2+.28-Math.abs(h.q);if(eq<eu){const g=Math.sign(h.q)||1;p.x+=s*eq*g;p.z+=c*eq*g;}else{const g=Math.sign(h.u)||1;p.x+=c*eu*g;p.z-=s*eu*g;}}}}
  const f=floorAt(p.x,p.z,p.y+.1,.55);if(f.water&&p.y<f.h+.1){p.swim=true;p.y+=(f.h-(p.v>.4?.06:.85)-p.y)*Math.min(1,dt*5);p.vy=0;p.air=0;return;}p.swim=false;if(p.y>f.h+.06){p.vy-=9.8*dt;p.y+=p.vy*dt;p.air=(p.air||0)+dt;if(p.y<f.h){p.y=f.h;p.vy=0;p.air=0;}}else{p.y+=(f.h-p.y)*Math.min(1,dt*16);p.vy=0;p.air=0;}}
/** ai: called for the ones that are neither police nor story people */
export function brain(p,dt,pl){switch(p.ai){
  case'walk':case'flee':{if(p.e===undefined){if(!attach(p))return;}const L=D.e_len[p.e];const gx=p.tx-p.x,gz=p.tz-p.z,gd=Math.hypot(gx,gz);p.s+=p.dir*p.vt*dt*(gd>3?.15:gd>1.4?.7:1);if(p.s<=0||p.s>=L)nextWalk(p);walkTarget(p);const ax=p.tx+p.dx*1.1-p.x,az=p.tz+p.dz*1.1-p.z,l=Math.hypot(ax,az)||1;let vt=p.vt;
      if(p.ai==='flee'){p.ft-=dt;if(p.ft<=0){p.ai='walk';p.flee=0;p.vt=1.2+rnd()*.5;}}
      else{ // let a passing car go first
        if(D.e_c[p.e]<9&&gd>1.2)for(const v of cars){if(v.u<2)continue;const dx=p.x-v.x,dz=p.z-v.z,d=dx*dx+dz*dz;if(d<150&&dx*v.vx+dz*v.vz>0&&d>4){vt=0;break;}}
        if(pl&&!pl.car){const dx=pl.x-p.x,dz=pl.z-p.z,d=Math.hypot(dx,dz);if(d<4.5)p.hy=-wrap(p.a-Math.atan2(-dz,dx))*-1;else p.hy=undefined;if(d<.75){const k=Math.max(.58-d,dt*1.6)/(d||1);p.x-=dx*k;p.z-=dz*k;}}
        if(p.pause>0){p.pause-=dt;vt=0;}else if(rnd()<dt*.012)p.pause=2+rnd()*5;}
      p.v+=(vt-p.v)*Math.min(1,dt*(p.ai==='flee'?7:4));p.a=mixA(p.a,Math.atan2(-az,ax),Math.min(1,dt*7));p.x+=Math.cos(p.a)*p.v*dt;p.z-=Math.sin(p.a)*p.v*dt;break;}
  case'with':{const m=p.mate;if(!m||m.gone||m.ai!=='walk'){if(m&&m.ai==='flee')flee(p,m.fx,m.fz);else{p.ai='walk';p.vt=1.2;attach(p);}break;}const c=Math.cos(m.a),s=Math.sin(m.a),tx=m.x+s*.62*p.ls-c*.05+c*.6,tz=m.z+c*.62*p.ls+s*.05-s*.6,dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);const vt=m.v<.2&&d<.75?0:cl(m.v+(d-.6)*1.3,0,2.6);p.v+=(vt-p.v)*Math.min(1,dt*5);if(d>.1&&p.v>.1)p.a=mixA(p.a,Math.atan2(-dz,dx),Math.min(1,dt*6));p.x+=Math.cos(p.a)*p.v*dt;p.z-=Math.sin(p.a)*p.v*dt;p.hy=m.v>.3?-.35*p.ls:undefined;break;}
  case'down':{p.v=0;p.x+=p.vx*dt;p.z+=p.vz*dt;const g=floorAt(p.x,p.z,p.y+.3,.6);p.vy-=11*dt;p.y+=p.vy*dt;if(p.y<=g.h){p.y=g.h;if(p.vy<-3)puff(p.x,p.y+.2,p.z,{r:.6,gr:.55,b:.48,a:.3,l:.7});p.vy=p.vy<-3?-p.vy*.25:0;const d=Math.exp(-dt*4.5);p.vx*=d;p.vz*=d;p.a+=(Math.abs(p.vx)+Math.abs(p.vz))*dt*.35;}const n=contacts(p.x,p.z,.3,p.y,.6,.1);for(let k=0;k<n;k++){p.x+=HIT.nx[k]*HIT.d[k];p.z+=HIT.nz[k]*HIT.d[k];const vn=p.vx*HIT.nx[k]+p.vz*HIT.nz[k];if(vn<0){p.vx-=1.3*vn*HIT.nx[k];p.vz-=1.3*vn*HIT.nz[k];}}
      if(g.water){p.swim=true;p.y=g.h;}p.dt-=dt;if(p.dt<=0){p.mode='idle';if(p.back){p.ai=p.back;p.back=null;if(p.hp<=0)p.hp=20;}else if(p.by&&p.by===pl&&p.look&&!p.look.old&&rnd()<.4&&p.hp>5){p.ai='angry';p.ft=12;say(p,'angry');}else{const x=pl?pl.x:p.x+1,z=pl?pl.z:p.z;flee(p,x,z);}}break;}
  case'angry':{if(!pl||pl.ko){toWalk(p);break;}p.ft-=dt;const dx=pl.x-p.x,dz=pl.z-p.z,d=Math.hypot(dx,dz);if(p.ft<=0||d>30||pl.car&&pl.car.u>5){say(p,'grumble');toWalk(p);break;}const vt=d>1.05?3.6:0;p.v+=(vt-p.v)*Math.min(1,dt*6);p.a=mixA(p.a,d>1.3?around(p,Math.atan2(-dz,dx),dt):Math.atan2(-dz,dx),Math.min(1,dt*9));p.x+=Math.cos(p.a)*p.v*dt;p.z-=Math.sin(p.a)*p.v*dt;p.cd=(p.cd||.5)-dt;if(d<1.3&&p.cd<=0&&!pl.car){act(p,rnd()<.5?'punch':'punchL',.5);p.cd=1.1+rnd()*.6;setTimeout(()=>{if(!p.gone&&p.ai==='angry'&&Math.hypot(pl.x-p.x,pl.z-p.z)<1.5)emit('punched',p,5);},170);}break;}
  case'sit':p.y=p.sy??p.y;break;
  case'stand':{p.v+=(0-p.v)*Math.min(1,dt*6);if(p.face)p.a=mixA(p.a,Math.atan2(-(p.face.z-p.z),p.face.x-p.x),Math.min(1,dt*5));break;}
  case'goto':{const dx=p.gx-p.x,dz=p.gz-p.z,d=Math.hypot(dx,dz);if(d<(p.gr||.5)){p.ai=p.then||'stand';p.v=0;p.onThere&&p.onThere(p);break;}p.v+=(cl(d*1.6,.7,p.vt||1.5)-p.v)*Math.min(1,dt*6);p.a=mixA(p.a,d>1.3?around(p,Math.atan2(-dz,dx),dt):Math.atan2(-dz,dx),Math.min(1,dt*8));p.x+=Math.cos(p.a)*p.v*dt;p.z-=Math.sin(p.a)*p.v*dt;break;}
}}
/** in a scene nobody walks between the camera and the ones who talk: walkers wait at the edge, whoever is in the way when the picture changes is left out */
function clearShot(){const s=W.shot;for(const p of peds){if((p.keep||p.think)&&!p.xtra)continue;let d=9;if(s){const dx=s[0]-W.cx,dz=s[1]-W.cz,l=Math.hypot(dx,dz)||1,m=l>9?3.4:l+.9,t=Math.max(0,Math.min(m,((p.x-W.cx)*dx+(p.z-W.cz)*dz)/l));d=Math.hypot(p.x-W.cx-dx/l*t,p.z-W.cz-dz/l*t);}
  if(d<1.05){p.hide=p.cutH=true;}else if(p.cutH){p.hide=p.cutH=false;}if(d<2.5&&p.ai==='walk')p.pause=Math.max(p.pause||0,.5);}}
export function peopleUpdate(dt,q,pl,frame){if(W.shot||W.shot0)clearShot();W.shot0=!!W.shot;const day=W.hour<5.5||W.hour>1.5&&W.hour<6?.25:W.hour<8||W.hour>22?.6:1,want=q.peds*day*(W.wet>.5?.6:1)*(pl.car&&pl.car.u>14?.5:1);
  let n=0,ns=0;for(let i=peds.length-1;i>=0;i--){const p=peds[i];if(!p)continue;if(!p.keep){const d=Math.hypot(p.x-W.px,p.z-W.pz);if(d>112||d>75&&!inView(p.x,p.z)){killPed(p);continue;}if(p.prop!==undefined&&p.ai==='sit'&&P.dead.has(p.prop)){flee(p,W.px,W.pz);}if(p.ai==='sit')ns++;else n++;}}
  tm-=dt;if(tm<=0){tm=.06;for(let k=0;k<4;k++){if(n<want*.68){if(spawnWalk())n++;}if(ns<want*.42&&spawnSeat())ns++;}}
  for(let i=0;i<peds.length;i++){const p=peds[i];const d=Math.hypot(p.x-W.cx,p.z-W.cz);p.d=d;const far=d>38,s=far?3:1;if(far&&(frame+i)%s)continue;const h=dt*s;if(p.think)p.think(p,h,pl);else brain(p,h,pl);if(p.gone)continue;if(p.ai!=='sit'&&p.ai!=='down'&&!p.fixed)physics(p,h,!far||p.ai==='flee'||p.think);if(d<70)anim(p,h,far);}}
export function fillStart(q,n){for(let k=0;k<n*6&&peds.length<n;k++){if(k%2)spawnWalk(true);else spawnSeat(true);}}
/** draw everybody: near ones detailed, the rest simpler. extra = player, riders */
export function drawPeople(extra){crowd.begin();crowdL.begin();for(const p of extra)crowd.add(p);const rm=W.room;for(const p of peds){if(p.hide)continue;const d=Math.hypot(p.x-W.cx,p.z-W.cz);if(d>130||!inView(p.x,p.z,9)||(rm?p.rm?!p.rm.part.vis||Math.abs(p.y-W.py)>9:d>55:p.rm&&!p.rm.part.vis))continue;if(d<24&&crowd.n<crowd.max)crowd.add(p);else crowdL.add(p);}
  for(const v of cars){if(!v.who||v.hide)continue;const d=Math.hypot(v.x-W.cx,v.z-W.cz);if(d>110||!inView(v.x,v.z,8))continue;const r=rider(v);(d<22&&crowd.n<crowd.max?crowd:crowdL).add(r);}crowd.end();crowdL.end();}
/** somebody on a bike, a scooter or behind the wheel of something open */
export function rider(v){let r=v.rd_;if(!r)r=v.rd_={j:new Float32Array(NJ),look:v.who};r.look=v.who;const c=Math.cos(v.a),s=Math.sin(v.a),bk=v.t==='bike'||v.t==='bakfiets';let ox=0,oy=0,oz=0;if(bk){pose('bike',{ph:-v.spin*.42,t:W.t},r.j);ox=-.28;oy=.0;}else if(v.t==='scooter'){pose('scoot',{t:W.t,st:-v.sa},r.j);ox=-.36;}else if(v.t==='sloop'){pose('drive',{t:W.t,st:-v.sa},r.j);ox=-.95;oy=.26;oz=.35;}else{pose('drive',{t:W.t,st:-v.sa},r.j);ox=-.1;oy=.15;}
  const lean=v.s.two?v.rol:0,q=oz+Math.sin(lean)*.96;r.x=v.x+c*ox+s*q;r.z=v.z-s*ox+c*q;r.y=v.y+oy+Math.sin(v.pit)*ox-(1-Math.cos(lean))*.96;r.a=v.a;r.j[3]=lean;r.j[1]+=v.pit;return r;}
