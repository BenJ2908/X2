// Work and pleasure on the side: shops, garage, taxi, deliveries, races, Nöl's list, the fair, postcards, a bed.
import {D,terrain} from './data.js';
import {W,on,emit,cl,inView} from './bus.js';
import {G} from './gfx.js';
import {F,bit,citizen} from './human.js';
import {me,cam,LOOK,place,leave,seat} from './player.js';
import {S,SET,pay,save,run,mission,G_} from './game.js';
import {POI} from './places.js';
import {hud,openShop,closeShop,toast,card,fade,meter,eur,sub} from './hud.js';
import {cars,mk,kill,VT} from './veh.js';
import {peds,near as nearPed} from './people.js';
import {law,setWanted,copNear} from './police.js';
import {R,nearest,okDir,route,lane} from './roads.js';
import {floorAt,waterAt} from './ground.js';
import {inp,pressed} from './input.js';
import {boxes} from './mark.js';
import {WHEEL,CARO,gondolaPos,lowest} from './fair.js';
import {BLOCKS,CARDS,initFinds,findsUpdate,drawFinds,keepPic,free} from './finds.js';
import {LOU,FIEN,NOL,BIBI,TOM,LK,door,road,how,toss,finder,race,STAR,OCH,TEAL} from './cast.js';
import {STORY,nextStory,contactOf} from './story.js';
import {nextStation} from './radio.js';
const rnd=Math.random,pk=a=>a[rnd()*a.length|0],D2=(x,z)=>Math.hypot(me.x-x,me.z-z);
// ---------------- what Lou can wear
const BASE={...LOOK};
export const FITS={
 lou:{n:'Red hoodie',d:'What you came in.',l:{}},
 wol:{n:'Long wool coat',d:'For walking past expensive windows.',p:85,l:{f:bit(F.HAIR,F.COAT,F.SCARF),top:[.17,.18,.21],bot:[.12,.12,.15],acc:[.70,.20,.14],shoe:[.17,.11,.07]}},
 regen:{n:'Yellow raincoat',d:'It will be needed.',p:60,l:{f:bit(F.HAIR,F.COAT,F.HOOD),top:[.92,.72,.14],bot:[.16,.20,.29],acc:[.92,.72,.14],shoe:[.14,.26,.20]}},
 fiets:{n:'Cycling kit',d:'You will not be faster. You will look faster.',p:70,l:{f:bit(F.CAP,F.TEE,F.SHORTS),top:[.12,.46,.46],bot:[.08,.08,.09],acc:[.95,.93,.88],shoe:[.92,.92,.90]}},
 nacht:{n:'All black',d:'Every architect has one.',p:55,l:{f:bit(F.BEANIE,F.PACK),top:[.09,.09,.10],bot:[.09,.09,.10],acc:[.07,.07,.08],shoe:[.08,.08,.08],shirt:[.09,.09,.10]}},
 bakker:{n:'Baker’s apron',d:'From Fien. Flour included.',l:{f:bit(F.HAIR,F.APRON,F.TEE),top:[.92,.90,.84],bot:[.28,.32,.40],acc:[.95,.93,.88],shoe:[.90,.90,.88]}},
 feest:{n:'Carnival suit',d:'Red, yellow, green and a hat.',p:75,l:{f:bit(F.HAIR,F.TOPHAT,F.COAT,F.SCARF),top:[.80,.14,.11],bot:[.12,.44,.22],acc:[.95,.75,.13],shoe:[.95,.75,.13],shirt:[.95,.93,.86]}},
 groeve:{n:'Quarryman',d:'Dust of a hundred million years, give or take.',l:{f:bit(F.CAP,F.BEARD,F.PACK),top:[.80,.70,.48],bot:[.44,.36,.24],acc:[.62,.52,.33],shoe:[.27,.20,.14]}},
 baron:{n:'The Baron’s coat',d:'He won’t need it for a while.',l:{f:bit(F.HAIR,F.COAT,F.TOPHAT,F.SCARF),top:[.13,.11,.15],bot:[.12,.12,.14],acc:[.42,.16,.46],shoe:[.09,.08,.09]}}};
export function wear(id){const f=FITS[id]||FITS.lou;S.fit=id;delete LOOK.pk;Object.assign(LOOK,BASE,f.l);delete LOOK.pk;}
const maxV=()=>S.blocks.length>=30?16:8,MAXP=8;
const can=p=>S.money>=p;
const shop=(title,text,items)=>openShop({title,text,items,cash:()=>S.money,close:()=>save(true)});
// ---------------- counters
const clock=async(h,t)=>{closeShop();me.freeze=true;await fade(true,600);W.hour=h;me.hp=me.stam=100;W.wet=0;await new Promise(r=>setTimeout(r,400));me.freeze=false;await fade(false,600);save(true);toast(t);};
const pies=home=>[{n:'A slice, eaten here',d:me.hp<100?'You feel better at once.':'You are not hungry. That has never stopped anyone.',p:home?0:4,b:home?'Eat':0,off:!home&&!can(4),f(){if(!home)pay(-4);me.hp=me.stam=100;emit('eat');}},
 {n:'Vlaai to throw',d:`You carry ${me.vlaai} of ${maxV()}.`,p:home?0:3,b:me.vlaai>=maxV()?'Full':home?'Take':0,off:me.vlaai>=maxV()||!home&&!can(3),f(){if(!home)pay(-3);me.vlaai++;}},
 {n:'Fill the bag',d:'As many as fit.',p:home?0:3*(maxV()-me.vlaai),b:me.vlaai>=maxV()?'Full':home?'Take':0,off:me.vlaai>=maxV()||!home&&!can(3*(maxV()-me.vlaai)),f(){if(!home)pay(-3*(maxV()-me.vlaai));me.vlaai=maxV();}}];
