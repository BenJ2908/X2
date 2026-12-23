// The law: who saw what, how badly they want you, patrol cars that hunt, officers on foot and a helicopter.
import {D,terrain} from './data.js';
import {U,lights,glows} from './gfx.js';
import {PB,Inst} from './kit.js';
import {edgeAt,floorAt} from './ground.js';
import {R,route,nearest,okDir} from './roads.js';
import {ray} from './phys.js';
import {cars,mk,kill} from './veh.js';
import {onPath,rejoin} from './traffic.js';
import {avoid} from './foes.js';
import {peds,mkPed,killPed,act,say,down,around} from './people.js';
import {F,bit} from './human.js';
import {me,hurtMe} from './player.js';
import {W,inView,emit,on,cl,wrap,mixA} from './bus.js';
/** find, leave, door: how officers get about inside a house, set by the house itself */
export const law={heat:0,lv:0,seeT:-99,x:0,y:0,z:0,bust:0,units:[],feet:[],heli:null,off:false,max:5,srch:0,find:null,leave:null,door:null};
const spot=(x=me.x,z=me.z)=>{law.seeT=W.t;law.x=x;law.y=me.y;law.z=z;};
const rnd=Math.random;const UNI=()=>({h:.98+rnd()*.08,w:1.05,f:bit(F.HAIR,F.CAP)+(rnd()<.3?2**F.BEARD:0),skin:[[.90,.72,.59],[.86,.66,.52],[.56,.39,.28]][rnd()*3|0],hair:[.2,.14,.1],top:[.09,.14,.30],bot:[.08,.10,.18],shoe:[.06,.06,.07],acc:[.07,.11,.24],shirt:[.95,.86,.20]});
export function copNear(x,z,r){for(const v of cars)if(v.t==='police'&&!v.dead&&Math.hypot(v.x-x,v.z-z)<r&&ray(v.x,v.y+1.2,v.z,x,v.y+1.2,z)>=1)return v;for(const p of law.feet)if(Math.hypot(p.x-x,p.z-z)<r)return p;return null;}
/** something illegal happened. k = weight, needs a witness */
export function crime(k,x,z,name){if(law.off||me.ko)return;const c=copNear(x,z,65);let w=c?1:0;if(!c){for(const p of peds){if(p.ai==='down'||p.keep&&!p.xtra||Math.abs(p.y-me.y)>2.5)continue;if(Math.hypot(p.x-x,p.z-z)<(p.xtra?12:32)){w=.55;break;}}if(!w)for(const v of cars)if(v.ctl==='path'&&Math.hypot(v.x-x,v.z-z)<35){w=.45;break;}}if(law.lv>0)w=Math.max(w,.6);if(!w)w=.12;const l0=law.lv;law.heat=Math.min(law.max+.95,law.heat+k*w);if(law.lv===0&&law.heat>=1||law.lv>0&&Math.floor(law.heat)>law.lv){law.lv=Math.min(law.max,Math.floor(law.heat));spot(x,z);emit('wanted',law.lv,l0,name);}else if(c&&law.lv){law.seeT=W.t;}if(c&&c.s&&c.ctl==='path'&&law.lv)enlist(c);}
export function setWanted(n){const l0=law.lv;law.heat=n?n+.05:0;law.lv=n;if(n)spot();else disperse();emit('wanted',n,l0);}
function enlist(v){v.ctl='cop';v.cops=2;v.siren=1;v.path=null;v.rt=0;v.stk=0;v.revT=0;v.hb=0;v.keep=true;v.rest=0;v.tough=.45;law.units.push(v);}
function disperse(){for(const v of law.units){if(v.gone||v.dead)continue;v.siren=0;v.keep=false;v.cops=2;if(!rejoin(v)){v.ctl=null;v.cops=0;}}law.units.length=0;for(const p of law.feet){if(p.rm&&law.leave&&p.ai!=='down'){law.leave(p);continue;}p.keep=false;p.think=null;p.ai='walk';p.vt=1.3;p.e=undefined;}law.feet.length=0;law.bust=0;}
const E={};
function spawnUnit(){let tries=0;while(tries++<14){const a=rnd()*6.283,d=105+rnd()*75,x=me.x+Math.cos(a)*d,z=me.z+Math.sin(a)*d,n=nearest(x,z,e=>R.drive(e)&&R.main(D.e_a[e])&&D.e_c[e]<8&&D.e_len[e]>14,45);if(!n)continue;const q=Math.hypot(n.x-me.x,n.z-me.z);if(q<75||q>230)continue;if(inView(n.x,n.z,8)&&(q<150&&ray(W.cx,W.cy,W.cz,n.x,n.y+1.4,n.z)>=1))continue;let bad=false;for(const c of cars)if(Math.hypot(c.x-n.x,c.z-n.z)<7)bad=true;if(bad)continue;const to=(me.x-n.x)*n.dx+(me.z-n.z)*n.dz;let w=to>0?n.e+1:-(n.e+1);if(!okDir(w))w=-w;const v=onPath('police',w,w>0?n.s:D.e_len[n.e]-n.s,{u:9,col:[.86,.87,.88]});v.vx=Math.cos(v.a)*9;v.vz=-Math.sin(v.a)*9;enlist(v);return v;}return null;}
const LEAD=[0,.25,.45,.6,.75,.9];
function hunt(v,dt){if(v.dead||v.sink){v.siren=0;v.thr=0;v.hb=1;return;}const d=Math.hypot(me.x-v.x,me.z-v.z),dr=W.room&&law.door,fresh=!dr&&W.t-law.seeT<2.5,tx=dr?dr.x:fresh?me.x:law.x,tz=dr?dr.z:fresh?me.z:law.z;v.rt-=dt;const u=v.u||0;const los=!dr&&d<62&&ray(v.x,v.y+1.1,v.z,me.x,me.y+1,me.z)>=1;if(los)spot();
  if(!v.cops){v.thr=0;v.st=0;v.hb=1;return;}
  if(v.rt<=0){v.rt=.9+rnd()*.9;if(los&&d<48)v.rp=null;else{const r=route(v.x,v.z,tx,tz,'drive',v.y,fresh?me.y:undefined);v.rp=r?r.pts:null;v.ri=1;}}
  let gx,gz,vt=30;if(v.rp){while(v.ri<v.rp.length-1&&Math.hypot(v.rp[v.ri][0]-v.x,v.rp[v.ri][1]-v.z)<6+Math.abs(u)*.42)v.ri++;const p=v.rp[v.ri];gx=p[0];gz=p[1];const q=v.rp[Math.min(v.rp.length-1,v.ri+2)];const t=Math.abs(wrap(Math.atan2(-(q[1]-gz),q[0]-gx)-Math.atan2(-(gz-v.z),gx-v.x)));vt=v.ri>=v.rp.length-1?10:Math.max(7,27-t*17);}
  else{const k=LEAD[law.lv]*Math.min(1.2,d/22);gx=me.x+me.vx*k;gz=me.z+me.vz*k;vt=me.car?Math.max(9,Math.hypot(me.vx,me.vz)+(d>14?9:law.lv>2?6:1.5)):15;}
  if(dr){const q=Math.hypot(dr.x-v.x,dr.z-v.z);if(q<26||q<110&&(!v.rp||v.ri>=v.rp.length-1&&Math.hypot(gx-v.x,gz-v.z)<14)){vt=0;if(Math.abs(u)<1.6){v.outT=(v.outT||0)+dt;if(v.outT>.25){v.outT=0;deploy(v);}}}}
  const da=wrap(Math.atan2(-(gz-v.z),gx-v.x)-v.a);if(vt>0)vt=Math.min(vt,Math.max(5.5,30-Math.abs(da)*19));const slow=Math.hypot(me.vx,me.vz);
  if(los&&(!me.car&&d<15||me.car&&d<11&&slow<2.2)){vt=0;if(Math.abs(u)<1.6&&v.cops){v.outT=(v.outT||0)+dt;if(v.outT>.25){v.outT=0;deploy(v);}}}
  const pie=v.pied>W.t;if(pie)vt=Math.min(vt,v.pied>W.t+1.2?4:9);
  // feelers against walls
  let st=-da*1.8+(pie?Math.sin(W.t*3.1+v.id)*.55:0);const rl=6+Math.abs(u)*.45,h=v.y+.7,f=(o)=>ray(v.x,h,v.z,v.x+Math.cos(v.a+o)*rl,h,v.z-Math.sin(v.a+o)*rl);const l=f(.38),r=f(-.38),m=f(0);if(l<.8&&r>=l)st+=(.8-l)*1.5;if(r<.8&&l>r)st-=(.8-r)*1.5;if(m<.55)vt=Math.min(vt,8*m+3);
  const q=avoid(v,true,l,r);st+=q.st;if(vt>0)vt=Math.min(vt,Math.max(2.5,q.vt));
  v.st=cl(st,-1,1);v.thr=vt>u+.4?1:u>vt+1.5?-1:0;v.hb=0;if(vt<=0){v.thr=u>.5?-1:0;v.hb=u<3?1:0;}
  if(v.revT>0){v.revT-=dt;v.thr=-1;v.st=cl(da*2,-1,1);v.hb=0;}else if(vt>3&&Math.abs(u)<.9){v.stk+=dt;if(v.stk>1.1){v.stk=0;v.revT=1.0+rnd()*.7;v.rt=0;}}else v.stk=0;
  if(d>330||d>150&&!inView(v.x,v.z)&&law.units.length>law.lv+1)v.drop=true;}
