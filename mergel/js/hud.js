// Everything drawn over the picture: dials, map, texts, menus.
import {W,on,emit,cl} from './bus.js';
import {D,zoneAt} from './data.js';
import {G,T} from './gfx.js';
import {me,cam,boardable} from './player.js';
import {law} from './police.js';
import {inp,setKindHook,unlockMouse,lockMouse,press} from './input.js';
import {miniMap,bigMap,warmMap} from './map.js';
import {nearest,route} from './roads.js';
import {cars,VT} from './veh.js';
const $=id=>document.getElementById(id),E=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!==undefined)e.innerHTML=h;return e;};
export const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const eur=n=>'€ '+Math.round(n).toLocaleString('en-GB');
const set=(e,k,v)=>{if(e['_'+k]===v)return false;e['_'+k]=v;return true;};
const text=(e,s)=>{if(set(e,'t',s))e.textContent=s;};
export const hud={blips:()=>[],task:null,wp:null,route:null,prompt:null,menu:null,state:null};
let mg,lampE=[],toasts=[],shown=0,cashT=0,mmT=0,rtT=0,plT=0,plN='',plOff=0;
export function initHud(){mg=$('mmc').getContext('2d');for(let i=0;i<5;i++){const s=E('i','','');s.innerHTML='<svg><use href="#i-lamp"/></svg>';const v=s.firstChild;$('lamps').appendChild(v);lampE.push(v);}
  const kind=k=>{document.documentElement.classList.toggle('touch',k==='touch');keys();};setKindHook(kind);kind(matchMedia('(pointer:coarse)').matches?(inp.kind='touch'):'kb');
  $('ctx').addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter')e.preventDefault();});}
const KB={foot:[['WASD','walk'],['Shift','run'],['Space','jump'],['F','get in'],['Click','punch'],['Q','throw'],['M','map'],['Esc','menu']],car:[['W S','drive'],['A D','steer'],['Space','handbrake'],['F','get out'],['Q','throw'],['H','horn'],['R','radio'],['C','camera']]};
let keyT=0,keyM='';function keys(){keyM='';}
export function showKeys(t=14){keyT=W.t+t;}
/** short lines at the side */
export function toast(h,t=4.2){const d=toasts.find(o=>o.h===h);if(d){d.t=performance.now()+t*1000;return d;}const e=E('div','',h);$('toast').appendChild(e);const o={e,h,t:performance.now()+t*1000};toasts.push(o);if(toasts.length>4){toasts[0].e.remove();toasts.shift();}return o;}
/** spoken line. name null = narration */
export function sub(name,txt,col){const e=$('sub');e.innerHTML=txt?(name?`<b${col?` style="color:${col}"`:''}>${esc(name)}:</b> `:'')+esc(txt):'';}
let cardT=0;export function card(title,p,o={}){const c=$('card');c.className=o.cls||(o.bad?'bad':'');c.innerHTML='';const d=E('div','',`<h2>${esc(title)}</h2>${p?`<p>${p}</p>`:''}`);if(o.btns){const b=E('div','btns');for(const[l,f,k]of o.btns){const q=E('button',k||'alt',esc(l));q.onclick=()=>{hideCard();f&&f();};b.appendChild(q);}d.appendChild(b);unlockMouse();}c.appendChild(d);c.hidden=false;cardT=o.stay?1e12:performance.now()+(o.t||3.6)*1000;return c;}
export function hideCard(){$('card').hidden=true;cardT=0;}
export function fade(on,ms=350){const f=$('fade');f.style.transitionDuration=ms+'ms';f.classList.toggle('on',on);return new Promise(r=>setTimeout(r,ms+20));}
let cuts=0;export function cutMode(on){if(on&&!$('hud').classList.contains('cut'))cuts++;$('next').hidden=!on||cuts>2;if(on)$('next').textContent=(inp.kind==='touch'?'Tap':inp.kind==='pad'?'X button':'Enter')+' for the next line';$('hud').classList.toggle('cut',on);$('bars').classList.toggle('on',on);$('ctl').hidden=on||!shown;$('bubs').style.visibility=on?'hidden':'';}
export function showHud(on){shown=on;$('hud').hidden=!on;$('ctl').hidden=!on;$('shade').classList.toggle('on',on);}
export function setTask(title,txt){text($('tt'),title||'');const e=$('to');if(set(e,'t',txt||'')){e.textContent=txt||'';$('task').classList.remove('new');void e.offsetWidth;$('task').classList.add('new');}}
export function meter(label,frac,bad){const m=$('meter');if(label===null){m.hidden=true;return;}m.hidden=false;text(m.firstChild,label);m.children[1].style.display=frac===undefined?'none':'';if(frac!==undefined)m.querySelector('u').style.transform=`scaleX(${cl(frac,0,1)})`;m.classList.toggle('bad',!!bad);}
export function cash(n){const c=$('cash');if(set(c,'n',n)){const o=c._o??n;c.textContent=eur(n);if(o!==n){c.className=n>o?'up':'dn';cashT=performance.now()+1300;}c._o=n;}}
// ---- speech bubbles pinned to people
const bub=[];export function bubble(p,txt,tr){if(Math.hypot(p.x-W.cx,p.z-W.cz)>26||bub.length>4||bub.some(b=>b.p===p))return;const e=E('div','',esc(txt)+(tr?`<small>${esc(tr)}</small>`:''));$('bubs').appendChild(e);bub.push({p,e,t:W.t+1.6+txt.length*.055+(tr?1:0),w:e.offsetWidth,h:e.offsetHeight});}
const V=new T.Vector3();
export function project(x,y,z){V.set(x,y,z).project(G.cam);return{x:(V.x*.5+.5)*innerWidth,y:(-V.y*.5+.5)*innerHeight,z:V.z};}
/** the way to a point, on the road network that suits what you are using */
export function findRoute(x,z){if(me.car&&me.car.s.boat)return[[me.x,me.z],[x,z]];const d=Math.hypot(x-me.x,z-me.z);if(d<16)return null;const c=me.car,small=!c||c.s.W<1.5;const r=route(me.x,me.z,x,z,small?c?'wheels':'walk':'drive',me.y,hud.task&&hud.task.x===x?hud.task.y:undefined);return r?[...r.pts,[x,z]]:null;}
const nightC=e=>{const n=W.night>.55;if(set(e,'n',n))e.classList.toggle('night',n);};
/** once per drawn frame */
export function hudFrame(dt){const now=performance.now();for(let i=toasts.length-1;i>=0;i--){const o=toasts[i];if(now>o.t&&!o.x){o.x=1;o.e.classList.add('out');}if(now>o.t+450){o.e.remove();toasts.splice(i,1);}}if(cardT&&now>cardT)hideCard();if(!shown)return;if(cashT&&now>cashT){cashT=0;$('cash').className='';}
  const placed=[];for(let i=bub.length-1;i>=0;i--){const b=bub[i],q=project(b.p.x,b.p.y+(b.p.ai==='sit'?1.55:2.05),b.p.z);if(W.t>b.t||b.p.gone||q.z>1){b.e.remove();bub.splice(i,1);continue;}const x=cl(q.x-20,4,innerWidth-b.w-4);let y=q.y-b.h-4;for(const o of placed)if(x<o[0]+o[2]&&x+b.w>o[0]&&y<o[1]+o[3]&&y+b.h>o[1])y=o[1]-b.h-4;placed.push([x,y,b.w,b.h]);b.e.style.transform=`translate(${x|0}px,${y|0}px)`;}
  const v=me.car,t=hud.task;$('ctl').classList.toggle('car',!!v&&!me.busy);
  // dials
  const hp=v?v.hp/100:me.hp/100;if(set($('rHp'),'v',Math.round(hp*100)))$('rHp').style.strokeDashoffset=100-hp*100;const mm=$('mm');const hu=hp<.32;if(set(mm,'h',hu))mm.classList.toggle('hurt',hu);const st=v?me.hp/100:me.stam/100;if(set($('rSt'),'v',Math.round(st*50)))$('rSt').style.strokeDashoffset=100-st*100;nightC(mm);
  const vg=$('vig'),vo=me.ko?.8:law.bust>0?0:Math.max(0,.6-(W.t-(me.hurtT||-9))*1.2);if(set(vg,'o',Math.round(vo*20)))vg.style.opacity=vo;
  for(let i=0;i<5;i++)if(set(lampE[i],'o',i<law.lv))lampE[i].classList.toggle('on',i<law.lv);const sr=law.lv&&law.srch>0;if(set($('lamps'),'s',sr))$('lamps').classList.toggle('srch',!!sr);
  const h=W.hour|0,mi=(W.hour%1*60|0);text($('clock'),`${String(h).padStart(2,'0')}:${String(mi-mi%5).padStart(2,'0')}`);
  const am=$('ammo'),pi=me.item==='pop';am.style.display=v&&inp.kind==='touch'?'none':'';text($('thN'),String(pi?me.pop:me.vlaai));{if(set(am,'i',pi)){for(const id of['ammoI','thI','thR'])$(id).setAttribute('href',pi?'#i-pop':'#i-vlaai');$('swI').setAttribute('href',pi?'#i-vlaai':'#i-pop');}text(am.lastChild,String(pi?me.pop:me.vlaai));}
  $('speed').hidden=!v;if(v)text($('speed').firstChild,String(Math.round(Math.hypot(v.vx,v.vz)*3.6)));
  // what the pill offers
  const p=hud.prompt,c=$('ctx');c.hidden=!p;if(p){if(set(c,'k',p.k+p.t+p.i)){c.children[0].textContent=p.k==='enter'?'F':'E';c.querySelector('use').setAttribute('href','#i-'+(p.i||'in'));c.lastChild.textContent=p.t;}}
  if(inp.kind==='kb'){const m=W.t<keyT?(v?'car':'foot'):'none';if(m!==keyM){keyM=m;$('keys').innerHTML=m==='none'?'':KB[m].map(([k,l])=>`<div><kbd>${k}</kbd>${l}</div>`).join('');}}else if(keyM){$('keys').innerHTML='';keyM='';}
  // the goal and the way there
  const goal=t&&t.x!==undefined?t:hud.wp;rtT-=dt;if(!goal){hud.route=null;$('far').hidden=true;}else{if(rtT<=0||goal!==hud._g){rtT=goal!==hud._g?0:1.4;if(goal===hud._g||!hud.route||1){const w=hud.inner&&hud.inner(goal);hud.route=w?w.pts:goal.noRoute?null:findRoute(goal.x,goal.z);}hud._g=goal;rtT=W.room?.4:1.4;}const d=Math.hypot(goal.x-me.x,goal.z-me.z),q=project(goal.x,(goal.y??me.y)+(goal.up??3.4),goal.z),f=$('far');const vis=q.z<1&&d>(W.room?5:14)&&q.x>10&&q.x<innerWidth-10&&q.y>0&&q.y<innerHeight;f.hidden=!vis;if(vis){const dy=goal.inn&&W.room?goal.y-me.y:0;text(f,(W.room&&d<100?Math.round(d)+' m':d<1000?Math.round(d/5)*5+' m':(d/1000).toFixed(1)+' km')+(dy>2?', upstairs':dy<-2?', downstairs':''));f.style.transform=`translate(${(q.x-24)|0}px,${(q.y-26)|0}px)`;}
    if(goal===hud.wp&&d<(goal.inn?2.6:18)&&!(goal.inn&&Math.abs(goal.y-me.y)>1.7)){hud.wp=null;toast(goal.n?`<b>${esc(goal.n)}</b>: you are there.`:'You are there.');emit('there',goal);}}
  // round map, about 25 times a second
  mmT-=dt;if(mmT<=0){mmT=.04;const o=[...hud.blips()];if(goal)o.push({x:goal.x,z:goal.z,k:goal===hud.wp?'dot':'star',edge:1,s:10,c:goal===hud.wp?'#2059A6':undefined});for(const c of law.units)if(!c.gone)o.push({x:c.x,z:c.z,k:'dot',s:7,c:'#2F7BEB'});for(const f of law.feet)o.push({x:f.x,z:f.z,k:'dot',s:5,c:'#2F7BEB'});const sp=v?Math.abs(v.u||0):0;hud.zm=(hud.zm||1)+((v?v.s.boat?.62:cl(1.05-sp*.016,.52,1.05):W.room?3.1:1.3)-(hud.zm||1))*.06;miniMap(mg,240,{x:me.x,z:me.z,a:me.a,yaw:cam.yaw,zoom:hud.zm,fov:1,blips:W.room?o.filter(b=>b.edge||b.inn):o,route:hud.route,room:W.room,y:me.y});}
  // street sign
  plT-=dt;if(plT<=0&&W.room){plT=.35;const r=W.room,s=r.name;if(s!==plN){plN=s;const pl=$('plate');pl.innerHTML=esc(s)+`<small>${esc(r.house.name===s?'Tongersestraat':r.house.name)}</small>`;pl.classList.add('on');plOff=now+4200;}}else if(plT<=0){plT=.7;const n=nearest(me.x,me.z,e=>D.e_nm[e]>0&&D.e_c[e]<13,26);if(n){const s=D.names[D.e_nm[n.e]-1],z=zoneAt(me.x,me.z)||'';if(s!==plN){plN=s;const pl=$('plate');pl.innerHTML=esc(s)+`<small>${esc(z)}</small>`;pl.classList.add('on');plOff=now+5200;}}}if(plOff&&now>plOff){plOff=0;$('plate').classList.remove('on');}
  if(!city_done){wT-=dt;if(wT<0){wT=1.2;city_done=!warmMap();}}}
let city_done=false,wT=5;
// ---------------- full-screen menu
const view={x:0,z:0,s:.4};let mRaf=0,mapOn=false;
export const pages=[];         // [id, label, build(el)]
export function openMenu(id,only){if(hud.menu)return showPage(id);$('mclose').textContent=only?'Close':'Resume';hud.menu=id;inp.ui=true;unlockMouse();$('menu').hidden=false;const t=$('tabs');t.innerHTML='';for(const[k,l]of pages){if(only&&!only.includes(k))continue;const b=E('button','',l);b.setAttribute('role','tab');b.dataset.id=k;b.onclick=()=>showPage(k);t.appendChild(b);}$('mclose').onclick=closeMenu;emit('menu',true);showPage(id);}
export function showPage(id){hud.menu=id;for(const b of $('tabs').children){const on=b.dataset.id===id;b.setAttribute('aria-selected',on);if(on)b.scrollIntoView({block:'nearest',inline:'nearest'});}const p=$('page');p.innerHTML='';p.className='';p.scrollTop=0;mapOn=false;cancelAnimationFrame(mRaf);(pages.find(q=>q[0]===id)||pages[0])[2](p);}
export function closeMenu(){if(!hud.menu)return;hud.menu=null;inp.ui=false;mapOn=false;$('menu').hidden=true;$('page').innerHTML='';emit('menu',false);lockMouse();}
/** the big map: drag, pinch, wheel; a tap sets a destination */
export function mapPage(p){p.className='full';const c=E('canvas');c.id='bigmap';c.tabIndex=0;c.setAttribute('aria-label','Map of Maastricht. Drag to move, tap to set a destination.');p.appendChild(c);const ui=E('div');ui.id='mapui';ui.innerHTML='<div id="mapinfo">Tap the map to set a destination.</div><div class="z"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button></div>';p.appendChild(ui);const g=c.getContext('2d'),dpr=Math.min(2,devicePixelRatio||1);let w=0,h=0,dirty=true,busy=false;const fit=()=>{const r=p.getBoundingClientRect();w=c.width=Math.round(r.width*dpr);h=c.height=Math.round(r.height*dpr);dirty=true;};fit();view.x=me.x;view.z=me.z;view.s=W.room?w/92:Math.max(.30,Math.min(.55,w/1700))*1;mapOn=true;const info=ui.firstChild;
  const zoom=(k,cx=w/2,cy=h/2)=>{const mx=view.x+(cx-w/2)/view.s,mz=view.z+(cy-h/2)/view.s;view.s=cl(view.s*k,.12*dpr,(W.room?12:3.2)*dpr);view.x=mx-(cx-w/2)/view.s;view.z=mz-(cy-h/2)/view.s;dirty=true;};const zb=ui.querySelectorAll('.z button');zb[0].onclick=()=>zoom(1.6);zb[1].onclick=()=>zoom(1/1.6);
  const pt=new Map();let mv=0;c.addEventListener('pointerdown',e=>{pt.set(e.pointerId,[e.offsetX,e.offsetY]);mv=pt.size>1?99:0;try{c.setPointerCapture(e.pointerId);}catch{}});c.addEventListener('pointermove',e=>{const q=pt.get(e.pointerId);if(!q)return;const nx=e.offsetX,ny=e.offsetY;if(pt.size===2){let o;for(const[k,v]of pt)if(k!==e.pointerId)o=v;const d0=Math.hypot(q[0]-o[0],q[1]-o[1]),d1=Math.hypot(nx-o[0],ny-o[1]);zoom(d1/Math.max(1,d0),(nx+o[0])/2*dpr,(ny+o[1])/2*dpr);view.x-=(nx-q[0])/2*dpr/view.s;view.z-=(ny-q[1])/2*dpr/view.s;}else{view.x-=(nx-q[0])*dpr/view.s;view.z-=(ny-q[1])*dpr/view.s;}mv+=Math.abs(nx-q[0])+Math.abs(ny-q[1]);q[0]=nx;q[1]=ny;view.x=cl(view.x,D.box[0],D.box[2]);view.z=cl(view.z,-D.box[3],-D.box[1]);dirty=true;});
  const up=e=>{const q=pt.get(e.pointerId);pt.delete(e.pointerId);if(!q||e.type!=='pointerup'||mv>9||pt.size)return;const x=view.x+(q[0]*dpr-w/2)/view.s,z=view.z+(q[1]*dpr-h/2)/view.s;let b=null,bd=20*dpr/view.s;for(const l of hud.blips(true)){const d=Math.hypot(l.x-x,l.z-z);if(d<bd){bd=d;b=l;}}if(hud.wp&&Math.hypot(hud.wp.x-x,hud.wp.z-z)<16*dpr/view.s){hud.wp=null;info.textContent='Destination removed.';}else{hud.wp={x:b?b.x:x,z:b?b.z:z,y:me.y};const n=nearest(hud.wp.x,hud.wp.z,e=>D.e_nm[e]>0,80);const d=Math.round(Math.hypot(hud.wp.x-me.x,hud.wp.z-me.z)/10)*10;info.innerHTML=`<b>${esc(b&&b.n?b.n:n?D.names[D.e_nm[n.e]-1]:zoneAt(x,z)||'Destination')}</b>${b&&b.d?'<br>'+esc(b.d):''}<br>${d} m away. Tap it again to remove it.`;}hud.route=hud.wp?findRoute(hud.wp.x,hud.wp.z):null;hud._g=hud.wp;dirty=true;};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  c.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0016),e.offsetX*dpr,e.offsetY*dpr);},{passive:false});c.addEventListener('keydown',e=>{const s=70/view.s*dpr,k={ArrowLeft:[-s,0],ArrowRight:[s,0],ArrowUp:[0,-s],ArrowDown:[0,s]}[e.key];if(k){view.x+=k[0];view.z+=k[1];dirty=true;e.preventDefault();}else if(e.key==='+'||e.key==='=')zoom(1.4);else if(e.key==='-')zoom(1/1.4);});
  const lp=()=>{if(!mapOn||!c.isConnected)return;const r=p.getBoundingClientRect();if(Math.abs(r.width*dpr-w)>2||Math.abs(r.height*dpr-h)>2)fit();if(dirty){const bl=[...hud.blips(true)],t=hud.task;if(t&&t.x!==undefined)bl.push({x:t.x,z:t.z,k:'star',s:11});if(hud.wp)bl.push({x:hud.wp.x,z:hud.wp.z,k:'dot',s:11,c:'#2059A6'});busy=bigMap(g,w,h,view,{dpr,blips:bl,x:me.x,z:me.z,a:me.a,route:hud.route,room:W.room,y:me.y});dirty=busy;}mRaf=requestAnimationFrame(lp);};lp();}
