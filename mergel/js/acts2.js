// Chapters 8 to 12: a skull, a truck, a tower, a street party and the end of the Baron's plans.
import {D,terrain} from './data.js';
import {W,emit,cl,wrap} from './bus.js';
import {me,cam,seat,leave,LOOK} from './player.js';
import {S,pay} from './game.js';
import {POI} from './places.js';
import {hud,toast,meter,showKeys,card} from './hud.js';
import {cars,kill} from './veh.js';
import {act,say,down,peds,flee} from './people.js';
import {law,setWanted} from './police.js';
import {quiet} from './traffic.js';
import {R,route,lane} from './roads.js';
import {floorAt,waterAt} from './ground.js';
import {confetti,puff,dust} from './fx.js';
import {chase,run as runCar,calm,heavy} from './foes.js';
import {citizen} from './human.js';
import {WHEEL} from './fair.js';
import {LOU,FIEN,NOL,BIBI,QUINT,DAS,BAR,GOON,LK,road,how,finder,STAR,OCH,TEAL,D2,spd,rel,pair,by,spot,back,host} from './cast.js';
import {free} from './finds.js';
import {wear} from './jobs.js';
import {guards,m6} from './acts.js';
const main=e=>R.drive(e)&&R.main(D.e_a[e]);
const thing=(m,o)=>{const b={a:0,s:1,...o};m.props.push(b);return b;};
const nap=t=>new Promise(r=>setTimeout(r,t));
/** say each line once a share of the way is done */
const story=(m,l)=>{let n=0;return k=>{while(n<l.length&&k>l[n][0]){m.chat(...l[n].slice(1));n++;}};};
/** a road spot some way back along the route the player just drove */
const trail=()=>{const l=[];let n=0;return{step(){if(!l.length||D2(l[l.length-1][0],l[l.length-1][1])>6){l.push([me.x,me.z,me.a]);if(l.length>60)l.shift();}},at:d=>{for(let i=l.length-1;i>=0;i--)if(D2(l[i][0],l[i][1])>d)return l[i];return l[0];}};};

// ---------------- 8. Handle with care
export const m8={id:'m8',title:'Handle with care',who:'Professor Quint',look:LK.quint,idle:'idle',about:'Drive the skull of a sea monster to the university in Randwyck. In one piece.',pay:180,end:'Not a scratch',
 at:by('museum',.4,1.4),start:back(by('museum',.4,1.4)),
 async run(m){const q=host(m,m8),r=road(-656,-487,main,1.0,60),v=m.veh('van',r.x,r.z,r.a,{col:[.88,.86,.78],hb:1,tough:.5});law.off=true;
  await m.talk(q,[[QUINT,'The jaw needs its head back. The head is in this van.'],[LOU,'A whole head?'],[QUINT,'One metre and sixty centimetres of it. It lay on the bottom of the sea for sixty-six million years without a crack. Then I hired a driver.'],[LOU,'What happened?'],[QUINT,'Speed bumps. It has to go to the scanner in Randwyck. Slowly. Think of Fien’s best tart, on your lap.']]);
  let skull=1,hp=v.hp,warned=0;m.guard(()=>v.dead||v.sink,'The van is a wreck. The skull is now a puzzle.');m.guard(()=>skull<=0,'You heard a crack. Quint heard it too, and he is in another building.');await m.board(v,'Get into the van');showKeys(8);
  let ht=-9,hk=0;const hit=k=>{k*=2*W.ease-1;if(W.t>ht+.9){ht=W.t;hk=0;}if(k<=hk)return;skull-=k-hk;hk=k;if(k>.05&&W.t>warned){warned=W.t+7;m.chat([QUINT,['What was that? I felt that!','That was a tooth. Please tell me that was not a tooth.','Mind the kerb! It has no neck!'][Math.random()*3|0]]);}};
  m.on('crash',(a,dv,x,z,k,b)=>{if(a===v||b===v){const o=a===v?b:a;hit(cl(dv*.017,.01,.16)*(o&&o.ctl==='foe'?.55:1));}});m.on('land',(a,im)=>{if(a===v)hit(cl((im-3)*.03,0,.2));});
  let gone=0;m.on('gaveup',()=>{m.chat(gone++?[QUINT,'And the other one? …Wonderful. Now, slowly.']:[LOU,'One of them cannot see a thing any more.']);});
  const T=[1443,345];m.obj('Drive the skull to the university in Randwyck');m.target(...T,{r:5,h:3});
  m.chat([QUINT,'There is a telephone in the van. I will call you every two minutes.'],[LOU,'Please don’t.']);const tell=story(m,[[.30,[QUINT,'I called.'],[LOU,'I noticed.']]]),tr=trail();let foes=0,ft=0;
  await m.until(dt=>{tr.step();meter('Skull',skull,skull<.35);const k=1-D2(...T)/2300;tell(k);
   if(!foes&&(me.x>420||me.x>150&&me.z>-20)){foes=1;ft=W.t+1.2;m.chat([LOU,'Professor? There are two black cars behind me.'],[QUINT,'Do they look like palaeontologists?'],[LOU,'They have no necks.'],[QUINT,`Then drive. There is vlaai on the seat: ${how('throw')}. Aim for the windscreens.`]);me.vlaai=Math.max(me.vlaai,8);me.item='vlaai';}
   if(foes&&foes<3&&W.t>ft){const p=tr.at(foes===1?38:52);if(p){const c=chase(m.veh('suv',p[0],p[1],p[2],{col:[.05,.05,.06],who:LK.goon(foes),tough:.6}),{top:foes===1?21:19.5});c.vx=Math.cos(p[2])*12;c.vz=-Math.sin(p[2])*12;m.extra({x:c.x,y:c.y,z:c.z,r:0,arrow:2.7,c:OCH}).v=c;}foes++;ft=W.t+5;}
   for(const k of m.marks)if(k.v){k.x=k.v.x;k.y=k.v.y;k.z=k.v.z;k.off=k.v.gone||k.v.dead||k.v.given;}
   return me.car===v&&D2(...T)<8&&spd()<3;});
  meter(null);const cs=m.marks.filter(k=>k.v).map(k=>k.v);for(const k of m.marks)k.off=true;for(const c of cs)calm(c);m.clear();v.hb=1;
  await m.fade(async()=>{leave(true);for(const c of cs)kill(c);const s=rel(v,-1.6,3.0),f=free(s.x,s.z,{r:.45})||s;q.x=f.x;q.z=f.z;q.y=floorAt(f.x,f.z,v.y+1.2,.6).h;q.a=v.a-1.2;const l=rel(q,1.9),g=free(l.x,l.z,{r:.4})||l;me.x=g.x;me.z=g.z;me.y=floorAt(g.x,g.z,v.y+1.2,.6).h;cam.snap=true;await nap(250);});
  await m.talk(q,[[QUINT,'You are late. I have been here for ten minutes.'],[LOU,'How?'],[QUINT,'By bus. Wonderful thing. …It is whole! All of it! Do you know where the most famous one is?'],[LOU,'Paris?'],[QUINT,'Since 1795. We have asked for it back. Politely. For two centuries. So this one stays here, and Mr Boreas does not get to sell it.'],[LOU,'Where does he find them?'],[QUINT,'In the hill. And there is fresh marl dust on this jaw. Somebody is digging, and nobody has been allowed to dig there since 2018.']]);},
 after(){toast('Two people are looking for you now: <b>Nöl</b> at the river and <b>Quint</b> at the red tower.',7);}};

