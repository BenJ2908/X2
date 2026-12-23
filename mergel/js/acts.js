// Chapters 2 to 7: warm vlaai, a race, a red car, a black car, six crates and three riddles.
import {D,terrain} from './data.js';
import {W,emit,cl,wrap} from './bus.js';
import {me,cam,seat,leave} from './player.js';
import {S,pay} from './game.js';
import {POI} from './places.js';
import {hud,toast,meter,showKeys} from './hud.js';
import {cars,kill} from './veh.js';
import {act,say,down} from './people.js';
import {law,setWanted,copNear} from './police.js';
import {R,route} from './roads.js';
import {waterAt,floorAt} from './ground.js';
import {confetti,splash} from './fx.js';
import {run as runCar,calm,heavy} from './foes.js';
import {LOU,FIEN,NOL,BIBI,QUINT,DAS,BAR,GOON,LK,door,road,how,finder,race,STAR,OCH,TEAL,D2,spd,rel,pair,by,spot,kerb,back,host} from './cast.js';
import {free} from './finds.js';
import {deliver,wear,grid,BOAT} from './jobs.js';
export const MOOR=['De Moor','#D9C7A0',{p:100,f:.85,s:.95}];
const main=e=>R.drive(e)&&R.main(D.e_a[e]);
/** two or more heavies around something. They look around until they see you */
export const guards=(m,o,l,see=12)=>l.map(([f,r,a],i)=>{const q=rel(o,f,r),p=free(q.x,q.z,{r:.4})||q,h=o.a+a;return m.ped(LK.goon(i),p.x,p.z,h,{think:heavy,see,home:[p.x,p.z,h],dmg:5,hp:60,tough:3});});
const thing=(m,o)=>{const b={a:0,s:1,...o};m.props.push(b);return b;};

// ---------------- 2. Warm
export const m2={id:'m2',title:'Warm',who:'Tant Fien',look:LK.fien,idle:'clasp',about:'Five doors, one small cart, and vlaai that is still warm.',pay:90,end:'Still warm',
 at:by('fien'),start:back(by('fien')),
 async run(m){const F=POI.fien,fien=host(m,m2);let v=cars.find(c=>c.t==='vlaaikar'&&!c.dead&&!c.sink&&Math.hypot(c.x-F.x,c.z-F.z)<55);
  if(v){v.keep=true;m.ents.push(v);v.hp=100;}else{const q=free(-128,-712,{r:1.3})||{x:-128,z:-712};v=m.veh('vlaaikar',q.x,q.z,1.6,{col:[.93,.90,.80],hb:1});}v.tough=.5;
  await m.talk(fien,[[FIEN,'Five vlaais, five doors. They have to arrive warm, so no sightseeing.'],[LOU,'And if they get cold?'],[FIEN,'Then it is cake. Nobody pays for cake.'],[LOU,'Who is on the list?'],[FIEN,'Everybody who matters. And one policeman.']]);
  m.guard(()=>v.dead,'The cart is a pancake. Fien does not sell pancakes.');await m.board(v,'Get into the vlaaikar');showKeys(12);
  m.chat([FIEN,'You do not have to get out. Stop near the door and toss the box.']);
  await deliver(m,{keepT:12,lim:d=>15+d/5.6,stops:[
   {x:-212,z:-668,n:'Mevrouw Smeets, Onze-Lieve-Vrouweplein',w:'Mevrouw Smeets',d:'Cherry.',say:[[null,'Vlaai with my coffee, every day. My doctor calls it a habit. I call it a town.']]},
   {x:-126,z:-436,n:'Jef, by the Helpoort',w:'Jef',d:'Apricot.',say:[[null,'This gate has stood here for almost eight hundred years, and nobody ever brought it vlaai.']]},
   {x:-555,z:-681,n:'A student house, Papenstraat',w:'Student',d:'Rice, for eleven people.',say:[[null,'There are eleven of us. I will tell them it never came.']]},
   {x:-486,z:-880,n:'The orchestra, Vrijthof',w:'First violin',d:'Two of everything.',say:[[null,'Cherry for the strings, apricot for the brass. Otherwise they fight.']]},
   {x:POI.politie.x,z:POI.politie.z,r:26,look:LK.das,n:'Wachtmeester Dassen, at the back',d:'With cream. He says without.',say:[[DAS,'I was never here, and neither was the cream.'],[LOU,'There is no cream on it.'],[DAS,'Then I was definitely never here.'],[DAS,'Off the record: your Mr Boreas has a permit for everything. Forty years of police, and I never met a man with so many permits.']]}]});
  m.chat([FIEN,'All five? Warm? Then you can keep the apron.']);await m.wait(2.4);},
 after(){if(!S.fits.includes('bakker'))S.fits.push('bakker');toast('The apron hangs in the attic. In the vlaaikar you can now start a <b>warm round</b> of your own.',7);}};

