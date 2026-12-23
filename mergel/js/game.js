// Rules of the game: money, saves, the script engine for missions, what happens when you fall, get caught or throw a pie.
import {D,terrain,zoneAt} from './data.js';
import {W,on,emit,cl,wrap} from './bus.js';
import {me,cam,place,shots,hurtMe,leave,seat} from './player.js';
import {law,setWanted,crime} from './police.js';
import {peds,mkPed,killPed,flee,act,say,down,near,toWalk} from './people.js';
import {cars,mk,kill,inVeh,VT,hurt} from './veh.js';
import {rail,paint,quiet} from './traffic.js';
import {floorAt} from './ground.js';
import {ray,contacts,HIT} from './phys.js';
import {nearest,R,okDir} from './roads.js';
import {confetti,puff} from './fx.js';
import {G} from './gfx.js';
import {hud,setTask,sub,card,toast,fade,cutMode,meter,cash,bubble,eur,hideCard} from './hud.js';
import {mark,unmark,marks,STAR,OCH,TEAL,pies} from './mark.js';
import {inp,pressed,buzz} from './input.js';
import {jump as goTo} from './world.js';
import {POI} from './places.js';
import {line} from './lines.js';
export const FRESH=()=>({v:1,money:40,done:{},blocks:[],cards:[],fit:'lou',fits:['lou'],vlaai:3,pop:2,hour:13.9,x:628,z:-893,a:2.9,best:{},list:{},mine:null,st:{t:0,walk:0,drive:0,jack:0,bust:0,ko:0,vlaai:0,pop:0,fares:0,del:0,lost:0,top:0}});
export let S=FRESH();
export const SET={sens:1,vol:.8,music:.7,haptic:true,detail:'auto',season:null,subs:true,inv:false,radio:-1};
const MEM={},LS=(k,v)=>{if(v===undefined){try{const s=localStorage.getItem(k);if(s)return JSON.parse(s);}catch{}return MEM[k]||null;}const t=JSON.stringify(v);MEM[k]=JSON.parse(t);try{localStorage.setItem(k,t);}catch{}};   // a browser that keeps nothing still remembers until the page closes
export const loadSet=()=>Object.assign(SET,LS('mergel.set')||{});export const saveSet=()=>LS('mergel.set',SET);
export const hasSave=()=>{const s=LS('mergel.save');return s&&s.v===1?s:null;};
/** the game in plain JSON, for when the page itself is replaced by a newer one */
export const carry=()=>{save(true);return{set:SET,save:hasSave()};};
export const carryIn=d=>{const s=d&&d.save,o=hasSave();if(s&&s.v===1&&(!o||(o.st?.t||0)<=(s.st?.t||0)))LS('mergel.save',s);if(d&&d.set)LS('mergel.set',d.set);};
export function setState(s){S=Object.assign(FRESH(),s);S.st=Object.assign(FRESH().st,s.st||{});me.vlaai=S.vlaai;me.pop=S.pop;cash(S.money);}
export function save(quiet){if(!G_.live)return;if(!cur||cur.def.side){if(!me.car&&!me.swim&&!me.ko&&me.air<.1){S.x=me.x;S.z=me.z;S.a=me.a;S.y=me.y;}else if(me.car&&!me.car.s.boat){const n=nearest(me.x,me.z,e=>D.e_c[e]>4&&D.e_c[e]<11,80);if(n){S.x=n.x;S.z=n.z;delete S.y;}}}S.hour=W.hour;S.vlaai=me.vlaai;S.pop=me.pop;LS('mergel.save',S);if(!quiet)toast('Saved.');}
export const G_={live:false,q:null};
export function pay(n,why){S.money=Math.max(0,S.money+n);cash(S.money);if(why)toast(`<b>${n>=0?'+':'−'} ${eur(Math.abs(n))}</b> ${why}`);if(n>0)emit('coin');}
// ---------------- the script engine
/** how much of the line from a face to the camera is free (1 = all of it): walls, cars and everybody who is not in the picture on purpose */
export function sight(cx,cy,cz,x,y,z,a,b){let r=ray(x,y,z,cx,cy,cz);const dx=cx-x,dy=cy-y,dz=cz-z,L=Math.hypot(dx,dz)||1;
  for(const v of cars){if(v.hide||Math.abs(v.x-x)>L+v.s.L||Math.abs(v.z-z)>L+v.s.L)continue;if(cy<v.y+v.s.H+.5&&inVeh(v,cx,cz,.75))r=Math.min(r,.45);for(let i=1,n=Math.ceil(L/.35);i<=n;i++){const t=i/n;if(t>r)break;const Y=y+dy*t;if(Y<v.y+v.s.H+.12&&Y>v.y-.4&&inVeh(v,x+dx*t,z+dz*t,.2)){r=Math.min(r,t*.5);break;}}}
  for(let i=1,n=Math.ceil(L/.4);i<=n;i++){const t=i/n;if(t>r)break;if(contacts(x+dx*t,z+dz*t,.14,y+dy*t,.2,0))for(let j=0;j<HIT.n;j++)if(HIT.k[j]){r=Math.min(r,t*.6);break;}}
  const f=p=>{if(p===a||p===b||p.hide)return;if(Math.abs(p.x-cx)<.5&&Math.abs(p.z-cz)<.5&&cy<p.y+2.1)r=Math.min(r,.2);const X=p.x-x,Z=p.z-z,t=(X*dx+Z*dz)/(L*L);if(t<.06||t>1.04||t>r||Math.abs(X*dz-Z*dx)/L>.46||y+dy*t>p.y+1.95||y+dy*t<p.y)return;r=Math.min(r,.2);};for(const p of peds)f(p);f(me);return r;}