function deploy(v){const c=Math.cos(v.a),s=Math.sin(v.a);for(const k of[-1,1]){if(!v.cops)break;v.cops--;const p=mkPed(v.x+s*k*1.35,v.y,v.z+c*k*1.35,v.a+k*-1.57,{look:UNI(),ai:'cop',keep:true,think:beat,tough:3,vt:5.7+rnd()*.5+law.lv*.08,veh:v,cd:.6});p.hp=60;law.feet.push(p);}v.thr=0;v.hb=1;emit('deploy',v);if(rnd()<.7)say(law.feet[law.feet.length-1],'cop');}
function beat(p,dt){ // an officer on foot
  if(p.ai==='down'){p.back='cop';p.v=0;downStep(p,dt);return;}const dx=me.x-p.x,dz=me.z-p.z,d=Math.hypot(dx,dz)||1,los=d<48&&Math.abs(me.y-p.y)<(W.room||p.rm?1.9:9)&&ray(p.x,p.y+1.5,p.z,me.x,me.y+1.3,me.z)>=1;if(los&&law.lv)spot();
  let gx=law.x,gz=law.z,vt=p.vt;if(p.dizzy>W.t){p.v=0;p.idle='dance';return;}p.idle='idle';if(!law.lv){if(p.rm&&law.leave){law.leave(p);return;}p.think=null;p.keep=false;p.ai='walk';p.e=undefined;p.vt=1.3;return;}
  if(me.car&&(Math.hypot(me.vx,me.vz)>6||d>30)&&p.veh&&!p.veh.gone&&!p.veh.dead&&Math.hypot(p.veh.x-p.x,p.veh.z-p.z)<60){gx=p.veh.x;gz=p.veh.z;if(Math.hypot(gx-p.x,gz-p.z)<2.6){p.veh.cops++;p.veh.rt=0;const i=law.feet.indexOf(p);if(i>=0)law.feet.splice(i,1);killPed(p);return;}}
  else if(los){gx=me.x;gz=me.z;}
  const q=!los&&law.find?law.find(p):null;if(q){gx=q[0];gz=q[1];}
  else if(!los||gx!==me.x){p.rt=(p.rt||0)-dt;if(p.rt<=0){p.rt=1.5+rnd();const r=Math.hypot(gx-p.x,gz-p.z)>9&&ray(p.x,p.y+1,p.z,gx,p.y+1,gz)<1?route(p.x,p.z,gx,gz,'walk',p.y,me.y):null;p.rp=r?r.pts:null;p.ri=1;}if(p.rp){while(p.ri<p.rp.length-1&&Math.hypot(p.rp[p.ri][0]-p.x,p.rp[p.ri][1]-p.z)<1.8)p.ri++;gx=p.rp[p.ri][0];gz=p.rp[p.ri][1];}}
  const ax=gx-p.x,az=gz-p.z,l=Math.hypot(ax,az)||1,reach=me.car?me.car.s.W/2+1.4:1.15;if(los&&d<reach)vt=0;else if(l<1)vt=0;p.v+=(vt-p.v)*Math.min(1,dt*6);p.a=mixA(p.a,l>1.3&&!q?around(p,Math.atan2(-az,ax),dt):Math.atan2(-az,ax),Math.min(1,dt*9));p.x+=Math.cos(p.a)*p.v*dt;p.z-=Math.sin(p.a)*p.v*dt;p.cd-=dt;
  if(los&&d<reach+.5&&!me.ko&&!me.busy){const sp=me.car?Math.abs(me.car.u):me.v;if(sp<(me.car?2:3.2)){law.grab=W.t;}else if(!me.car&&p.cd<0&&d<1.7){p.cd=2.2;act(p,'punch',.45);if(rnd()<.45&&me.roll<=0){me.roll=.75;me.stam=Math.max(0,me.stam-45);hurtMe(5,'cop');}}}
  if(p.sayN===undefined)p.sayN=W.t+2+rnd()*6;if(W.t>p.sayN){p.sayN=W.t+5+rnd()*8;say(p,'cop');}}
