// Life in the business school: who sits where, who walks through, and what there is to do.
import {W,on,emit,cl,wrap,mixA,inView} from './bus.js';
import {me,cam,place,sit,stand,shots} from './player.js';
import {mkPed,killPed,act,say,toWalk,brain} from './people.js';
import {F,bit,Rng} from './human.js';
import {hash} from './props.js';
import {SEATS,SPOTS,NAV,ROOMS,HO,KH} from './sberooms.js';
import * as PIC from './sbepics.js';
import {floorAt} from './ground.js';
import {ray} from './phys.js';
import {route} from './roads.js';
import {S,pay,run,mission,save} from './game.js';
import {hud,openShop,closeShop,toast,card,hideCard,fade} from './hud.js';
import {inp,unlockMouse,lockMouse,pressed} from './input.js';
import {mark,unmark,TEAL} from './mark.js';
import {JOBS} from './jobs.js';
import {TUNE,piano} from './audio.js';
import {law} from './police.js';
const R=Math.random,pick=(a,r=R)=>a[r()*a.length|0],D2=(x,z)=>Math.hypot(me.x-x,me.z-z),RAD=Math.PI/180;
let H=null,K=null;                                   // the school and the powder store
const seats=[],spots=[],posts=[],used=new Map(),mine=new Set();
// ---------------------------------------------------------------- who studies here
const SKIN=[[.90,.72,.60],[.84,.64,.50],[.72,.52,.38],[.56,.38,.27],[.38,.25,.18],[.93,.77,.66],[.88,.70,.57]],HAIR=[[.10,.07,.06],[.22,.14,.09],[.36,.23,.13],[.62,.45,.24],[.80,.66,.42],[.45,.18,.09],[.16,.12,.11]],
 TOP=[[.13,.16,.26],[.55,.57,.58],[.82,.80,.74],[.35,.42,.30],[.62,.20,.18],[.20,.35,.48],[.78,.60,.28],[.12,.12,.13],[.46,.30,.42],[.85,.84,.82],[.26,.46,.44]],BOT=[[.16,.20,.30],[.10,.11,.13],[.24,.29,.40],[.42,.36,.28],[.30,.30,.31],[.36,.43,.53]],SHOE=[[.90,.90,.88],[.12,.12,.13],[.62,.55,.45],[.80,.30,.22]],ACC=[[.13,.15,.18],[.36,.42,.30],[.20,.30,.42],[.62,.32,.20]];
export function student(r,o={}){const p=a=>pick(a,r),long=r()<.5,f=[long?r()<.3?F.BUN:F.LONG:F.HAIR],sk=p(SKIN),dark=sk[0]<.6;if(!long&&r()<.3)f.push(F.BEARD);const q=r();if(q<.22)f.push(F.TEE);else if(q<.42)f.push(F.HOOD);if(long&&r()<.14)f.push(F.SKIRT);if(o.walk){if(r()<.70)f.push(r()<.72?F.PACK:F.BAG);if(o.coat&&r()<.6)f.push(F.COAT);if(o.coat&&r()<.4)f.push(F.SCARF);}
  return{h:(long?.945:1.0)+(r()-.5)*.11,w:.90+r()*.20,f:bit(...f),skin:sk,hair:dark?p(HAIR.slice(0,2)):p(HAIR),top:p(TOP),bot:p(BOT),shoe:p(SHOE),acc:p(ACC),shirt:[.92,.90,.86]};}
const lk=(o,...f)=>({h:1,w:1,f:bit(...f),skin:[.86,.67,.54],hair:[.25,.17,.11],top:[.10,.16,.28],bot:[.13,.14,.17],shoe:[.12,.11,.10],acc:[.20,.24,.28],shirt:[.93,.92,.88],...o});
const LECT=['Dr. Winst','#BFE08F',{p:212,f:1.08,s:1.05}];
// what they do on their chairs
const DO_={group:['chat','chat','write','laptop','listen','laptop'],study:['laptop','write','write','laptop','listen'],mensa:['eat','eat','chat','drink','sitphone','chat'],lounge:['sitphone','chat','laptop','listen','drink'],stool:['laptop','chat','drink'],hall:['listen','write','laptop','listen','write','sitphone'],bar:['drink','chat','chat','sitphone'],pub:['chat','drink','chat','drink','eat'],desk:['laptop']};
const TELL={group:'campus',study:'study',mensa:'canteen',lounge:'campus',stool:'campus',bar:'pub',pub:'pub',hall:'study'};
// ---------------------------------------------------------------- how full it is, by the clock
const win=(t,a,b,e=.6)=>cl((t-a)/e,0,1)*cl((b-t)/e,0,1);
const lecture=()=>W.hour>9&&W.hour<17.2;
function dens(k){const t=W.hour,day=win(t,8,18.4),ev=win(t,17.8,23.2);switch(k){case'group':return .64*day+.20*ev;case'hall':return lecture()?.92:.03*day;case'mensa':return Math.min(.8,.62*win(t,11.5,14.3)+.34*win(t,17,19.6)+.17*day);case'study':return .60*day+.52*ev;case'desk':return t>7&&t<22?1:0;case'bar':case'pub':return Math.min(.86,.78*(t>15.6?cl((t-15.6)/1.2,0,1):cl(1.6-t,0,1))+.13*day);}return .52*day+.32*ev;}
const want=s=>hash(s.i,5+(W.hour/4|0))<dens(s.k);
const sees=(x,y,z,m=1)=>inView(x,z,m)&&ray(W.cx,W.cy,W.cz,x,y+1,z)>=1;
// ---------------------------------------------------------------- the ways between the rooms
const names=[];
export const nodeAt=(x,y,z)=>{let b=null,bd=1e9,c=null,cd=1e9;for(const n of names){const p=NAV[n],dy=Math.abs(p.y-y),d=Math.hypot(p.x-x,p.z-z)+(dy>1.4?dy*14:0);if(d<cd){cd=d;c=n;}if(d<bd&&d<16&&dy<1.4&&ray(x,y+1,z,p.x,p.y+1,p.z)>=1){bd=d;b=n;}}return b||c;};
export function ways(a,b){if(!NAV[a]||!NAV[b])return null;const D=new Map([[a,0]]),P=new Map(),done=new Set();for(;;){let u=null,ud=1e9;for(const[n,d]of D)if(!done.has(n)&&d<ud){ud=d;u=n;}if(!u)return null;if(u===b)break;done.add(u);const p=NAV[u];for(const v of p.to){const q=NAV[v],d=ud+Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);if(d<(D.get(v)??1e9)){D.set(v,d);P.set(v,u);}}}
  const l=[b];while(l[0]!==a)l.unshift(P.get(l[0]));l.len=D.get(b);return l;}