export class Fail extends Error{}
let cur=null;export const mission=()=>cur;
class Ctx{constructor(def){this.def=def;this.w=[];this.ents=[];this.peds=[];this.marks=[];this.guards=[];this.off=[];this.props=[];this.t0=W.t;this.dead=null;this.mk=null;this.time=null;}
  /** resolves as soon as f() is truthy */
  until(f){if(this.dead)return Promise.reject(this.dead);return new Promise((res,rej)=>this.w.push({f,res,rej}));}
  wait(s){const t=W.t+s;return this.until(()=>W.t>=t);}
  any(...fs){return this.until(()=>{for(let i=0;i<fs.length;i++)if(fs[i]())return i+1;return 0;});}
  guard(f,why){const g={f,why};this.guards.push(g);return()=>{const i=this.guards.indexOf(g);if(i>=0)this.guards.splice(i,1);};}
  fail(why){this.dead=this.dead||new Fail(why);for(const w of this.w.splice(0))w.rej(this.dead);}
  on(n,f){this.off.push(on(n,f));}
  obj(t){setTask(this.def.title,t);}
  /** who = [name, colour, voice] */
  async say(who,txt,hold,k){if(k===undefined)this.ck=(this.ck||0)+1;else if(k!==this.ck)return;sub(who&&who[0],txt,who&&who[1]);emit('voice',who,txt);const t=W.t+(hold||1.1+txt.length*.052),t0=W.t;let sk=false;await this.until(()=>W.t>t||k!==undefined&&k!==this.ck||(W.t>t0+.25&&(pressed('skip')||pressed('use')||pressed('jump')&&this.cutOn||(pressed('hit')||pressed('tap'))&&this.cutOn)&&(sk=true)));if(k!==undefined&&k!==this.ck)return;sub(null,'');if(sk){emit('hush');await this.wait(.05);}}
  /** lines while the game goes on */
  chat(...l){const k=this.ck=(this.ck||0)+1;(async()=>{for(const[w,t]of l){if(this.ck!==k)return;await this.say(w,t,undefined,k);}})().catch(()=>{});}
  target(x,z,o={}){this.clear();const y=o.y??floorAt(x,z,o.y0??1e3,.6).h;const m=mark({x,y,z,r:o.r??2.4,c:o.c||STAR,arrow:o.arrow,h:o.h});this.mk=m;hud.task={x,y,z,up:o.up,noRoute:o.noRoute,inn:o.inn};return m;}
  follow(o,up=2.6,c=STAR,noRoute=true){this.clear();const m=mark({x:o.x,y:o.y,z:o.z,r:0,c,arrow:up});this.mk=m;m.o=o;hud.task={x:o.x,y:o.y,z:o.z,up:up+1,noRoute,o};return m;}
  clear(){if(this.mk){unmark(this.mk);this.mk=null;}hud.task=null;}
  extra(o){const m=mark(o);this.marks.push(m);return m;}
  /** objective + column + wait until you are there. o: in:'car'|'foot'|vehicle, slow, r */
  async go(x,z,txt,o={}){if(txt)this.obj(txt);const r=o.r??(o.in==='foot'?1.6:3.4);this.target(x,z,{...o,r});const y=this.mk.y;await this.until(()=>{const c=me.car;if(me.busy||me.ko)return false;if(o.in==='foot'&&c)return false;if(o.in==='car'&&!c)return false;if(o.in&&typeof o.in==='object'&&c!==o.in)return false;if(o.slow&&c&&Math.hypot(c.vx,c.vz)>o.slow)return false;return Math.hypot(me.x-x,me.z-z)<r+(c?1:.4)&&Math.abs(me.y-y)<(o.dy||3.5);});this.clear();emit('tick');}
  /** a vehicle that belongs to the mission */
  veh(t,x,z,a,o={}){let y0;for(const c of cars)if(!c.keep&&!c.pl&&Math.hypot(c.x-x,c.z-z)<c.s.L/2+VT[t].L/2)kill(c);const v=mk(t,x,z,a,{keep:true,col:o.col||[.6,.6,.6],...o});this.ents.push(v);return v;}
  /** get into it */
  async board(v,txt){this.obj(txt||`Get into the ${v.s.n}`);this.follow(v,v.s.H+.9,STAR,false);await this.until(()=>me.car===v);this.clear();}
  ped(look,x,z,a,o={}){const p=mkPed(x,o.y??floorAt(x,z,o.y0??1e3,.6).h,z,a,{look,keep:true,ai:'stand',...o});this.peds.push(p);return p;}
  freeP(p){const i=this.peds.indexOf(p);if(i>=0)this.peds.splice(i,1);p.keep=false;p.immune=false;p.think=null;toWalk(p);}
  timer(s,label){s=Math.round(s*(3-2*W.ease));this.time={t:W.t+s,s,label};}
  addTime(s){if(this.time)this.time.t+=s;}
  noTime(){this.time=null;meter(null);}
  async fade(f){await fade(true);try{await f();}finally{await new Promise(r=>setTimeout(r,60));fade(false);}if(this.dead)throw this.dead;}
  /** put the player somewhere, city included */
  async move(x,z,a,y){if(me.car)leave(true);place(x,z,a,y);W.px=x;W.pz=z;await goTo(x,z,G_.q);place(x,z,a,y);for(let i=peds.length-1;i>=0;i--)if(!peds[i].keep)killPed(peds[i]);for(let i=cars.length-1;i>=0;i--)if(!cars[i].keep&&!cars[i].pl)kill(cars[i]);emit('moved');}
  /** camera moves: from,to = camera; a,b = look-at, t seconds */
  cut(){shots.length=0;this.ck=(this.ck||0)+1;sub(null,'');emit('hush');this.cutOn=true;me.freeze=true;cutMode(true);}
  shot(o){const t0=W.t,e=u=>u*u*(3-2*u),F=o.from,T=o.to||F,A=o.at,B=o.at2||A;const L=(a,b,u)=>a+(b-a)*u;cam.script=()=>{const u=o.ease===0?Math.min(1,(W.t-t0)/o.t):e(Math.min(1,(W.t-t0)/o.t)),p=typeof A==='function'?A():null,q=typeof F==='function'?F():null;return{x:q?q[0]:L(F[0],T[0],u),y:q?q[1]:L(F[1],T[1],u),z:q?q[2]:L(F[2],T[2],u),tx:p?p[0]:L(A[0],B[0],u),ty:p?p[1]:L(A[1],B[1],u),tz:p?p[2]:L(A[2],B[2],u),fov:o.fov};};}
  endcut(yaw){this.cutOn=false;me.freeze=false;cam.script=null;cam.snap=true;if(yaw!==undefined)cam.yaw=yaw;cutMode(false);}
  /** talk with the camera on the speaker, over the shoulder of the other */
  face(p,o={}){const h=(o.h??1.55)*(p.look&&p.look.h||1),d0=o.d??2.1;let q=o.to||(p===me?this.peer:me);if(p!==me)this.peer=p;let ux=Math.cos(p.a),uz=-Math.sin(p.a);if(q&&q!==p){const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz);if(l>.3){ux=dx/l;uz=dz/l;}}let best=null;for(const s of[o.side??.75,-(o.side??.75),.25]){for(const d of[d0,d0*.8]){const x=p.x+ux*d-uz*s,z=p.z+uz*d+ux*s,r=sight(x+(x-p.x)*.12,p.y+h+.1,z+(z-p.z)*.12,p.x,p.y+h,p.z,p);if(!best||r>best[2]+.05)best=[x,z,r];if(r>=1)break;}if(best[2]>=1)break;}
    if(best[2]<1)for(const t of[.8,-.8,1.4,-1.4,2.2,-2.2]){const c=Math.cos(t),k=Math.sin(t),vx=ux*c-uz*k,vz=ux*k+uz*c,x=p.x+vx*d0,z=p.z+vz*d0,r=sight(x+vx*.2,p.y+h+.1,z+vz*.2,p.x,p.y+h,p.z,p);if(r>best[2]+.1)best=[x,z,r];if(r>=1)break;}
    let[x,z,r]=best;if(r<1){x=p.x+(x-p.x)*Math.max(.35,r*.85);z=p.z+(z-p.z)*Math.max(.35,r*.85);}this.shot({from:[x,p.y+h+.12,z],to:[x+uz*.12,p.y+h+.08,z-ux*.12],at:[p.x,p.y+h-.04,p.z],t:6,fov:o.fov||38});}
  /** a conversation in pictures. lines [[who,text,ped?],..]; Lou is always the player */
  async talk(p,lines,o={}){if(me.car)leave(true);this.clear();this.cut();this.peer=p;const turn=(a,b)=>{a.a=Math.atan2(-(b.z-a.z),b.x-a.x);};const d=Math.hypot(me.x-p.x,me.z-p.z);if(d<1.35||d>3){const c=Math.cos(p.a),s=-Math.sin(p.a),ax=d>.4&&d<=6?(me.x-p.x)/d:c,az=d>.4&&d<=6?(me.z-p.z)/d:s;for(const[ux,uz]of[[ax,az],[c,s],[s,-c],[-s,c]]){const x=p.x+ux*1.9,z=p.z+uz*1.9,f=floorAt(x,z,p.y+.8,.6);if(!f.water&&Math.abs(f.h-p.y)<.7&&!contacts(x,z,.3,f.h,1.6,.4)&&ray(p.x,p.y+1,p.z,x,p.y+1,z)>=1){me.x=x;me.z=z;me.y=f.h;break;}}}
    turn(me,p);turn(p,me);const i0=p.idle;let last=null,s=1;for(const[w,t,q]of lines){const who=w&&w[0]==='Lou'?me:q||p;if(who!==last){s=-s;if(last){last.idle=null;}if(who!==me&&who!==p)turn(who,me);this.face(who,{side:.72*s,to:who===me?p:me,...(o.view||{})});last=who;}who.idle='talk';await this.say(w,t);}
    me.idle=null;p.idle=o.idle!==undefined?o.idle:i0==='wave'?'idle':i0;if(!o.stay)this.endcut(o.yaw??me.a);}
  tick(dt){if(this.mk&&this.mk.o){const o=this.mk.o;this.mk.x=o.x;this.mk.y=o.y;this.mk.z=o.z;const t=hud.task;if(t){t.x=o.x;t.y=o.y;t.z=o.z;}}
    if(this.time){const l=this.time.t-W.t;meter((this.time.label||'')+Math.max(0,l/60|0)+':'+String(Math.max(0,Math.ceil(l)%60)).padStart(2,'0'),undefined,l<10);if(l<10&&Math.ceil(l)!==this.lt){this.lt=Math.ceil(l);emit('tock');}if(l<=0){this.time=null;this.fail('Out of time.');}}
    for(const g of this.guards)if(g.f()){this.fail(g.why);return;}
    for(let i=this.w.length-1;i>=0;i--){const w=this.w[i];if(!w)continue;let r;try{r=w.f(dt);}catch(e){console.error(e);r=true;}if(r){this.w.splice(i,1);w.res(r);}}}
  clean(){for(const f of this.off)f();for(const m of this.marks)unmark(m);this.clear();for(const v of this.ents){if(v.gone)continue;v.keep=v===me.car||v.mine;v.locked=false;v.noHit=false;v.tough=1;if(v.ctl==='foe'){v.ctl=null;}}for(const p of this.peds){p.keep=false;p.immune=false;p.think=null;p.fixed=false;if(p.ai==='stand'||p.ai==='goto'||p.ai==='cop')toWalk(p);}meter(null);sub(null,'');if(this.cutOn)this.endcut();me.freeze=false;me.mode2=null;law.off=false;law.cap=0;quiet();setTask('','');cam.script=null;}}
