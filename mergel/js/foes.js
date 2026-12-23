// Drivers and heavies who are not the police: they chase, they flee, they throw things.
import {W,cl,wrap,mixA,emit,on,inView} from './bus.js';
import {me} from './player.js';
import {cars,kill} from './veh.js';
import {ray} from './phys.js';
import {route} from './roads.js';
import {D} from './data.js';
import {Path,DRIVE} from './roads.js';
import {act,peds,say,around} from './people.js';
/** what to do about the vehicles ahead: st = extra steering, vt = highest sensible speed */
const AV={st:0,vt:99};
export function avoid(v,ram,l=1,r=1){const u=Math.max(0,v.u||0),ca=Math.cos(v.a),sa=Math.sin(v.a),reach=9+u*1.25;let off=0,at=1,vt=99;
  for(const c of cars){if(c===v||c.s.boat||ram&&(c.pl||c.ctl==='pl')||Math.abs(c.y-v.y)>2.4)continue;const dx=c.x-v.x,dz=c.z-v.z,fw=dx*ca-dz*sa;if(fw<.5||fw>reach+c.s.L/2)continue;const sd=dx*sa+dz*ca;if(Math.abs(sd)>8)continue;
    const cu=c.vx*ca-c.vz*sa,cs=c.vx*sa+c.vz*ca,g=Math.max(0,fw-(v.s.L+c.s.L)/2),t=u-cu>.4?g/(u-cu):9;if(t>2.6)continue;
    const sn=Math.abs(Math.sin(c.a-v.a)),half=(c.s.W*(1-sn)+c.s.L*sn)/2,need=v.s.W/2+half+.4,p=sd+cs*Math.min(t,1.4);if(Math.abs(p)>=need)continue;
    const side=Math.abs(p)<.7&&Math.abs(l-r)>.15?(r>l?1:-1):p>0?-1:1,sh=side*(need-p*-side);if(Math.abs(sh)>Math.abs(off)){off=sh;at=Math.max(4,fw);}
    if(Math.atan2(Math.abs(sh),Math.max(1,g))>.34||g<2.5)vt=Math.min(vt,Math.max(2.5,cu+g*.5));}
  AV.st=off?cl(Math.atan(off/at)*2.1,-.85,.85):0;AV.vt=vt;return AV;}
/** steer a physical car towards a point. o:{ram, top} */
export function steer(v,gx,gz,vt,dt,o={}){const u=v.u||0,da=wrap(Math.atan2(-(gz-v.z),gx-v.x)-v.a);vt=Math.min(vt,Math.max(5.5,(o.top||30)-Math.abs(da)*19));let st=-da*1.8;const rl=6+Math.abs(u)*.45,h=v.y+.7,f=q=>ray(v.x,h,v.z,v.x+Math.cos(v.a+q)*rl,h,v.z-Math.sin(v.a+q)*rl);const l=f(.38),r=f(-.38),m=f(0);if(l<.8&&r>=l)st+=(.8-l)*1.5;if(r<.8&&l>r)st-=(.8-r)*1.5;if(m<.55)vt=Math.min(vt,8*m+3);
  const q=avoid(v,o.ram,l,r);st+=q.st;vt=Math.min(vt,Math.max(vt<=0?0:2.5,q.vt));
  v.st=cl(st,-1,1);v.thr=vt>u+.4?1:u>vt+1.5?-1:0;v.hb=0;if(vt<=0){v.thr=u>.5?-1:0;v.hb=u<3?1:0;}if(v.revT>0){v.revT-=dt;v.thr=-1;v.st=cl(da*2,-1,1);}else if(vt>2&&Math.abs(u)<.9){v.stk=(v.stk||0)+dt;if(v.stk>1.1){v.stk=0;v.revT=1.0+Math.random()*.7;v.rt=0;}}else v.stk=0;}
