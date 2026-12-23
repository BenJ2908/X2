// The people in the story, and tools their missions share: races, the viewfinder, finding doors and road spots.
import {D,terrain} from './data.js';
import {W,on,emit,cl,wrap} from './bus.js';
import {F,bit} from './human.js';
import {me,cam,shots} from './player.js';
import {inp,pressed,buzz} from './input.js';
import {nearest,R,okDir,route,lane} from './roads.js';
import {frontOf,POI} from './places.js';
import {free} from './finds.js';
import {floorAt} from './ground.js';
import {sight} from './game.js';
import {ray} from './phys.js';
import {STAR,OCH,TEAL} from './mark.js';
import {hud,sub,project,$,toast} from './hud.js';
import {run as runCar} from './foes.js';
import {VT} from './veh.js';
import {act,say} from './people.js';
import {course} from './traffic.js';
import {G} from './gfx.js';
// name, subtitle colour, voice {pitch, size of the mouth, speed}
export const LOU=['Lou','#FBF4DF',{p:205,f:1,s:1}],FIEN=['Tant Fien','#F2C36B',{p:262,f:1.12,s:1.12}],NOL=['Nöl','#8FD6D0',{p:92,f:.82,s:.86}],BIBI=['Bibi','#FF9E92',{p:235,f:1.06,s:1.3}],QUINT=['Professor Quint','#BFE08F',{p:150,f:.95,s:1.05}],DAS=['Wachtmeester Dassen','#9CC8FF',{p:112,f:.86,s:.95}],BAR=['Valentijn Boreas','#DDB2F0',{p:124,f:.9,s:.8}],GOON=['Heavy','#C9CFC4',{p:84,f:.78,s:.9}],TOM=['Customer','#EBDBB0',{p:180,f:1,s:1.1}];
const lk=o=>({h:1,w:1,f:bit(F.HAIR),skin:[.88,.70,.57],hair:[.25,.17,.11],top:[.4,.4,.4],bot:[.2,.2,.24],shoe:[.12,.11,.10],acc:[.3,.3,.3],shirt:[.92,.90,.85],...o});
export const LK={
 fien:lk({h:.92,w:1.12,f:bit(F.BUN,F.APRON,F.SKIRT),hair:[.78,.77,.74],top:[.46,.20,.30],bot:[.24,.22,.30],acc:[.94,.91,.84],old:true}),
 nol:lk({h:1.03,w:1.12,f:bit(F.BEANIE,F.BEARD,F.COAT),hair:[.62,.60,.56],top:[.13,.20,.30],bot:[.20,.20,.20],acc:[.72,.20,.14],skin:[.80,.58,.45]}),
 bibi:lk({h:.99,w:.95,f:bit(F.HAIR,F.CAP,F.BAG,F.SHORTS),hair:[.10,.07,.06],skin:[.50,.34,.24],top:[.92,.70,.16],bot:[.12,.13,.15],acc:[.13,.42,.42],shoe:[.90,.90,.88]}),
 quint:lk({h:1.02,w:.95,f:bit(F.WILD,F.COAT,F.SCARF),hair:[.80,.79,.76],top:[.62,.54,.38],bot:[.30,.26,.22],acc:[.32,.46,.30]}),
 das:lk({h:1.02,w:1.14,f:bit(F.HAIR,F.CAP,F.BEARD),hair:[.42,.25,.14],top:[.09,.14,.30],bot:[.08,.10,.18],acc:[.07,.11,.24],shirt:[.95,.86,.20]}),
 bar:lk({h:1.05,w:1.0,f:bit(F.HAIR,F.COAT,F.TOPHAT,F.SCARF),hair:[.12,.10,.10],top:[.13,.11,.15],bot:[.12,.12,.14],acc:[.42,.16,.46],shirt:[.95,.93,.90]}),
 goon:(i=0)=>lk({h:1.05+.02*(i%3),w:1.2,f:i%2?bit(F.BEANIE,F.BEARD,F.COAT):bit(F.HAIR,F.COAT),hair:[.14,.10,.08],skin:i%3===1?[.55,.38,.27]:[.86,.67,.54],top:[.10,.10,.12],bot:[.12,.12,.14],acc:[.42,.16,.46]}),
 cop:()=>lk({w:1.05,f:bit(F.HAIR,F.CAP),top:[.09,.14,.30],bot:[.08,.10,.18],acc:[.07,.11,.24],shirt:[.95,.86,.20]})};