// ---------------- 3. Two wheels
export const m3={id:'m3',title:'Two wheels',who:'Bibi',look:LK.bibi,about:'Bibi knows everything that moves in this town, and only talks to people who can keep up.',pay:120,end:'You can keep up',
 at:by('koerier'),start:back(by('koerier')),
 async run(m){const K=POI.koerier,b=host(m,m3);
  await m.talk(b,[[BIBI,'You are the one with the vlaai on the roof. That thing overtook me yesterday. It still hurts.'],[LOU,'Fien says you know everything that moves in this town.'],[BIBI,'I do. And something moves at night, for Mr Boreas. But I only tell people who can keep up.'],[LOU,'On that?'],[BIBI,'On that. First one back here asks the questions.']],{stay:true});
  const{v,riv}=await grid(m,{veh:'scooter',x:K.x,z:K.z,n:2,top:[15.6,14.6],who:[LK.bibi],fresh:true});b.hide=true;m.endcut(v.a);law.off=true;showKeys(8);
  const{pos}=await race(m,{pts:[[330,-886],[172,-806],[196,-660],[330,-650],[330,-520],[440,-470],[436,-650],[K.x,K.z]],rivals:riv,car:v,small:true,txt:'Race'});
  if(pos>1)m.fail(`Number ${pos}. Bibi has already told three people.`);b.hide=false;const c=m3.at();v.hb=1;v.thr=0;
  await m.wait(1);await m.fade(async()=>{leave(true);for(const r of riv)calm(r);const q=rel({x:c.x,z:c.z,a:c.a},2);me.x=q.x;me.z=q.z;me.y=c.y;cam.snap=true;});
  await m.talk(b,[[BIBI,'All right. You can keep up.'],[LOU,'Boreas.'],[BIBI,'Every week a black car drives to ’t Bassin with something heavy in the back. It leaves with something light in an envelope.'],[LOU,'And who writes down what?'],[BIBI,'He does. In a little book. The book lives in the glove box of a red Sjeng GT, and the Sjeng lives on the Statensingel. Between two gentlemen without necks.']]);},
 after(){toast('A new race starts here: <b>Rondje Wyck</b>.',6);}};