// ---------------- 9. Bosscherveld
export const m9={id:'m9',title:'Bosscherveld',who:'Nöl',look:LK.nol,idle:'idle',about:'The Baron’s truck stands in Bosscherveld, loaded and guarded. Nöl knows a better place for it.',pay:220,end:'Special delivery',
 at:()=>m6.at(),start:()=>m6.start(),
 async run(m){const n=host(m,m9);n.a=0;law.off=true;const Y=road(-1007,-1954,main,1.6,80);
  await m.talk(n,[[NOL,'He does not trust the water any more. Everything goes by road now.'],[LOU,'Whose fault is that?'],[NOL,'Yours. Well done. There is a truck in Bosscherveld with nine crates. It leaves tonight. Unless it leaves now.'],[LOU,'And where does it leave to?'],[NOL,'I know a shed on the other bank. No windows, no questions, one very old dog.']]);
  for(const c of cars.slice())if(c.t==='truck'&&c!==me.car&&Math.hypot(c.x-Y.x,c.z-Y.z)<45)kill(c);const v=m.veh('truck',Y.x,Y.z,Y.a,{col:[.17,.16,.20],hb:1,tough:.32}),gs=guards(m,v,[[-6.4,1.6,2.8],[5.6,2.2,.2],[.6,-2.6,1.6]],13);
  m.guard(()=>v.dead||v.sink,'The truck did not make it, and the crates neither.');me.vlaai=Math.max(me.vlaai,8);m.obj('Get to Bosscherveld and take the Baron’s truck');m.target(Y.x,Y.z,{r:5,h:3});let near=0,seen=0;m.on('alarm',p=>{if(gs.includes(p)&&!seen++)m.chat([GOON,'That is our truck!'],[LOU,'That is a matter of opinion.']);});
  await m.until(()=>{if(!near&&D2(v.x,v.z)<70){near=1;m.follow(v,4.2,STAR,false);m.chat([NOL,'Three men. One is asleep, I think. No. He just looks like that.']);}return me.car===v;});
  for(const g of gs)g.mad=true;m.clear();showKeys(6);const T=road(270,-1804,undefined,0,60);m.obj('Bring the truck to Nöl’s shed, over the Noorderbrug');m.target(T.x,T.z,{r:6,h:3});m.chat([NOL,'It drives like a church. Take the corners the way a church would.']);
  let gone=0;m.on('gaveup',()=>{m.chat(gone++?[LOU,'That was the last one.']:[NOL,'Cherry? On a Thursday? You are spoiling them.']);});
  const tr=trail();let k=0,ft=W.t+7;const tell=story(m,[[.55,[NOL,'You are on the bridge! I can see you. You are the one in the wrong lane.']]]);
  await m.until(()=>{tr.step();if(k<2&&W.t>ft){const p=tr.at(k?46:36);if(p&&D2(p[0],p[1])>28){const c=chase(m.veh(k?'suv':'sedan',p[0],p[1],p[2],{col:[.05,.05,.06],who:LK.goon(k+1),tough:.7}),{top:k?22:24});c.vx=Math.cos(p[2])*10;c.vz=-Math.sin(p[2])*10;m.extra({x:c.x,y:c.y,z:c.z,r:0,arrow:2.7,c:OCH}).v=c;if(!k)m.chat([LOU,'I have company.'],[NOL,`Then share your lunch. ${how('throw')[0].toUpperCase()+how('throw').slice(1)} works from a window too.`]);k++;ft=W.t+9;}}
   for(const q of m.marks)if(q.v){q.x=q.v.x;q.y=q.v.y;q.z=q.v.z;q.off=q.v.gone||q.v.dead||q.v.given;}tell(1-D2(T.x,T.z)/1290);meter('Truck',v.hp/100,v.hp<35);return me.car===v&&D2(T.x,T.z)<9&&spd()<3.5;});
  meter(null);const cs=m.marks.filter(q=>q.v).map(q=>q.v);for(const q of m.marks)q.off=true;for(const c of cs)calm(c);m.clear();v.hb=1;
  await m.fade(async()=>{leave(true);for(const c of cs)kill(c);const s=rel(v,-3.2,3.4),f=free(s.x,s.z,{r:.45})||s;n.x=f.x;n.z=f.z;n.y=floorAt(f.x,f.z,v.y+1.2,.6).h;n.a=v.a-1.2;const l=rel(n,1.9),g=free(l.x,l.z,{r:.4})||l;me.x=g.x;me.z=g.z;me.y=floorAt(g.x,g.z,v.y+1.2,.6).h;for(let i=0;i<4;i++){const c=rel(v,-6.0-(i%2)*1.1,-1+(i>>1)*1.1);thing(m,{x:c.x,z:c.z,y:floorAt(c.x,c.z,v.y+1,.6).h,a:i,s:2.1,k:1});}cam.snap=true;await nap(250);});
  await m.talk(n,[[NOL,'Eight crates with bones. And one with paper.'],[LOU,'“Purchase contract, Bakkerij Fien.” It is signed.'],[NOL,'She signed?'],[LOU,'That is not her signature. There is no flour on it.'],[NOL,'Look under it. A drawing of her cellar. With a cross on it.'],[LOU,'“Roman wall, towers four and five.” He does not want the bakery. He wants the fort under the oven.']]);v.keep=false;}};