/** start one. o.retry puts you back at its start. A story chapter gets a little easier every time it goes wrong */
export async function run(def,o={}){if(cur)return false;const m=cur=new Ctx(def);W.ease=def.side?1:1-.06*Math.min(4,def.lost||0);hideCard();setTask(def.title,'');emit('mission','start',def);let ok=false,why='';
  try{if(o.retry&&def.start){const s=def.start();await fade(true);if(law.lv)setWanted(0);await m.move(s[0],s[1],s[2]??0);me.hp=100;fade(false);}await def.run(m);ok=true;}catch(e){if(e instanceof Fail)why=e.message;else{console.error(e);why='Something went wrong.';}}
  m.dead=m.dead||new Fail('over');for(const w of m.w.splice(0))w.rej(m.dead);m.clean();cur=null;W.ease=1;def.lost=ok?0:(def.lost||0)+(why==='quit'?0:1);
  if(ok){S.done[def.id]=(S.done[def.id]||0)+1;if(def.pay)pay(def.pay);me.vlaai=Math.max(me.vlaai,3);emit('mission','done',def);if(!def.side||def.card)card(def.end||'Done!',def.title+(def.pay?`, ${eur(def.pay)}`:''),{t:4.2});save(true);def.after&&def.after();}
  else if(why!=='quit'){emit('mission','fail',def,why);S.st.lost++;if(!me.ko&&!respawning)card('Not quite',why,{bad:true,stay:true,btns:[['Try again',()=>run(def,{retry:true}),'go'],['Leave it',()=>{},'alt']]});else after=()=>card('Not quite',why,{bad:true,stay:true,btns:[['Try again',()=>run(def,{retry:true}),'go'],['Leave it',()=>{},'alt']]});}
  return ok;}
