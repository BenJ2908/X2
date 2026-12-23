// Keyboard, mouse, touch and gamepad, folded into one state.
import {W,cl} from './bus.js';
export const inp={x:0,y:0,lx:0,ly:0,run:false,jump:false,hb:false,gas:0,steer:0,horn:false,kind:'kb',P:new Set(),drive:false,ui:false,zoom:0,pinch:0,sens:1};
export const pressed=k=>inp.P.has(k);
const K=new Set(),MAP={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',ShiftLeft:'run',ShiftRight:'run',Space:'jump',KeyE:'use',KeyF:'enter',Enter:'use',KeyQ:'throw',KeyG:'item',KeyH:'horn',KeyR:'radio',KeyM:'map',KeyC:'cam',KeyT:'phone',Escape:'pause',KeyP:'pause',Tab:'item',KeyV:'photo',KeyL:'lamp',Backspace:'skip'};
let cv=null,lock=false,drag=null;const st={id:null,x0:0,y0:0,x:0,y:0,run:false},held={},look=new Map();
export const isTouch=()=>inp.kind==='touch';
let onKind=()=>{};export const setKindHook=f=>{onKind=f;};
const kind=k=>{if(inp.kind!==k){inp.kind=k;onKind(k);}};
export function press(k){inp.P.add(k);}
export function initInput(canvas,root){cv=canvas;
  addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=MAP[e.code];if(!k)return;if(inp.ui&&!['pause','map','skip'].includes(k))return;kind('kb');if(!e.repeat){K.add(k);inp.P.add(k);}if(!inp.ui||e.code==='Tab')e.preventDefault();});
  addEventListener('keyup',e=>{const k=MAP[e.code];if(k)K.delete(k);});addEventListener('blur',()=>{K.clear();for(const k in held)held[k]=false;});
  canvas.addEventListener('mousedown',e=>{if(e.sourceCapabilities&&e.sourceCapabilities.firesTouchEvents)return;kind('kb');if(document.pointerLockElement===canvas){inp.P.add(e.button===2?'throw':'hit');held.m=true;}else{lockMouse();drag=[e.clientX,e.clientY];}});
  addEventListener('mouseup',()=>{drag=null;held.m=false;});addEventListener('mousemove',e=>{if(inp.ui)return;if(document.pointerLockElement===canvas){inp.lx+=e.movementX*.0023*inp.sens;inp.ly+=e.movementY*.0021*inp.sens;}else if(drag){inp.lx+=(e.clientX-drag[0])*.005;inp.ly+=(e.clientY-drag[1])*.004;drag=[e.clientX,e.clientY];}});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('wheel',e=>{inp.zoom+=Math.sign(e.deltaY);},{passive:true});
  document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===canvas;if(lock&&!l&&!inp.ui)inp.P.add('unlock');lock=l;});
  // --- touch: left thumb moves or steers, the rest of the picture looks around
  const base=root.querySelector('#stick'),knob=root.querySelector('#knob');
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||inp.ui)return;kind('touch');e.preventDefault();const w=innerWidth,h=innerHeight,left=e.clientX<w*.46&&e.clientY>h*(h>w?.52:.30);if(left&&st.id===null){st.id=e.pointerId;st.x0=e.clientX;st.y0=e.clientY;st.x=st.y=0;st.t=performance.now();if(st.t-(st.last||0)<320)st.run=true;base.style.left=e.clientX+'px';base.style.top=e.clientY+'px';base.classList.add('on');}else look.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now(),m:0});try{canvas.setPointerCapture(e.pointerId);}catch{}});
  canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')return;if(e.pointerId===st.id){const R=54;let dx=e.clientX-st.x0,dy=e.clientY-st.y0,d=Math.hypot(dx,dy);if(d>R*1.5){st.x0+=dx*(1-R*1.5/d);st.y0+=dy*(1-R*1.5/d);dx=e.clientX-st.x0;dy=e.clientY-st.y0;d=R*1.5;base.style.left=st.x0+'px';base.style.top=st.y0+'px';}st.x=cl(dx/R,-1,1);st.y=cl(dy/R,-1,1);if(d>R*1.38&&!inp.drive)st.run=true;knob.style.transform=`translate(${cl(dx,-R,R)}px,${cl(dy,-R,R)}px)`;}
    else{const l=look.get(e.pointerId);if(l){if(look.size===2){const o=[...look.values()].find(q=>q!==l),d0=Math.hypot(l.x-o.x,l.y-o.y),d1=Math.hypot(e.clientX-o.x,e.clientY-o.y);inp.pinch+=(d1-d0)/90;l.m+=99;l.x=e.clientX;l.y=e.clientY;return;}const dx=e.clientX-l.x,dy=e.clientY-l.y;l.m+=Math.abs(dx)+Math.abs(dy);inp.lx+=dx*.0062*inp.sens;inp.ly+=dy*.0048*inp.sens;l.x=e.clientX;l.y=e.clientY;}}});
  const up=e=>{if(e.pointerId===st.id){st.id=null;st.x=st.y=0;st.run=false;st.last=performance.now();knob.style.transform='';base.classList.remove('on');base.style.left=base.style.top='';}const l=look.get(e.pointerId);if(l&&l.m<14&&performance.now()-l.t<380)inp.P.add('tap');look.delete(e.pointerId);};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  for(const b of root.querySelectorAll('[data-k]')){const k=b.dataset.k;const dn=e=>{e.preventDefault();if(e.pointerType!=='mouse')kind('touch');held[k]=true;inp.P.add(k);b.classList.add('dn');try{b.setPointerCapture(e.pointerId);}catch{}};const u=()=>{held[k]=false;b.classList.remove('dn');};b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);b.addEventListener('lostpointercapture',u);b.addEventListener('contextmenu',e=>e.preventDefault());
    b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();inp.P.add(k);}});}
  for(const ev of['gesturestart','dblclick'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});}