/** street door nearest to a point */
export function door(x,z,r=60){let b=null,bd=r;for(let i=0;i<D.b_he.length;i++){if(D.b_lm[i]||D.b_base[i]||D.b_os[i]===6)continue;const v=D.b_vo[D.b_ro[i]],qx=D.x0+D.b_x[v]*.02-x,qz=-(D.y0+D.b_y[v]*.02)-z;if(qx*qx+qz*qz>(bd+16)**2)continue;const f=frontOf(i,1.4);if(!f||f.L<3.4)continue;const d=Math.hypot(f.x-x,f.z-z);if(d<bd){bd=d;b=f;}}return b||{x,z,a:0};}
/** a place on the road, heading along it. side: metres to the right */
export function road(x,z,f=e=>R.drive(e)&&D.e_c[e]<9,side=0,r=120){const n=nearest(x,z,f,r);if(!n)return{x,z,a:0,e:-1};let w=n.e+1;if(!okDir(w))w=-w;const s=w>0?1:-1,dx=n.dx*s,dz=n.dz*s;return{x:n.x-dz*side,z:n.z+dx*side,a:Math.atan2(-dz,dx),e:n.e,w,s:w>0?n.s:D.e_len[n.e]-n.s};}
/** how to do something, for the controls in use */
export const how=k=>{const t=inp.kind,T={throw:['the pie button','Q','LB'],hit:['the fist button','a mouse click','X'],enter:['the button at the bottom','F','B'],use:['the button at the bottom','E','Y'],hb:['the P button','Space','A'],run:['push the stick to the rim','Shift','A'],jump:['the arrow button','Space','A'],item:['the small round button','G','RB']}[k];return T[t==='touch'?0:t==='pad'?2:1];};
/** toss a box to somebody */
export function toss(p,f){const x=me.x,z=me.z,y=me.y+(me.car?1.7:1.5),dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz),t=.35+d*.045,g=9.5;shots.push({x,y,z,vx:dx/t,vy:(p.y+1.2-y)/t+g*t/2,vz:dz/t,t:0,a:0,nohit:true,onEnd:f,ttl:t});setTimeout(()=>{act(p,'pick',.5);setTimeout(()=>{act(p,'throw',.1);p.idle='cheer';setTimeout(()=>p.idle=null,2600);},420);},t*1000);}
/** look through a camera or a telescope. targets [{x,y,z,n,r}] ; resolves when all are found */
export async function finder(m,o){const el=document.createElement('div');el.id='shot';el.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M4 18V4h14M82 4h14v14M96 82v14H82M18 96H4V82"/><circle cx="50" cy="50" r="7"/><path d="M50 46v8M46 50h8"/></svg><b aria-live="polite"></b><span class="n"></span><i></i><button class="zi" aria-label="Zoom in"><svg viewBox="0 0 32 32"><path d="M16 7v18M7 16h18"/></svg></button><button class="zo" aria-label="Zoom out"><svg viewBox="0 0 32 32"><path d="M7 16h18"/></svg></button><p>Look around with the mouse, zoom with the wheel or <kbd>E</kbd> <kbd>Q</kbd></p>';document.body.appendChild(el);document.body.classList.add('finder');
  const cap=el.querySelector('b'),num=el.querySelector('.n'),tip=el.querySelector('i'),all=o.targets.length;let yaw=o.yaw||0,pit=o.pitch??-.1,zm=1,done=0,held=0,zd=0;const todo=cam.seek=o.targets.slice(),top=o.max||6;me.freeze=true;me.hide=true;hud.task=null;$('hud').classList.add('cut');
  for(const[c,d]of[['.zi',1],['.zo',-1]]){const b=el.querySelector(c),stop=()=>{zd=0;};b.addEventListener('pointerdown',e=>{e.preventDefault();zd=d;zm=cl(zm*(d>0?1.18:.85),1,top);try{b.setPointerCapture(e.pointerId);}catch{}});b.addEventListener('pointerup',stop);b.addEventListener('pointercancel',stop);b.addEventListener('lostpointercapture',stop);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();zm=cl(zm*(d>0?1.3:.77),1,top);}});}
  cam.script=dt=>{yaw-=inp.lx/zm*.9;pit=cl(pit-inp.ly/zm*.9,-1.2,.8);yaw-=inp.x*.016/zm;pit=cl(pit+inp.y*.012/zm,-1.2,.8);if(inp.zoom)zm*=inp.zoom<0?1.25:.8;if(pressed('use')||pressed('item'))zm*=1.35;if(pressed('throw'))zm*=.74;if(inp.pinch)zm*=Math.exp(inp.pinch);if(zd)zm*=Math.exp(zd*(dt||.016)*1.6);zm=cl(zm,1,top);const p=o.from(yaw);return{x:p[0],y:p[1],z:p[2],tx:p[0]+Math.cos(yaw)*Math.cos(pit)*10,ty:p[1]+Math.sin(pit)*10,tz:p[2]-Math.sin(yaw)*Math.cos(pit)*10,fov:(o.fov||42)/zm};};
  try{await m.until(dt=>{let hit=null;const p=o.from(yaw);for(const t of todo){const q=project(t.x,t.y,t.z);const d=Math.hypot(q.x-innerWidth/2,q.y-innerHeight/2)/Math.min(innerWidth,innerHeight);if(q.z<1&&d<(t.r||.085)&&(!o.los||ray(p[0],p[1],p[2],t.x,t.y,t.z)>.985)){hit=t;break;}}
      const small=hit&&hit.min&&zm<hit.min;cap.textContent=hit?small?'Zoom in further':o.verb||'Hold still':'';const left=done?todo.map(t=>t.say).filter(Boolean).join(', '):'';tip.textContent=left?'Still to find: '+left:o.hint||'';el.classList.toggle('hit',!!hit&&!small);num.textContent=all>1?`${done} of ${all}`:'';held=hit&&!small?held+dt:0;if(held>(o.hold||.8)){held=0;todo.splice(todo.indexOf(hit),1);emit('snap');buzz(25);done++;el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),160);o.found&&o.found(hit,done);}return!todo.length;});}
  finally{el.remove();document.body.classList.remove('finder');cam.script=cam.seek=null;cam.snap=true;me.freeze=false;me.hide=false;$('hud').classList.remove('cut');}}