// ---------------- 10. The red tower
const TW={x:-614.4,z:-754.5,a:14*Math.PI/180,y:6.9+31.45};
/** a place on the gallery of the tower, on the side you look at */
const gallery=yaw=>{const q=yaw-TW.a,c=Math.cos(q),s=Math.sin(q),k=5.35/Math.max(Math.abs(c),Math.abs(s)),lim=(o,p)=>Math.abs(p)>=5.3?cl(o,-3.6,3.6):o;let u=c*k,v=s*k;const U=lim(u,v),V=lim(v,u);u=U;v=V;const C=Math.cos(TW.a),Z=Math.sin(TW.a);return[TW.x+C*u-Z*v,TW.y+1.62,TW.z-(Z*u+C*v)];};
export const m10={id:'m10',title:'The red tower',who:'Professor Quint',look:LK.quint,idle:'idle',about:'From the top of the Sint-Jan you can see everything the Baron would like to hide.',pay:160,end:'A clear view',
 at:()=>spot('m10',-606,-739,1.6)(),start:()=>back(m10.at,2.6)(),
 async run(m){const q=host(m,m10);law.off=true;
  await m.talk(q,[[QUINT,'If you want to understand a hill, stand on something higher.'],[LOU,'Is this higher?'],[QUINT,'No. But it is open, and the hill is not. I borrowed the telescope from the museum.'],[LOU,'How many steps are there?'],[QUINT,'I count them every time. I have never had the same number twice.']],{stay:true});
  let car,barge;const V=road(-489,-850,main,1.2,40);
  await m.fade(async()=>{if(W.hour>17||W.hour<9)W.hour=15.2;W.wet=0;car=m.veh('sedan',V.x,V.z,V.a,{col:[.05,.05,.06],hb:1,locked:true});for(const c of cars.slice())if(c!==car&&!c.keep&&Math.hypot(c.x-car.x,c.z-car.z)<12)kill(c);barge=m.veh('barge',148,-428,1.9,{col:[.16,.24,.30],noHit:true});m.ped(LK.bar,...(b=>[b.x,b.z])(rel(car,.2,-1.7)),car.a+1.4,{immune:true,fixed:true,idle:'phone'});m.cutOn=false;m.endcut();cam.snap=true;await nap(300);});
  m.obj('Find three things from the tower');m.chat([LOU,'I counted the steps. Twice. I lost count twice.'],[QUINT,'Look for a black car, for a barge, and for white dust over the hill.']);const dir=Math.atan2(-(1600+754),-150+614);let t=0;
  const dusty=m.guard(()=>{t-=W.dt;if(t<=0){t=.16;const d=330,x=TW.x+Math.cos(dir)*d,z=TW.z-Math.sin(dir)*d;puff(x+(Math.random()-.5)*5,TW.y+3.6,z+(Math.random()-.5)*5,{s:1.4,vy:1.3,vx:.9,g:.9,r:.95,gr:.93,b:.86,a:.55,l:7,sp:.5});}return false;},'');
  await finder(m,{from:gallery,yaw:.42,pitch:-.12,fov:G_(),max:7,hold:.75,verb:'Hold still',hint:'A black car, a barge, white dust',targets:[{x:car.x,y:car.y+.9,z:car.z,n:'car',say:'a black car',r:.10,min:1.9},{x:barge.x,y:barge.y+3,z:barge.z,n:'barge',say:'a barge',r:.10,min:2.4},{x:TW.x+Math.cos(dir)*330,y:TW.y+8,z:TW.z-Math.sin(dir)*330,n:'dust',say:'white dust',r:.13,min:1.4}],
   found:f=>{m.chat(...{car:[[LOU,'A black Regout on the Vrijthof. He is standing next to it, telephoning. He waves his hands a lot.'],[QUINT,'He is waiting for the notary. He has a folder, hasn’t he?'],[LOU,'He always has a folder.']],barge:[[LOU,'The Nooit Gedacht, by the high bridge. It lies deep. It is full again.'],[QUINT,'And it is pointing south. To Liège, and gone.']],dust:[[LOU,'White smoke above the Zonneberg.'],[QUINT,'That is not smoke. That is my hill.']]}[f.n]);}});
  dusty();await m.wait(5.2);
  await m.fade(async()=>{const c=m10.at();kill(barge);const l=rel({x:c.x,z:c.z,a:c.a},1.9),f=free(l.x,l.z,{r:.4})||l;me.x=f.x;me.z=f.z;me.y=floorAt(f.x,f.z,c.y+1,.6).h;q.a=c.a;cam.snap=true;await nap(200);});
  await m.talk(q,[[LOU,'He signs for the bakery on the Vrijthof. Then he empties the hill. Then he is gone.'],[QUINT,'And he digs under the oldest houses in town, with a permit.'],[LOU,'What stops a black car in this city?'],[QUINT,'In my experience? Only one thing. But it is the wrong month for it.'],[LOU,'Does that matter?'],[QUINT,'…You should talk to Bibi. And buy confetti.']]);}};
