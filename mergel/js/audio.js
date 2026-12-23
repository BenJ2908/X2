// All sound is made on the spot from oscillators and noise: engines, sirens, bells, voices. The radio lives in radio.js.
import {W,on,emit,cl} from './bus.js';
import {D} from './data.js';
import {me} from './player.js';
import {cars} from './veh.js';
import {peds} from './people.js';
import {law} from './police.js';
import {SET,saveSet} from './game.js';
import {rail} from './traffic.js';
import {CARO} from './fair.js';
import {pressed} from './input.js';
import {waterAt,floorAt} from './ground.js';
import {wx} from './weather.js';
import {hud} from './hud.js';
import {initRadio,radioFrame,nextStation,I,fair} from './radio.js';
export const A={ac:null};let ac=null,mas,sfx,amb,vox,NB,BB,MB=null,ok=false,muted=false;
export const gain=(v,to)=>{const g=ac.createGain();g.gain.value=v;to&&g.connect(to);return g;};
export const filt=(t,f,q,to)=>{const b=ac.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;to&&b.connect(to);return b;};
export const osc=(t,f,to)=>{const o=ac.createOscillator();if(typeof t==='string')o.type=t;else o.setPeriodicWave(t);o.frequency.value=f;to&&o.connect(to);return o;};
const pan=(p,to)=>{if(!ac.createStereoPanner)return gain(1,to);const n=ac.createStereoPanner();n.pan.value=p;n.connect(to);return n;};
const buf=(s,f)=>{const b=ac.createBuffer(1,ac.sampleRate*s|0,ac.sampleRate),d=b.getChannelData(0);f(d);return b;};
const loop=(b,to,r=1)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=r;s.connect(to);s.start(0,Math.random()*b.duration);return s;};
const set=(p,v,k=.08)=>p.setTargetAtTime(v,ac.currentTime,k);
/** set up the graph; also used with an offline context in the tests */
export function build(c){ac=A.ac=c;NB=A.NB=buf(2,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;});BB=buf(3,d=>{let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.4;}const n=2000;for(let i=0;i<n;i++)d[d.length-n+i]=d[d.length-n+i]*(1-i/n)+d[i]*(i/n);});
  mas=A.mas=gain(1);const cp=ac.createDynamicsCompressor();cp.threshold.value=-14;cp.knee.value=12;cp.ratio.value=6;cp.attack.value=.004;cp.release.value=.18;mas.connect(cp);cp.connect(ac.destination);sfx=A.sfx=gain(1,mas);amb=gain(1,mas);vox=gain(1,mas);
  const rv=ac.createConvolver(),n=ac.sampleRate*1.3|0,b=ac.createBuffer(2,n,ac.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)*.5;}rv.buffer=b;A.rev=gain(.5);A.rev.connect(rv);rv.connect(mas);}