/** the line on the small map when you or the goal are in the house */
function inner(g){const r=W.room;if(!r&&!g.inn)return null;let a,b,pre=[[me.x,me.z]];
  if(r||D2(NAV.out0.x,NAV.out0.z)<26||D2(NAV.ko.x,NAV.ko.z)<18)a=nodeAt(me.x,me.y,me.z);else{const w=route(me.x,me.z,NAV.out0.x,NAV.out0.z,'walk',me.y);if(w)pre=w.pts;a='out0';}
  if(g.inn)b=nodeAt(g.x,g.y,g.z);else{let s=1e9;for(const n of names)if(NAV[n].out){const w=ways(a,n);if(!w)continue;const l=w.len+Math.hypot(NAV[n].x-g.x,NAV[n].z-g.z);if(l<s){s=l;b=n;}}}
  const w=ways(a,b);if(!w)return null;if(w.length>1&&r){const q=NAV[w[1]];if(Math.abs(q.y-me.y)<1&&ray(me.x,me.y+1,me.z,q.x,q.y+1,q.z)>=1)w.shift();}
  const pts=pre;for(const n of w){const p=NAV[n];pts.push([p.x,p.z]);if(r&&Math.abs(p.y-me.y)>1.9)return{pts};}pts.push([g.x,g.z]);return{pts};}
// ---------------------------------------------------------------- people
const NARROW=/^(r\d|gd|co$|op|ter|ko|kh0|lb|pg|fd|lo0|la3|cx0|ce0|sw0|sm|st|sb1|ps|ca0)/;
const free=p=>{if(p.slot){used.delete(p.slot);p.slot=null;}p.dh=0;p.fixed=false;};
function drop(p){free(p);mine.delete(p);if(!p.gone)killPed(p);}
/** straight to the street and away */
function out(p){mine.delete(p);free(p);p.think=null;p.keep=false;p.scare=null;p.lit=0;toWalk(p);}
function send(p,to,v=1.15+R()*.35){const a=nodeAt(p.x,p.y,p.z),w=ways(a,to);if(!w)return false;p.way=w;p.wi=w.length>1?1:0;if(w.length>1){const n=NAV[a],m=NAV[w[1]],dx=m.x-n.x,dz=m.z-n.z,l=Math.hypot(dx,dz)||1;if((p.x-n.x)*dx/l+(p.z-n.z)*dz/l<-.6)p.wi=0;}p.vt=v;p.job='go';p.idle=null;p.sk=0;return true;}
function run_(p){free(p);p.ai='in';p.mode2=null;const l=['out0','ca1','ter','gd2','co','op'].map(n=>[n,ways(nodeAt(p.x,p.y,p.z),n)]).filter(q=>q[1]).sort((a,b)=>a[1].len-b[1].len);if(l.length)send(p,l[0][0],4+R()*1.4);p.flee=1;if(R()<.3)say(p,'duck');}
const scare=(p,x,z)=>{if(p.staff||p.flee&&p.ai==='in')return;p.look_=0;if(p.ai==='sit'&&R()<.45){p.mode='write';p.duck=W.t+6;return;}run_(p);};
function hello(p,pl){if(pl&&!pl.car&&!pl.hide){const dx=pl.x-p.x,dz=pl.z-p.z,d=Math.hypot(dx,dz);if(d<2.7&&Math.abs(pl.y-p.y)<1.6){const a=wrap(Math.atan2(-dz,dx)-p.a);p.hy=Math.abs(a)<1.7?a:undefined;return d;}}p.hy=undefined;return 9;}
function mind(p,dt,pl){
  if(p.ai==='down'||p.ai==='angry'){if(p.slot)free(p);p.back='in';brain(p,dt,pl);if(p.ai==='in'){p.back=null;p.staff?0:run_(p);}return;}
  if(p.ai==='sit'){p.y=p.slot?p.slot.y:p.y;p.v=0;p.mode=p.clapT>W.t?'clap':p.joy>W.t?'sitcheer':p.duck>W.t?'write':p.m0;hello(p,pl);return;}
  if(p.job==='post'){p.v=0;const d=hello(p,pl);if((p.nt-=dt)<0){p.nt=3+R()*6;p.idle=p.clapT>W.t?'cheer':pick(p.acts);}if(p.home&&d>2.7){p.a+=wrap(p.home-p.a)*Math.min(1,dt*3);}else if(d<2.2&&p.staff&&!p.stay)p.a+=wrap(Math.atan2(-(pl.z-p.z),pl.x-p.x)-p.a)*Math.min(1,dt*4);return;}
  if(p.lead){const m=p.lead;if(m.gone||m.job!=='go'&&m.job!=='wait'||m.flee){p.lead=null;send(p,m.goal||'out0');return;}const c=Math.cos(m.a),s=Math.sin(m.a),tx=m.x+s*.58*p.sd3+c*.1,tz=m.z+c*.58*p.sd3-s*.1,dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz),vt=m.v<.2&&d<.7?0:cl(m.v+(d-.5)*1.3,0,2.6);p.v+=(vt-p.v)*Math.min(1,dt*5);if(d>.1&&p.v>.1)p.a=mixA(p.a,Math.atan2(-dz,dx),Math.min(1,dt*6));p.x+=Math.cos(p.a)*p.v*dt;p.z-=Math.sin(p.a)*p.v*dt;p.hy=m.v>.3?.35*p.sd3:undefined;return;}
  if(p.job==='wait'){p.v+=(0-p.v)*Math.min(1,dt*6);hello(p,pl);if((p.nt-=dt)<0){p.idle=null;if(!wander(p))drop(p);}return;}
  if(p.job!=='go'){if(!wander(p))p.job='wait',p.nt=3;return;}
  const n=NAV[p.way[p.wi]],o=NAV[p.way[Math.max(0,p.wi-1)]];let dx=n.x-o.x,dz=n.z-o.z,l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const w=NARROW.test(n.n)||NARROW.test(o.n)?.14:p.sd2||.4,tx=n.x-dz*w,tz=n.z+dx*w,gx=tx-p.x,gz=tz-p.z,g=Math.hypot(gx,gz);
  const last=p.wi>=p.way.length-1;if(g<(last?.5:.75)||p.wi>0&&gx*dx+gz*dz<0&&Math.abs(gx*dz-gz*dx)<1.1&&g<1.6){if(last){arrive(p);return;}p.wi++;return;}
  let vt=p.vt,a=Math.atan2(-gz,gx);if(pl&&!pl.car&&!p.flee){const d=hello(p,pl);const X=pl.x-p.x,Z=pl.z-p.z;if(d<1.5&&X*Math.cos(p.a)-Z*Math.sin(p.a)>0){a+=(X*Math.sin(p.a)+Z*Math.cos(p.a)>0?1:-1)*.7*(1.6-d);}if(d<.62){const k=Math.max(.52-d,dt*1.2)/(d||1);p.x-=X*k;p.z-=Z*k;}}
  p.v+=(vt-p.v)*Math.min(1,dt*(p.flee?7:4));p.a=mixA(p.a,a,Math.min(1,dt*7));
  // whoever does not get on for a while steps over whatever is in the way
  const mv=Math.hypot(p.x-(p.qx??1e9),p.z-(p.qz??1e9));p.qx=p.x;p.qz=p.z;p.sk=mv<p.vt*dt*.35?(p.sk||0)+dt:Math.max(0,(p.sk||0)-dt*2);if(p.sk>1.1){p.sk=0;p.over=W.t+1.3;}
  p.x+=Math.cos(p.a)*p.v*dt;p.z-=Math.sin(p.a)*p.v*dt;if(p.over>W.t){p.fixed=true;p.mode=p.v>2.7?'run':'walk';p.x+=gx/g*dt*.9;p.z+=gz/g*dt*.9;const f=floorAt(p.x,p.z,p.y+.4,.7);p.y+=(f.h-p.y)*Math.min(1,dt*9);}else if(p.over){p.over=0;p.fixed=false;}}