/** a race: pts = check points [[x,z]..], rivals = [[type,colour,look,top]..] */
export async function race(m,o){const boat=o.car&&o.car.s.boat,okR=o.small?e=>D.e_c[e]>2&&D.e_c[e]<12:e=>R.drive(e)&&R.main(D.e_a[e]);const pts=boat||o.path?o.pts.map(p=>p.slice()):o.pts.map(([x,z])=>{const q=nearest(x,z,okR,60);return q?[q.x,q.z]:[x,z];}),n=pts.length;let px=me.x,pz=me.z;const rt=o.path||[],ends=o.ends||[];if(!o.path)for(let i=0;i<n;i++){const r=boat?null:route(px,pz,pts[i][0],pts[i][1],o.small?'wheels':'drive');if(boat){rt.push(...course(px,pz,pts[i][1]));pts[i][0]=rt[rt.length-1][0];}else if(r)rt.push(...lane(r));else{const k=Math.max(1,Math.ceil(Math.hypot(pts[i][0]-px,pts[i][1]-pz)/7));for(let j=1;j<=k;j++){const z=pz+(pts[i][1]-pz)*j/k,x=px+(pts[i][0]-px)*j/k;rt.push([x,z]);}}ends.push(rt.length-1);px=pts[i][0];pz=pts[i][1];}
  let i=0,go=false;const cars=o.rivals.map(r=>r);for(const v of cars){runCar(v,rt,{top:v.top||18,rubber:(o.small?48:70)*(3*W.ease-2),hold:()=>!go});v.ck=0;}
  const cum=[0];for(let j=1;j<rt.length;j++)cum.push(cum[j-1]+Math.hypot(rt[j][0]-rt[j-1][0],rt[j][1]-rt[j-1][1]));
  me.freeze=true;for(const c of['3','2','1']){sub(null,c);emit('beep',0);await m.wait(.8);}sub(null,'Go!');emit('beep',1);go=true;me.freeze=false;const t0=W.t;m.wait(.9).then(()=>sub(null,'')).catch(()=>{});
  // metres along the course, so that a bend does not change the order
  const prog=(x,z,ck)=>{if(ck>=n)return 1e9;let best=1e9,at=0;for(let j=(ck?ends[ck-1]:0)+1;j<=ends[ck];j++){const a=rt[j-1],b=rt[j],dx=b[0]-a[0],dz=b[1]-a[1],t=cl(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);if(d<best){best=d;at=cum[j-1]+(cum[j]-cum[j-1])*t;}}return at-best*.5;};let pos=1;const off=m.guard(()=>me.car!==o.car&&W.t-(me.outT||W.t)>12&&(me.outT||0)>0,'You left your ride behind.'),off2=m.guard(()=>o.car&&o.car.dead,'Your ride has had it.');if(o.car){o.car.hp=100;o.car.tough=Math.min(o.car.tough||1,.35);o.car.min=12;m.off.push(()=>{o.car.min=0;});}
  while(i<n){m.target(pts[i][0],pts[i][1],{r:5.5,c:i===n-1?STAR:OCH,h:4,noRoute:false,arrow:i===n-1?6:undefined});await m.until(()=>{me.outT=me.car?0:me.outT||W.t;pos=1;for(const v of cars){if(v.gone)continue;while(v.ck<n&&(Math.hypot(v.x-pts[v.ck][0],v.z-pts[v.ck][1])<(v.ck<n-1?13:9.5)||v.foe&&v.foe.i>=ends[v.ck]))v.ck++;if(v.ck>=n&&!v.fin)v.fin=W.t;if(prog(v.x,v.z,v.ck)>prog(me.x,me.z,i))pos++;}m.obj(`${o.txt||'Race'}: ${pos} of ${cars.length+1}, check point ${i+1} of ${n}`);const l=W.t-t0;m.showTime&&m.showTime(l);return Math.hypot(me.x-pts[i][0],me.z-pts[i][1])<(i<n-1?8.5:9.5);});i++;emit('tick');}
  off();off2();m.clear();if(o.car)o.car.min=0;const t=W.t-t0;return{pos,t};}