const clothes=()=>S.fits.map(id=>({n:FITS[id].n,d:FITS[id].d,b:S.fit===id?'On':'Wear',off:S.fit===id,f(){wear(id);}}));
function home(){shop('Bakkerij Fien','Downstairs it smells of cherries, upstairs of old books and dry roof beams.',()=>[...pies(true),
  {n:'Rest until morning',d:'The bells are included.',b:'Rest',f:()=>clock(8,'Eight o’clock. The oven has been on for hours.')},{n:'Rest until the afternoon',d:'',b:'Rest',f:()=>clock(14,'Two o’clock.')},{n:'Rest until dark',d:'The town looks good with its lamps on.',b:'Rest',f:()=>clock(20.5,'Half past eight. The lamps are on.')},
  ...(S.mine?[{n:`Your ${VT[S.mine.t].n}`,d:'Somebody from the garage brings it to the nearest street.',b:'Fetch',f(){closeShop();fetchMine();}}]:[]),...clothes()]);}
const bakery=()=>shop('Vlaai & Zo','Cherry, apricot, rice. Nothing else is needed.',()=>pies(false));
const party=()=>shop('Feestwinkel De Toeter','Open all year. Carnival is a state of mind.',()=>[{n:'Party popper',d:`You carry ${me.pop} of ${MAXP}. Makes people dance and officers sneeze.`,p:4,off:me.pop>=MAXP||!can(4),f(){pay(-4);me.pop++;}},{n:'Five of them',d:'',p:16,off:me.pop>MAXP-5||!can(16),f(){pay(-16);me.pop+=5;}},...buy(['feest'])]);
const buy=l=>l.map(id=>{const f=FITS[id],h=S.fits.includes(id);return{n:f.n,d:f.d,p:h?0:f.p,b:h?(S.fit===id?'On':'Wear'):0,off:h?S.fit===id:!can(f.p),f(){if(!h){pay(-f.p);S.fits.push(id);}wear(id);if(law.lv&&W.t-law.seeT>3){setWanted(0);toast('In other clothes nobody recognises you.');}}};});
const tailor=n=>shop(n,'Mirrors everywhere. New clothes also help if somebody is looking for you.',()=>[...buy(['wol','regen','fiets','nacht']),...S.fits.filter(i=>!['wol','regen','fiets','nacht'].includes(i)).map(id=>({n:FITS[id].n,d:FITS[id].d,b:S.fit===id?'On':'Wear',off:S.fit===id,f(){wear(id);}}))]);
const cafe=n=>shop(n,'Old mirrors, sand on the floor, and somebody who knows everything.',()=>[{n:'Coffee with a biscuit',d:'Good for tired legs.',p:3,off:!can(3),f(){pay(-3);me.stam=100;me.hp=Math.min(100,me.hp+40);}},{n:'Ask around',d:'Somebody marks three marl blocks on your map.',p:6,off:!can(6)||!hidden().length,f(){pay(-6);const l=hidden().sort((a,b)=>D2(BLOCKS[a].x,BLOCKS[a].z)-D2(BLOCKS[b].x,BLOCKS[b].z)).slice(0,3);S.tips=[...(S.tips||[]),...l];toast(`Marked on your map: ${l.map(i=>`<b>${BLOCKS[i].n}</b>`).join(', ')}`,7);}},{n:'Sit for three hours',d:'The world goes by. It always comes back.',p:9,off:!can(9),f(){pay(-9);clock((W.hour+3)%24,'Three hours later.');}}]);
const hidden=()=>BLOCKS.map((b,i)=>i).filter(i=>!S.blocks.includes(i)&&!(S.tips||[]).includes(i)&&!BLOCKS[i].lost);
// ---------------- garage
const PAINTS=[[.70,.11,.09],[.10,.24,.42],[.13,.36,.30],[.86,.84,.78],[.12,.12,.13],[.88,.66,.16],[.52,.54,.56],[.36,.15,.30]];
async function respray(){const v=me.car,c=copNear(v.x,v.z,60);if(law.lv&&c&&W.t-law.seeT<2){toast('Not while the police are watching.');return;}if(!can(60)){toast('That costs € 60.');return;}me.freeze=true;await fade(true);pay(-60);v.sprayed=1;let n;do n=pk(PAINTS);while(Math.hypot(n[0]-v.col[0],n[1]-v.col[1],n[2]-v.col[2])<.15);if(v.t!=='taxi'&&v.t!=='police')v.col=n;v.hp=100;v.pied=0;v.dead=false;if(law.lv)setWanted(0);if(v.t==='police'){v.siren=0;}emit('sprayed',v);await new Promise(r=>setTimeout(r,500));me.freeze=false;await fade(false);toast('New paint, straight panels, no questions.');save(true);}
function register(){const v=me.car;if(!can(120)){toast('That costs € 120.');return;}pay(-120);for(const c of cars)c.mine=false;v.mine=true;v.owner=null;S.mine={t:v.t,col:v.col.slice()};save(true);toast(`The papers say this ${v.s.n} is yours. Garages and Fien can fetch it for you.`,6);}
export function fetchMine(){if(!S.mine)return;for(const c of cars.slice())if(c.mine&&c!==me.car)kill(c);const r=road(me.x,me.z,e=>R.drive(e)&&D.e_c[e]>2&&D.e_c[e]<9,1.2,220);const v=mk(S.mine.t,r.x,r.z,r.a,{col:S.mine.col,mine:true,keep:true,hb:1});if(S.mine.boost)v.boost=S.mine.boost;hud.wp={x:r.x,z:r.z,y:v.y};toast(`Your <b>${v.s.n}</b> is waiting, ${Math.round(D2(r.x,r.z))} m from here.`);}
function garage(){shop('Garage De Moor','We fix it, we paint it, we have never seen you.',()=>[S.mine?{n:`Your ${VT[S.mine.t].n}`,d:'Brought to the door.',b:'Fetch',f(){closeShop();fetchMine();}}:{n:'No car of your own',d:'Drive one in here and we take care of the papers for € 120.',b:'Pity',off:true},{n:'Respray and repair',d:'Drive in with the car. € 60, and the police will look for another colour.',b:'Later',off:true}]);}
// ---------------- places with a door
const DOORS=[['fien','Bakkerij Fien: home',home,'m1'],['vlaai2','Shop: Vlaai & Zo',bakery],['vlaai3','Shop: Vlaai & Zo',bakery],['party','Shop: De Toeter',party],['kleding','Clothes: Atelier Zwaan',()=>tailor('Atelier Zwaan')],['kleding2','Clothes: De Naad',()=>tailor('De Naad')],['cafe','Café De Ster',()=>cafe('Café De Ster')],['cafe2','Café De Klok',()=>cafe('Café De Klok')]];
const MOOR=['moor','moor2','moor3','moor4','moor5'];
// ---------------- somebody to drive around
const spot=(r0,r1,x=me.x,z=me.z)=>{for(let k=0;k<40;k++){const a=rnd()*6.283,d=r0+rnd()*(r1-r0),n=road(x+Math.cos(a)*d,z+Math.sin(a)*d,e=>R.drive(e)&&D.e_c[e]>2&&D.e_c[e]<8&&R.main(D.e_a[e]),0,70);if(n.e<0)continue;const q=Math.hypot(n.x-x,n.z-z);if(q<r0*.8||q>r1*1.25)continue;const B=D.play;if(n.x<B[0]+60||n.x>B[2]-60||-n.z<B[1]+60||-n.z>B[3]-60)continue;const w=D.e_w[n.e]*.05+1.1,sx=n.x-(-Math.sin(n.a))*0+Math.sin(n.a)*w,sz=n.z+Math.cos(n.a)*w;const f=floorAt(sx,sz,terrain(sx,sz)+1.4,.6);if(f.water)continue;return{...n,px:sx,pz:sz,nm:D.e_nm[n.e]?D.names[D.e_nm[n.e]-1]:''};}return null;};
const TALK=['To $, please. No hurry. Well, some hurry.','$, please. My mother is waiting with soup.','Can you do $ in one piece? The last one could not.','$. And please not over the square again.','To $. I will close my eyes, it helps.','$, and if anybody asks, we never met.','To $. I have a cello. It is a small cello.','$, please. I missed the bus. The bus missed me too.'];
const TIPS=['Keep the change!','That was… quick.','Lovely. I will tell nobody.','My knees say thank you.'];
async function taxi(m){const v=me.car;let n=0,sum=0;v.oT=W.t;const out=()=>{if(me.car===v&&!v.dead){v.oT=W.t;return false;}return v.dead||W.t-v.oT>7||me.ko;};const stop=a=>()=>me.car===v&&D2(a.x,a.z)<9&&Math.hypot(v.vx,v.vz)<1.2;
  for(;;){const a=spot(90,300);if(!a){await m.wait(.5);continue;}const p=m.ped(undefined,a.px,a.pz,a.a+Math.PI/2,{immune:true,idle:'wave'});m.obj('Somebody is waving. Pick them up.');m.target(a.x,a.z,{r:4.5,arrow:undefined});m.extra({x:p.x,y:p.y,z:p.z,r:0,arrow:2.7,c:OCH});const mk_=m.marks[m.marks.length-1];if(await m.any(out,stop(a))===1)break;m.clear();mk_.off=true;p.idle=null;p.ai='goto';p.vt=2.6;p.gx=v.x;p.gz=v.z;p.gr=v.s.W/2+.7;const t=W.t+5;if(await m.any(out,()=>p.ai!=='goto'||W.t>t)===1)break;emit('board',v);p.hide=true;p.fixed=true;
    let b=null;for(let k=0;k<30&&!b;k++){const c=spot(280,1300);if(c&&c.nm)b=c;}if(!b)break;const d=D2(b.x,b.z);m.chat([TOM,pk(TALK).replace('$',b.nm)]);m.obj(`Drive to ${b.nm}`);m.target(b.x,b.z,{r:4.5});let tip=1,hp=v.hp;const T0=d/8+16;const r=await m.any(out,()=>{tip=Math.max(0,tip-W.dt/T0*.8);if(v.hp<hp-1){tip=Math.max(0,tip-(hp-v.hp)*.02);hp=v.hp;}meter('Tip',tip,tip<.25);p.x=v.x;p.z=v.z;p.y=v.y;return stop(b)();});meter(null);if(r===1)break;m.clear();const c=Math.cos(v.a),s=Math.sin(v.a);p.x=v.x+s*(v.s.W/2+.6);p.z=v.z+c*(v.s.W/2+.6);p.hide=false;p.fixed=false;m.freeP(p);n++;S.st.fares++;const f=Math.round(4+d*.016),q=Math.round(tip*(3+d*.010));sum+=f+q;pay(f+q,q>1?`fare with ${eur(q)} tip`:'fare, no tip');if(q>5)m.chat([TOM,pk(TIPS)]);await m.wait(1.2);}
  if(n>(S.best.taxi?S.best.taxi.v:0))S.best.taxi={v:n,txt:`${n} ${n===1?'fare':'fares'} in one shift`};card('Shift over',`${n} ${n===1?'passenger':'passengers'}, ${eur(sum)}`,{t:4});}