function arrive(p){const n=NAV[p.way[p.way.length-1]];if(n.out){if(p.flee&&!sees(p.x,p.y,p.z)){drop(p);return;}out(p);return;}p.flee=0;p.job='wait';p.nt=3+R()*9;p.idle=pick(['idle','phone','text','clasp','idle']);if(p.mate)p.idle='talk';}
const GOALS=['out0','out0','lo4','me2','me5','r01','r03','r05','ce1','fo1','ca1','r31','r32','r33','sw3','cr4','ha','hd','la1','r11','r13','gd2','co','lo7','zb3','zb4'];
/** somewhere else, and rather past you than away from you */
function wander(p){let b=null,s=1e9;const a=nodeAt(p.x,p.y,p.z);for(let k=0;k<5;k++){const g=k===4&&W.hour>15.5?'kh2':pick(GOALS),w=ways(a,g);if(!w||w.length<2)continue;let d=1e9;for(const n of w){const q=NAV[n];if(Math.abs(q.y-me.y)<2)d=Math.min(d,D2(q.x,q.z));}d+=R()*14+(w.len>130?20:0);if(d<s){s=d;b=g;}}if(!b)return false;p.goal=b;return send(p,b);}
const base=(o,look)=>({keep:true,xtra:true,think:mind,scare,look,onPop:p=>{if(p.ai==='sit')p.joy=W.t+5+R()*2;else{p.idle=R()<.5?'dance':'cheer';p.nt=6;if(p.job==='go')p.job='wait';}if(R()<.3)say(p,'pop');},onPie:p=>{act(p,'hit',.5);say(p,'pie');if(p.staff)return;if(R()<.5)setTimeout(()=>back(p),700+R()*500);else if(R()<.6)run_(p);},...o});
/** whoever gets a tart in the face may well return it */
function back(p){if(p.gone||p.ai==='down'||!W.room)return;const x=p.x,y=p.y+(p.ai==='sit'?.9:1.6),z=p.z,dx=me.x-x,dz=me.z-z,d=Math.hypot(dx,dz);if(d>14||d<.8||ray(x,y,z,me.x,me.y+1.2,me.z)<1)return;act(p,'throw',.5);const t=d/13;shots.push({x,y:y+.2,z,vx:dx/t,vz:dz/t,vy:(me.y+1.1-y)/t+9.5*t/2,t:0,a:0,foe:true,by:p});emit('throw');}
const seatPed=s=>{const r=new Rng(s.i*977+(W.hour/4|0)*131+7).f,m=pick(DO_[s.k]||DO_.lounge,r);r();const p=mkPed(s.x,s.y,s.z,s.a,base({ai:'sit',mode:m,m0:m,fixed:true,slot:s,dh:s.dh,rm:s.room,staff:s.k==='desk',quiet:s.k==='hall'||s.k==='study'},s.k==='desk'?lk({top:[.05,.15,.28],h:.96},F.LONG):student(r)));used.set(s,p);mine.add(p);return p;};
// people who stand together, and the ones who work here: [house, u, v, height, how many or a job]
function post(q){const h=q.k?K:H,w=h.P(q.u,q.v,q.y),r=new Rng(q.i*331+(W.hour/4|0)*17+3).f,l=[];for(let i=0;i<q.n;i++){const a=q.i*1.7+i/q.n*6.283,d=q.n>2?.62:.50,x=w[0]+Math.cos(a)*d,z=w[2]-Math.sin(a)*d,p=mkPed(x,floorAt(x,z,w[1]+.4,.6).h,z,a+Math.PI,base({ai:'in',job:'post',fixed:false,home:a+Math.PI,acts:['talk','idle','talk','clasp','hips','idle'],nt:r()*4},student(r,{walk:r()<.6,coat:q.out})));p.nt=r()*3;p.idle=pick(p.acts,r);mine.add(p);l.push(p);}return l;}
const STAFF=[
 {id:'desk',u:51.75,v:9.75,y:10.25,deg:0,on:t=>t>7&&t<22,hi:'desk',l:()=>lk({top:[.05,.15,.28],hair:[.36,.23,.13],h:.98},F.LONG),acts:['idle','clasp','talk','clasp']},
 {id:'cook1',hi:'cook',u:40.2,v:12.55,y:13.35,deg:-90,on:t=>t>8&&t<19.6,l:()=>lk({top:[.93,.92,.90],acc:[.16,.30,.30],h:.96},F.BUN,F.APRON),acts:['idle','lift','clasp']},
 {id:'cook2',u:43.8,v:12.55,y:13.35,deg:-90,on:t=>t>10&&t<14.5,l:()=>lk({top:[.93,.92,.90],acc:[.93,.92,.90],skin:[.56,.38,.27],w:1.1},F.HAIR,F.CAP,F.APRON,F.BEARD),acts:['lift','idle','hips']},
 {id:'till',u:46.9,v:12.5,y:13.35,deg:-90,on:t=>t>8&&t<19.6,l:()=>lk({top:[.16,.38,.38],hair:[.62,.45,.24],h:.95},F.LONG,F.APRON),acts:['idle','clasp','talk']},
 {id:'bar',hi:'bar',k:1,u:2.55,v:8.8,y:6.2,deg:0,on:t=>t>10.5||t<2,l:()=>lk({top:[.12,.12,.13],acc:[.55,.12,.10],hair:[.45,.18,.09],h:1.03},F.HAIR,F.BEARD,F.TEE,F.APRON),acts:['idle','lift','hips','idle']},
 {id:'lect',spot:'lectern',y:6.65,on:lecture,l:()=>lk({top:[.35,.12,.18],bot:[.13,.13,.17],hair:[.50,.48,.46],h:.97},F.BUN,F.SKIRT),acts:['talk','talk','talk','clasp'],stay:1},
 {id:'night',u:57.6,v:11.6,y:10.25,deg:120,on:t=>t>22.2||t<6.8,l:()=>lk({top:[.86,.52,.16],bot:[.16,.20,.29],w:1.08},F.HAIR,F.TEE),acts:['sweep'],stay:1}];
