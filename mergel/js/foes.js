// Drivers and heavies who are not the police: they chase, they flee, they throw things.
import {W,cl,wrap,mixA,emit,inView} from './bus.js';
import {me} from './player.js';
import {cars,kill} from './veh.js';
import {ray} from './phys.js';
import {route} from './roads.js';
import {D} from './data.js';
import {Path,DRIVE} from './roads.js';
import {act,peds,say} from './people.js';
/** steer a physical car towards a point; pts optional. o:{vt,ram} */
export function steer(v,gx,gz,vt,dt,o={}){const u=v.u||0,da=wrap(Math.atan2(-(gz-v.z),gx-v.x)-v.a);vt=Math.min(vt,Math.max(5.5,(o.top||30)-Math.abs(da)*19));let st=-da*1.8;const rl=6+Math.abs(u)*.45,h=v.y+.7,f=q=>ray(v.x,h,v.z,v.x+Math.cos(v.a+q)*rl,h,v.z-Math.sin(v.a+q)*rl);const l=f(.38),r=f(-.38),m=f(0);if(l<.8&&r>=l)st+=(.8-l)*1.5;if(r<.8&&l>r)st-=(.8-r)*1.5;if(m<.55)vt=Math.min(vt,8*m+3);
  for(const c of cars)if(c!==v&&!(o.ram&&c.pl)&&!c.s.boat){const dx=c.x-v.x,dz=c.z-v.z,fw=dx*Math.cos(v.a)-dz*Math.sin(v.a),sd=dx*Math.sin(v.a)+dz*Math.cos(v.a);if(fw>1&&fw<9+u*.6&&Math.abs(sd)<2.1){st+=sd>0?-.7:.7;if(fw<7+u*.2)vt=Math.min(vt,Math.max(4,c.u+3));}}
  v.st=cl(st,-1,1);v.thr=vt>u+.4?1:u>vt+1.5?-1:0;v.hb=0;if(vt<=0){v.thr=u>.5?-1:0;v.hb=u<3?1:0;}if(v.revT>0){v.revT-=dt;v.thr=-1;v.st=cl(da*2,-1,1);}else if(vt>3&&Math.abs(u)<.9){v.stk=(v.stk||0)+dt;if(v.stk>1.1){v.stk=0;v.revT=1.0+Math.random()*.7;v.rt=0;}}else v.stk=0;}
