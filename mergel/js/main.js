// Start-up, title screen, the frame loop and picture quality.
import {loadWorld,worldUpdate,resize,draw,setSky,sky,G,U,D,terrain,BYTES,jump as goTo,city} from './world.js';
import {W,on,emit,cl} from './bus.js';
import {T,compileAll} from './gfx.js';
import {initFx,fxUpdate} from './fx.js';
import {initVeh,drawVeh,stepVeh,cars} from './veh.js';
import {trafficUpdate,initRail,railUpdate,initBoats,boatsUpdate} from './traffic.js';
import {initPeople,peopleUpdate,drawPeople,fillStart,peds} from './people.js';
import {initInput,readInput,endInput,inp,pressed,press,lockMouse,unlockMouse} from './input.js';
import {me,cam,place,playerUpdate,camUpdate,board,boardable,leave} from './player.js';
import {initPolice,policeUpdate,law} from './police.js';
import {initMarks,drawMarks} from './mark.js';
import {hud,initHud,hudFrame,showHud,openMenu,closeMenu,closeShop,showKeys,fade,toast,$,cash,hideCard} from './hud.js';
import {S,SET,carry,carryIn,loadSet,saveSet,hasSave,setState,save,FRESH,G_,initRules,rules,run,mission,busy} from './game.js';
import {initJobs,jobsUpdate,jobPrompt,drawJobs,afterDraw,wear,riding} from './jobs.js';
import {foesUpdate} from './foes.js';
import {STORY,initStory,storyPrompt,storyUpdate} from './story.js';
import {initPages,TITLE_PAGES} from './pages.js';
import {fairUpdate} from './fair.js';
import {initWeather,weather} from './weather.js';
import {initAudio,audioFrame,startAudio,muteAll} from './audio.js';
import {roomsUpdate,roomsView} from './rooms.js';
import {campusUpdate,campusPrompt,initCampus} from './campus.js';
const phone=matchMedia('(pointer:coarse)').matches,mem=navigator.deviceMemory||(phone?4:8);
const Q={
 low:{aa:false,shq:1,shA:1024,shB:1024,rN:42,rF:260,fog:1.25,tex:256,aniso:2,leaf:1,treeN:26,treeM:120,prop:70,lamp:150,car:130,carN:18,glow:260,ground:170,detail:62,traffic:14,bikes:5,riders:14,peds:26,crowdN:26,crowdF:60,dpr:1.5,min:.62,slow:1},
 mid:{aa:true,shq:1,shA:1536,shB:1536,rN:50,rF:320,fog:1.1,tex:512,aniso:4,leaf:1,treeN:36,treeM:150,prop:85,lamp:180,car:160,carN:24,glow:320,ground:200,detail:82,traffic:20,bikes:8,riders:20,peds:42,crowdN:44,crowdF:90,dpr:2,min:.75},
 high:{aa:true,shq:2,shA:2048,shB:2048,rN:62,rF:400,fog:1,tex:512,aniso:8,leaf:1,treeN:55,treeM:220,prop:120,lamp:240,car:220,carN:34,glow:420,ground:260,detail:120,traffic:34,bikes:13,riders:26,peds:78,crowdN:80,crowdF:160,dpr:2,min:.7}};
let q=null,raf=0,mode='load',frame=0,scale=1,hold=0;export const st=()=>({q,mode,scale,frame});
const url=new URLSearchParams(location.search);
// ---------------- picture size follows what the device can keep up with
const ms={l:[],t:0,up:0};
let stale=false;        // the canvas is empty after a change of size
function fit(){const w=innerWidth,h=innerHeight;if(!w||!h||!q)return;const d=Math.min(devicePixelRatio||1,q.dpr),mx=Math.sqrt(q.px/(w*h));resize(w,h,Math.max(.5,Math.min(d,mx)*scale));stale=true;}
function pace(t){if(t>250||document.hidden)return;ms.l.push(t);if(ms.l.length<45)return;const l=ms.l.sort((a,b)=>a-b),m=l[l.length*.6|0];ms.l=[];if(mode!=='play'&&mode!=='title')return;
  if(m>23.5){if(scale>q.min){scale=Math.max(q.min,scale*(m>34?.80:.9));fit();ms.up=0;}else if(!q.cut&&m>30){q.cut=1;q.traffic*=.7;q.peds*=.65;q.bikes*=.6;q.treeN*=.7;q.treeM*=.8;q.prop*=.8;q.detail*=.75;q.bigR=1;W.propsDirty=true;}}
  else if(m<17.6&&scale<1){if(++ms.up>5){ms.up=0;scale=Math.min(1,scale*1.07);fit();}}else ms.up=0;}