function downStep(p,dt){p.x+=p.vx*dt;p.z+=p.vz*dt;const g=floorAt(p.x,p.z,p.y+.3,.6);p.vy-=11*dt;p.y+=p.vy*dt;if(p.y<=g.h){p.y=g.h;p.vy=0;const d=Math.exp(-dt*4.5);p.vx*=d;p.vz*=d;}p.dt-=dt;if(p.dt<=0){p.mode='idle';p.ai='cop';}}
// ---- helicopter
let hI,rI;export function initPolice(){const b=new PB(),B=[.10,.18,.42,2],Y=[.95,.80,.12,2],G_=[.05,.06,.07,3],K=[.08,.08,.09,2];b.push(0,0,0,0,0,Math.PI/2);b.lathe([[.05,-2.6],[.55,-2.35],[.86,-1.6],[.92,-.6],[.86,.6],[.55,1.5],[.22,2.4],[.15,5.2],[.06,5.3]],14,B);b.pop();b.ball(1.55,.12,0,.86,G_,12,.86);b.box(-5.1,.1,0,.6,1.25,.08,Y,.7);b.box(-4.6,.15,0,.5,.06,1.7,B);b.box(-.2,.75,0,1.4,.45,.7,B,.8);b.tube([-.2,1.1,0],[-.2,1.55,0],.07,.07,6,K);for(const z of[-.95,.95]){b.tube([1.5,-1.35,z],[-1.7,-1.35,z],.04,.04,5,K);for(const x of[.8,-.9])b.tube([x,-.6,z*.6],[x,-1.35,z],.03,.03,4,K);}b.box(.2,-.35,.91,2.6,.24,.03,Y);b.box(.2,-.35,-.91,2.6,.24,.03,Y);b.ball(.9,-.95,0,.16,[.9,.92,1,4],8);b.ball(-5.2,1.4,0,.07,[1,.1,.08,4],6);
  const r=new PB();for(let k=0;k<4;k++){r.push(0,0,0,k*Math.PI/2);r.box(2.4,0,0,4.6,.03,.20,K);r.pop();}hI=new Inst(b.geo(),2);rI=new Inst(r.geo(),4);
  on('hitped',(p,v,sp)=>{if(v&&v.pl)crime(p.ai==='cop'||p.back==='cop'?1.4:.75,p.x,p.z,'hitped');});on('hitby',p=>{crime(p.ai==='cop'?1.1:.35,p.x,p.z,'fight');});on('steal',(v,k)=>crime(k==='jack'?.95:.5,v.x,v.z,'steal'));
  on('crash',(v,dv,x,z,k,o)=>{if(k==='car'){const pl=v.pl?v:o&&o.pl?o:null,ot=v.pl?o:v;if(pl&&ot&&dv>1.6){const dx=ot.x-pl.x,dz=ot.z-pl.z,q=Math.hypot(dx,dz)||1,mine=(pl.vx*dx+pl.vz*dz)/q,his=-(ot.vx*dx+ot.vz*dz)/q;if(ot.t!=='police'||mine>his+1)crime(ot.t==='police'?.6:.14,x,z,'crash');}}else if(v.pl&&k==='prop')crime(.07,x,z,'prop');});}