// ---------------- counters: shops, garage, wardrobe
let shopF=null;export function openShop(o){hud.menu='shop';inp.ui=true;unlockMouse();shopF=o;const s=$('shop');s.hidden=false;s.setAttribute('aria-label',o.title);drawShop();emit('menu',true);}
function drawShop(){const s=$('shop'),o=shopF;if(!o)return;const y=s.firstChild?s.firstChild.scrollTop:0;s.innerHTML='';const sh=E('div','sheet'),d=E('div');d.innerHTML=`<h2>${esc(o.title)}</h2><p>${esc(o.text||'')}</p>`;const l=E('ul','list');for(const it of o.items()){const li=E('li',it.off?'no':'');li.innerHTML=`<div><b>${esc(it.n)}</b><small>${esc(it.d||'')}</small></div>`;const b=E('button','',it.b||(it.p?eur(it.p):'Free'));if(it.off)b.disabled=true;b.onclick=()=>{it.f();drawShop();};li.appendChild(b);l.appendChild(li);}d.appendChild(l);const f=E('div','ft');f.innerHTML=`<span>${eur(o.cash())}</span>`;const c=E('button','go','Leave');c.onclick=closeShop;f.appendChild(c);d.appendChild(f);sh.appendChild(d);s.appendChild(sh);sh.scrollTop=y;}
export function closeShop(){if(!shopF)return;const o=shopF;shopF=null;hud.menu=null;inp.ui=false;$('shop').hidden=true;$('shop').innerHTML='';emit('menu',false);o.close&&o.close();lockMouse();}
export {$,E};