export function initAudio(){handlers();}
/** first call must come from a tap or key */
export function startAudio(){if(ok){ac.resume&&ac.resume();return;}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{build(new C({latencyHint:'interactive'}));loops();initRadio();ok=true;ac.resume&&ac.resume().catch(()=>{});murmur();}catch(e){console.warn('sound is off:',e);ok=false;}}
export function muteAll(m){muted=m;if(!ok)return;if(m){set(mas.gain,0,.03);setTimeout(()=>{if(muted&&ac.suspend)ac.suspend().catch(()=>{});},180);}else{ac.resume&&ac.resume().catch(()=>{});}}
// ---------------- short sounds
const here=(x,z,ref=9)=>{const dx=x-W.cx,dz=z-W.cz,d=Math.hypot(dx,dz)||.01,s=(-dx*W.cdz+dz*W.cdx)/d;return{g:ref/(ref+d)*(d>140?0:1-(d/140)**3),p:cl(s*Math.min(1,d/5)*.8,-1,1),d};};
function env(g,t,a,p,d,h=0){const q=g.gain;q.setValueAtTime(.0001,t);q.linearRampToValueAtTime(p,t+a);if(h)q.setValueAtTime(p,t+a+h);q.exponentialRampToValueAtTime(.0001,t+a+h+d);}
/** tone: f start, f2 end */
export function tone(f,o={}){if(!ok||muted)return;const t=ac.currentTime+(o.t||0),d=o.d||.15,g=gain(0,o.pos?pan(o.pos.p,o.out||sfx):o.out||sfx),s=osc(o.k||'triangle',f,g);if(o.f2)s.frequency.exponentialRampToValueAtTime(o.f2,t+(o.a||.004)+d*(o.gl||1));env(g,t,o.a||.004,(o.v||.2)*(o.pos?o.pos.g:1),d,o.h);s.start(t);s.stop(t+(o.a||.004)+(o.h||0)+d+.03);}
export function hiss(o={}){if(!ok||muted)return;const t=ac.currentTime+(o.t||0),d=o.d||.12,g=gain(0,o.pos?pan(o.pos.p,o.out||sfx):o.out||sfx),f=filt(o.k||'bandpass',o.f||1500,o.q??.8,g);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+d);const s=ac.createBufferSource();s.buffer=o.b||NB;s.playbackRate.value=o.r||1;s.connect(f);env(g,t,o.a||.002,(o.v||.2)*(o.pos?o.pos.g:1),d,o.h);s.start(t,Math.random()*1.2);s.stop(t+(o.a||.002)+(o.h||0)+d+.03);}
const seq=(l,o={})=>l.forEach(([t,f,d,v])=>tone(f,{t,d:d||.2,v:v||.14,...o}));
const mt=n=>440*2**((n-69)/12);
export function bell(f,v,t=0,pos){for(const[r,a,d]of[[.5,.5,4.5],[1,.8,3.4],[1.19,.55,2.6],[1.5,.35,2],[2,.5,1.6],[2.52,.2,1],[3.01,.16,.7],[4.1,.1,.4]])tone(f*r,{k:'sine',t,d:d,v:v*a,pos,a:.003});hiss({f:3200,q:1,d:.05,v:v*.3,t,pos});}
// ---------------- voices: vowels through two resonances, no words
const VOW={a:[830,1280],e:[520,1850],i:[320,2350],o:[490,880],u:[350,820],y:[330,2050]};let talk=null;
export function hush(){if(talk){const g=talk;talk=null;g.gain.cancelScheduledValues(ac.currentTime);g.gain.setTargetAtTime(0,ac.currentTime,.02);}}
export function speak(v,txt,o={}){if(!ok||muted)return;const t0=ac.currentTime+.02,out=gain((o.v||.85)*(o.pos?o.pos.g:1),o.pos?pan(o.pos.p,vox):vox);if(o.main){hush();talk=out;}const src=osc('sawtooth',v.p),g=gain(0),nz=ac.createBufferSource(),ng=gain(0,out);nz.buffer=NB;nz.loop=true;const nf=filt('highpass',3300,.5,ng);nz.connect(nf);src.connect(g);const F=[filt('bandpass',500,5),filt('bandpass',1500,8),filt('bandpass',2900,7),filt('lowpass',420,.6)],L=[1.5,1.0,.38,.30];F.forEach((f,i)=>{g.connect(f);f.connect(gain(L[i]*.55,out));});
  let t=t0,i=0;const all=txt.replace(/[’']/g,'').split(/\s+/).filter(Boolean),up=/\?\s*$/.test(txt),loud=/!\s*$/.test(txt)?1.25:1;const N=all.reduce((n,w)=>n+(w.match(/[aeiouyàáèéëïöóüûäê]+/gi)||[1]).length,0);
  for(const w of all){const sy=w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[^aeiouy]*[aeiouy]+/g)||['e'];for(const s of sy){const c=(s.match(/[aeiouy]/)||['e'])[0],f=VOW[c],fm=v.f||1,d=(.095+Math.random()*.045+(s.match(/[aeiouy]{2}/)?.035:0))/(v.s||1),u=i/Math.max(1,N-1),p=v.p*loud**.4*(1.10-.18*u+.075*Math.sin(i*1.9+v.p)+(Math.random()-.5)*.06+(up&&u>.75?.30*(u-.75)/.25:0));
      if(/[szfckthjxg]/.test(s[0])){ng.gain.setValueAtTime(0,t);ng.gain.linearRampToValueAtTime(/[szcx]/.test(s[0])?.10:.05,t+.012);ng.gain.linearRampToValueAtTime(0,t+.05);}
      src.frequency.setTargetAtTime(p,t,.02);F[0].frequency.setTargetAtTime(f[0]*fm,t,.018);F[1].frequency.setTargetAtTime(f[1]*fm,t,.022);g.gain.setTargetAtTime(.55*loud,t+.012,.012);g.gain.setTargetAtTime(.10,t+d*.72,.018);t+=d;i++;}
    g.gain.setTargetAtTime(0,t-.01,.012);t+=/[.!?:…]$/.test(w)?.20:/,$/.test(w)?.12:.028;}
  g.gain.setTargetAtTime(0,t,.02);src.start(t0);nz.start(t0,Math.random());src.stop(t+.2);nz.stop(t+.2);src.onended=()=>{out.disconnect();if(talk===out)talk=null;};return t-t0;}
/** a room full of talk, rendered once in the background */
function murmur(){try{const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,sr=22050,T=7,o=new O(1,sr*T,sr),m=o.createGain();m.gain.value=.5;m.connect(o.destination);for(let k=0;k<13;k++){const p=90+Math.random()*150,s=o.createOscillator();s.type='sawtooth';s.frequency.value=p;const g=o.createGain();g.gain.value=0;s.connect(g);const a=o.createBiquadFilter(),b=o.createBiquadFilter();a.type=b.type='bandpass';a.Q.value=4;b.Q.value=7;g.connect(a);g.connect(b);a.connect(m);b.connect(m);let t=Math.random()*1.5;while(t<T-.3){if(Math.random()<.10){t+=.5+Math.random()*1.4;continue;}const f=Object.values(VOW)[Math.random()*6|0],d=.10+Math.random()*.10;s.frequency.setTargetAtTime(p*(.88+Math.random()*.28),t,.02);a.frequency.setTargetAtTime(f[0],t,.02);b.frequency.setTargetAtTime(f[1],t,.02);g.gain.setTargetAtTime(.10+Math.random()*.16,t,.015);g.gain.setTargetAtTime(.01,t+d*.7,.02);t+=d;}s.start(0);}
    const done=b=>{MB=b;const g=L.mur=gain(0,amb);loop(b,g);loop(b,gain(.6,g),.93);};const p=o.startRendering();if(p&&p.then)p.then(done).catch(()=>{});else o.oncomplete=e=>done(e.renderedBuffer);}catch{}}
// ---------------- running sounds
const L={};let E,E2;
const wave=(cyl,rough,n=110,fall=.62)=>{const re=new Float32Array(n),im=new Float32Array(n);let q=7;const r=()=>(q=(q*16807)%2147483647)/2147483647;for(let k=1;k<n;k++){const m=k%cyl===0?1:k%(cyl/2)===0?.42*rough:.17*rough;im[k]=m*(.6+r()*.8)/Math.pow(k,fall);re[k]=(r()-.5)*im[k];}return ac.createPeriodicWave(re,im);};
// idle and top revs, cylinders, roughness, brightness, loudness
const EN={mini:[950,5600,4,1.3,1500,.9],hatch:[850,6000,4,.9,1700,.85],estate:[820,5800,4,.9,1600,.85],sedan:[780,6000,4,.7,1500,.8],suv:[700,5200,4,1,1400,.95],sport:[900,7600,4,1.2,3000,1.15],van:[750,4400,4,1.5,1300,1],bus:[520,2500,6,1.4,1100,1.2],truck:[500,2300,6,1.7,1100,1.3],police:[820,6400,4,.9,1900,.9],taxi:[780,5600,4,.9,1500,.8],vlaaikar:[1500,6500,2,1.6,2300,.75],scooter:[1700,8200,2,1.4,3000,.7],sloop:[600,2600,4,1.6,900,.9],barge:[260,600,4,1.4,600,1],tour:[400,900,4,1.4,700,1]};
function engine(){const w={},f=filt('lowpass',500,1.1),sh=ac.createWaveShaper(),c=new Float32Array(257);for(let i=0;i<257;i++)c[i]=Math.tanh((i/128-1)*2.2);sh.curve=c;const g=gain(0,sfx),p=pan(0,g);sh.connect(f);f.connect(p);const o=osc('sawtooth',8,gain(.9,sh));o.start();return{o,f,g,p,w,rpm:0,gear:0,sh:0,k:null};}
const wv={};function drivePitch(e,t,rpm,thr,vol,p,near){const n=EN[t]||EN.hatch,key=n[2]+'_'+n[3];if(e.k!==key){e.k=key;e.o.setPeriodicWave(wv[key]||(wv[key]=wave(n[2],n[3],near?110:60)));}set(e.o.frequency,rpm/120,.03);set(e.f.frequency,260+n[4]*(.22+.5*thr+.55*rpm/n[1]),.05);set(e.g.gain,vol*n[5],.05);if(e.p.pan)set(e.p.pan,p,.08);}
function gears(e,v,dt){const n=EN[v.t]||EN.hatch,u=Math.abs(v.u||0),vm=v.s.vm,N=v.s.boat||v.t==='scooter'||v.t==='vlaaikar'?1:5,top=k=>N===1?vm*1.05:vm*[.20,.36,.55,.77,1.06][k],thr=v.dead||v.sink?0:Math.max(0,(v.u||0)<-.5?-v.thr:v.thr);e.gear=Math.min(e.gear,N-1);let r=n[0]+(n[1]-n[0])*u/top(e.gear);if(N>1&&e.sh<=0){const hi=n[0]+(n[1]-n[0])*(.56+.34*thr);if(r>hi&&e.gear<4){e.gear++;e.sh=.16;}else if(e.gear>0&&n[0]+(n[1]-n[0])*u/top(e.gear-1)<n[0]+(n[1]-n[0])*(.38+.22*thr)){e.gear--;e.sh=.10;}r=n[0]+(n[1]-n[0])*u/top(e.gear);}e.sh-=dt;const flare=N===1?.35:.30;r=Math.max(r,n[0]+(n[1]-n[0])*flare*thr*(1-Math.min(1,u/6)));if(v.hb&&thr>0)r=Math.max(r,n[1]*.55);e.rpm+=(r-e.rpm)*Math.min(1,dt*(e.sh>0?22:9));return thr*(e.sh>0?.35:1);}
function loops(){E=engine();E2=engine();const mk=(b,k,f,q,to=amb)=>{const g=gain(0,to),p=pan(0,g),fl=filt(k,f,q,p);loop(b,fl);return{g,f:fl,p};};
  L.hum=mk(BB,'lowpass',420,.4);L.wat=mk(NB,'bandpass',620,.7);L.rain=mk(NB,'highpass',1900,.3);L.wind=mk(BB,'bandpass',700,.5);L.roll=mk(BB,'lowpass',340,.8,sfx);L.sq=mk(NB,'bandpass',1080,24,sfx);L.sq2=mk(NB,'bandpass',1420,28,sfx);L.trn=mk(BB,'lowpass',260,.9,sfx);L.heli=mk(BB,'lowpass',520,1.2,sfx);
  const lf=osc('sawtooth',13),lg=gain(.5);lf.connect(lg);const hg=L.heli.am=gain(.5);L.heli.f.disconnect();L.heli.f.connect(hg);hg.connect(L.heli.p);lg.connect(hg.gain);lf.start();
  // cobbles under the wheels: a rattle that follows the speed
  const cg=L.cob=gain(0,sfx),cm=gain(.5,cg),cf=filt('bandpass',210,1.4,cm);loop(BB,cf,1.6);L.cobL=osc('triangle',10);const cl2=gain(.5);L.cobL.connect(cl2);cl2.connect(cm.gain);L.cobL.start();
  // sirens and horns
  const sg=L.sir=gain(0,sfx),sp=L.sirP=pan(0,sg),sf=filt('bandpass',900,.8,sp);L.so=osc('square',375,sf);L.so.start();
  const hg2=L.horn=gain(0,sfx),hf=filt('lowpass',1700,.8,hg2);L.h1=osc('sawtooth',392,hf);L.h2=osc('sawtooth',494,hf);L.h1.start();L.h2.start();
  L.org=gain(0,amb);}
const HORN={mini:[420,526],scooter:[590,0],vlaaikar:[523,659],truck:[185,233],bus:[220,277],van:[330,415],sport:[440,554],police:[392,494],sloop:[180,226],barge:[92,116],tour:[116,146]};
let sirT=0,birdT=3,hr=-1,tr2=null;
export function audioFrame(dt){if(!ok)return;const v0=SET.vol*(muted?0:1);set(mas.gain,v0,.06);const live=dt>0;if(pressed('radio')&&me.car&&!me.car.s.ped)nextStation();
  const car=live?me.car:null;radioFrame(dt,car);
  if(!live){for(const e of[E,E2])set(e.g.gain,0,.05);for(const k of['roll','sq','sq2','trn','heli'])set(L[k].g.gain,0,.05);set(L.cob.gain,0,.05);set(L.sir.gain,0,.05);set(L.horn.gain,0,.03);return;}
  // your own engine
  let u=0;if(car&&!car.s.ped&&!me.busy){u=Math.abs(car.u||0);const th=gears(E,car,dt);drivePitch(E,car.t,E.rpm,th,car.dead||car.sink>1?0:.105+.075*th,0,true);}else{set(E.g.gain,0,.08);u=car?Math.abs(car.u||0):0;}
  // the loudest other engine, sirens, the trains
  let b=null,bs=.02,s=null,sd=1e9;for(const c of cars){if(c===me.car)continue;const d=Math.hypot(c.x-W.cx,c.z-W.cz);if(d>150)continue;if(c.siren&&d<sd){sd=d;s=c;}if(c.s.ped||!c.ctl&&!c.pl)continue;const q=(.25+Math.min(1,Math.abs(c.u)/12))*7/(7+d)*(c.s.L>7?1.5:1);if(q>bs){bs=q;b=c;}}
  if(b!==tr2){tr2=b;if(b)E2.rpm=EN[b.t]?EN[b.t][0]*1.6:1400;}if(b){const h=here(b.x,b.z,7),n=EN[b.t]||EN.hatch,r=n[0]+(n[1]-n[0])*.5*Math.min(1,Math.abs(b.u)/14)+(Math.max(0,b.ax||0)*90);E2.rpm+=(r-E2.rpm)*Math.min(1,dt*4);const rel=((b.vx-W.vx)*(b.x-W.cx)+(b.vz-W.vz)*(b.z-W.cz))/(h.d+.1);drivePitch(E2,b.t,E2.rpm*(1-cl(rel,-30,30)/340*1.6),.25,.085*h.g,h.p,false);}else set(E2.g.gain,0,.2);
  if(s){sirT+=dt;const h=here(s.x,s.z,22);set(L.sir.gain,.085*h.g*(me.car===s?.6:1),.08);if(L.sirP.pan)set(L.sirP.pan,h.p,.1);L.so.frequency.setValueAtTime(sirT%1.1<.55?375:500,ac.currentTime);}else set(L.sir.gain,0,.15);
  if(car&&car.horn>0&&!car.dead){if(car.s.two&&car.s.ped){if(!car.bT||W.t>car.bT){car.bT=W.t+.5;ding();}}else{const f=HORN[car.t]||[392,494];L.h1.frequency.value=f[0];L.h2.frequency.value=f[1]||f[0]*1.01;set(L.horn.gain,.075,.008);}}else set(L.horn.gain,0,.02);
  // wheels and wind
  const fl=me.air>.2||me.swim?null:floorAt(me.x,me.z,me.y+.3,.6),m=fl?fl.m:0;const gr=car&&!car.air&&!car.s.boat&&!car.sink;const sl=gr&&!car.s.two&&!car.soft?cl((car.slip-2.6)/5,0,1)+(car.hb&&u>5?.5:0)+(car.brk&&car.thr<-.9&&u>9?.35:0):0;set(L.sq.g.gain,Math.min(.5,sl*.5)*(1-W.snow*.8)*(1-W.wet*.5),.04);set(L.sq2.g.gain,Math.min(.4,sl*.32)*(1-W.snow*.8),.05);L.sq.f.frequency.setTargetAtTime(980+u*9+Math.sin(W.t*31)*40,ac.currentTime,.03);
  set(L.roll.g.gain,car&&!car.s.boat&&!car.sink?Math.min(.32,u*.011)*(car.soft?1.7:1):car&&car.s.boat?Math.min(.3,u*.035):0,.08);set(L.roll.f.frequency,car&&car.s.boat?900:240+u*16,.1);const cob=gr&&(m===2||m===3)?Math.min(.55,u*.05)*(m===3?1.25:.7):0;set(L.cob.gain,cob,.06);set(L.cobL.frequency,3+u/.42,.05);
  set(L.wind.g.gain,Math.min(.42,(u>9?(u-9)*.011:0)+Math.max(0,W.cy-24)*.005),.2);set(L.wind.f.frequency,500+u*22,.2);
  // the place: city, water, rain, people, birds
  const n=W.night,rm=W.room;set(L.hum.g.gain,rm?.035:.10*(1-.5*n),.6);set(L.hum.f.frequency,rm?190:420,.4);if((amT-=dt)<0){amT=.35;let q=0;for(const p of peds)if(p.ai==='sit'||p.v<.3&&p.ai!=='down'){if(rm?p.rm!==rm:p.rm)continue;const d=Math.hypot(p.x-W.cx,p.z-W.cz);if(d<42)q+=(p.quiet?.5:6)/(6+d);}muT=Math.min(rm?.42:.36,q*(rm?.036:.030));let w=0;for(const r of[5,16,34])for(let k=0;k<4;k++)if(waterAt(W.cx+Math.cos(k*1.571+r)*r,W.cz+Math.sin(k*1.571+r)*r)!==null)w=Math.max(w,1-r/45);waT=w;}
  if(L.mur)set(L.mur.gain,muT*(car?.35:1),.5);set(L.wat.g.gain,rm?0:waT*.055*(car&&!car.s.boat?.4:1)*(1+.3*Math.sin(W.t*.7)),.5);set(L.rain.g.gain,W.winter?0:wx.fall*.085*(rm?.22:car&&!car.s.two&&!car.s.boat?.5:1),.5);
  let td=1e9,ts=0,tp=0;for(const c of rail.cars||[]){const d=Math.hypot(c.x-W.cx,c.z-W.cz);if(d<td){td=d;ts=Math.abs(c.u);tp=c;}}set(L.trn.g.gain,td<170?Math.min(.9,ts*.05)*14/(14+td)*1.6:0,.15);set(L.trn.f.frequency,180+ts*13,.2);
  const H=law.heli;set(L.heli.g.gain,H?Math.min(.55,26/(26+H.d)):0,.2);
  birdT-=dt;if(birdT<0){birdT=(W.winter?5:1.6)+Math.random()*4;if(n<.4&&W.wet<.4&&!car&&!rm)bird();}
  const h=W.hour|0;if(hr<0)hr=h;if(h!==hr){hr=h;const q=here(-656,-791,190),c=((h+11)%12)+1;if(q.g>.03||1)for(let i=0;i<c;i++)bell(174,(rm?.022:.055)*Math.max(.12,q.g),i*1.9,{g:1,p:q.p*.5});}
  // the merry-go-round organ
  const cd=Math.hypot(CARO.x-W.cx,CARO.z-W.cz);fair(L.org,!rm&&cd<95&&W.hour>9&&W.hour<23.6?Math.min(.34,8/(8+cd)*.5):0);}
let amT=0,muT=0,waT=0;
function ding(pos){for(const t of[0,.13])tone(2350,{k:'sine',t,d:.5,v:.09,pos}),tone(3890,{k:'sine',t,d:.3,v:.05,pos});}
function bird(){const p={g:.4+Math.random()*.6,p:Math.random()*2-1},b=2300+Math.random()*1900,k=Math.random();if(k<.5)for(let i=0;i<3+Math.random()*4;i++)tone(b*(1+Math.random()*.2),{k:'sine',t:i*.11,d:.07,f2:b*(.75+Math.random()*.6),v:.022,pos:p});else if(k<.8)for(let i=0;i<2;i++)tone(b*.72,{k:'sine',t:i*.32,d:.2,f2:b*.60,v:.024,pos:p});else for(let i=0;i<9;i++)tone(b*(i%2?1:1.28),{k:'sine',t:i*.052,d:.045,v:.016,pos:p});}
// ---------------- what happens in the game
const SOFT=m=>m>=6&&m<=11;
function crash(v,x,z,kind){const p=here(x??W.cx,z??W.cz,10),k=cl(v/14,.08,1);hiss({f:900+Math.random()*500,f2:260,q:.5,d:.16+k*.3,v:.55*k,pos:p});tone(92,{k:'sine',f2:38,d:.14+k*.12,v:.7*k,pos:p});if(k>.16)for(const f of[620,910,1490])tone(f*(.9+Math.random()*.2),{k:'square',d:.05+k*.12,v:.045*k,pos:p});if(k>.34){for(let i=0;i<7;i++)tone(2600+Math.random()*3600,{k:'sine',t:.03+Math.random()*.32,d:.06,v:.05*k,pos:p});}}
let crT=0,stT=0,scT=0;
function handlers(){
  on('voice',(who,txt)=>{if(who&&who[2])speak(who[2],txt,{main:true});});on('hush',hush);
  on('shout',(p,k)=>{const l=p.look||{h:1};speak({p:(l.h>1.02?118:l.h<.97?225:168)*(.9+(p.id*37%20)/100),f:l.h>1.02?.88:1.05,s:1.25},k==='flee'?'aah noo!':k==='cop'?'politie staan blijf!':'hee jao noe da',{v:.75,pos:here(p.x,p.z,7)});});
  on('coin',()=>seq([[0,988,.07,.10],[.07,1319,.32,.12]],{k:'square'}));on('tick',()=>seq([[0,784,.08,.13],[.08,1047,.16,.13]]));on('tock',()=>tone(1240,{k:'square',d:.05,v:.05}));on('beep',k=>tone(k?1047:523,{k:'square',d:k?.5:.18,v:.10}));
  on('mission',k=>{if(!ok)return;const t=ac.currentTime+.05,o=gain(.5,sfx);if(k==='start'){[[0,57],[.14,60],[.28,64],[.42,69]].forEach(([d,n])=>I.brass(t+d,[n],.22,.5,o));I.brass(t+.62,[57,64,69,72],.55,.42,o);}else if(k==='done'){[[0,67,.13],[.15,67,.10],[.27,67,.10],[.40,72,.30],[.72,71,.12],[.86,72,.12],[1.0,76,.8]].forEach(([d,n,l])=>I.brass(t+d,[n,n-(n===76?4:5)],l,.55,o));I.tuba(t,48,.2,.7,o);I.tuba(t+.4,43,.2,.7,o);I.tuba(t+1,48,.8,.8,o);}else{[[0,64],[.22,63],[.44,62],[.66,57]].forEach(([d,n],i)=>I.brass(t+d,[n],i===3?.8:.18,.4,o));}});
  on('menu',o=>tone(o?520:390,{d:.06,v:.07}));on('found',()=>seq([[0,784,.3,.12],[.09,988,.3,.12],[.18,1175,.3,.12],[.27,1568,.6,.12]]));on('snap',()=>{hiss({f:4200,d:.03,v:.3});hiss({f:2600,d:.05,v:.24,t:.09});});on('caralarm',()=>{const l=[];for(let i=0;i<15;i++)l.push([i*.42,1180,.19,.055],[i*.42+.21,890,.19,.055]);seq(l,{k:'square'});});
  on('splat',(x,y,z)=>{const p=here(x,z,7);hiss({f:900,f2:180,q:.7,d:.2,v:.55,pos:p});tone(210,{k:'sine',f2:60,d:.12,v:.35,pos:p});for(let i=0;i<4;i++)hiss({f:700+Math.random()*900,d:.04,v:.12,t:.08+Math.random()*.2,pos:p});});
  on('wanted',(l,o)=>{if(!(l>o))return;hiss({k:'bandpass',f:1800,q:2,d:.09,v:.18});seq([[.10,740,.08,.07],[.20,988,.12,.07]],{k:'square'});});on('lost',()=>seq([[0,523,.3,.09],[.12,659,.3,.09],[.24,784,.6,.09]],{k:'sine'}));on('busted',()=>{tone(98,{k:'sawtooth',d:1.2,v:.16,f2:73});tone(147,{k:'sawtooth',d:1.2,v:.10,f2:110});});on('ko',()=>{tone(130,{k:'triangle',d:1.6,v:.3,f2:41});});
  on('ouch',(d,w)=>{if(w==='pie')return;tone(120,{k:'sine',f2:60,d:.1,v:.3});speak({p:215,f:1,s:1.5},d>14?'aau!':'oef',{v:.8});});
  on('step',(v,m)=>{if(W.room){if(m===33){hiss({f:430,q:.5,d:.07,v:.07*v});tone(70,{k:'sine',f2:48,d:.05,v:.06*v});return;}const w=m===25||m===36;hiss({f:w?1250:2100,q:.9,d:.03,v:.075*v});tone(w?128:155,{k:w?'triangle':'sine',f2:w?74:92,d:w?.07:.04,v:(w?.13:.07)*v});if(A.rev)hiss({f:1500,q:.4,d:.04,v:.06*v,out:A.rev});return;}const s=SOFT(m),w=W.snow>.5;if(w){hiss({f:1700,q:.6,d:.09,v:.10*v});hiss({f:900,q:.8,d:.06,v:.08*v,t:.03});}else if(s)hiss({f:520,q:.5,d:.08,v:.10*v});else{hiss({f:m===8?2400:1700+Math.random()*500,q:.9,d:m===8?.08:.03,v:(m===8?.10:.085)*v});tone(105,{k:'sine',f2:62,d:.05,v:.09*v});}if(W.wet>.5&&!s)hiss({f:3400,q:.4,d:.06,v:.05*v});});
  on('door',(k,x,z)=>{const p=here(x,z,5);if(p.g<.12)return;if(k){hiss({f:1900,q:2,d:.03,v:.16,pos:p});tone(170,{k:'triangle',f2:120,d:.06,v:.10,pos:p,t:.02});hiss({f:380,q:.6,d:.35,a:.08,v:.05,pos:p,t:.05});}else hiss({f:520,f2:820,q:.8,d:.55,a:.10,v:.10,pos:p});});
  on('sit',k=>{hiss({f:k?620:900,q:.6,d:.10,v:.10});tone(k?95:120,{k:'sine',f2:60,d:.07,v:.10});});on('cup',()=>{tone(2100,{k:'sine',d:.12,v:.05});tone(3150,{k:'sine',d:.08,v:.03,t:.01});hiss({f:700,q:.5,d:1.1,a:.2,v:.05,t:.15});});on('lift',()=>{tone(880,{k:'sine',d:.5,v:.09});tone(660,{k:'sine',d:.7,v:.09,t:.28});hiss({f:300,q:.7,d:1.0,a:.3,v:.08});});
  on('claps',(n,x,z)=>{const p=here(x,z,12);for(let i=0;i<Math.min(46,n*7);i++)hiss({f:1100+Math.random()*1500,q:1.4,d:.028,v:.05+Math.random()*.06,t:Math.random()*2.6*(.4+Math.random()*.6),pos:p});});on('click',k=>tone(k?1500:1100,{k:'square',d:.018,v:.05}));on('good',()=>seq([[0,880,.10,.10],[.09,1319,.22,.10]],{k:'sine'}));on('bad',()=>seq([[0,247,.16,.12],[.15,196,.26,.12]],{k:'triangle'}));
  on('jump',()=>hiss({f:900,f2:1500,d:.10,v:.06}));on('splash',(x,z,k)=>{const p=here(x,z,10);hiss({f:1500,f2:380,q:.4,d:.55*Math.min(1.6,k),v:.42*Math.min(1.5,k),a:.02,pos:p});tone(120,{k:'sine',f2:45,d:.2,v:.3,pos:p});});on('out',()=>hiss({f:1800,q:.4,d:.3,v:.12}));
  on('swing',()=>hiss({f:700,f2:1700,q:1.2,d:.11,v:.12,a:.03}));on('hitby',p=>{const h=here(p.x,p.z,7);hiss({f:1300,q:.7,d:.06,v:.5,pos:h});tone(170,{k:'sine',f2:70,d:.09,v:.5,pos:h});});on('punched',()=>{hiss({f:1100,q:.7,d:.06,v:.4});tone(150,{k:'sine',f2:60,d:.1,v:.45});});
  on('throw',()=>hiss({f:600,f2:2000,q:1,d:.16,v:.14,a:.04}));on('pop',()=>{hiss({f:1400,q:.3,d:.10,v:.7});tone(300,{k:'sine',f2:80,d:.08,v:.5});for(let i=0;i<14;i++)hiss({f:4000+Math.random()*3000,q:2,d:.03,v:.05,t:.1+Math.random()*.8});});on('party',(x,z,n)=>{if(n>2&&ok){const t=ac.currentTime+.1,o=gain(.4,sfx);[72,76,79,84].forEach((q,i)=>I.brass(t+i*.09,[q],i===3?.4:.07,.4,o));}});
  on('eat',()=>{for(let i=0;i<3;i++)hiss({f:1500+i*300,q:1.2,d:.06,v:.12,t:i*.17});tone(660,{d:.12,v:.05,t:.55});});
  on('empty',()=>tone(150,{k:'square',d:.05,v:.06}));on('item',()=>tone(700,{d:.05,v:.08}));
  on('crash',(v,dv,x,z,k)=>{if(W.t-crT<.07&&dv<5)return;crT=W.t;crash(dv,x,z,k);});on('bump',(a,b,dv,x,z)=>{if(dv<1.8&&W.t-crT>.12){crT=W.t;crash(dv*.7,x,z);}});on('scrape',v=>{if(W.t-scT<.08||!v.pl)return;scT=W.t;hiss({f:2300,q:1.5,d:.09,v:.12});});on('land',(v,im)=>{const p=here(v.x,v.z);tone(75,{k:'sine',f2:40,d:.16,v:cl(im*.06,.1,.6),pos:p});hiss({f:500,d:.1,v:.2,pos:p});});
  on('wreck',v=>{const p=here(v.x,v.z,16);hiss({f:700,f2:90,q:.3,d:.9,v:.9,pos:p});tone(70,{k:'sine',f2:28,d:.7,v:.9,pos:p});});
  on('honk',v=>{const p=here(v.x,v.z,13);if(p.g<.04)return;if(v.s.ped){ding(p);return;}const f=HORN[v.t]||[392,494];for(const q of f)if(q)tone(q*(1+(v.id%7-3)*.012),{k:'sawtooth',h:.18+Math.random()*.2,d:.05,v:.075,pos:p});});
  on('train',(t,k)=>{const c=(rail.cars||[])[0];if(!c)return;const p=here(690,-919,40);if(k==='stop'){hiss({k:'bandpass',f:3100,q:18,d:1.4,v:.7,pos:p,a:.3});hiss({f:900,q:.4,d:.8,v:.14,t:1.3,pos:p});}else seq([[0,880,.18,.10],[.24,880,.18,.10],[.48,880,.18,.10],[1.2,392,.7,.12]],{k:'square',pos:p});});
  on('knock',(k,x,y,z,sp)=>{const p=here(x,z,9),q=cl(sp/12,.2,1),lamp=k.startsWith('lamp');for(const f of lamp?[210,540,870,1310]:[430,760,1180])tone(f*(.9+Math.random()*.2),{k:'triangle',d:lamp?.6:.12,v:.16*q,pos:p});hiss({f:1600,q:.6,d:.1,v:.3*q,pos:p});if(!lamp)for(let i=0;i<4;i++)hiss({f:1200+Math.random()*1500,d:.04,v:.12*q,t:.12+i*.09+Math.random()*.05,pos:p});});
  on('board',v=>{if(v.s.two||v.s.boat){tone(180,{d:.05,v:.1});return;}tone(95,{k:'sine',f2:60,d:.09,v:.4});hiss({f:1300,q:.7,d:.05,v:.2});E.rpm=(EN[v.t]||EN.hatch)[0]*2.2;E.gear=0;});on('leave',v=>{if(!v.s.two&&!v.s.boat){tone(90,{k:'sine',f2:55,d:.1,v:.42});hiss({f:1200,q:.7,d:.05,v:.2});}});
  on('steal',(v,k)=>{if(k==='parked'){hiss({f:2600,q:4,d:.05,v:.2});hiss({f:3100,q:4,d:.05,v:.2,t:.12});if(v.id%5===0)for(let i=0;i<8;i++)tone(i%2?860:660,{k:'square',t:.6+i*.28,h:.2,d:.05,v:.05});}});on('alarm',()=>seq([[0,1900,.12,.10],[.14,2300,.3,.10]],{k:'sine'}));
  on('down',(p,h)=>{if(h>6){const q=here(p.x,p.z,8);tone(110,{k:'sine',f2:50,d:.12,v:.5,pos:q});hiss({f:700,d:.09,v:.3,pos:q});}});on('panic',(x,z,n)=>{if(n>2&&W.t-stT>1.5){stT=W.t;const p=here(x,z,16);for(let i=0;i<3;i++)speak({p:210+i*45,f:1.1,s:1.3},'aaah',{v:.4,pos:p});}});
  on('crate',()=>{tone(260,{k:'triangle',f2:180,d:.08,v:.25});hiss({f:900,d:.05,v:.2});});}

// ---------------- the piano in the old hall: a small waltz, written for it
let pno=null;const BAR=1.36,CH={d:[38,57,62,65],g:[43,58,62,67],a:[45,57,61,67],b:[46,58,62,65],f:[41,57,60,65],c:[36,58,64,67]},LH='ddgadbadfcfbgdad',RH=[[69,1],[74,1],[77,1],[76,1.5],[74,.5],[69,1],[70,1],[74,1],[79,1],[77,1],[76,1],[73,1],[74,2],[69,1],[70,1],[74,1],[77,1],[76,1],[79,1],[73,1],[74,3],[72,1],[77,1],[81,1],[79,1.5],[77,.5],[76,1],[77,2],[72,1],[74,1],[77,1],[82,1],[82,1],[81,.5],[79,.5],[74,1],[81,1],[77,1],[74,1],[73,1],[76,1],[79,1],[74,3]];
export const TUNE=LH.length*BAR+1.6;
/** play it, or stop it */
export function piano(on){if(!ok||muted)return;if(pno){const g=pno;pno=null;g.gain.setTargetAtTime(0,ac.currentTime,.12);setTimeout(()=>g.disconnect(),900);}if(!on)return;const o=pno=gain(.9,sfx);o.connect(A.rev);const nt=(n,t,v,d)=>{const f=mt(n)*(1+(Math.random()-.5)*.0012);for(const[r,a,k]of[[1,1,1],[2.001,.42,.7],[3.003,.20,.5],[4.01,.10,.35]])tone(f*r,{k:'sine',t,a:.004,d:d*k,v:v*a,out:o});hiss({f:900+n*22,q:.8,d:.02,v:v*.25,t,out:o});};
  [...LH].forEach((c,i)=>{const t=i*BAR,[b,...h]=CH[c];nt(b,t,.13,1.5);for(const k of[1,2])if(i<LH.length-1||k<2)for(const n of h)nt(n,t+k*BAR/3+.012*(n%3),.040,.55);});let t=0;for(const[n,b]of RH){nt(n,t+.01*Math.random(),.13,.5+b*.55);t+=b*BAR/3;}nt(77,(LH.length-1)*BAR,.08,2);}