function hire(s){let w,a;if(s.spot){const q=spots.find(q=>q.k===s.spot);w=[q.x,q.y,q.z];a=q.a;}else{const h=s.k?K:H;w=h.P(s.u,s.v,s.y);a=h.a+s.deg*RAD;}const p=mkPed(w[0],w[1],w[2],a,base({ai:'in',job:'post',staff:s.id,stay:s.stay,home:a,acts:s.acts,idle:s.acts[0],nt:3},s.l()));s.p=p;mine.add(p);return p;}
const lecturer=()=>{const s=STAFF.find(s=>s.id==='lect');return s.p&&!s.p.gone?s.p:null;};
// ---------------------------------------------------------------- the police come in after you
const OUTS=()=>names.filter(n=>NAV[n].out);
const line=w=>w.map(n=>NAV[n]);
/** the next point on the way to where you were last seen; whoever finds nobody there looks into the rooms next to it */
function find(p){const r=W.room;if(!r&&!p.rm){p.iw=null;return null;}
  if(!(p.iT>W.t)||!p.iw||p.ii>=p.iw.length){const gone=p.iw&&p.ii>=p.iw.length,other=r&&p.rm&&p.rm.house!==r.house,near=r&&Math.abs(p.y-me.y)<2&&D2(p.x,p.z)<(me.v>3?22:9);p.iT=W.t+1.1+R()*.5;let a,b,pre=[];
    if(p.rm)a=nodeAt(p.x,p.y,p.z);else{const d=law.door||NAV.out0;a=d.n;const l=Math.hypot(d.x-p.x,d.z-p.z);if(l>5&&(l>40||ray(p.x,p.y+1,p.z,d.x,d.y+1,d.z)<1)){const w=route(p.x,p.z,d.x,d.z,'walk',p.y);if(w)pre=w.pts.slice(1);}}
    if(r&&!other){if(near){law.x=me.x;law.y=me.y;law.z=me.z;}b=nodeAt(law.x,law.y,law.z);if(gone&&!near||p.look2>W.t){if(!(p.look2>W.t)){p.look2=W.t+6;let c=b;for(let k=0;k<3;k++){const l=NAV[c].to.filter(n=>!NAV[n].out);if(l.length)c=pick(l);}p.lk=c;}b=p.lk;}}
    else{let s=1e9;const X=r?law.door||NAV.out0:me;for(const n of OUTS()){const w=ways(a,n);if(!w)continue;const l=w.len+Math.hypot(NAV[n].x-X.x,NAV[n].z-X.z);if(l<s){s=l;b=n;}}}
    const w=b&&ways(a,b);if(!w){p.iw=null;return null;}const l=line(w);if(p.rm&&l.length>1){const n=l[0],m=l[1],dx=m.x-n.x,dz=m.z-n.z,k=Math.hypot(dx,dz)||1;if(((p.x-n.x)*dx+(p.z-n.z)*dz)/k>-.6&&Math.abs((p.x-n.x)*dz-(p.z-n.z)*dx)/k<1.2)l.shift();}
    p.iw=pre.concat(l.map(n=>[n.x,n.z]));p.ii=0;}
  while(p.ii<p.iw.length&&Math.hypot(p.iw[p.ii][0]-p.x,p.iw[p.ii][1]-p.z)<1.05)p.ii++;return p.iw[p.ii]||[p.x,p.z];}