// ---------------- one step of the world
const DAY=1/62;     // hours per second: a day lasts about 25 minutes
function step(dt){W.t+=dt;W.dt=dt;if(!hold)W.hour=(W.hour+dt*DAY)%24;trafficUpdate(dt,q,peds,me);foesUpdate(dt);stepVeh(dt);boatsUpdate(dt);playerUpdate(dt);policeUpdate(dt);W.px=me.x;W.py=me.y;W.pz=me.z;W.gy=me.y;W.vx=me.vx;W.vz=me.vz;peopleUpdate(dt,q,me,frame);rules(dt);storyUpdate(dt);jobsUpdate(dt);campusUpdate(dt);}
function actions(){hud.prompt=null;if(mode!=='play')return;if(pressed('pause')&&!hud.menu){openMenu('map');return;}if(pressed('map')){openMenu('map');return;}if(pressed('phone')){openMenu('jobs');return;}if(pressed('unlock')&&!hud.menu&&!me.freeze){openMenu('map');return;}
  if(riding()){const p=jobPrompt();hud.prompt=p;if(p&&(pressed('ctx')||pressed('use')||pressed('enter')))p.f();return;}if(me.freeze||me.ko||me.busy||busy())return;let p=null,b=null;const M=mission();if(M&&M.prompt)p=M.prompt;else if(!me.car||jobPrompt.car){p=storyPrompt()||campusPrompt()||jobPrompt();}
  if(!me.car&&!p||!me.car&&p&&!p.solo){b=boardable();if(b&&!p){const n=b.v?b.v.s.n:VTN(b.t);p={k:'enter',t:(b.v&&b.v.s.two?'Ride: ':'Get in: ')+n,i:'in',f:()=>board(b)};}}
  hud.prompt=p;const go=pressed('ctx')||p&&pressed(p.k==='enter'?'enter':'use');if(go&&p){p.f();return;}
  if(pressed('enter')){if(me.car){if(!(M&&M.stayIn)){leave();}else toast(M.stayIn);}else{b=b||boardable();if(b)board(b);}}}
import {VT} from './veh.js';const VTN=t=>VT[t].n;
const foc=new T.Vector3();
function render(dt){roomsView(me);sky.hour=W.hour;weather(dt);setSky();W.night=sky.night;worldUpdate(me.x,me.z,q,frame,16);fxUpdate(dt);drawVeh(q);const ex=me.hide||!cam.script&&cam.d<.8?[]:me.car&&!(me.car.s.two||me.car.s.boat)?[]:me.car?[]:[me];drawPeople(ex);railUpdate(dt);fairUpdate(dt);drawJobs();drawMarks();U.uTime.value=W.t;foc.set(W.cx+(me.x-W.cx)*.6+W.cdx*q.rN*.42,me.y,W.cz+(me.z-W.cz)*.6+W.cdz*q.rN*.42);draw(foc);afterDraw();}
let last=0;
function loop(now){raf=requestAnimationFrame(loop);const real=Math.min(1000,now-last);last=now;if(!hud.menu)pace(real);let dt=Math.min(.1,real/1000);if(hud.menu||document.hidden){if(pressed('pause')||pressed('map')&&hud.menu==='map')hud.menu==='shop'?closeShop():closeMenu();hudFrame(dt);endInput();if(stale&&hud.menu!=='shop'&&!document.hidden){stale=false;render(0);}if(hud.menu!=='map'&&frame%3===0||hud.menu==='shop')idle(0);audioFrame(0);frame++;return;}
  if(mode==='title'){fly(dt);audioFrame(dt);return;}if(mode!=='play'){audioFrame(dt);endInput();return;}
  readInput(dt);inp.drive=!!me.car;actions();const n=Math.max(1,Math.ceil(dt/.034));for(let i=0;i<n;i++){step(dt/n);if(i<n-1){inp.P.delete('jump');inp.P.delete('hit');inp.P.delete('throw');inp.P.delete('item');inp.P.delete('lamp');}}roomsUpdate(dt,me,peds);camUpdate(dt);render(dt);stale=false;hudFrame(dt);audioFrame(dt);frame++;endInput();}