// ---------------- 4. The red one
const OFFICE=[-985,-1232];
export const m4={id:'m4',title:'The red one',who:'Bibi',look:LK.bibi,about:'The Baron’s little book is in the glove box of a red Sjeng GT. The GT is guarded.',pay:150,end:'What red car?',
 at:kerb('m4',-925,-1306),start:back(kerb('m4',-925,-1306),1.5),
 async run(m){const b=host(m,m4),o=door(...OFFICE,70),r=road(o.x,o.z,main,1.5,60),car=m.veh('sport',r.x,r.z,r.a,{col:[.72,.08,.07],hb:1,tough:.45});const gs=guards(m,car,[[-3.6,2.0,2.6],[3.4,-1.9,-.4]],11);
  m.guard(()=>car.dead||car.sink,'The GT is scrap, and so is the little book.');me.vlaai=Math.max(me.vlaai,6);
  await m.talk(b,[[BIBI,'There. The office with the shutters. And in front of it: the car.'],[LOU,'Where is Boreas?'],[BIBI,'At lunch. His lunch takes three hours.'],[LOU,'And those two?'],[BIBI,'They do not get lunch. That is why they look like that.']],{yaw:Math.atan2(-(car.z-me.z),car.x-me.x)});
  m.obj('Take the red Sjeng GT');m.follow(car,2.0,STAR,false);let seen=0;m.on('alarm',p=>{if(gs.includes(p)&&!seen++)m.chat([GOON,'Hé! Hands off!'],[BIBI,'They saw you. Run, or throw something.']);});
  await m.until(()=>me.car===car);m.clear();emit('caralarm',car);for(const g of gs)g.mad=true;law.off=false;law.cap=2;setWanted(2);
  const G=POI.moor,q=road(G.x,G.z,main,0,60);m.chat([BIBI,'That is the alarm.'],[LOU,'I noticed the alarm.'],[BIBI,'So did the police. Shake them off and bring the car to De Moor in Wyck. He never asks anything.']);
  m.target(q.x,q.z,{r:5});let hint=0,was=2;
  await m.until(()=>{if(law.lv!==was||!m._o){m._o=1;was=law.lv;m.obj(law.lv?'Lose the police and get to Garage De Moor':'Bring the GT to Garage De Moor');}
   if(me.car!==car||D2(q.x,q.z)>8||spd()>2.5)return false;if(law.lv&&copNear(me.x,me.z,60)&&W.t-law.seeT<2.5){if(W.t>hint){hint=W.t+6;m.chat([MOOR,'Not with the police behind you. Drive round the block.']);}return false;}return true;});
  let moor;await m.fade(async()=>{setWanted(0);leave(true);car.col=[.86,.74,.47];car.hp=100;car.tough=1;moor=m.ped(undefined,G.x,G.z,G.a,{immune:true,fixed:true,idle:'clasp'});const p=rel({x:G.x,z:G.z,a:G.a},2.2);me.x=p.x;me.z=p.z;me.y=floorAt(p.x,p.z,G.y+1.5,.6).h;cam.snap=true;await new Promise(z=>setTimeout(z,250));});
  await m.talk(moor,[[MOOR,'Nice car. What colour was it?'],[LOU,'Red.'],[MOOR,'No. What colour WAS it?'],[LOU,'…I don’t remember.'],[MOOR,'Good. There was a little book in the glove box. I did not read it. Page four is very interesting.'],[LOU,'“Thursday. Reception at the Gouvernement until six. Then ’t Bassin, crates to the barge. B. comes himself.”'],[MOOR,'I also did not read page nine. The papers of this car say it is yours now.']]);
  for(const c of cars)c.mine=false;car.mine=true;S.mine={t:'sport',col:car.col.slice()};car.keep=true;},
 after(){toast('The <b>Sjeng GT</b> is yours. Every Garage De Moor can fetch it, and so can Fien.',7);setTimeout(()=>toast('Nöl has a yard in Bosscherveld and a <b>list</b>. Look under Work.',6),7500);}};

// ---------------- 5. Thursday
const lines=(m,l)=>{let n=0;return k=>{while(n<l.length&&k>l[n][0]){m.chat(...l[n].slice(1));n++;}};};
/** the handover on the south quay of the Bassin */
function handover(m){const barge=m.veh('barge',-300,-1552.6,-.055,{col:[.16,.24,.30],noHit:true});const B={x:-297,z:-1544.2},bar=m.ped(LK.bar,B.x,B.z,1.2,{immune:true,fixed:true,idle:'talk',y0:0}),g1=m.ped(LK.goon(0),-303.4,-1543.6,-.3,{immune:true,fixed:true,idle:'lift',y0:0}),g2=m.ped(LK.goon(1),-290.8,-1543.6,2.9,{immune:true,fixed:true,idle:'idle',y0:0});const y=bar.y;
 for(const[x,z,s,h]of[[-301.6,-1542.4,2.2,0],[-300.2,-1541.9,2.2,0],[-300.9,-1542.1,1.9,.34],[-293.4,-1542.2,2.2,0]])thing(m,{x,y:y+h,z,s,a:x*.7});return{barge,bar,g1,g2,crate:{x:-300.9,y:y+.35,z:-1542.1}};}