// ---------------- warm vlaai to the door; also used by the story
export async function deliver(m,o){const v=me.car;if(v&&o.own)m.guard(()=>v.dead||v.sink,'Your ride has had it.');for(let i=0;i<o.stops.length;i++){const s=o.stops[i],q=door(s.x,s.z,s.r||45),c=m.ped(s.look,q.x,q.z,q.a,{immune:true,face:null,idle:s.idle||'idle'});m.obj(`${i+1} of ${o.stops.length}: ${s.n}. ${s.d||''}`);m.target(q.x,q.z,{r:5.5,h:3});m.mk.r=6;const way=o.lim&&route(me.x,me.z,q.x,q.z,me.car?'wheels':'walk',me.y),lim=o.lim?o.lim(D2(q.x,q.z),way?way.len+Math.hypot(way.pts[way.pts.length-1][0]-q.x,way.pts[way.pts.length-1][1]-q.z):D2(q.x,q.z)*1.5):0;if(lim)m.timer(lim+(o.left||0),'');let done=false;
    for(;;){await m.until(()=>{const d=D2(c.x,c.z);if(me.car&&d<9.5&&!me.ko){m.prompt={k:'use',t:'Toss the box',i:'vlaai',f(){m.prompt=null;done=true;}};}else if(!me.car&&d<2.4){m.prompt={k:'use',t:'Hand it over',i:'vlaai',f(){m.prompt=null;done=true;}};}else m.prompt=null;if(m.time&&d<30)c.idle='wave';return done;});break;}
    const left=m.time?Math.max(0,m.time.t-W.t):0;o.left=Math.min(o.keepT??14,left*.5);m.noTime();m.clear();c.idle='idle';toss(c,()=>{});S.st.del++;emit('tick');if(s.pay)pay(s.pay);await m.wait(.75);if(s.say)for(const l of s.say)await m.say(l[0]||[s.w||s.n,'#EBDBB0',{p:140+rnd()*130,f:.9+rnd()*.25,s:1}],l[1]);else{c.fixed=false;say_(c,'like');}await m.wait(.2);}
  return true;}