const list=new Set();
/** let a car hunt the player */
export function chase(v,o={}){Object.assign(v,{ctl:'foe',keep:true,rt:0,path:null,rest:0,hb:0,foe:{k:'chase',...o,top:(o.top||25)*W.ease}});list.add(v);return v;}
/** how fast the corners of a line can be taken, braking included */
function plan(P,top){const n=P.length,d=new Float32Array(n),v=new Float32Array(n).fill(top);for(let i=1;i<n;i++)d[i]=d[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
  for(let i=1;i<n-1;i++){let a=i,b=i;while(a>0&&d[i]-d[a]<6)a--;while(b<n-1&&d[b]-d[i]<6)b++;const t=Math.abs(wrap(Math.atan2(-(P[b][1]-P[i][1]),P[b][0]-P[i][0])-Math.atan2(-(P[i][1]-P[a][1]),P[i][0]-P[a][0])));v[i]=Math.min(top,Math.max(4.4,Math.sqrt(7*(d[b]-d[a])/2/Math.max(t,.001))));}
  for(let i=n-2;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+9*(d[i+1]-d[i])));return{d,v};}
/** let a car run along a line of points and take corners as fast as it dares */
export function run(v,pts,o={}){Object.assign(v,{ctl:'foe',keep:true,path:null,rest:0,hb:0,foe:{k:'run',pts,i:0,...o,top:(o.top||22)*W.ease}});v.foe.plan=plan(pts,v.foe.top);list.add(v);return v;}
export const calm=v=>{list.delete(v);if(v.ctl==='foe'){v.ctl=null;v.thr=0;v.hb=1;}};
/** a windscreen can only take so much cherry: after a few hits the driver stops */
on('pie',(k,v)=>{const f=k==='car'&&v.ctl==='foe'&&v.foe;if(!f||f.k!=='chase')return;f.hits=(f.hits||0)+1;if(f.hits>=(f.give||3)){calm(v);v.given=true;emit('gaveup',v);}});
function pursue(v,dt){const f=v.foe,d=Math.hypot(me.x-v.x,me.z-v.z),los=d<60&&ray(v.x,v.y+1.1,v.z,me.x,me.y+1,me.z)>=1;v.rt-=dt;if(v.rt<=0){v.rt=.9+Math.random()*.9;if(los&&d<48)v.rp=null;else{const r=route(v.x,v.z,me.x,me.z,'drive',v.y,me.y);v.rp=r?r.pts:null;v.ri=1;}}let gx,gz,vt;if(v.rp){while(v.ri<v.rp.length-1&&Math.hypot(v.rp[v.ri][0]-v.x,v.rp[v.ri][1]-v.z)<6+Math.abs(v.u)*.42)v.ri++;const p=v.rp[v.ri],q=v.rp[Math.min(v.rp.length-1,v.ri+2)];gx=p[0];gz=p[1];const t=Math.abs(wrap(Math.atan2(-(q[1]-gz),q[0]-gx)-Math.atan2(-(gz-v.z),gx-v.x)));vt=v.ri>=v.rp.length-1?10:Math.max(7,(f.top||25)-t*17);}else{const k=.55*Math.min(1.2,d/22);gx=me.x+me.vx*k;gz=me.z+me.vz*k;vt=me.car?Math.max(9,Math.hypot(me.vx,me.vz)+(d>14?8:4)):d<12?0:12;}if(v.pied>W.t)vt=blind(v);steer(v,gx,gz,Math.min(vt,f.top||26),dt,{ram:true,top:f.top||27});if(v.pied>W.t)v.st=cl(v.st+Math.sin(W.t*3.1+v.id)*.55,-1,1);f.far=d;}
/** cherries on the windscreen: the driver slows down and guesses where the road is */
export const blind=v=>v.pied>W.t+1.2?4:9;
function flight(v,dt){const f=v.foe,P=f.pts,q=f.plan,n=P.length,u=Math.abs(v.u||0);let bd=1e9,b=f.i;for(let j=f.i;j<n&&j<f.i+16;j++){const d=Math.hypot(P[j][0]-v.x,P[j][1]-v.z);if(d<bd-.01){bd=d;b=j;}}f.i=b;
  let k=b;const L=4.5+u*.5;while(k<n-1&&q.d[k]-q.d[b]<L)k++;let vt=Math.min(q.v[b],q.v[Math.min(n-1,b+1)])*Math.min(1,.25+.75*W.grip);const left=q.d[n-1]-q.d[b],d=Math.hypot(me.x-v.x,me.z-v.z);
  if(f.rubber){const lead=(me.x-v.x)*Math.cos(v.a)-(me.z-v.z)*Math.sin(v.a)<d*.35;if(lead&&d>f.rubber*2.1)vt*=d>f.rubber*2.7?.2:.38;else if(lead&&d>f.rubber)vt*=.62;else if(d<16)vt*=1.1;}if(v.pied>W.t)vt*=.5;if(b>=n-2&&Math.hypot(P[n-1][0]-v.x,P[n-1][1]-v.z)<9){vt=0;f.done=true;}const wait=f.hold&&f.hold();if(wait)vt=0;
  steer(v,P[k][0],P[k][1],vt,dt,{top:f.top+4});f.d=d;f.left=left;
  // hopelessly stuck and nobody looking: put it back on its line
  if(!wait&&!f.done&&u<1.2)f.st=(f.st||0)+dt;else if(u>3)f.st=0;if(f.st>5&&d>35&&!inView(v.x,v.z,6)&&k<n-1){f.st=0;v.x=P[k][0];v.z=P[k][1];v.a=Math.atan2(-(P[k+1][1]-P[k][1]),P[k+1][0]-P[k][0]);v.y=FA(v.x,v.z,v.y+2,.8).h;v.vx=v.vz=v.w=0;v.revT=0;f.i=k;}}