/** nothing found: back out through the door, past everybody */
function leave(p){const i=law.feet.indexOf(p);if(i>=0)law.feet.splice(i,1);Object.assign(p,base({ai:'in',sd2:.3,cop:true},p.look));p.scare=null;p.iw=null;p.v=0;p.idle=null;mine.add(p);if(!send(p,'out0',1.5))drop(p);}
// ---------------------------------------------------------------- let them in and out
const LIM={low:[30,5,3],mid:[46,9,5],high:[84,15,8]};
let tk=0,nr=0,near_=[],fresh=true,talkT=3,hiT=1,Q=null;
export const refill=()=>{fresh=true;};
function fill(){const L=LIM[(W.q&&W.q.tier)||'mid'],lim=W.q&&W.q.cut?.7:1,y0=me.y;let sit_=0,go=0,grp=0;
  for(const p of[...mine]){if(p.gone){free(p);mine.delete(p);continue;}const d=D2(p.x,p.z),dy=Math.abs(p.y-y0),far=d>60||(d>30||dy>5)&&!sees(p.x,p.y,p.z);if(far&&!p.staff||d>70||p.staff&&d>50&&!sees(p.x,p.y,p.z)){drop(p);continue;}if(p.slot&&!want(p.slot)&&d>7&&!sees(p.x,p.y,p.z)){drop(p);continue;}if(p.ai==='sit')sit_++;else if(p.job==='post')grp++;else go++;}
  for(const s of STAFF){const w=s.on(W.hour);if(s.p&&(s.p.gone||!mine.has(s.p)))s.p=null;if(s.p&&!w&&!sees(s.p.x,s.p.y,s.p.z))drop(s.p),s.p=null;if(!s.p&&w&&(s.x??(s.x=0,s.w=(s.spot?(q=>[q.x,q.y,q.z])(spots.find(q=>q.k===s.spot)):(s.k?K:H).P(s.u,s.v,s.y)),0),true)&&D2(s.w[0],s.w[2])<46&&(fresh||!sees(...s.w)))hire(s);}
  if((nr-=1)<0||fresh){nr=9;near_=seats.filter(s=>Math.abs(s.y-y0)<6&&(s.d=D2(s.x,s.z)+Math.abs(s.y-y0)*2.2)<44).sort((a,b)=>a.d-b.d);}
  const mx=L[0]*lim|0;let n=fresh?999:4;for(const s of near_){if(sit_>=mx||n<=0)break;if(used.has(s)||!want(s))continue;const d=D2(s.x,s.z);if(!fresh&&(d<4||d<34&&sees(s.x,s.y,s.z)))continue;seatPed(s);sit_++;n--;}
  if(sit_>=mx&&near_.length){ // full: the ones far behind make room for the ones close by
    let f=null,fd=0;for(const p of mine)if(p.slot&&!p.staff){const d=D2(p.x,p.z);if(d>fd){fd=d;f=p;}}const c=near_.find(s=>!used.has(s)&&want(s)&&s.d<fd-9);if(f&&c&&!sees(f.x,f.y,f.z))drop(f);}
  const busy=win(W.hour,8,18.2)*.8+win(W.hour,17.8,23)*.35+.05;
  for(const q of posts){const on_=hash(q.i,11+(W.hour/3|0))<busy*.95&&(!q.k||W.hour>15.5||W.hour<1);if(q.l&&q.l.every(p=>p.gone||!mine.has(p)||p.job!=='post'))q.l=null;const w=q.w||(q.w=(q.k?K:H).P(q.u,q.v,q.y));if(!q.l&&on_&&grp<L[2]*2.5&&Math.abs(w[1]-y0)<5&&D2(w[0],w[2])<42&&(fresh||D2(w[0],w[2])>5&&!sees(...w))){q.l=post(q);grp+=q.n;}}
  if(go<L[1]*lim*busy&&(fresh||R()<.35)){let c=null;for(let k=0;k<14;k++){const q=NAV[pick(names)],d=D2(q.x,q.z);if(Math.abs(q.y-y0)>4.5||d>46||d<(fresh?5:9)||!fresh&&sees(q.x,q.y,q.z))continue;c=q;break;}if(c){const r=R,p=mkPed(c.x,c.y,c.z,0,base({ai:'in',sd2:.28+R()*.3},student(r,{walk:1,coat:W.winter&&R()<.6})));mine.add(p);if(!wander(p)){drop(p);}else{const m=NAV[p.way[Math.min(1,p.way.length-1)]];p.a=Math.atan2(-(m.z-c.z),m.x-c.x);p.v=p.vt;const u=R();if(u<.14)p.mode2='text';else if(u<.22)p.mode2='phone';else if(u<.46){const s=R()<.5?-1:1,o=mkPed(c.x+Math.sin(p.a)*.55*s,c.y,c.z+Math.cos(p.a)*.55*s,p.a,base({ai:'in',lead:p,sd3:s,sd2:.4},student(r,{walk:1})));o.job='go';p.mate=o;mine.add(o);}if(fresh){const k=R()*Math.min(3,p.way.length-1)|0;if(k){const g=NAV[p.way[k]];if(Math.abs(g.y-y0)<4){p.x=g.x;p.z=g.z;p.y=g.y;p.wi=k+1<p.way.length?k+1:k;}}}}}}
  fresh=false;}
/** somebody nearby says something that fits the place */
function chatter(){const l=[...mine].filter(p=>p.rm===W.room&&p.ai!=='down'&&D2(p.x,p.z)<11&&!p.staff&&!(p.sayT>W.t)&&inView(p.x,p.z,0));if(!l.length)return;const p=pick(l),n=W.room.name;say(p,p.slot?TELL[p.slot.k]||'campus':n==='Dining hall'?'canteen':n==='Kruithuis'?'pub':'campus');}
/** every simulation step */
let was=null;
export function campusUpdate(dt){if(!H)return;const r=W.room;if(r&&!was){let s=1e9;for(const n of OUTS()){const q=NAV[n],d=D2(q.x,q.z)+Math.abs(q.y-me.y)*3;if(d<s){s=d;law.door=q;}}}was=r;if(me.sit){if(me.sit.s&&used.get(me.sit.s)!==me){for(const[k,v]of used)if(v===me)used.delete(k);used.set(me.sit.s,me);}}else if(Q){for(const[k,v]of used)if(v===me)used.delete(k);}Q=me.sit;
  const on_=r||D2(NAV.po.x,NAV.po.z)<44||D2(NAV.ko.x,NAV.ko.z)<26||D2(NAV.op.x,NAV.op.z)<16;if(!on_){if(mine.size){for(const p of[...mine])drop(p);}fresh=true;return;}
  if((tk-=dt)<=0){tk=.12;fill();}
  if(r&&!me.freeze&&(talkT-=dt)<0){talkT=4+R()*6;const L=lecturer();if(r.name==='Franz Palm Lecture Hall'&&L&&R()<.8)say(L,'lecture');else chatter();}
  if(r&&!me.freeze&&(hiT-=dt)<0){hiT=.5;for(const s of STAFF)if(s.hi&&s.p&&!s.p.gone&&!(s.ht>W.t)&&Math.abs(s.p.y-me.y)<1&&D2(s.p.x,s.p.z)<3.6){s.ht=W.t+45;say(s.p,s.hi);break;}}
  if(way&&hud.wp!==way.wp)unguide();if(spin)turning(dt);if(tune&&W.t>tune.t){tune=null;clap(7);me.sit&&(me.idle='sit');toast('The hall claps. Somebody whistles.');}}