export const m5={id:'m5',title:'Thursday',who:'Bibi',look:LK.bibi,about:'Follow the black car from the Gouvernement. Not too close, not too far.',pay:160,end:'Smile, please',
 at:kerb('m5',500,300),start:back(kerb('m5',500,300),1.2),
 async run(m){const b=host(m,m5),c=m5.at(),r=c.road;law.off=true;
  const p1=road(494,392,main,1.2,90),pts=route(p1.x,p1.z,-316,-1482,'drive').pts,v=m.veh('sedan',p1.x,p1.z,p1.a,{col:[.05,.05,.06],hb:1,tough:.2,who:LK.goon(0),locked:true});
  if(pts.length>2){const a=Math.atan2(-(pts[2][1]-pts[0][1]),pts[2][0]-pts[0][0]);if(Math.cos(a-v.a)<0)v.a=wrap(v.a+Math.PI);}
  const w=D.e_w[r.e]*.05-1.1,q=rel({x:r.x,z:r.z,a:r.a},7,w),mini=m.veh('mini',q.x,q.z,r.a,{col:[.93,.74,.18],hb:1});
  await m.talk(b,[[BIBI,'Black Regout 240, tinted windows. He is still inside, shaking hands.'],[LOU,'What is he doing at the Gouvernement?'],[BIBI,'Collecting permits. He has a folder for them.'],[LOU,'And I follow him in…'],[BIBI,'My mother’s car. It is yellow, nobody suspects yellow. Bring it back full.']]);
  if(W.hour>5&&W.hour<16.5||W.hour>20)await m.fade(async()=>{W.hour=16.6;await new Promise(z=>setTimeout(z,300));});
  m.obj('Get into a car');m.follow(mini,2.1,STAR,false);await m.until(()=>me.car&&me.car!==v&&!me.car.s.boat);m.clear();showKeys(8);
  let go=true;runCar(v,pts,{top:14.2,hold:()=>!go});m.obj('Follow the black Regout. Stay out of its mirrors');m.follow(v,2.2,OCH);
  const tell=lines(m,[[.05,[BIBI,'He drives like somebody who owns the road.'],[LOU,'Does he?'],[BIBI,'Parts of it.']],[.34,[BIBI,'Fien says he offered for the bakery again. With a cake.'],[LOU,'He sent Fien a cake?'],[BIBI,'A bought one.']],[.62,[LOU,'He is heading for the harbour.'],[BIBI,'’t Bassin. It used to be full of barges with coal and marl. Now it is terraces, and one barge that never orders anything.']]]);
  let sus=0,far=0,st=0;await m.until(dt=>{const d=D2(v.x,v.z),k=v.foe?v.foe.i/v.foe.pts.length:1;tell(k);
   if(d<17&&spd()>1)sus+=dt*(d<9?.42:.17);else if(d>23)sus-=dt*.13;sus=cl(sus,0,1);if(d>165)far+=dt;else far=Math.max(0,far-dt*2);
   far>.4?meter('Losing the car',1-far/9,true):meter('Suspicion',sus,sus>.6);if(sus>=1)m.fail('The driver looked in the mirror once too often.');if(far>9)m.fail('Gone. Somewhere in Maastricht drives a black car.');if(v.dead||v.sink)m.fail('Follow the car, not hit it.');
   if(v.touch>W.t-.1&&me.car&&d<7)sus+=dt*1.5;if(Math.abs(v.u||0)<.8)st+=dt;else st=0;return!v.foe||v.foe.done||k>.985||st>25;});
  meter(null);calm(v);m.clear();const H=handover(m),n=free(-262,-1592.5,{r:.5})||{x:-262,z:-1592.5};m.chat([LOU,'They stopped at the harbour. I am getting out.'],[BIBI,'North quay. Pretend to look at the water.']);
  await m.go(n.x,n.z,'Go to the north quay on foot',{in:'foot',r:2.2});
  m.obj('Photograph the crates, the barge and Boreas');const yaw=Math.atan2(-(-1545-me.z),-298-me.x);
  await finder(m,{from:()=>[me.x,me.y+1.62,me.z],yaw:yaw+.35,pitch:-.03,fov:40,max:7,verb:'Hold still',hint:'Find the crates, the barge and Boreas',hold:.7,targets:[{...H.crate,n:'crates',r:.09,min:2.2},{x:H.barge.x+17,y:H.barge.y+1.8,z:H.barge.z,n:'barge',r:.12,min:1.6},{x:H.bar.x,y:H.bar.y+1.5,z:H.bar.z,n:'Boreas',r:.09,min:2.6}],
   found:t=>{m.chat([LOU,{crates:'Crates marked “tiles”. It takes two men to lift one tile.',barge:'A barge called Nooit Gedacht. Never thought. I bet he did.',Boreas:'And the man himself. Top hat, purple scarf, no shame.'}[t.n]]);}});
  await m.wait(2.2);m.cut();pair(m,H.bar,H.g1,{d:3.6,side:-1,t:10,h:1.35,y:1.7});await m.say(BAR,'Gently. That tooth is sixty-six million years old.');await m.say(GOON,'So is the crane, boss.');H.bar.a=Math.PI/2;m.face(H.bar,{to:{x:H.bar.x+.4,z:H.bar.z-4},d:2.2});await m.say(BAR,'When the hill is empty, we start on the bakery.');m.endcut(yaw);
  m.chat([BIBI,'Did you get that?'],[LOU,'All of it. What does a man with streets want with teeth?'],[BIBI,'Ask Nöl what fell off that barge last night. And ask Quint, at Museum Mosa. Quint talks to teeth all day.']);await m.wait(4);},
 after(){toast('Nöl waits by the river, below Het Bat.',6);}};