export const quit=()=>{if(cur)cur.fail('quit');};
let respawning=false,after=null;
async function respawn(where,title,text,cost){if(respawning)return;respawning=true;const q=cur;me.freeze=true;emit('lull');await new Promise(r=>setTimeout(r,1300));card(title,text,{bad:true,t:3.2});await new Promise(r=>setTimeout(r,1700));await fade(true,500);if(q)q.fail(title==='Opgepakt'?'The police picked you up.':'You were knocked out.');if(me.car)leave(true);setWanted(0);const p=POI[where],n=nearest(p.x,p.z,e=>D.e_c[e]>4&&D.e_c[e]<11,90)||p;const m=new Ctx({});await m.move(n.x+1.2,n.z+1.2,p.a||0);me.hp=100;me.stam=100;me.ko=0;me.god=W.t+4;me.roll=0;me.act=null;if(cost)pay(-Math.min(S.money,cost),title==='Opgepakt'?'fine':'hospital bill');W.hour=(W.hour+2.5)%24;me.freeze=false;respawning=false;await fade(false,500);save(true);if(after){const f=after;after=null;f();}}
// ---------------- pies in the air
const RD=[.55,.06,.08],CR=[.95,.88,.70];
function splat(x,y,z){for(let i=0;i<14;i++){const c=i%2?RD:CR;puff(x,y,z,{s:.09+Math.random()*.08,vy:1.4,sp:4.2,g:.2,r:c[0],gr:c[1],b:c[2],a:.95,l:.6,k:2});}emit('splat',x,y,z);}
function flyPies(dt){for(let i=shots.length-1;i>=0;i--){const s=shots[i],ox=s.x,oy=s.y,oz=s.z;s.t+=dt;s.vy-=(s.g??9.5)*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.a+=dt*9;let hit=false;if(!s.nohit){for(const p of peds){if(p.ai==='down'||p===s.by)continue;const h=p.ai==='sit'?1.35:1.85;if(s.y<p.y-.1||s.y>p.y+h+.15)continue;const dx=s.x-p.x,dz=s.z-p.z,mx=(s.x+ox)/2-p.x,mz=(s.z+oz)/2-p.z;if(dx*dx+dz*dz<.36||mx*mx+mz*mz<.36){hit=true;pieHit(p,s);break;}}
      if(!hit)for(const v of cars){if(v===me.car||Math.abs(v.x-s.x)>8||Math.abs(v.z-s.z)>8||s.y<v.y||s.y>v.y+v.s.H+.1)continue;if(inVeh(v,s.x,s.z,.1)){hit=true;v.pied=W.t+4;emit('pie','car',v);if(v.ctl==='path'&&!v.keep){v.horn=.7;emit('honk',v);v.ghost=0;}break;}}
      if(!hit&&s.foe&&Math.hypot(s.x-me.x,s.z-me.z)<.6&&s.y>me.y&&s.y<me.y+1.9){hit=true;hurtMe(8,'pie');}}
    if(!hit&&s.t>.04&&ray(ox,oy,oz,s.x,s.y,s.z)<1)hit=true;const f=floorAt(s.x,s.z,s.y+.4,.6);if(!hit&&s.y<f.h+.05)hit=true;if(hit||s.t>5){splat(ox,Math.max(oy,f.h+.06),oz);s.onEnd&&s.onEnd(ox,oz);shots.splice(i,1);}else pies.push([s.x,s.y,s.z,Math.atan2(-s.vz,s.vx),.35,s.a*0,1.15]);}}