const clap=n=>{let k=0;for(const p of mine)if(p.rm===W.room&&p.ai!=='down'){k++;p.clapT=W.t+2.2+R()*1.4;if(p.job==='post'||p.job==='wait'){p.idle='cheer';p.nt=2.6;}}emit('claps',Math.max(n,k),me.x,me.z);};
// ---------------------------------------------------------------- finding a room
let way=null;
function unguide(){if(!way)return;unmark(way.m);way=null;}
export function guide(o){unguide();const wp={x:o.x,y:o.y,z:o.z,inn:1,n:o.t||o.id,up:1.9};hud.wp=wp;hud._g=null;way={wp,m:mark({x:o.x,y:o.y,z:o.z,r:.9,c:TEAL,h:2})};}
const FL=['ground floor','first floor'],where=r=>r.lv<0?'one floor down':FL[r.lv];
function reception(){const l=ROOMS;openShop({title:'Reception',text:'Where would you like to go? The line on the round map takes you there.',cash:()=>S.money,close:()=>{},items:()=>[...l.map(r=>({n:r.id,d:`${r.n}${r.lv>=0&&!r.n.includes('floor')?`, ${where(r)}`:''}`,b:'Show me',f(){closeShop();guide(r);toast(`To <b>${r.id}</b>: follow the line on the round map.`,5);}}))]});}
// ---------------------------------------------------------------- eating, drinking, machines
const can=n=>S.money>=n,eat=(n,d,p,hp,st,s='eat')=>({n,d,p,off:p>0&&!can(p),f(){if(p)pay(-p);me.hp=Math.min(100,me.hp+hp);me.stam=Math.min(100,me.stam+st);emit(s);}});
const shop=(title,text,items)=>openShop({title,text,items,cash:()=>S.money,close:()=>save(true)});
const coffee=()=>shop('Coffee corner','The machine grinds, thinks, and then it rains coffee.',()=>[eat('Coffee','Good for tired legs.',1,10,100,'cup'),eat('Hot chocolate','Good for everything else.',2,40,60,'cup'),eat('A glass of water','From the tap. Dutch tap water is excellent.',0,5,30,'cup')]);
const vend=()=>shop('Vending machine','It hums. It has seen exam weeks.',()=>[eat('Stroopwafel','Lay it on your coffee.',2,30,30),eat('Something with bubbles','Shaken on its way down.',2,10,80,'cup'),eat('Crisps','Loud in every library.',2,20,20),{n:'Party popper',d:`Nobody knows who fills row E. You carry ${me.pop} of 8.`,p:4,off:me.pop>=8||!can(4),f(){pay(-4);me.pop++;}}]);
const food=()=>shop('Dining hall','Take a tray, find a table, defend the table.',()=>[eat('Soup of the day','It was soup yesterday too.',3,60,40),eat('Broodje kroket','A croquette on a bun. Mustard is free, burns are too.',3,80,40),eat('Salad','For people with a presentation.',4,70,80),{n:'Vlaai to take away',d:`Cherry. You carry ${me.vlaai}.`,p:3,off:me.vlaai>=(S.blocks.length>=30?16:8)||!can(3),f(){pay(-3);me.vlaai++;}}]);
const bar=()=>shop('Kruithuis','Gunpowder until 1868, after that a swimming pool, now this.',()=>[eat('A small beer','Served with two fingers of foam.',3,20,40,'cup'),eat('The same without alcohol','For cyclists, drivers and Mondays.',3,20,60,'cup'),eat('Lemonade','Elderflower.',2,15,60,'cup'),eat('Bitterballen','Six. Wait a minute before you bite. Nobody ever waits.',5,100,40)]);
async function lift(q){const t=spots.find(s=>s.k==='lift'&&Math.abs(s.y-q.y)>1);if(!t||me.freeze)return;me.freeze=true;emit('lift');await fade(true,450);place(t.x,t.z,t.a+Math.PI,t.y+.4);cam.yaw=me.a;cam.snap=true;fresh=true;await new Promise(r=>setTimeout(r,650));me.freeze=false;await fade(false,450);}
// ---------------------------------------------------------------- the piano, the wheel
let tune=null,spin=null;
function play(q){const w=H.P(10.35,41.2,13.35);sit({x:w[0],y:w[1]+.04,z:w[2],a:H.a+Math.PI,dh:.04},'play');cam.yaw=H.a+Math.PI-.75;cam.pitch=-.14;tune={t:W.t+TUNE};piano(true);}
const RIM=['YOU','WATER','ME','ALL','NOBODY','COLA'],SAYS={YOU:'You buy. The whole bar looks at you.',WATER:'Water for everybody. Sensible, and booed.',ME:'The barkeeper pays. Quick, before that changes.',ALL:'Everybody puts in. A hat goes round, and it comes to you.',NOBODY:'Nobody pays. The barkeeper sighs.',COLA:'Cola. With a straw.'},WINS={YOU:-6,WATER:0,ME:9,ALL:14,NOBODY:4,COLA:1};
function wheel(){pay(-2);emit('coin');spin={a:wa,w:9+R()*5,n:0};me.freeze=true;const p=K.P(6.6,10.3,6.2+2.05),q=K.P(2.26,9.0,6.2+2.62),por=innerWidth<innerHeight;cam.script=()=>({x:p[0],y:p[1],z:p[2],tx:q[0],ty:q[1]+(por?.12:.05),tz:q[2],fov:por?52:36});}
let wa=0;
function turning(dt){const s=spin;if(s.end){if(W.t>s.end){spin=null;cam.script=null;cam.snap=true;me.freeze=false;}return;}s.a+=s.w*dt;s.w-=(1.5+s.w*.42)*dt;const n=Math.floor(s.a/(Math.PI/6));if(n!==s.n){s.n=n;emit('click',n&1);}if(s.w<=0){s.end=W.t+1.5;wa=s.a%6.2832;K.turn('wheel',wa);const k=RIM[seg(wa)],g=WINS[k];toast(`<b>${k}</b>. ${SAYS[k]}${g?` <b>${g>0?'+':'−'} € ${Math.abs(g)}</b>`:''}`,5);if(g)pay(g);if(g>0)emit('good');for(const p of mine)if(p.rm===W.room&&R()<.6)p.joy=W.t+2+R();return;}K.turn('wheel',s.a);}
/** which field stands under the pointer: the fields run clockwise from three o'clock, the pointer is at the top */
const seg=a=>{const n=12,t=(((-Math.PI/2+a)%6.2832)+6.2832)%6.2832;return Math.floor(t/(6.2832/n))%6;};
// ---------------------------------------------------------------- a question with buttons
export function ask(title,text,opts){inp.ui=true;unlockMouse();let a;const nx=document.getElementById('next'),n0=nx.hidden;nx.hidden=true;const done=i=>{if(a!==undefined)return;a=i;nx.hidden=n0;inp.ui=false;hideCard();lockMouse();};const c=card(title,text,{stay:true,cls:'ask',btns:opts.map((t,i)=>[t,()=>done(i),'alt'])}),b=[...c.querySelectorAll('button')];setTimeout(()=>b[0]&&b[0].focus({preventScroll:true}),60);
  c.onkeydown=e=>{const i=b.indexOf(document.activeElement),n=+e.key;if(n>=1&&n<=b.length){done(n-1);e.preventDefault();}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){b[(i+(e.key==='ArrowDown'?1:b.length-1))%b.length].focus();e.preventDefault();}};
  return{get:()=>a,pad(){const i=Math.max(0,b.indexOf(document.activeElement));if(inp.kind==='pad'){if(pressed('lamp')||pressed('radio'))b[(i+1)%b.length].focus();if(pressed('jump')||pressed('use'))done(i);}},off(){if(a===undefined){a=-1;nx.hidden=n0;inp.ui=false;hideCard();}}};}