// ---------------- small things every chapter needs
export const D2=(x,z)=>Math.hypot(me.x-x,me.z-z),spd=()=>me.car?Math.hypot(me.car.vx,me.car.vz):me.v;
/** a point relative to somebody or something: ahead, to the right */
export const rel=(p,f,r=0)=>({x:p.x+Math.cos(p.a)*f+Math.sin(p.a)*r,z:p.z-Math.sin(p.a)*f+Math.cos(p.a)*r});
/** two in one picture */
export const pair=(m,a,b,o={})=>{const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,asp=G.cam.aspect,por=asp<1,fov=por?Math.max(54,(o.fov||44)*1.2):o.fov||44,y=Math.max(a.y,b.y),h=y+(o.h??1.2),s0=o.side||1,W0=2*Math.tan(fov*Math.PI/360)*asp;let best=null;
  // two people have to fit into a narrow picture too, so upright screens look at them from the corner
  const T0=por?[.8,-.8,.45,-.45,1.05,-1.05,1.3,-1.3]:[0,.45,-.45,.9,-.9,1.25,-1.25];out:for(const[near,up]of[[1,0],[.78,.5],[1.1,1.3]])for(const t of T0)for(const s of[s0,-s0]){const c=Math.cos(t),k=Math.sin(t),d=near*Math.max(por?2.6:o.d||3.2,(l*c+1.05+(o.wide||0))/W0+l*Math.abs(k)*.5),ux=(-dz*c-dx*k)/l*s,uz=(dx*c-dz*k)/l*s,X=mx+ux*d,Z=mz+uz*d,Y=Math.max(y+(o.y??1.7)+up,floorAt(X,Z,y+2.4,.3).h+.7),r=Math.min(sight(X,Y,Z,a.x,a.y+1.5,a.z,a,b),sight(X,Y,Z,b.x,b.y+1.5,b.z,a,b),.12+sight(X,Y,Z,mx,y+1.4,mz,a,b));if(!best||r>best[3]+.08)best=[X,Y,Z,r];if(best[3]>=1)break out;}
  let[X,Y,Z,r]=best;if(r<1){const f=Math.max(.3,Math.min(1,ray(mx,h,mz,X,Y,Z)*.94));X=mx+(X-mx)*f;Z=mz+(Z-mz)*f;}m.shot({from:[X,Y,Z],to:[X+dx/l*.35,Y-.1,Z+dz/l*.35],at:[mx,h,mz],t:o.t||9,fov});};