function idle(dt){if(hud.menu==='shop')render(dt);}
// ---------------- the flight behind the title
const TOUR=[[-190,62,-600,-560,24,-800,20],[330,46,-760,-120,12,-880,18],[-420,30,-950,-560,34,-790,17],[-60,26,-1330,-20,4,-900,20],[-950,96,560,-400,22,-800,22]];let ft=0,fi=0;
function fly(dt){ft+=dt;const s=TOUR[fi],n=s[6];if(ft>n){ft=0;fi=(fi+1)%TOUR.length;return fly(.001);}const u=ft/n,k=u*u*(3-2*u)*.5+u*.5;const x=s[0]+(s[3]-s[0])*k*.30,z=s[2]+(s[5]-s[2])*k*.30,y=Math.max(terrain(x,z)+9,s[1]-k*7);W.t+=dt;W.dt=dt;me.x=x+(s[3]-x)*.35;me.z=z+(s[5]-z)*.35;W.px=me.x;W.pz=me.z;W.py=me.y=terrain(me.x,me.z);W.vx=W.vz=0;trafficUpdate(dt,q,peds,null);stepVeh(dt);boatsUpdate(dt);peopleUpdate(dt,q,{x:1e6,z:1e6},frame);cam.script=()=>({x,y,z,tx:s[3],ty:s[4]+2,tz:s[5],fov:G.cam.aspect<1?64:46});roomsUpdate(dt,me,peds);camUpdate(dt);render(dt);frame++;}
// ---------------- start
const MSG={dl:'Fetching the city',unpack:'Unrolling the map',paint:'Mixing brick, marl and blue stone',ground:'Laying the squares',water:'Filling the Maas',bridges:'Putting up the bridges',marks:'Building the towers',trees:'Planting 40,000 trees',walls:'Checking every wall',streets:'Naming the streets',houses:'Building 41,000 houses',pave:'Laying cobbles',ready:'Letting everyone out'};
const bar=(p,k,b)=>{$('load').querySelector('i').style.transform=`scaleX(${p})`;$('lmsg').textContent=k==='dl'?`${MSG.dl}: ${(b/1048576).toFixed(1)} of ${(BYTES/1048576).toFixed(1)} MB`:MSG[k]||'';};
function trouble(t,e){console.error(e);$('load').hidden=false;$('start').hidden=true;$('lmsg').innerHTML='';const p=document.createElement('span');p.textContent=t+' ';$('lmsg').appendChild(p);const b=document.createElement('button');b.className='alt';b.textContent='Try again';b.onclick=()=>location.reload();$('lmsg').appendChild(b);}
async function boot(){loadSet();const cv=$('gl');const m=new Date().getMonth();const winter=url.has('season')?url.get('season')==='winter':SET.season?SET.season==='winter':m===11||m===0;W.winter=winter;
  const tier=url.get('q')||(SET.detail!=='auto'?SET.detail:phone?(mem<=2?'low':'mid'):(navigator.hardwareConcurrency||4)<4?'mid':'high');q=W.q=G_.q={...Q[tier]};q.px=tier==='low'?.9e6:tier==='mid'?1.7e6:3.4e6;q.tier=tier;
  $('bseason').textContent=winter?'Season: winter':'Season: autumn';$('bseason').onclick=()=>{SET.season=winter?'autumn':'winter';saveSet();location.search='';location.reload();};
  const sv=hasSave();const sx=sv?sv.x:-300,sz=sv?sv.z:-800;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);save(true);$('title').classList.remove('out','live');trouble('The picture was interrupted by the device.',new Error('context lost'));});
  try{await loadWorld(cv,q,{x:TOUR[0][3],z:TOUR[0][5],winter,near:520},bar);}catch(e){return trouble(/WebGL/i.test(e.message)?'This browser cannot show 3D pictures (WebGL 2).':'Loading did not finish.',e);}
  scale=phone?.9:1;fit();addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,250));if(visualViewport)visualViewport.addEventListener('resize',fit);
  initFx();initVeh(q);initRail();initBoats();initPeople(q);initPolice();initMarks();initWeather();initRules();initHud();initInput(cv,document.body);initStory();initJobs();initCampus();initPages();inp.sens=SET.sens;inp.haptic=SET.haptic;
  if(winter){W.snow=sky.snow=1;W.grip=.86;}W.hour=16.6;me.hide=true;me.x=-400;me.z=-800;me.y=5;place(-500,-840,0);setSky();
  bar(1,'ready');fly(.02);fillStart(q,q.peds*.7);await new Promise(r=>setTimeout(r,30));
  $('load').hidden=true;$('start').hidden=false;$('title').classList.add('live');mode='title';last=performance.now();raf=requestAnimationFrame(loop);window.mergelReady=true;
  $('bplay').textContent=sv?'Continue':'Play';$('bnew').hidden=!sv;$('thint').textContent=sv?`${Object.keys(sv.done).length} jobs done, ${sv.blocks.length} of 40 marl blocks found.`:phone?'Best with the sound on.':'Keyboard and mouse, touch or gamepad.';
  $('bplay').onclick=()=>play(hasSave());$('bnew').onclick=e=>{const b=e.currentTarget;if(b._s){play(null);}else{b._s=1;b.textContent='Erase and start over?';setTimeout(()=>{b._s=0;b.textContent='New game';},3500);}};$('bset').onclick=()=>openMenu('set',TITLE_PAGES);$('babout').onclick=()=>openMenu('about',TITLE_PAGES);$('bplay').focus({preventScroll:true});}