export function lockMouse(){if(inp.ui||inp.kind==='touch'||!cv.requestPointerLock)return;try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch{}}
export function unlockMouse(){if(document.pointerLockElement)document.exitPointerLock();}
const pb={};
function pad(){const l=navigator.getGamepads?navigator.getGamepads():[];let g=null;for(const p of l)if(p&&p.connected&&p.mapping==='standard'){g=p;break;}if(!g)return null;const b=i=>g.buttons[i]&&g.buttons[i].value>.4,ax=i=>{const v=g.axes[i]||0;return Math.abs(v)<.16?0:(v-Math.sign(v)*.16)/.84;};const E={0:'jump',1:'enter',2:'hit',3:'use',4:'throw',5:'item',8:'map',9:'pause',10:'horn',11:'cam',12:'phone',15:'radio',13:'lamp'};let any=false;for(const i in E){const d=b(+i);if(d)any=true;if(d&&!pb[i])inp.P.add(E[i]);pb[i]=d;}
  const o={x:ax(0),y:ax(1),lx:ax(2),ly:ax(3),gas:(g.buttons[7]?g.buttons[7].value:0)-(g.buttons[6]?g.buttons[6].value:0),a:b(0),rb:b(5),lb:b(4),run:b(0)||b(10),horn:b(10)};if(any||Math.abs(o.x)+Math.abs(o.y)+Math.abs(o.lx)+Math.abs(o.gas)>.2)kind('pad');return o;}
/** once per frame, before the simulation */
export function readInput(dt){const k=n=>K.has(n);let x=(k('r')?1:0)-(k('l')?1:0),y=(k('f')?1:0)-(k('b')?1:0);inp.run=k('run');inp.jump=k('jump')||!!held.jump;inp.hb=k('jump')||!!held.hb;inp.horn=k('horn')||!!held.horn;let gas=(k('f')?1:0)-(k('b')?1:0),steer=x;
  if(held.gas)gas=1;if(held.brake)gas=held.gas?0:-1;if(st.id!==null){if(inp.drive){steer=Math.sign(st.x)*Math.pow(Math.abs(st.x),1.35);}else{const m=Math.hypot(st.x,st.y);if(m>.12){x=st.x;y=-st.y;}if(st.run)inp.run=true;}}
  const g=pad();if(g){if(g.x||g.y){x=g.x;y=-g.y;steer=Math.sign(g.x)*Math.pow(Math.abs(g.x),1.3);}if(Math.abs(g.gas)>.05)gas=g.gas;inp.lx+=g.lx*Math.abs(g.lx)*dt*3.4;inp.ly+=g.ly*Math.abs(g.ly)*dt*2.4;if(g.a){if(inp.drive)inp.hb=true;else inp.run=true;}if(g.horn)inp.horn=true;}
  if(inp.ui){x=y=gas=steer=0;inp.jump=inp.hb=inp.horn=inp.run=false;inp.lx=inp.ly=0;}
  inp.x=x;inp.y=y;inp.gas=gas;inp.steer=steer;}
export function endInput(){inp.P.clear();inp.lx=inp.ly=0;inp.zoom=0;inp.pinch=0;}
export const buzz=(ms)=>{if(inp.kind==='touch'&&navigator.vibrate&&inp.haptic!==false)try{navigator.vibrate(ms);}catch{}};