import {G} from './gfx.js';
const G_=()=>G.cam.aspect<1?52:42;

// ---------------- 11. Carnival, early
const folk=(n,p,f=1,s=1.1)=>[n,'#EBDBB0',{p,f,s}];
const SHOUT=[[[folk('A passer-by',210,1.05,1.2),'Is it carnival?'],[LOU,'Nearly!']],
 [[folk('A passer-by',140,.9),'Vasteloavend! Already!'],[folk('His neighbour',230,1.1),'I told you to keep the suit!']],
 [[BIBI,'It works! They are actually dancing!']],[[BAR,'What is that noise? Why are they… stop that!']],
 [[folk('A trumpet player',170,1,1.2),'I always carry it. For emergencies.']],[[BIBI,'That is the whole square. Now bring them to the car!']]];
export const m11={id:'m11',title:'Carnival, early',who:'Bibi',look:LK.bibi,idle:'phone',about:'Only one thing stops a car in this town. It is the wrong month for it, but nobody has to know.',pay:200,end:'Nobody owns this square',
 at:()=>spot('m11',-513,-894,-1.2)(),start:()=>back(m11.at,2.4)(),
 async run(m){const b=host(m,m11),V=road(-489,-850,main,1.0,40);law.off=true;const car=m.veh('sedan',V.x,V.z,V.a,{col:[.05,.05,.06],hb:1,locked:true,fix:true});quiet(car.x,car.z,30);
  const bp=rel(car,.3,-1.8),bar=m.ped(LK.bar,bp.x,bp.z,car.a+1.6,{immune:true,fixed:true,idle:'phone',y0:car.y+1});
  await m.talk(b,[[BIBI,'He signs at four. Then he drives to Fien with the paper and a man with a drill.'],[LOU,'What would stop him?'],[BIBI,'Red lights? No. The police? They wave. Bicycles? He counts them as points.'],[LOU,'And a carnival?'],[BIBI,'It is not carnival.'],[LOU,'It is always nearly carnival.'],[BIBI,'…I have a bag of poppers in my locker. I have a whole locker of poppers.']]);
  me.pop=8;me.item='pop';emit('item');showKeys(12);
  // little groups of people who do not know yet that they feel like dancing
  const spots_=[[-546,-880],[-520,-874],[-546,-846],[-517,-846],[-549,-812],[-516,-806]],gr=spots_.map(([x,z],g)=>{const c=free(x,z,{r:1})||{x,z},l=[];for(let i=0;i<5;i++){const a=i/5*6.283+g,q=free(c.x+Math.cos(a)*1.25,c.z-Math.sin(a)*1.25,{r:.3})||c;const p=m.ped(citizen(Math.random,W.winter),q.x,q.z,a+Math.PI,{idle:i%2?'talk':'idle',fixed:true,y0:car.y+2});p.onPop=o=>{o.on_=true;o.idle=Math.random()<.6?'dance':'cheer';};l.push(p);}return{x:c.x,z:c.z,l,k:m.extra({x:c.x,y:l[0].y,z:c.z,r:3.2,arrow:3,c:OCH})};});
  let n=0;const all=()=>gr.filter(g=>g.done).length;m.timer(170,'He leaves in ');m.obj(`Get the square dancing: ${how('throw')} for a popper`);
  await m.until(()=>{for(const g of gr)if(!g.done&&g.l.some(p=>p.on_)){g.done=true;g.k.off=true;n++;for(const p of g.l){p.on_=true;p.idle=Math.random()<.65?'dance':'cheer';}m.obj(`Get the square dancing: ${n} of ${gr.length} groups`);m.chat(...SHOUT[n-1]);}if(me.pop<1&&n<gr.length){me.pop=4;m.chat([BIBI,'Catch! There is more!']);}return all()>=gr.length;});
  m.noTime();emit('party',car.x,car.z,30);const crowd=gr.flatMap(g=>g.l);crowd.forEach((p,i)=>{const a=i/crowd.length*6.283,r=3.6+(i%3)*1.15,x=car.x+Math.cos(a)*r*1.15,z=car.z-Math.sin(a)*r;p.fixed=false;p.idle=null;p.ai='goto';p.vt=3.6+Math.random()*1.4;p.gx=x;p.gz=z;p.gr=.7;p.then='stand';p.onThere=o=>{o.fixed=true;o.idle=i%4?'dance':'cheer';o.face=null;};});
  m.obj('Join the party around the black car');m.follow(car,2.4,STAR,false);await m.until(()=>!me.car&&D2(car.x,car.z)<11&&crowd.filter(p=>p.ai==='stand').length>8);
  // the scene around the car
  let fien;await m.fade(async()=>{m.clear();crowd.forEach((p,i)=>{const a=i/crowd.length*6.283,r=3.4+(i%3)*1.2;let x=car.x+Math.cos(a)*r*1.15,z=car.z-Math.sin(a)*r;if(Math.hypot(x-bar.x,z-bar.z)<1.9){x+=(x-bar.x)*.9;z+=(z-bar.z)*.9;}const f=floorAt(x,z,car.y+1.2,.6);p.x=x;p.z=z;p.y=f.h;p.ai='stand';p.fixed=true;p.idle=i%4?'dance':'cheer';p.a=Math.atan2(-(car.z-z),car.x-x);});bar.idle='hips';const u=rel({x:bar.x,z:bar.z,a:car.a+Math.PI/2},1.9),w=rel({x:bar.x,z:bar.z,a:car.a+Math.PI/2},1.7,1.2);for(const p of crowd)if(Math.hypot(p.x-u.x,p.z-u.z)<1||Math.hypot(p.x-w.x,p.z-w.z)<1)p.hide=true;bar.a=car.a+Math.PI/2;fien=m.ped(LK.fien,w.x,w.z,bar.a+Math.PI,{immune:true,fixed:true,idle:'clasp',y0:car.y+1.2});me.x=u.x;me.z=u.z;me.y=floorAt(u.x,u.z,car.y+1.2,.6).h;me.a=bar.a+Math.PI;me.idle='idle';cam.snap=true;m.cut();const c=rel({x:car.x,z:car.z,a:bar.a},10,3);m.shot({from:[c.x,car.y+5.2,c.z],to:[c.x,car.y+4.4,c.z],at:[car.x,car.y+1,car.z],t:9,fov:52});await nap(250);});
  let ct=0;const rain=m.guard(()=>{ct-=W.dt;if(ct<=0){ct=.32;confetti(car.x+(Math.random()-.5)*9,car.y+6,car.z+(Math.random()-.5)*9,0,1,0,14,3);}return false;},'');
  await m.say(BAR,'Out of the way! Do you know who I am?');await m.say(folk('Somebody in the crowd',190),'No! But you dance terribly!');m.face(bar,{to:me,d:2.0});bar.idle='talk';await m.say(BAR,'This is my square!');m.face(fien,{to:bar,d:1.9,side:.6});fien.idle='hips';await m.say(FIEN,'Nobody owns this square, jong. People have tried since the Romans.');m.face(bar,{to:me,d:2.1,side:-.8});await m.say(BAR,'You will hear from my notary!');await m.say(FIEN,'The notary is over there. In the polonaise.');
  bar.idle=null;const away=rel({x:car.x,z:car.z,a:car.a},26,-6);bar.fixed=false;bar.ai='goto';bar.vt=5.2;bar.gx=away.x;bar.gz=away.z;bar.gr=1;const c2=rel({x:car.x,z:car.z,a:bar.a},7,-4);m.shot({from:[c2.x,car.y+2.6,c2.z],at:()=>[bar.x,bar.y+1.3,bar.z],t:5,fov:46});await m.say(BIBI,'Hey! That is my bakfiets! Lou, he took my bakfiets!');await m.say(LOU,'Let him. He forgot his folder.');bar.hide=true;rain();me.idle=null;m.endcut();
  car.locked=false;const s=rel(car,.4,1.6);m.obj('Take the folder from the car');m.target(s.x,s.z,{r:1.3,y0:car.y+1,h:2});await m.until(()=>!me.car&&D2(car.x,car.z)<3.4);m.clear();act(me,'pick',.6);emit('crate');await m.wait(.7);
  m.chat([LOU,'The contract. The drill. A map of the Zonneberg, with a door that is not on any other map.'],[FIEN,'And what do you do with that?'],[LOU,'I am going to do something new. I am going to the police.']);await m.wait(6.4);},
 after(){toast('Wachtmeester <b>Dassen</b> is at the police station by the park. He has all the time in the world.',7);}};