async function play(sv){if(mode!=='title')return;startAudio();hideCard();await fade(true);mode='wait';$('title').classList.add('out');setTimeout(()=>$('title').hidden=true,600);me.hide=false;cam.script=null;setState(sv||FRESH());wear(S.fit);G_.live=true;W.hour=S.hour;for(let i=cars.length-1;i>=0;i--)if(cars[i].ctl!=='river')cars.splice(i,1);place(S.x,S.z,S.a,S.y);W.px=me.x;W.pz=me.z;await goTo(S.x,S.z,q);place(S.x,S.z,S.a,S.y);roomsUpdate(.016,me,peds);cam.script=null;cam.snap=true;camUpdate(.016);fillStart(q,q.peds*.8);mode='play';last=performance.now();showHud(true);cash(S.money);
  if(!S.done.m1&&!url.has('skip')){run(STORY[0]);}else{fade(false);showKeys(12);emit('hello');}if(inp.kind!=='touch')lockMouse();}
document.addEventListener('visibilitychange',()=>{if(document.hidden){save(true);muteAll(true);}else{last=performance.now();muteAll(false);}});addEventListener('pagehide',()=>save(true));setInterval(()=>{if(mode==='play'&&!hud.menu)save(true);},25000);
on('menu',o=>{if(o)save(true);last=performance.now();});
export {q,step,actions,render,run,STORY,W,me,cam,S,play,press,hud,cars,peds,law,goTo,place,emit,on,city,G,sky,setSky,camUpdate};
// a newer version of the page may arrive while somebody plays: it gets the game as it was
let begun=false;const begin=d=>{if(begun)return;begun=true;try{carryIn(d);}catch{}boot().catch(e=>trouble('Loading did not finish.',e));};
const hot=window.claude?.hot;if(hot?.snapshot)hot.snapshot(carry);if(hot?.ready){hot.ready(begin);setTimeout(begin,1500);}else begin(hot?.data);
