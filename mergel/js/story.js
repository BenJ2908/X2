// The story of Lou, Fien's bakery and a man who buys streets. Every chapter is one async function.
import {D,terrain} from './data.js';
import {W,on,emit,cl,wrap,inView} from './bus.js';
import {me,cam,place,seat,leave,hurtMe,shots} from './player.js';
import {S,run,mission,pay,save} from './game.js';
import {POI} from './places.js';
import {hud,toast,fade,card,meter,sub,showKeys,setTask} from './hud.js';
import {cars,mk,kill,VT} from './veh.js';
import {peds,mkPed,killPed,act,say,down,toWalk,flee,near as nearPed} from './people.js';
import {law,setWanted} from './police.js';
import {rail,railAt,river} from './traffic.js';
import {nearest,route,R} from './roads.js';
import {floorAt,waterAt} from './ground.js';
import {ray} from './phys.js';
import {confetti,smoke} from './fx.js';
import {inp,pressed} from './input.js';
import {boxes} from './mark.js';
import {chase,run as runCar,calm,heavy} from './foes.js';
import {LOU,FIEN,NOL,BIBI,QUINT,DAS,BAR,GOON,TOM,LK,door,road,how,toss,finder,race,STAR,OCH,TEAL} from './cast.js';
import {mark,unmark} from './mark.js';
import {free} from './finds.js';
import {deliver,wear} from './jobs.js';
import {D2,spd,rel,pair,sees,facing} from './cast.js';
import {m2,m3,m4,m5,m6,m7} from './acts.js';
import {m8,m9,m10,m11,m12} from './acts2.js';
// ---------------- 1. Late arrival
const m1={id:'m1',title:'Late arrival',who:'Tant Fien',about:'Bring Fien’s pie cart, the vlaaikar, from the station to the bakery.',pay:50,end:'Home, sort of',
 at:()=>POI.station,start:()=>[636,-904,2.6],
 async run(m){const F=POI.fien,cart0=free(630,-921,{r:1.3})||{x:630,z:-921};
  await m.move(643.2,-910.5,2.41);const v=m.veh('vlaaikar',cart0.x,cart0.z,1.9,{col:[.93,.90,.80],hb:1,tough:.4});
  const t=rail.trains[0],end=rail.stop+t.n*12.6,a=railAt(end+9,{}),b=railAt(end-30,{}),dx=a.x-b.x,dz=a.z-b.z,l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,s=(nx*(628-a.x)+nz*(-893-a.z))>0?-1:1;Object.assign(t,{s:end-74,d:1,u:11.5,h:0,done:false});
  m.cut();me.idle=me.mode2='phone';W.hour=S.done.m1?W.hour:13.9;m.shot({from:[a.x+nx*s*4.4,a.y+3.1,a.z+nz*s*4.4],to:[a.x+nx*s*3.7,a.y+2.5,a.z+nz*s*3.7],at:[b.x-dx*.6-nx*s*7,b.y+7.5,b.z-dz*.6-nz*s*7],at2:[b.x-nx*s*2,b.y+4.6,b.z-nz*s*2],t:8,fov:52});fade(false,900);await m.say(null,'Maastricht, a little before two.',3.4);await m.say(null,'The 13:28 has arrived.',2.8);
  me.auto=[636,-904,.42];m.shot({from:[611.5,8.8,-895.2],to:[615,6.4,-896.6],at:[646,13.2,-909],at2:[644,9.8,-909],t:6,fov:60});
  await m.say(FIEN,'Lou! Are you on that train?');m.shot({from:()=>[me.x-3.7,me.y+1.35,me.z+1.75],at:()=>[me.x,me.y+1.75,me.z],t:9,fov:50});await m.say(LOU,'I was. I’m outside. How did you know?');await m.say(FIEN,'It was late. Of course you were on it.');me.auto=null;me.vx=me.vz=0;m.face(me,{d:1.9,side:.6});await m.say(FIEN,'Listen. My cart is by the station. The key is where the key always is.');await m.say(LOU,'In the ignition.');await m.say(FIEN,'Nobody steals a cart that smells of cherries. Bring it home, will you? There are two men in front of my shop, and they are not here for tart.');
  me.idle=me.mode2=null;m.endcut(Math.atan2(-(v.z-me.z),v.x-me.x));showKeys(16);
  m.obj('Walk to Fien’s pie cart, the vlaaikar');m.follow(v,2.9,STAR,false);await m.until(()=>me.car===v||D2(v.x,v.z)<3.4);
  await m.board(v,`Get in: ${how('enter')}`);m.guard(()=>v.dead,'The cart did not survive that. Fien would like a word.');showKeys(16);
  m.chat([FIEN,'Take the old bridge, the Sint Servaas. The new one is for lorries.'],[LOU,'Can I drive over it?'],[FIEN,'In that cart you can drive through a church.']);let said=0;
  const off=m.guard(()=>me.car!==v&&D2(v.x,v.z)>90,'You left the cart behind.');m.obj('Drive to Bakkerij Fien, over the Sint Servaasbrug');m.target(F.x,F.z,{r:4});
  const g=[0,1].map(i=>{const q=rel({x:F.x,z:F.z,a:F.a},2.0+i*.4,i?1.5:-1.3);const f=free(q.x,q.z)||q;return m.ped(LK.goon(i),f.x,f.z,F.a+Math.PI,{think:heavy,calm:true,home:[f.x,f.z,F.a+Math.PI],immune:true,dmg:4});});const dq=rel({x:F.x,z:F.z,a:F.a},-.7);const fien=m.ped(LK.fien,dq.x,dq.z,F.a,{immune:true,fixed:true,idle:'clasp'});
  await m.until(()=>{if(!said&&me.x<170&&me.x>-90&&Math.abs(me.z+877)<18){said=1;m.chat([LOU,'Hello, Maas.']);}return D2(F.x,F.z)<17&&spd()<9;});off();if(me.car)me.car.hb=1;
  m.cut();m.clear();const ga={x:(g[0].x+g[1].x)/2,y:g[0].y,z:(g[0].z+g[1].z)/2};pair(m,ga,fien,{side:-1,d:4.6,t:12,wide:1.1});await m.say(GOON,'Nice little shop. Terrible if it got quiet.');await m.say(FIEN,'It gets quiet every Monday. Then we clean the oven.');await m.say(GOON,'Mr Boreas has made a good offer.');m.face(fien,{d:1.9});await m.say(FIEN,'Mr Boreas can have a receipt. LOU! Cherry! Back of the cart!');
  if(me.car)leave(true);if(D2(ga.x,ga.z)<4.5||D2(ga.x,ga.z)>12||!sees(me.x,me.y,me.z,g)){const f=facing(g,me.x,me.z);if(f)place(f.x,f.z,F.a+Math.PI,f.y+.5);}
  me.vlaai=10;me.item='vlaai';m.endcut(Math.atan2(-(ga.z-me.z),ga.x-me.x));m.obj(`Throw vlaai at the two heavies: ${how('throw')}`);showKeys(14);let lines=0;
  for(const q of g){q.immune=false;q.calm=false;q.see=40;q.tough=3;q.pies=0;m.extra({x:q.x,y:q.y,z:q.z,r:0,arrow:2.6,c:STAR}).p=q;q.onPie=h=>{h.pies++;h.mad=true;h.dizzy=W.t+1.7;act(h,'hit',.5);if(h.pies>=2){h.beat=true;h.dizzy=0;down(h,Math.cos(me.a)*3,2.4,-Math.sin(me.a)*3,30,me);}else m.chat([GOON,lines++?'It is in my ear!':'Is that… cherry?']);};}
  let give=0;await m.until(()=>{if(me.hp<25)me.hp=25;for(const k of m.marks)if(k.p){k.x=k.p.x;k.y=k.p.y;k.z=k.p.z;k.off=k.p.beat||k.p.out||k.p.gone;}if(me.vlaai<1&&W.t>give){give=W.t+2;me.vlaai=5;m.chat([FIEN,'Here! There is plenty!']);act(fien,'throw',.5);}return g.every(q=>q.gone||q.out||q.beat||q.ai==='flee'||q.hp<=0);});
  m.chat([GOON,'You will hear from us!'],[FIEN,'Take a napkin!']);await m.wait(3.6);m.obj('Talk to Fien');m.follow(fien,2.5);await m.until(()=>!me.car&&D2(fien.x,fien.z)<3);
  m.cut();m.clear();fien.idle=null;fien.a=Math.atan2(-(me.z-fien.z),me.x-fien.x);me.a=Math.atan2(-(fien.z-me.z),fien.x-me.x);m.face(fien);await m.say(FIEN,'Look at you. Thin, pale, and still a better arm than your mother.');m.face(me);await m.say(LOU,'Who were they?');m.face(fien,{side:-.75});await m.say(FIEN,'Boreas Vastgoed. Valentijn Boreas buys streets the way other people buy socks. He wants this corner. I have said no in three languages.');m.face(me,{side:-.7});await m.say(LOU,'I can stay a few days.');m.face(fien);await m.say(FIEN,'The attic is yours. The bed squeaks, the bells are free, and tomorrow you deliver.');m.endcut();v.keep=false;},
 after(){toast('The attic above the bakery is yours: rest, change clothes, take vlaai.',7);setTimeout(()=>toast('Stars on the map are people with work for you. The rest of the town is open too.',7),7600);}};