/** everybody in ps can be seen from here */
export const sees=(x,y,z,ps)=>ps.every(p=>ray(x,y+1.5,z,p.x,p.y+1.2,p.z)>=1);
/** the free place nearest to x,z that has a clear view of all of ps, a to b metres away from their middle */
export const facing=(ps,x,z,a=5.5,b=11)=>{const n=ps.length,mx=ps.reduce((s,p)=>s+p.x,0)/n,mz=ps.reduce((s,p)=>s+p.z,0)/n,my=ps[0].y;let best=null;
  for(let r=a;r<=b;r+=1.3)for(let k=0;k<22;k++){const t=k/22*6.283,f=free(mx+Math.cos(t)*r,mz+Math.sin(t)*r,{r:.5,y:my+1.4});if(!f||f.r>1.5||Math.abs(f.y-my)>1.3||Math.hypot(f.x-mx,f.z-mz)<a*.8||!sees(f.x,f.y,f.z,ps))continue;const q=Math.hypot(f.x-x,f.z-z);if(!best||q<best.q)best={x:f.x,z:f.z,y:f.y,q};}
  return best;};
const memo={};
/** a fixed spot on the pavement before a known house */
export const by=(id,ahead=.3,right=1.3)=>()=>memo['b'+id+ahead+right]||(memo['b'+id+ahead+right]=(()=>{const F=POI[id],q=rel(F,ahead,right),f=free(q.x,q.z,{r:.4})||{...q,y:F.y};return{x:f.x,z:f.z,y:f.y,a:F.a};})());
/** a fixed spot anywhere */
export const spot=(k,x,z,a=0,o={})=>()=>memo[k]||(memo[k]=(()=>{const f=free(x,z,{r:.4,...o})||{x,z,y:terrain(x,z)};return{x:f.x,z:f.z,y:f.y,a};})());
/** the edge of the pavement, looking at the road */
export const kerb=(k,x,z,gap=1.3)=>()=>memo[k]||(memo[k]=(()=>{const r=road(x,z,undefined,0,160),w=(r.e>=0?D.e_w[r.e]*.05:2)+gap,q={x:r.x+Math.sin(r.a)*w,z:r.z+Math.cos(r.a)*w},f=free(q.x,q.z,{r:.4})||{...q,y:terrain(q.x,q.z)};return{x:f.x,z:f.z,y:f.y,a:r.a+Math.PI/2,road:r};})());
/** where a second try begins */
export const back=(at,d=3.2)=>()=>{const c=at(),q=rel(c,d),f=free(q.x,q.z,{r:.4})||q;return[f.x,f.z,c.a+Math.PI];};
/** the person who gives the job, as part of the job */
export const host=(m,def,o={})=>{const c=def.at();return m.ped(def.look,c.x,c.z,c.a,{immune:true,fixed:true,idle:def.idle||'idle',y0:c.y+1,...o});};
export {STAR,OCH,TEAL};