import {say as say_} from './people.js';
async function round(m){const home_=POI.fien,st=[];let x=me.x,z=me.z;for(let i=0;i<4;i++){let q=null;for(let k=0;k<30&&!q;k++){const a=rnd()*6.283,d=130+rnd()*330,n=nearest(x+Math.cos(a)*d,z+Math.sin(a)*d,e=>D.e_c[e]>=5&&D.e_c[e]<=9&&D.e_nm[e]>0&&R.cart(e),60);if(n&&!waterAt(n.x,n.z)&&Math.abs(n.x)<1700&&Math.abs(n.z)<2500){q=door(n.x,n.z,40);q.nm=D.names[D.e_nm[n.e]-1];}}if(q){st.push({x:q.x,z:q.z,n:q.nm,r:20,pay:9});x=q.x;z=q.z;}}
  const t0=W.t;await deliver(m,{stops:st,own:true,lim:(d,l)=>15+l/7.2,keepT:10});const t=W.t-t0;pay(18,'round finished');if(!S.best.round||t<S.best.round.v)S.best.round={v:t,txt:`four doors in ${t.toFixed(0)} seconds`};}
// ---------------- races
const RACES={
 r1:{at:()=>[POI.koerier.x,POI.koerier.z],title:'Rondje Wyck',veh:'scooter',small:true,pts:[[300,-886],[172,-800],[196,-660],[330,-650],[330,-520],[240,-380],[440,-470],[430,-650],[352,-840],[540,-880]],n:3,top:[17.5,16.6,15.8]},
 r2:{at:()=>[-1010,-330],title:'Singel sprint',veh:'car',to:[352,-1040],k:8,n:3,top:[28,26,24]},
 r3:{at:()=>[BOAT.x,BOAT.z],title:'Maas Cup',veh:'sloop',pts:[-1010,-1330,-1010,-660,-400,-660],n:3,top:[7.9,7.5,7]}};