// ---------------- 6. Low water
const mid=z=>{let a=null,b=null;for(let x=-170;x<200;x+=2)if(waterAt(x,z)!==null){if(a===null||x-b>8&&b-a<40)a=x;b=x;}return[a??0,b??0];};
/** keep a boat pointed at a place */
const helm=(v,x,z,thr=1)=>{const d=wrap(Math.atan2(-(z-v.z),x-v.x)-v.a);v.st=cl(-d*1.6,-1,1);v.thr=Math.abs(d)>1.7?.35*thr:thr;v.hb=0;v.rest=0;};
export const m6={id:'m6',title:'Low water',who:'Nöl',look:LK.nol,idle:'idle',about:'Six crates went over the side of the Baron’s barge. Get to them before his people do.',pay:170,end:'Not a tile',
 at:()=>spot('m6',BOAT.qx-3.5,BOAT.qz+3,0)(),start:()=>back(m6.at,-2.5)(),
 async run(m){const n=host(m,m6);n.a=0;let v=cars.find(c=>c.t==='sloop'&&!c.dead&&c.ctl===null&&Math.hypot(c.x-BOAT.x,c.z-BOAT.z)<14);if(v){v.keep=true;m.ents.push(v);v.hp=100;}else v=m.veh('sloop',BOAT.x,BOAT.z,BOAT.a,{col:[.86,.83,.74],hb:1});
  await m.talk(n,[[NOL,'Last night the river police shone a lamp on that barge of Boreas’s. Then I heard six splashes.'],[LOU,'You counted?'],[NOL,'An old skipper sleeps badly and counts everything.'],[LOU,'And what is in them?'],[NOL,'Tiles, they say. Tiles do not float. His people are out there already, in a rented boat. They steer like people who rent.'],[NOL,'Take mine. Mind the varnish.']]);
  m.guard(()=>v.dead,'Nöl looks at what is left of the varnish.');await m.board(v,'Get into the sloop');showKeys(10);
  const box=[-790,-930,-1050,-1170,-1290,-1420].map((z,i)=>{const[a,b]=mid(z),c=(a+b)/2+(i%2?1:-1)*(b-a)*.22,x=waterAt(c,z)!==null?c:(a+b)/2,w=waterAt(x,z)??0;return{t:thing(m,{x,y:w-.12,z,s:2.3,a:i}),x,z,w,k:m.extra({x,y:w,z,r:0,arrow:1.7,c:STAR})};});
  const s0=mid(-985),r=m.veh('sloop',(s0[0]+s0[1])/2+14,-985,1.57,{col:[.30,.17,.34],who:LK.goon(0),ctl:'foe'});m.extra({x:r.x,y:r.y,z:r.z,r:0,arrow:2.6,c:OCH});const rk=m.marks[m.marks.length-1];let mine=0,his=0,tg=null;const txt=()=>m.obj(`Fish out the crates: ${mine} of 4. The Baron’s people have ${his}`);txt();m.chat([NOL,'Four is enough. Leave them the wet ones.']);
  await m.until(dt=>{const left=box.filter(b=>!b.got);for(const b of box){if(b.got)continue;b.t.y=b.w-.12+Math.sin(W.t*1.4+b.z)*.05;b.t.p=Math.sin(W.t*.9+b.x)*.08;if(D2(b.x,b.z)<4.6&&me.car===v){b.got=1;mine++;emit('crate');splash(b.x,b.w,b.z,10);}else if(Math.hypot(r.x-b.x,r.z-b.z)<4){b.got=1;his++;splash(b.x,b.w,b.z,10);m.chat([GOON,['Mine!','Got one!','Two wet feet, two crates!'][his%3]]);}if(b.got){b.t.off=b.k.off=true;txt();}}
   if(!left.includes(tg))tg=left.slice().sort((a,b)=>Math.hypot(a.x-r.x,a.z-r.z)-Math.hypot(b.x-r.x,b.z-r.z))[0]||null;if(tg&&!r.dead)helm(r,tg.x,tg.z,(r.pied>W.t||r.touch>W.t-1.5)?.1:.42);else{r.thr=0;}rk.x=r.x;rk.y=r.y;rk.z=r.z;
   if(his>=3)m.fail('Three crates for the Baron. He will not say thank you.');return mine>=4;});
  rk.off=true;for(const b of box)b.k.off=true;m.chat([NOL,'I saw that from the quay. Bring them home.']);await m.go(BOAT.x,BOAT.z,'Bring the crates back to Nöl',{in:v,r:8,slow:3.5,dy:6});
  await m.fade(async()=>{leave(true);const c=m6.at(),q=rel({x:c.x,z:c.z,a:0},1.9);me.x=q.x;me.z=q.z;me.y=floorAt(q.x,q.z,c.y+1,.6).h;v.x=BOAT.x;v.z=BOAT.z;v.a=BOAT.a;v.vx=v.vz=v.w=0;cam.snap=true;for(let i=0;i<3;i++)thing(m,{x:c.x+.4+i*1.0,y:c.y,z:c.z-1.5,s:2.1,a:i});});
  await m.talk(n,[[NOL,'“Tiles”, it says. In felt pen.'],[LOU,'Hold this. …That is not a tile.'],[NOL,'That is a tooth.'],[LOU,'It is as long as a bread knife.'],[NOL,'I had a dog like that once. Take it to the professor before it bites somebody.']]);v.keep=false;},
 after(){toast('The sloop is moored here. With it you can enter the <b>Maas Cup</b>.',6);}};