function pieHit(p,s){S.st.vlaai++;emit('pie','ped',p);buzz(30);p.pied=(p.pied||0)+1;if(p.onPie){p.onPie(p);return;}act(p,'hit',.5);if(p.ai==='cop'||p.look&&p.back==='cop'){p.dizzy=W.t+1.6;crime(.8,p.x,p.z,'pie');return;}if(p.keep)return;crime(.12,p.x,p.z,'pie');if(Math.random()<.35){p.ai='angry';p.ft=11;say(p,'angry');}else{flee(p,me.x,me.z);say(p,'pie');}}
// ---------------- trains do not stop for you
function trains(){for(const c of rail.cars||[]){const s=Math.abs(c.u);if(s<1.5)continue;const co=Math.cos(c.a),si=Math.sin(c.a),t=(o,y,w)=>{const dx=o.x-c.x,dz=o.z-c.z,u=dx*co-dz*si,q=dx*si+dz*co;return Math.abs(u)<12.6+w&&Math.abs(q)<1.45+w&&Math.abs(y-c.y)<2.4?q:null;};if(!me.car&&!me.ko&&!(me.god>W.t)){const q=t(me,me.y,.3);if(q!==null){me.vx=co*c.u*.8+si*Math.sign(q)*5;me.vz=-si*c.u*.8+co*Math.sign(q)*5;me.vy=4;me.y+=.2;me.air=.2;me.roll=1.6;me.x+=si*Math.sign(q)*1.5;me.z+=co*Math.sign(q)*1.5;hurtMe(s*9,'train');}}
    for(const v of cars){if(v.s.boat||Math.abs(v.x-c.x)>16||Math.abs(v.z-c.z)>16)continue;const q=t(v,v.y,v.s.W/2);if(q!==null&&!(v.trn>W.t)){v.trn=W.t+.7;if(v.ctl==='path')v.ctl='hit',v.hitT=W.t;v.vx=co*c.u*1.1+si*Math.sign(q||1)*6;v.vz=-si*c.u*1.1+co*Math.sign(q||1)*6;v.w=(Math.random()-.5)*7;v.vy=3;v.air=.1;v.y+=.2;v.x+=si*Math.sign(q||1)*1.1;v.z+=co*Math.sign(q||1)*1.1;v.rest=0;hurt(v,s+8,v.x,v.z);emit('crash',v,s,v.x,v.z,'train');if(v===me.car)hurtMe(s*2.2,'train');}}}}