export const BOAT={x:-24,z:-688,a:1.57,qx:-31,qz:-688};   // moored below Het Bat; the exact edge is looked up at the start
const medal=p=>['Gold','Silver','Bronze'][p-1]||null;
/** line up for a race: gives the player a ride if needed, and rivals beside and behind */
export async function grid(m,o){let v=me.car;const small=o.veh==='scooter',boat=o.veh==='sloop';if((small||boat)&&(!v||v.t!==o.veh||o.fresh)){await m.fade(async()=>{const s=boat?{x:BOAT.x,z:BOAT.z,a:BOAT.a}:road(o.x,o.z,e=>D.e_c[e]>4&&D.e_c[e]<10,.6,80);if(me.car)leave(true);const near_=cars.find(c=>c.t===o.veh&&!c.dead&&Math.hypot(c.x-s.x,c.z-s.z)<2.5);if(near_)kill(near_);v=m.veh(o.veh,s.x,s.z,o.a??s.a,{col:[.70,.12,.10]});me.x=v.x;me.z=v.z;me.y=v.y;seat(v);cam.yaw=v.a;cam.snap=true;});}
  const riv=[],c=Math.cos(v.a),s=Math.sin(v.a);for(let i=0;i<o.n;i++){const q=(i+1)*(boat?4:small?1.3:2.4)*(i%2?-1:1)*.8,b=-(i+1)*(small?1.6:boat?3:5.4);const x=v.x+c*b+s*q*.6,z=v.z-s*b+c*q*.6;const w=o.who&&o.who[i]||(small?citizen(rnd,W.winter):undefined);const r=m.veh(small?'scooter':boat?'sloop':pk(['hatch','sedan','sport','estate']),x,z,v.a,{col:PAINTS[(i*3+1)%8],who:w});r.top=o.top[i];riv.push(r);}return{v,riv};}
/** cars line up in two rows on the road itself: L is the line to drive, the race starts d0 metres along it */
async function gridRoad(m,r,L){const v=me.car,riv=[],s=[0];for(let i=1;i<L.length;i++)s.push(s[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));const at=(d,o)=>{let i=1;while(i<L.length-1&&s[i]<d)i++;const a=L[i-1],b=L[i],t=(d-s[i-1])/(s[i]-s[i-1]||1),h=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,n=nearest(x,z,e=>R.drive(e),8)||{x,z};return[n.x+Math.sin(h)*o,n.z+Math.cos(h)*o,h];},d0=66;
  await m.fade(async()=>{for(const c of cars.slice()){if(c===v||c.keep)continue;const n=at(d0-8,0);if(Math.hypot(c.x-n[0],c.z-n[1])<34)kill(c);}const p=at(d0-8,-1.75);v.x=p[0];v.z=p[1];v.a=p[2];v.y=floorAt(p[0],p[1],v.y+3,1.2).h;v.vx=v.vz=v.w=v.u=0;v.rest=0;me.x=v.x;me.z=v.z;me.y=v.y;cam.yaw=v.a;cam.snap=true;for(let i=0;i<r.n;i++){const q=at(d0-[0,0,8][i],[-1.75,1.75,1.75][i]);const c=m.veh(['sport','sedan','hatch'][i],q[0],q[1],q[2],{col:PAINTS[(i*3+1)%8]});c.top=r.top[i];riv.push(c);}});
  let i0=0;while(i0<L.length-1&&s[i0]<d0)i0++;const P=L.slice(i0),T=s[L.length-1]-s[i0],ends=[];for(let k=1;k<=r.k;k++){let j=ends.length?ends[ends.length-1]:0;while(j<P.length-1&&s[i0+j]-s[i0]<T*k/r.k-.01)j++;ends.push(j);}return{v,riv,path:P,ends};}
async function racing(m,id){const r=RACES[id];let L=null;if(r.to){const q=route(r.at()[0],r.at()[1],r.to[0],r.to[1],'drive');L=lane(q);}const{v,riv,path,ends}=L?await gridRoad(m,r,L):await grid(m,{veh:r.veh,x:r.at()[0],z:r.at()[1],n:r.n,top:r.top,who:r.veh==='scooter'?[LK.bibi]:r.veh==='sloop'?[LK.nol,LK.goon(0),LK.bibi]:null});const small=r.veh==='scooter';
  const w=law.off;law.off=true;const{pos,t}=await race(m,{pts:L?ends.map(j=>path[j]):r.veh==='sloop'?r.pts.map(z=>[0,z]):r.pts,path,ends,rivals:riv,car:v,small:small,txt:r.title});law.off=w;const md=medal(pos);const prize=[180,90,45][pos-1]||0;const b=S.best[id];if(!b||t<b.v)S.best[id]={v:t,p:Math.min(pos,b?b.p:9),txt:`${medal(Math.min(pos,b?b.p:9))||'no medal'}, ${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`};else if(pos<b.p){b.p=pos;b.txt=`${medal(pos)||'no medal'}, ${Math.floor(b.v/60)}:${String(Math.floor(b.v%60)).padStart(2,'0')}`;}if(prize)pay(prize);card(md?md+'!':`Number ${pos}`,`${r.title}, ${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}${prize?', '+eur(prize):'. The first three get paid.'}`,{t:5,bad:!md});}