// ---------------- 12. Marl
const END=[-119,1527];
export const m12={id:'m12',title:'Marl',who:'Wachtmeester Dassen',look:LK.das,idle:'clasp',about:'The Baron leaves tonight, through the hill. Dassen lends you something with a blue light.',pay:500,end:'The end, more or less',
 at:by('politie',.4,1.4),start:back(by('politie',.4,1.4)),
 async run(m){const d=host(m,m12),r=road(-638,-88,main,1.1,80);law.off=true;const v=m.veh('police',r.x,r.z,r.a,{col:[.86,.87,.88],hb:1,tough:.35});
  await m.talk(d,[[DAS,'A false signature, a truck full of stolen fossils, and a drill for the oldest cellar in town.'],[LOU,'Is it enough?'],[DAS,'It is enough for a form. The form takes six weeks.'],[LOU,'He leaves tonight.'],[DAS,'Then I am going to look at this tree for a while. It is a very interesting tree. My car is behind you. The key is where the key always is.'],[LOU,'In the ignition.']]);
  me.vlaai=Math.max(me.vlaai,8);me.item='vlaai';m.guard(()=>v.dead||v.sink,'That was Dassen’s car. There will be forms.');await m.board(v,'Take Dassen’s car');v.siren=1;showKeys(8);
  const pts=lane(route(v.x,v.z,...END,'drive'));let i0=1,acc=0;while(i0<pts.length-2&&acc<130){acc+=Math.hypot(pts[i0][0]-pts[i0-1][0],pts[i0][1]-pts[i0-1][1]);i0++;}
  const p0=pts[i0],p1=pts[i0+1],a0=Math.atan2(-(p1[1]-p0[1]),p1[0]-p0[0]),x=m.veh('suv',p0[0],p0[1],a0,{col:[.05,.05,.06],who:LK.bar,tough:.04,locked:true});let go=false;runCar(x,pts.slice(i0),{top:20.5,rubber:62,hold:()=>!go});
  m.obj('Catch up with the Baron');m.follow(x,2.7,STAR);m.chat([DAS,'Black Louwberg, just past the park. And Lou? The big button is the siren.'],[LOU,'I found it.'],[DAS,'Everybody has found it. I can hear it from here.']);
  const tell=story(m,[[.24,[BAR,'You again! Do you know what that hill is worth?'],[LOU,'Ask the owls.']],[.5,[DAS,'He is going up the Observantenweg. There is nothing there. Trees. A monastery.'],[LOU,'And a door that is not on the map.']],[.8,[QUINT,'Lou? If you are near the quarry: please do not touch the walls. They are older than everybody.']]]);let far=0;
  await m.until(dt=>{const q=D2(x.x,x.z);if(!go&&(q<95||W.t-m.t0>14&&q<150))go=true;tell(x.foe?x.foe.i/x.foe.pts.length:1);if(q>230)far+=dt;else far=Math.max(0,far-dt*2);far>.5?meter('Losing him',1-far/13,true):meter(null);if(far>13)m.fail('The hill has two hundred exits. He took one of them.');return!x.foe||x.foe.done||x.sink||x.dead;});
  meter(null);calm(x);m.clear();m.obj('Stop at the Baron’s car');m.follow(x,2.7,STAR,false);await m.until(()=>D2(x.x,x.z)<26&&spd()<8);
  // before the door in the hill
  let bar,gs;await m.fade(async()=>{m.clear();v.siren=0;if(me.car)leave(true);x.who=null;quiet(x.x,x.z,48);{const q=rel(x,-11,-1.5);v.x=q.x;v.z=q.z;v.a=x.a;v.vx=v.vz=v.w=0;v.y=floorAt(q.x,q.z,x.y+3,.6).h;v.rest=0;}const f=o=>{const q=rel(x,...o),p=free(q.x,q.z,{r:.45});return p||{...q,y:floorAt(q.x,q.z,x.y+1.4,.6).h};};const B=f([7,-1.5]);bar=m.ped(LK.bar,B.x,B.z,x.a+Math.PI,{immune:true,fixed:true,idle:'hips',y:B.y});gs=[[5.2,2.4],[4.8,-4.6],[8.6,2.6]].map((o,i)=>{const p=f(o),h=x.a+Math.PI;return m.ped(LK.goon(i),p.x,p.z,h,{y:p.y,think:heavy,calm:true,see:60,home:[p.x,p.z,h],immune:true,hp:60,dmg:5});});const M=f([-3.5,-4]);me.x=M.x;me.z=M.z;me.y=M.y;me.a=Math.atan2(-(bar.z-me.z),bar.x-me.x);for(let i=0;i<5;i++){const c=f([9.6+(i%2)*1.2,-3+i*1.3]);thing(m,{x:c.x,y:c.y,z:c.z,a:i,s:2.2,k:1});}cam.yaw=me.a;cam.snap=true;await nap(250);});
  m.cut();pair(m,bar,gs[0],{d:4.6,t:10});await m.say(BAR,'You had one small shop. One! I offered you a lovely flat near a roundabout!');m.face(me,{to:bar});await m.say(LOU,'It is over. Everybody has seen the folder.');m.face(bar,{to:me,d:2.1});await m.say(BAR,'Gentlemen, please. Mind the scarf.');m.endcut(me.a);
  m.obj('Vlaai. All of them');for(const g of gs){g.calm=false;g.immune=false;g.mad=true;g.pies=0;g.tough=3;m.extra({x:g.x,y:g.y,z:g.z,r:0,arrow:2.6,c:STAR}).p=g;g.onPie=h=>{h.pies++;h.dizzy=W.t+1.6;act(h,'hit',.5);if(h.pies>=2){h.beat=true;h.dizzy=0;down(h,Math.cos(me.a)*3,2.4,-Math.sin(me.a)*3,30,me);}};}
  let give=0;const refill=()=>{if(me.vlaai<1&&W.t>give){give=W.t+2.5;me.vlaai=6;m.chat([FIEN,'I put six more in your bag this morning. Look under the scarf.']);}};
  await m.until(()=>{for(const k of m.marks)if(k.p){k.x=k.p.x;k.y=k.p.y;k.z=k.p.z;k.off=k.p.beat||k.p.out||k.p.gone;}refill();return gs.every(g=>g.gone||g.out||g.beat||g.ai==='flee'||g.hp<=0);});
  let hits=0;bar.idle='cower';m.obj('One for the Baron');m.follow(bar,2.7,STAR,false);m.chat([BAR,'Not the coat. Please. It is Italian.']);bar.onPie=h=>{hits++;act(h,'hit',.6);};m.on('hitby',p=>{if(p===bar)m.chat([BAR,'Violence! From a baker!']);});await m.until(()=>{refill();return hits>0;});m.clear();
  // Dassen arrives, on the evidence
  let bk;await m.fade(async()=>{const q=rel(bar,2.0,1.4),g=free(q.x,q.z,{r:.4})||q;d.x=g.x;d.z=g.z;d.y=floorAt(g.x,g.z,bar.y+1.2,.6).h;const l=rel(bar,2.1,-.9),n=free(l.x,l.z,{r:.4})||l;me.x=n.x;me.z=n.z;me.y=floorAt(n.x,n.z,bar.y+1.2,.6).h;const z=rel(bar,3.4,3.2);bk=m.veh('bakfiets',z.x,z.z,bar.a+2.6,{col:[.92,.70,.16],hb:1,noHit:true});bar.idle='hands';bar.a=Math.atan2(-(d.z-bar.z),d.x-bar.x);d.a=bar.a+Math.PI;me.a=Math.atan2(-(bar.z-me.z),bar.x-me.x);cam.snap=true;await nap(250);});
  m.cut();pair(m,d,bar,{d:4.2,t:9});await m.say(DAS,'Valentijn Boreas. You have a permit for everything. May I see the one for this?');m.face(bar,{to:d,d:2});await m.say(BAR,'It is… in the folder.');m.face(me,{to:bar,d:1.9});await m.say(LOU,'This folder?');m.face(d,{to:bar,d:2});await m.say(DAS,'Thank you. That saves me six weeks.');pair(m,d,bar,{d:5.4,side:-1,t:9});await m.say(LOU,'You came on Bibi’s bakfiets.');await m.say(DAS,'It is evidence. I am riding it back very carefully.');
  await end(m);},
 after(){if(!S.fits.includes('baron'))S.fits.push('baron');toast('The Baron’s coat hangs in the attic now.',6);}};