export function initRules(){
  on('punched',(p,d)=>hurtMe(d,'punch',p));
  on('bail',v=>{if(v.bailed||v.keep)return;v.bailed=true;const p=mkPed(v.x-Math.sin(v.a)*(v.s.W/2+.5),v.y+.1,v.z-Math.cos(v.a)*(v.s.W/2+.5),v.a+1.57,{look:v.who||undefined});v.who=null;if(v.sink){p.swim=true;}flee(p,me.x,me.z);});
  on('say',(p,k,t)=>{const l=t?[t]:line(k);if(l&&p.d!==undefined&&p.d<24||l&&p.keep){bubble(p,l[0],l[1]);emit('shout',p,k);}});
  on('pop',(x,z)=>{S.st.pop++;let n=0;for(const p of peds){const d=Math.hypot(p.x-x,p.z-z);if(d>8.5||p.ai==='down')continue;if(p.ai==='cop'){p.dizzy=W.t+4.5;n++;continue;}p.happy=W.t+20;n++;if(p.onPop){p.onPop(p);continue;}if(p.keep)continue;if(p.ai==='flee'||p.ai==='angry')toWalk(p);if(p.ai==='sit'){act(p,'pick',.6);}else{p.pause=5+Math.random()*4;p.idle=Math.random()<.5?'dance':'cheer';const q=p;setTimeout(()=>{q.idle=null;},7000);}if(Math.random()<.35)say(p,'pop');}emit('party',x,z,n);});
  on('busted',lv=>{S.st.bust++;respawn('politie','Opgepakt','Picked up by the police',30+lv*35);});on('ko',()=>{S.st.ko++;respawn('zorg','Out cold','They carry you to the hospital',45);});
  on('steal',(v,k)=>{if(k==='jack')S.st.jack++;});on('wanted',(l,p)=>{if(l>S.st.top)S.st.top=l;});}
export const busy=()=>respawning;
/** every simulation step */
export function rules(dt){flyPies(dt);trains();if(cur&&!me.ko&&!respawning)cur.tick(dt);S.st.t+=dt;const sp=Math.hypot(me.vx,me.vz)*dt;if(me.car)S.st.drive+=sp;else if(!me.swim)S.st.walk+=sp;}