const list=new Set();
/** let a car hunt the player */
export function chase(v,o={}){Object.assign(v,{ctl:'foe',keep:true,rt:0,path:null,rest:0,hb:0,foe:{k:'chase',...o}});list.add(v);return v;}
/** let a car run along a route (list of points) and take corners as fast as it dares */
export function run(v,pts,o={}){Object.assign(v,{ctl:'foe',keep:true,path:null,rest:0,hb:0,foe:{k:'run',pts,i:1,top:22,...o}});list.add(v);return v;}
export const calm=v=>{list.delete(v);if(v.ctl==='foe'){v.ctl=null;v.thr=0;v.hb=1;}};
function pursue(v,dt){const f=v.foe,d=Math.hypot(me.x-v.x,me.z-v.z),los=d<60&&ray(v.x,v.y+1.1,v.z,me.x,me.y+1,me.z)>=1;v.rt-=dt;if(v.rt<=0){v.rt=.9+Math.random()*.9;if(los&&d<48)v.rp=null;else{const r=route(v.x,v.z,me.x,me.z,'drive',v.y,me.y);v.rp=r?r.pts:null;v.ri=1;}}let gx,gz,vt;if(v.rp){while(v.ri<v.rp.length-1&&Math.hypot(v.rp[v.ri][0]-v.x,v.rp[v.ri][1]-v.z)<6+Math.abs(v.u)*.42)v.ri++;const p=v.rp[v.ri],q=v.rp[Math.min(v.rp.length-1,v.ri+2)];gx=p[0];gz=p[1];const t=Math.abs(wrap(Math.atan2(-(q[1]-gz),q[0]-gx)-Math.atan2(-(gz-v.z),gx-v.x)));vt=v.ri>=v.rp.length-1?10:Math.max(7,(f.top||25)-t*17);}else{const k=.55*Math.min(1.2,d/22);gx=me.x+me.vx*k;gz=me.z+me.vz*k;vt=me.car?Math.max(9,Math.hypot(me.vx,me.vz)+(d>14?8:4)):d<12?0:12;}if(v.pied>W.t)vt=blind(v);steer(v,gx,gz,Math.min(vt,f.top||26),dt,{ram:true,top:f.top||27});if(v.pied>W.t)v.st=cl(v.st+Math.sin(W.t*3.1+v.id)*.55,-1,1);f.far=d;}
/** cherries on the windscreen: the driver slows down and guesses where the road is */
export const blind=v=>v.pied>W.t+1.2?4:9;
function flight(v,dt){const f=v.foe,P=f.pts;const u=Math.abs(v.u||0);while(f.i<P.length-1&&Math.hypot(P[f.i][0]-v.x,P[f.i][1]-v.z)<5.5+u*.34)f.i++;const p=P[f.i],a=P[Math.min(P.length-1,f.i+1)],b=P[Math.min(P.length-1,f.i+3)];const t=Math.abs(wrap(Math.atan2(-(a[1]-p[1]),a[0]-p[0])-Math.atan2(-(p[1]-v.z),p[0]-v.x)))+.6*Math.abs(wrap(Math.atan2(-(b[1]-a[1]),b[0]-a[0])-Math.atan2(-(a[1]-p[1]),a[0]-p[0])));let vt=Math.max(6.5,f.top-t*13);const d=Math.hypot(me.x-v.x,me.z-v.z);if(f.rubber){if(d>f.rubber)vt*=.62;else if(d<16)vt*=1.12;}if(v.pied>W.t)vt*=.5;if(f.i>=P.length-1&&Math.hypot(p[0]-v.x,p[1]-v.z)<9){vt=0;f.done=true;}if(f.hold&&f.hold())vt=0;steer(v,p[0],p[1],vt,dt,{top:f.top+4});f.d=d;}
export function foesUpdate(dt){for(const v of list){if(v.gone||v.pl){list.delete(v);continue;}if(v.dead||v.sink){v.thr=0;v.hb=1;v.ctl=null;list.delete(v);continue;}if(v.ctl==='hit')v.ctl='foe';v.foe.k==='chase'?pursue(v,dt):flight(v,dt);if(v.touch>W.t-.1)v.lastTouch=W.t;}}
/** a heavy on foot: think function for people */
export function heavy(p,dt){if(p.ai==='down'){p.v=0;p.x+=p.vx*dt;p.z+=p.vz*dt;p.vy-=11*dt;p.y+=p.vy*dt;const g=p.gy0??p.y;const f=FA(p.x,p.z,p.y+.3,.6).h;if(p.y<=f){p.y=f;p.vy=0;const d=Math.exp(-dt*4.5);p.vx*=d;p.vz*=d;}p.dt-=dt;if(p.dt<=0){if(p.hp<=0||p.beat){p.out=true;p.mode='idle';p.ai='walk';p.think=null;p.keep=false;p.vt=4.4;p.flee=1;p.fx=me.x;p.fz=me.z;p.ai='flee';p.ft=20;}else{p.mode='idle';p.ai='stand';}}return;}
  const dx=me.x-p.x,dz=me.z-p.z,d=Math.hypot(dx,dz)||1;if(p.dizzy>W.t){p.v=0;p.idle='dance';return;}p.idle='idle';const see=p.see??16;if(!p.mad){p.v=0;if(d<see&&(p.calm?false:true)&&Math.abs(me.y-p.y)<4&&ray(p.x,p.y+1.5,p.z,me.x,me.y+1.3,me.z)>=1){p.mad=true;say(p,'goon');emit('alarm',p);}else{if(p.home)p.a=mixA(p.a,p.home[2]+Math.sin(W.t*.5+p.id)*.7,Math.min(1,dt*2));return;}}
  const vt=me.car?(d<2.6?0:4.6):d>1.1?4.7:0;p.v+=(vt-p.v)*Math.min(1,dt*6);p.a=mixA(p.a,Math.atan2(-dz,dx),Math.min(1,dt*9));p.x+=Math.cos(p.a)*p.v*dt;p.z-=Math.sin(p.a)*p.v*dt;p.cd=(p.cd||.4)-dt;if(d<1.45&&!me.car&&p.cd<0&&!me.ko){p.cd=.95+Math.random()*.6;act(p,Math.random()<.5?'punch':'punchL',.5);setTimeout(()=>{if(!p.gone&&p.ai!=='down'&&Math.hypot(me.x-p.x,me.z-p.z)<1.6)emit('punched',p,p.dmg||7);},170);}}
import {floorAt as FA} from './ground.js';