// ---------------- the list
export const LIST={mini:80,estate:110,suv:120,van:130,taxi:140,bus:220,police:260,sport:320};
export const YARD={x:-930,z:-2050};
function hand(){const v=me.car,p=LIST[v.t];leave(true);S.list[v.t]=1;v.keep=false;v.locked=true;v.hb=1;setTimeout(()=>{if(!v.gone&&v!==me.car)kill(v);},6000);const n=Object.keys(S.list).length,N=Object.keys(LIST).length;pay(p,`for a ${v.s.n}`);if(law.lv)setWanted(0);if(n>=N){pay(1200,'for the whole list');S.mine={t:'sport',col:S.mine&&S.mine.t==='sport'?S.mine.col:[.72,.08,.07],boost:1.3};card('The list is done','Nöl’s friend has tuned your Sjeng GT. Garages and Fien can fetch it.',{t:6});}else toast(`Nöl crosses out <b>${n} of ${N}</b>. Still looking for: ${Object.keys(LIST).filter(k=>!S.list[k]).map(k=>VT[k].n).join(', ')}.`,8);save(true);}
// ---------------- the fair
let ride=null;
function wheelRide(){pay(-3);const k=lowest();ride={k:'wheel',g:k,t:0,yaw:-Math.PI/2,pit:-.12,x:me.x,z:me.z,y:me.y,a:me.a,p:{}};me.freeze=true;me.hide=true;emit('board',{s:{}});cam.script=dt=>{if(!ride)return null;ride.yaw-=inp.lx;ride.pit=cl(ride.pit-(cam.inv?-1:1)*inp.ly,-1.1,.6);ride.yaw-=inp.x*dt*1.2;ride.pit=cl(ride.pit+inp.y*dt*.7,-1.1,.6);const g=gondolaPos(ride.g,ride.p),y=g.y-.55,sd=-Math.sin(ride.yaw);return{x:g.x+Math.cos(ride.yaw)*.45,y,z:g.z+sd*1.55,tx:g.x+Math.cos(ride.yaw)*10,ty:y+Math.tan(ride.pit)*10,tz:g.z+sd*10,fov:G.cam.aspect<1?68:58};};toast('Look around. The wheel goes round in a good minute.');}
function caroRide(){pay(-2);let b=0,bd=9;for(let i=1;i<14;i+=2){const a=i/14*6.283+CARO.a,d=D2(CARO.x+Math.cos(a)*4.35,CARO.z+Math.sin(a)*4.35);if(d<bd){bd=d;b=i;}}ride={k:'caro',g:b,t:0,x:me.x,z:me.z,y:me.y,a:me.a};me.freeze=true;me.idle='scoot';emit('board',{s:{}});}
function off(){const r=ride;ride=null;cam.script=null;cam.snap=true;me.hide=false;me.freeze=false;me.idle=null;place(r.x,r.z,r.a,r.y+.5);cam.yaw=r.a;emit('leave',{s:{}});}
function rideOn(dt){const r=ride;r.t+=dt;if(r.k==='wheel'){const g=gondolaPos(r.g,r.p);me.x=g.x;me.z=g.z;me.y=g.y-2.1;me.vy=0;me.air=0;me.vx=me.vz=0;if(r.t>Math.PI*2/WHEEL.w)off();}else{const a=r.g/14*6.283+CARO.a;me.x=CARO.x+Math.cos(a)*4.35;me.z=CARO.z+Math.sin(a)*4.35;me.y=CARO.y+.62+Math.sin(W.t*1.7+r.g*2.1)*.22;me.a=-a-Math.PI/2;me.vx=me.vz=me.vy=0;me.v=0;me.air=0;if(cam.idle>1)cam.yaw=me.a-.5;if(r.t>40)off();}}
// ---------------- postcards
let pic=null;
/** straight after the picture has been drawn */
export function afterDraw(){if(!pic)return;const o=pic;pic=null;try{const c=G.r.domElement,w=300,h=220,q=document.createElement('canvas');q.width=w;q.height=h;const s=Math.min(c.width/w,c.height/h),sw=w*s,sh=h*s;q.getContext('2d').drawImage(c,(c.width-sw)/2,(c.height-sh)/2,sw,sh,0,0,w,h);keepPic(o,q.toDataURL('image/jpeg',.74));}catch(e){console.warn(e);}}
/** the camera angle at which w degrees fill the width of the 300 x 220 picture cut from the middle of the screen */
const cardFov=w=>{const t=Math.tan(w*Math.PI/360),q=G.cam.aspect;return Math.min(88,Math.atan(q<300/220?t/q:t*220/300)*360/Math.PI);};
const cardJob=c=>({id:'card_'+c.id,title:c.n,side:true,quiet:true,run:async m=>{const T=c.t;me.act=null;const a=Math.atan2(-(T[2]-me.z),T[0]-me.x);await finder(m,{from:()=>[me.x,me.y+1.62,me.z],yaw:a+.012*c.w,pitch:.02,fov:cardFov(c.w),max:2,targets:[{x:T[0],y:T[1],z:T[2],n:c.n,r:.12}],verb:'Hold still',hint:`Aim at: ${c.n}`,hold:.7,found:()=>{pic=c.id;}});await m.wait(.35);if(!S.cards.includes(c.id)){S.cards.push(c.id);pay(15);toast(`Postcard <b>${S.cards.length} of ${CARDS.length}</b>: ${c.n}`,5);if(S.cards.length===CARDS.length){pay(250);card('All the postcards','An uncle in Heerlen wants to publish them.',{t:5});}}}});
// ---------------- things that always stand somewhere
export const SPOTS=[{t:'scooter',x:-250,z:-690,col:[.13,.40,.38]},{t:'scooter',x:612,z:-842,col:[.80,.62,.16]},{t:'bike',x:640,z:-866,col:[.15,.15,.16]},{t:'bike',x:-502,z:-860,col:[.60,.14,.12]},{t:'bakfiets',x:-388,z:-1020,col:[.18,.34,.52]},{t:'taxi',x:652,z:-862,col:[.10,.10,.11],road:1},{t:'vlaaikar',x:-128,z:-712,col:[.93,.90,.80],need:'m1'},{t:'vlaaikar',x:-152,z:-716,col:[.74,.13,.10],need40:1,boost:1.75},{t:'sport',x:-560,z:-900,col:[.87,.86,.83],road:1},{t:'sloop',boat:1,col:[.86,.83,.74]},{t:'bus',x:560,z:-905,col:[.75,.12,.10],road:1},{t:'truck',x:-1000,z:-1960,col:[.82,.80,.74],road:1}];
let spT=0;function spots(dt){spT-=dt;if(spT>0)return;spT=1.1;SPOTS.forEach(s=>{if(s.off||s.need&&!S.done[s.need]||s.need40&&S.blocks.length<40)return;const d=D2(s.x,s.z);if(s.v&&(s.v.gone||s.v.dead||Math.hypot(s.v.x-s.x,s.v.z-s.z)>25)){s.v.keep=s.v===me.car;s.v=null;s.at=W.t+150;}if(s.v&&d>260&&s.v!==me.car){kill(s.v);s.v=null;return;}if(!s.v&&d<210&&!(s.at>W.t)&&(d>55&&!inView(s.x,s.z)||!s.once||d>90)){s.once=1;if(cars.some(c=>Math.hypot(c.x-s.x,c.z-s.z)<3.2))return;s.v=mk(s.t,s.x,s.z,s.a||0,{col:s.col,keep:true,hb:1,y0:s.y0});if(s.boost)s.v.boost=s.boost;}});}
// ---------------- the list for the menu and what to offer here
const J=(id,title,about,o)=>({id,title,about,...o});
export const JOBS=[J('taxi','Taxi','Get into any taxi, stand still and start a shift. Fast and gentle gets tips.',{at:()=>({x:652,z:-862})}),J('round','Warm round','Four doors with the vlaaikar, against the clock.',{need:'m2',at:()=>POI.fien}),J('r1','Rondje Wyck','Scooter race against Bibi and friends.',{need:'m3',at:()=>({x:RACES.r1.at()[0],z:RACES.r1.at()[1]})}),J('r2','Singel sprint','Bring a car to the Tongerseplein. Over the Kennedybrug to the station side, no rules worth mentioning.',{need:'m4',at:()=>({x:-1010,z:-330})}),J('r3','Maas Cup','Three sloops, one river.',{need:'m6',at:()=>({x:BOAT.qx,z:BOAT.qz})}),J('list','Nöl’s list','Eight kinds of vehicle for a friend of a friend, at the yard in Bosscherveld.',{need:'m4',at:()=>YARD}),J('fair','The fair','A Ferris wheel and a merry-go-round on the Vrijthof.',{at:()=>WHEEL})];
const OPEN=j=>!j.need||S.done[j.need];
let WX,WZ;
export function initJobs(){initFinds();wear(S.fit);for(let x=-44;x<0;x+=.25)if(waterAt(x,BOAT.z)!==null){BOAT.x=x+2;BOAT.qx=x-1.3;break;}WX=WHEEL.x;WZ=WHEEL.z+3.2;
  for(const s of SPOTS){if(s.boat){Object.assign(s,{x:BOAT.x,z:BOAT.z,a:BOAT.a});continue;}if(s.road){const r=road(s.x,s.z,e=>R.drive(e)&&D.e_c[e]>2&&D.e_c[e]<9,0,90);const w=r.e>=0?Math.max(0,D.e_w[r.e]*.05-1.1):0;s.x=r.x+Math.sin(r.a)*w;s.z=r.z+Math.cos(r.a)*w;s.a=r.a;}else{const f=free(s.x,s.z,{r:VT[s.t].two?.6:1.4});if(f){s.x=f.x;s.z=f.z;}const n=nearest(s.x,s.z,e=>D.e_c[e]<13,40);s.a=n?Math.atan2(-n.dz,n.dx):0;}}
  const y=nearest(YARD.x,YARD.z,e=>R.drive(e)&&D.e_c[e]>4,120);if(y){YARD.x=y.x;YARD.z=y.z;}
  hud.blips=all=>{const o=[],put=(x,z,k,n,d,e)=>{if(all||e||D2(x,z)<250)o.push({x,z,k,n,d,edge:e,s:e?10:8});};const M=mission();if(M)for(const k of M.marks)if(!k.off&&k.dot!==false)o.push({x:k.x,z:k.z,k:'dot',s:6,edge:1,c:`rgb(${k.c.map(q=>q*255|0)})`,n:''});
    if(!M)for(const s of nextStory()){const a=s.at();put(a.x,a.z,'star',s.title,s.who,1);}
    if(!M||all){for(const[id,n,,q]of DOORS){if(q&&!S.done[q])continue;const p=POI[id];put(p.x,p.z,id==='fien'?'bed':id==='party'?'horn':id.startsWith('kl')?'shirt':id.startsWith('ca')?'cup':'pie',p.name);}for(const id of MOOR)put(POI[id].x,POI[id].z,'wrench',POI[id].name,'Respray and repair');put(WHEEL.x,WHEEL.z,'wheel','The fair');for(const j of JOBS)if(OPEN(j)&&['r1','r2','r3'].includes(j.id)){const a=j.at();put(a.x,a.z,'flag',j.title,j.about);}if(S.done.m4)put(YARD.x,YARD.z,'job','Nöl’s yard');put(BOAT.qx,BOAT.qz,'anchor','A sloop');
      for(const c of CARDS)if(!S.cards.includes(c.id))put(c.x,c.z,'view',c.n,'Postcard');}
    BLOCKS.forEach((b,i)=>{if(b.lost)return;const got=S.blocks.includes(i);if(got){if(all)o.push({x:b.x,z:b.z,k:'block',s:5,c:'#8E8468',n:b.n});}else if((S.tips||[]).includes(i)||D2(b.x,b.z)<120)o.push({x:b.x,z:b.z,k:'block',s:8,n:'Marl block'});});return o;};
  on('emptyBag',()=>{});on('empty',()=>toast(me.item==='pop'?'No poppers left. De Toeter sells them.':'No vlaai left. Any bakery has more.'));}