let tk=0;
export function policeUpdate(dt){const l=law;l.max=l.cap||5;if(l.lv&&W.room&&l.feet.some(p=>p.rm||p.iw))l.seeT+=dt*.5;const lost=W.t-l.seeT,lim=9+l.lv*3.2;l.srch=l.lv?cl((lost-2.5)/lim,0,1):0;
  if(l.lv){if(lost>lim+2.5){const o=l.lv;l.lv=0;l.heat=0;disperse();emit('lost',o);}
    tk-=dt;const live=l.units.filter(v=>!v.dead&&!v.sink).length;if(tk<=0&&!me.ko){tk=live<1?1.2:3.4-l.lv*.4;if(live<[0,1,2,3,4,5][l.lv])spawnUnit();}
    // reading the plate: driving like a maniac in front of the police makes it worse
    if(l.lv<3&&l.lv>0&&W.t-l.seeT<1)l.heat+=dt*.012;if(Math.floor(l.heat)>l.lv&&l.lv<l.max){const o=l.lv;l.lv=Math.floor(l.heat);emit('wanted',l.lv,o);}}
  else{l.heat=Math.max(0,l.heat-dt*.018);if(me.car&&!l.off){const s=Math.abs(me.car.u);if(s>23&&!me.car.s.boat){const c=copNear(me.x,me.z,45);if(c){l.heat+=dt*.55;if(l.heat>=1){l.lv=1;spot();emit('wanted',1,0,'speed');if(c.ctl==='path')enlist(c);}}}}}
  for(let i=l.units.length-1;i>=0;i--){const v=l.units[i];if(v.gone){l.units.splice(i,1);continue;}if(v.pl||v.ctl==='pl'){l.units.splice(i,1);v.siren=1;continue;}if(v.ctl==='hit')v.ctl='cop';if(v.dead&&v.cops){deploy(v);}hunt(v,dt);if(v.drop||v.dead&&Math.hypot(v.x-me.x,v.z-me.z)>90){l.units.splice(i,1);if(v.drop)kill(v);else{v.keep=false;v.ctl=null;}}}
  for(let i=l.feet.length-1;i>=0;i--){const p=l.feet[i];if(p.gone){l.feet.splice(i,1);continue;}if(p.ai!=='down'&&p.ai!=='cop')p.ai='cop';if(Math.hypot(p.x-me.x,p.z-me.z)>95&&!inView(p.x,p.z)){if(p.veh&&!p.veh.gone&&!p.veh.dead&&p.veh.ctl==='cop')p.veh.cops=Math.min(2,p.veh.cops+1);l.feet.splice(i,1);killPed(p);}}
  if(l.lv&&W.t-(l.grab||-9)<.25&&!me.ko){l.bust+=dt/(me.car?1.7:1.15);if(l.bust>=1){l.bust=0;emit('busted',l.lv);}}else l.bust=Math.max(0,l.bust-dt*.9);
  // helicopter from level four
  const H=l.heli;hI.begin();rI.begin();if(l.lv>=4&&!H)l.heli={x:me.x+240,z:me.z-200,y:me.y+90,a:0,t:0};if(H){H.t+=dt;const an=H.t*.32,r=l.lv>=4?30:420,tx=(l.lv>=4?me.x:H.x+200)+Math.cos(an)*r,tz=(l.lv>=4?me.z:H.z-200)+Math.sin(an)*r,ty=l.lv>=4?Math.max(terrain(H.x,H.z),me.y)+38:200;const dx=tx-H.x,dz=tz-H.z;const k=Math.min(1,dt*.55);const ox=H.x,oz=H.z;H.x+=dx*k;H.z+=dz*k;H.y+=(ty-H.y)*Math.min(1,dt*.5);const vx=(H.x-ox)/dt,vz=(H.z-oz)/dt,sp=Math.hypot(vx,vz);H.a=mixA(H.a,Math.atan2(-(me.z-H.z),me.x-H.x),Math.min(1,dt*1.4));H.d=Math.hypot(H.x-W.cx,H.y-W.cy,H.z-W.cz);hI.add(H.x,H.y,H.z,H.a,1,1,1,1,-Math.min(.22,sp*.012),0);rI.add(H.x+Math.cos(H.a)*-.2,H.y+1.55,H.z-Math.sin(H.a)*-.2,W.t*31,1,1,1,0);glows.add(H.x,H.y-.95,H.z,2.2,.9,.95,1);if((W.t*1.4)%1<.2)glows.add(H.x-Math.cos(H.a)*5.2,H.y+1.4,H.z+Math.sin(H.a)*5.2,1.6,1.4,.1,.08);if(l.lv>=4){const f=floorAt(me.x,me.z,me.y+.5,.5);if(!f.inside&&!W.room){spot();const n=U.uEnv.value.w;if(n>.02)lights.add(me.x+Math.sin(W.t*1.7)*1.2,me.z+Math.cos(W.t*1.3)*1.2,11,1.5*n,1.55*n,1.7*n);}}else if(H.t>400||Math.hypot(H.x-me.x,H.z-me.z)>1500)l.heli=null;}hI.end();rI.end();}