/** the last evening, on the square around the corner from the bakery */
async function end(m){let all;const O=[-226,-664];await m.fade(async()=>{for(const p of m.peds)p.hide=true;for(const v of m.ents)if(!v.gone&&v!==me.car){v.hide=true;kill(v);}const c=free(...O,{r:1.2})||{x:O[0],z:O[1]};await m.move(c.x,c.z,1.2);m.cut();W.hour=18.6;W.wet=0;const who=[['fien',0],['bibi',1.0],['quint',2.0],['nol',3.1],['das',4.2]];all=who.map(([k,a])=>{const x=c.x+Math.cos(a+.3)*1.75,z=c.z-Math.sin(a+.3)*1.75,f=free(x,z,{r:.3})||{x,z};return m.ped(LK[k],f.x,f.z,Math.atan2(-(c.z-f.z),c.x-f.x),{immune:true,fixed:true,idle:k==='fien'?'clasp':'idle'});});const a=5.2;me.x=c.x+Math.cos(a+.3)*1.75;me.z=c.z-Math.sin(a+.3)*1.75;me.a=Math.atan2(-(c.z-me.z),c.x-me.x);me.idle='idle';all.c=c;m.shot({from:[c.x+7,me.y+3.4,c.z+5],to:[c.x+5.2,me.y+2.4,c.z+4],at:[c.x,me.y+1.3,c.z],t:14,fov:46});await nap(500);});
  const[fien,bibi,quint,nol,das]=all,C=all.c,mid={x:C.x,y:me.y,z:C.z},f=(p,s=.7)=>m.face(p,{to:mid,d:2.0,side:s}),L=async(p,w,t,s)=>{f(p,s);p.idle='talk';await m.say(w,t);p.idle=p===fien?'clasp':'idle';};
  await m.say(FIEN,'One slice each. Dassen gets two, but nobody has seen that.');await L(quint,QUINT,'The jaw and the head are together again. After sixty-six million years they have a lot to talk about.');await L(nol,NOL,'And they opened the lock this morning. I can moor in ’t Bassin again. The barge of Boreas is for sale. It is a bit wet.',-.7);await L(bibi,BIBI,'For the record: I let you win.');await L(das,DAS,'I was never here.',-.7);await L(fien,FIEN,'The notary came. The real one. This corner stays a bakery, for as long as there is flour.');
  m.face(me,{to:mid,d:1.9});await m.say(LOU,'I could stay a little longer.');await L(fien,FIEN,'The bed still squeaks.',-.7);m.face(me,{to:mid,d:1.9,side:-.7});await m.say(LOU,'I know.');await L(fien,FIEN,'Tomorrow. Six o’clock. Five doors.');for(const p of all)p.idle='cheer';
  const w=WHEEL;m.shot({from:[C.x+9,me.y+5,C.z+9],to:[C.x+26,me.y+34,C.z+34],at:[C.x,me.y+2,C.z],at2:[-420,me.y+14,-800],t:11,fov:50,ease:1});confetti(C.x,me.y+3.4,C.z,0,4,0,60,5);await m.say(null,'Mergel. A story from Maastricht.',4.2);await m.say(null,'Thank you for playing.',3.4);me.idle=null;m.endcut();
  setTimeout(()=>card('That was the story','The city is still open: the list, the races, forty marl blocks, twelve postcards and a wheel with a view. Who made the map data, and where the facts come from, is under Sources in the menu.',{stay:true,btns:[['Keep walking',()=>{},'go']]}),5200);}