export const STORY=[m1,m2,m3,m4,m5,m6,m7,m8,m9,m10,m11,m12];
const NEXT={m1:[],m2:['m1'],m3:['m2'],m4:['m3'],m5:['m4'],m6:['m5'],m7:['m5'],m8:['m6','m7'],m9:['m8'],m10:['m8'],m11:['m9','m10'],m12:['m11']};
export const nextStory=()=>STORY.filter(s=>!S.done[s.id]&&(NEXT[s.id]||[]).every(k=>S.done[k]));
export const contactOf=id=>STORY.find(s=>s.id===id);
// ---------------- people waiting with a job
const wait_=new Map();
function contacts_(){if(mission()){for(const[k,c]of wait_){killPed(c.p);unmark(c.m);wait_.delete(k);}return;}const av=nextStory(),seen=new Set();for(const s of av){const a=s.at();const key=Math.round(a.x/4)+':'+Math.round(a.z/4);if(seen.has(key)||!s.look)continue;seen.add(key);const d=D2(a.x,a.z);let c=wait_.get(s.id);if(!c&&d<120){const p=mkPed(a.x,floorAt(a.x,a.z,(a.y??terrain(a.x,a.z))+1,.6).h,a.z,a.a||0,{look:s.look,keep:true,immune:true,fixed:true,ai:'stand',think:(p,dt)=>{const near=D2(p.x,p.z)<9;if(near){p.a+=wrap(Math.atan2(-(me.z-p.z),me.x-p.x)-p.a)*Math.min(1,dt*5);p.idle=D2(p.x,p.z)<5?'idle':'wave';}else p.idle=s.idle||'idle';}});c={p,s,m:mark({x:p.x,y:p.y,z:p.z,r:1.1,c:STAR,arrow:2.55,h:2})};wait_.set(s.id,c);}else if(c&&d>150){killPed(c.p);unmark(c.m);wait_.delete(s.id);}}
  for(const[k,c]of wait_)if(!av.includes(c.s)){killPed(c.p);unmark(c.m);wait_.delete(k);}}
let ct=0;
export function initStory(){on('hello',()=>{ct=0;});}
export function storyUpdate(dt){ct-=dt;if(ct<=0||mission()&&wait_.size){ct=.5;contacts_();}}
export function storyPrompt(){if(mission()||me.car||law.lv)return null;for(const[,c]of wait_)if(D2(c.p.x,c.p.z)<2.7)return{k:'use',t:`Talk to ${c.s.who.replace('Wachtmeester ','').replace('Professor ','')}`,i:'talk',solo:true,f:()=>run(c.s)};return null;}
export const debug={wait_};