// ---------------- 7. Sorry in rhyme
const RID=[
 {x:-116,z:-430,r:'“Since 1229 I have guarded this town, and I never once sat down. Walk through me, I do not mind. The piece is on the garden side.”',o:'Riddle 1: an old gate that never sat down',h:[QUINT,'The oldest city gate in the country. South side of the old town, by the park.'],f:[LOU,'Got it. Heavy. It still has a tooth in it.']},
 {x:-912,z:-270,r:'“I came with a king to take this wall. They put me in bronze, though I had a great fall. My three friends are not with me. I stand by a tree.”',o:'Riddle 2: a musketeer without friends, in a park',h:[QUINT,'D’Artagnan! He was killed here in 1673. He stands in the Aldenhofpark, near the Tongerseplein.'],f:[LOU,'Second piece. He was standing on it.']},
 {x:-792,z:628,r:'“Five corners I have, and none of them cosy. I look down on you all, and I am a bit nosy.”',o:'Riddle 3: five corners, high above the town',h:[QUINT,'Fort Sint Pieter. South, and then up. Mostly up.'],f:[LOU,'Third piece. That is all of him.']}];
export const m7={id:'m7',title:'Sorry in rhyme',who:'Professor Quint',look:LK.quint,idle:'idle',about:'Somebody stole the jaw of a sea monster, got scared, and hid it in three places. There are riddles.',pay:140,end:'Jaw complete',
 at:by('museum',.4,1.4),start:back(by('museum',.4,1.4)),
 async run(m){const q=host(m,m7);
  await m.talk(q,[[QUINT,'You deliver things. Excellent. I need three things delivered, and I have no idea where they are.'],[LOU,'What are they?'],[QUINT,'A jaw. Mosasaurus, one metre and forty centimetres, sixty-six million years old. Somebody took it from the depot, got scared, and hid it in three pieces.'],[LOU,'How do you know he got scared?'],[QUINT,'He sends me riddles. Very polite ones. He is sorry in rhyme.']]);
  for(let i=0;i<RID.length;i++){const R_=RID[i],f=free(R_.x,R_.z,{r:.5})||R_,y=f.y??terrain(f.x,f.z),b=thing(m,{x:f.x,y,z:f.z,s:1.5,a:i});b.a=.6;m.obj(R_.o);if(i)await m.wait(.6);m.chat([QUINT,R_.r]);let t=0,h=0,mk=0;
   const g=i===2?guards(m,{x:f.x,z:f.z,a:0},[[-13,7,.5],[-15,-3,-.5]],15):[];if(g.length){for(const p of g)p.hide=true;me.vlaai=Math.max(me.vlaai,6);}
   await m.until(dt=>{t+=dt;b.a+=dt*.8;const d=D2(f.x,f.z);if(!h&&(t>45||d<60)){h=1;m.chat(R_.h);}if(!mk&&(t>95||d<45)){mk=1;m.target(f.x,f.z,{r:1.6,y,h:3});m.obj(R_.o);}
    if(g.length&&g[0].hide&&d<34){for(const p of g){p.hide=false;p.mad=false;}m.chat([GOON,'Professor? No. Somebody with a bag of vlaai. Mr Boreas wants that jaw.']);}return d<2.1&&!me.car&&Math.abs(me.y-y)<2.5;});
   b.off=true;m.clear();emit('crate');emit('found');me.idle=null;act(me,'pick',.6);m.chat(R_.f);await m.wait(1.4);}
  await m.go(POI.museum.x,POI.museum.z,'Bring the jaw to Quint',{r:4,in:'foot'});
  await m.talk(q,[[QUINT,'All of it! Even the loose tooth. Do you know what this is?'],[LOU,'A very sorry thief.'],[QUINT,'A paid one. Look here, caught on the bone.'],[LOU,'A purple thread.'],[QUINT,'Who on earth goes stealing in a purple scarf?'],[LOU,'I have a photograph of him.']]);}};