const QUIZ=[['The first students moved into this building in 1974. How many were they?','Fifty','Five hundred','Five'],['What lay in the Kruithuis next door until 1868?','Gunpowder','Cheese','Church bells'],['Who lived in this house before the university came?','Jesuits','Hussars','Tram drivers'],['What do they call the way of teaching at this university?','Problem-Based Learning','Learning by heart','Sleeping on it'],['When was the Treaty of Maastricht signed?','7 February 1992','9 November 1989','1 January 2002'],['Which architect designed this lecture hall?','Jo Coenen','Pieter Post','Aldo Rossi'],['The price goes up. What does demand usually do?','It falls','It rises','It goes home'],['What is inflation?','Prices rise, money buys less','Everybody becomes richer','A tyre at six bar'],['Opportunity cost is…','What you give up by choosing','The price of a good idea','A fee for being late'],['One seller and no rivals. What is that?','A monopoly','A monologue','A market day'],['There is more supply than demand. The price…','Comes down','Goes up','Stays in bed'],['A tariff is…','A tax on goods from abroad','A discount for students','A kind of trousers'],['How thick are the walls of the powder store?','About a metre','One brick','As thick as its door']];
const shuffle=l=>{for(let i=l.length-1;i>0;i--){const j=R()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]];}return l;};
const quiz={id:'quiz',title:'First-year quiz',side:true,quiet:true,async run(m){const c=H.live.hall.m.position,ax=H.live.hall.ax,por=()=>innerWidth<innerHeight,N=5;let ok=0,cur=null;const L=lecturer();
  m.cut();const cm=d=>[c.x+ax.x*d+ax.z*.9,c.y-.35,c.z+ax.z*d-ax.x*.9],look=()=>m.shot({from:cm(por()?15.5:9.2),to:cm(por()?13.6:8.2),at:[c.x,c.y-(por()?1.5:1.25),c.z],t:7,fov:por()?58:44});
  try{look();await m.say(LECT,'Five questions. Right answers pay. That is called an incentive.');
    for(const[i,q]of shuffle(QUIZ.slice()).slice(0,N).entries()){const right=q[1],l=shuffle(q.slice(1));H.paint('hall',PIC.quiz(q[0],l,[i+1,N]));emit('click',1);cur=ask(q[0],`Question ${i+1} of ${N}`,l);await m.until(()=>(cur.pad(),cur.get()!==undefined));const a=cur.get();cur=null;const g=l[a]===right;H.paint('hall',PIC.quiz(q[0],l,[i+1,N],l.indexOf(right)));emit(g?'good':'bad');if(g){ok++;if(L)L.idle='cheer',L.nt=1.5;}await m.say(LECT,g?pick(['Right. Somebody did the reading.','Correct.','Yes! Write that down.','Exactly.']):pick([`Sadly not. It is: ${right}.`,`No. ${right}.`,`Brave, but no. ${right}.`]));}
    clap(ok*2);const sum=ok*7+(ok===N?25:0);if(sum)pay(sum,ok===N?'five out of five':`${ok} right`);if(ok>(S.best.quiz?S.best.quiz.v:0))S.best.quiz={v:ok,txt:`${ok} of ${N} right`};await m.say(LECT,ok===N?'Five out of five. You are too good for this room.':ok>2?'Not bad. The rest is on page one to nine hundred.':'We call this a growth opportunity.');}
  finally{cur&&cur.off();H.paint('hall');}m.endcut();}};
// ---------------------------------------------------------------- late for class
const late={id:'late',title:'Late for class',side:true,quiet:true,async run(m){const pool=shuffle(ROOMS.filter(r=>!['Kruithuis','Lounge'].includes(r.id)).slice()),l=[];let a=nodeAt(me.x,me.y,me.z),sum=0;for(let i=0;i<4;i++){let b=null;for(const r of pool){if(l.includes(r))continue;const w=ways(a,r.at);if(w&&w.len>22&&w.len<95){b=[r,w.len];break;}}if(!b)break;l.push(b[0]);sum+=b[1];a=b[0].at;}
  const n=l.length,t0=W.t;m.timer(sum/3.55+n*3.2+6,'');m.chat([['Voice from the speakers','#EBDBB0',{p:190,f:1,s:1}],pick(['Would the last students please find their rooms.','Room changes. As every week.','The following groups have moved. Again.'])]);
  for(let i=0;i<n;i++){const r=l[i];await m.go(r.x,r.z,`${i+1} of ${n}: ${r.id}. ${r.lv<0?'Down the stairs, through the foyer.':r.lv?'First floor.':'Ground floor.'}`,{y:r.y,r:1.5,in:'foot',dy:1.5,inn:1,h:2.1});}
  const t=W.t-t0;m.noTime();pay(20,'in time');const b=S.best.late;if(!b||t<b.v)S.best.late={v:t,txt:`four rooms in ${t.toFixed(0)} seconds`};card('In time!',`${n} rooms in ${t.toFixed(0)} seconds`,{t:4});}};