export function foesUpdate(dt){for(const v of list){if(v.gone||v.pl){list.delete(v);continue;}if(v.dead||v.sink){v.thr=0;v.hb=1;v.ctl=null;list.delete(v);continue;}if(v.ctl==='hit')v.ctl='foe';v.foe.k==='chase'?pursue(v,dt):flight(v,dt);if(v.touch>W.t-.1)v.lastTouch=W.t;}}
/** a heavy on foot: think function for people */
export function heavy(p,dt){if(p.ai==='down'){p.v=0;p.x+=p.vx*dt;p.z+=p.vz*dt;p.vy-=11*dt;p.y+=p.vy*dt;const g=p.gy0??p.y;const f=FA(p.x,p.z,p.y+.3,.6).h;if(p.y<=f){p.y=f;p.vy=0;const d=Math.exp(-dt*4.5);p.vx*=d;p.vz*=d;}p.dt-=dt;if(p.dt<=0){if(p.hp<=0||p.beat){p.out=true;p.mode='idle';p.ai='walk';p.think=null;p.keep=false;p.vt=4.4;p.flee=1;p.fx=me.x;p.fz=me.z;p.ai='flee';p.ft=20;}else{p.mode='idle';p.ai='stand';}}return;}
  const dx=me.x-p.x,dz=me.z-p.z,d=Math.hypot(dx,dz)||1;if(p.dizzy>W.t){p.v=0;p.idle='dance';return;}p.idle='idle';const see=p.see??16;if(!p.mad){p.v=0;if(d<see&&(p.calm?false:true)&&Math.abs(me.y-p.y)<4&&ray(p.x,p.y+1.5,p.z,me.x,me.y+1.3,me.z)>=1){p.mad=true;say(p,'goon');emit('alarm',p);}else{if(p.home)p.a=mixA(p.a,p.home[2]+Math.sin(W.t*.5+p.id)*.7,Math.min(1,dt*2));return;}}
  const vt=me.car?(d<2.6?0:4.6):d>1.1?4.7:0;p.v+=(vt-p.v)*Math.min(1,dt*6);p.a=mixA(p.a,d>1.3?around(p,Math.atan2(-dz,dx),dt):Math.atan2(-dz,dx),Math.min(1,dt*9));p.x+=Math.cos(p.a)*p.v*dt;p.z-=Math.sin(p.a)*p.v*dt;p.cd=(p.cd||.4)-dt;if(d<1.45&&!me.car&&p.cd<0&&!me.ko){p.cd=.95+Math.random()*.6;act(p,Math.random()<.5?'punch':'punchL',.5);setTimeout(()=>{if(!p.gone&&p.ai!=='down'&&Math.hypot(me.x-p.x,me.z-p.z)<1.6)emit('punched',p,p.dmg||7);},170);}}
import {floorAt as FA} from './ground.js';