let still=0;
/** what the button offers at this spot, if nothing in the story does */
export function jobPrompt(){const v=me.car;if(ride)return{k:'enter',t:'Get off',i:'out',f:off,solo:true};if(mission())return null;
  if(v){if(still<.5)return null;for(const id of MOOR){const p=POI[id];if(D2(p.x,p.z)<13&&!v.s.boat&&!v.s.ped){if((law.lv||v.hp<96||!v.mine&&!v.sprayed))return{k:'use',t:law.lv?'Respray, lose the police (€ 60)':'Respray and repair (€ 60)',i:'star',f:respray};if(!v.mine&&!v.s.boat)return{k:'use',t:'Make it yours (€ 120)',i:'star',f:register};}}
    if(law.lv)return null;if(S.done.m4&&D2(YARD.x,YARD.z)<13&&LIST[v.t]&&!S.list[v.t])return{k:'use',t:`Hand over the ${v.s.n} (${eur(LIST[v.t])})`,i:'star',f:hand};
    if(OPEN(JOBS[3])&&D2(-1010,-330)<22&&!v.s.two&&!v.s.boat&&v.s.W>1.5&&v.t!=='bus'&&v.t!=='truck')return{k:'use',t:'Race: Singel sprint',i:'star',f:()=>run(DEF.r2)};
    if(v.t==='taxi')return{k:'use',t:'Start taxi work',i:'talk',f:()=>run(DEF.taxi)};if(v.t==='vlaaikar'&&S.done.m2)return{k:'use',t:'Start a warm round',i:'vlaai',f:()=>run(DEF.round)};if(v.t==='sloop'&&S.done.m6&&D2(BOAT.x,BOAT.z)<60)return{k:'use',t:'Race: Maas Cup',i:'star',f:()=>run(DEF.r3)};return null;}
  if(me.swim)return null;for(const[id,t,f,q]of DOORS){const p=POI[id];if((!q||S.done[q])&&D2(p.x,p.z)<2.7)return{k:'use',t,i:'in',f};}
  for(const id of MOOR)if(D2(POI[id].x,POI[id].z)<3)return{k:'use',t:'Garage De Moor',i:'in',f:garage};
  if(D2(WX,WZ)<4.2&&can(3))return{k:'use',t:'Ride the wheel (€ 3)',i:'star',f:wheelRide};if(D2(CARO.x,CARO.z)<8.2&&can(2))return{k:'use',t:'Pick a horse (€ 2)',i:'star',f:caroRide};
  if(OPEN(JOBS[2])&&D2(...RACES.r1.at())<3.4)return{k:'use',t:'Race: Rondje Wyck',i:'star',f:()=>run(DEF.r1)};
  for(const c of CARDS)if(Math.hypot(c.x-me.x,c.z-me.z)<2.4&&Math.abs((c.y??me.y)-me.y)<3)return{k:'use',t:S.cards.includes(c.id)?'Take the postcard again':'Take a postcard',i:'cam',f:()=>run(cardJob(c))};return null;}