// ---------------------------------------------------------------- what the button offers here
const P=(t,i,f,o)=>({k:'use',t,i,f,...o});
const OFFER={desk:()=>P('Ask at reception','talk',reception),lift:q=>P(q.y>12?'Lift to the ground floor':'Lift to the first floor','in',()=>lift(q)),today:()=>mission()?null:P('Late for class: start','star',()=>run(late)),vend:()=>P('Vending machine','star',vend),coffee:()=>P('Get a coffee','star',coffee),food:()=>P('What is for lunch?','vlaai',food),till:()=>P('What is for lunch?','vlaai',food),bar:()=>P('Order at the bar','star',bar),wheel:()=>spin||!can(2)?null:P('Spin the wheel (€ 2)','star',wheel),piano:q=>P('Play the piano','star',()=>play(q)),lectern:()=>mission()||!lecture()?null:P('First-year quiz','talk',()=>run(quiz))};
export const seated=()=>!!me.sit;
const up=()=>{if(tune){tune=null;piano(false);}stand();};
on('sit',k=>{if(!k&&tune){tune=null;piano(false);}});
export function campusPrompt(){if(me.sit){if(me.sit.k==='hall'&&lecture()&&!mission()&&lecturer()&&W.t>me.sit.t+.8)return P('Raise your hand: quiz','talk',()=>run(quiz));return P('Stand up','out',up);}
  if(!W.room||me.swim||law.lv)return null;let b=null,bd=1.45;for(const s of spots){if(Math.abs(s.y-me.y)>.9)continue;const d=D2(s.x,s.z);if(d<bd){const o=OFFER[s.k]&&OFFER[s.k](s);if(o){bd=d;b=o;}}}if(b)return b;
  const fx=Math.cos(me.a),fz=-Math.sin(me.a);let p=null;bd=1.5;for(const q of mine){if(q.ai==='down'||q.flee||q.staff||Math.abs(q.y-me.y)>.9)continue;const dx=q.x-me.x,dz=q.z-me.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*fx+dz*fz)/(d||1)>.55&&!(q.sayT>W.t)){bd=d;p=q;}}
  let s=null;bd=1.05;for(const q of near_){if(q.k==='desk'||used.has(q)||Math.abs(q.y-q.dh-me.y)>.7)continue;const d=D2(q.x,q.z);if(d<bd){bd=d;s=q;}}
  if(s&&(!p||D2(s.x,s.z)<D2(p.x,p.z)))return P('Sit down','in',()=>{used.set(s,me);sit({...s,s});me.sit.s=s;cam.idle=0;if(!S.sat){S.sat=1;toast('Walk or jump to get up again.');}});
  if(p)return P('Talk','talk',()=>{p.nt=3;if(p.job==='go'&&!p.lead){p.job='wait';p.idle='talk';}else if(p.job==='post')p.idle='talk';say(p,'chat');});return null;}
// ---------------------------------------------------------------- start
export function initCampus(){H=HO.H;K=KH;if(!H)return;names.push(...Object.keys(NAV));
  SEATS.forEach((s,i)=>{const p=s.H.P(s.u,s.v,s.y);seats.push({i,k:s.k,room:s.room,x:p[0],y:p[1]+(s.dh||0),z:p[2],a:s.H.a+s.deg*RAD,dh:s.dh||0});});
  for(const s of SPOTS){const h=s.H||H,p=h.P(s.u,s.v,s.y);spots.push({k:s.k,x:p[0],y:p[1],z:p[2],a:h.a+(s.deg||0)*RAD});}
  for(const[k,u,v,y,n,o]of[[0,58.8,3.0,10.25,3],[0,53.9,13.4,10.25,2],[0,51.9,-24.6,10.25,2],[0,52.9,-41.2,10.25,2],[0,52.6,-50.9,10.25,3],[0,75.3,-42.1,6.65,3],[0,76.6,-47.6,6.65,2],[0,69.4,-37.3,10.25,2],[0,57.6,9.2,13.35,3],[0,52.4,3.4,13.35,2],[0,20.6,38.2,13.35,3],[0,12.6,46.0,13.35,2],[0,12.9,29.0,13.35,2],[0,54.2,34.4,13.35,2],[0,29.4,6.0,10.25,2],[0,71.2,15.2,10.25,3,1],[0,72.6,6.4,10.25,2,1],[0,84.4,-41.4,6.2,2,1],[1,7.5,15.7,6.2,3],[1,8.5,10.2,6.2,2]])posts.push({i:posts.length,k,u,v,y,n,out:o});
  hud.inner=inner;JOBS.push({id:'late',title:'Late for class',about:'Business school, Tongersestraat. The timetable by the entrance sends you through the whole building.',at:()=>NAV.out0},{id:'quiz',title:'First-year quiz',about:'Lecture hall of the business school, from nine to five. Right answers pay.',at:()=>NAV.out0});
  law.find=find;law.leave=leave;on('busted',()=>{if(spin){spin=null;cam.script=null;}});
  const b0=hud.blips,ic={desk:'info',lift:'lift',coffee:'cup',vend:'cup',food:'pie',bar:'cup',wheel:'wheel',piano:'note',lectern:'flag',today:'flag'};
  hud.blips=all=>{const o=b0(all),put=(n,k,t,d)=>{const p=NAV[n];if(all||D2(p.x,p.z)<250)o.push({x:p.x,z:p.z,k,n:t,d,s:all?10:8});};put('out0','cap','School of Business and Economics','Maastricht University, Tongersestraat 53. The glass doors are open: walk in.');put('ko','cup','Kruithuis','The old powder store, now a bar. Come in.');
    if(W.room)for(const s of spots)if(ic[s.k]&&Math.abs(s.y-me.y)<1.6)o.push({x:s.x,z:s.z,k:ic[s.k],s:7,inn:1,n:''});return o;};
  on('moved',refill);on('hello',refill);}
export const debug={spin:()=>spin,mine,seats,spots,posts,used,near:()=>near_,dens,quiz,late,OFFER,STAFF};