jobPrompt.car=true;
export const DEF={taxi:{id:'taxi',title:'Taxi',side:true,run:taxi},round:{id:'round',title:'Warm round',side:true,run:round,card:true,end:'All delivered!'},r1:{id:'r1',title:'Rondje Wyck',side:true,run:m=>racing(m,'r1')},r2:{id:'r2',title:'Singel sprint',side:true,run:m=>racing(m,'r2')},r3:{id:'r3',title:'Maas Cup',side:true,run:m=>racing(m,'r3')}};
let cm=null;
export function jobsUpdate(dt){const v=me.car;still=v&&Math.hypot(v.vx,v.vz)<1.2?still+dt:0;if(ride){rideOn(dt);if(ride&&(me.ko||pressed('jump')))off();}spots(dt);if(!mission()&&!ride)findsUpdate();else if(!ride&&!me.freeze)findsUpdate();if(pressed('radio')&&v)nextStation();me.longrun=S.blocks.length>=10;}
export const riding=()=>!!ride;
const cardMk=new Map();
import {mark,unmark} from './mark.js';
export function drawJobs(){drawFinds();const M=mission();if(M)for(const b of M.props)if(!b.off)boxes.push([b.x,b.y,b.z,b.a||0,b.p||0,b.r||0,b.s||1,b.k]);for(const c of CARDS){let m=cardMk.get(c.id);const show=!M&&!S.cards.includes(c.id)&&D2(c.x,c.z)<160;if(show&&!m){m=mark({x:c.x,y:c.y??terrain(c.x,c.z),z:c.z,r:1.0,c:TEAL,h:1.6});cardMk.set(c.id,m);}else if(!show&&m){unmark(m);cardMk.delete(c.id);}}}
