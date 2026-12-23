// Street furniture, lamps, traffic lights, walls and the parked cars.
import {D,terrain} from './data.js';
import {T,G,U,lights,glows,cast} from './gfx.js';
import {PB,Inst,Grid} from './kit.js';
import {MB} from './mesh.js';
import {S} from './tex.js';
import * as C from './cars.js';
import {SINK,edgeAt,edgesNear,floorAt,surfAt,waterAt} from './ground.js';
const IR=[.085,.105,.10,2],DG=[.17,.18,.19,2],GR=[.42,.43,.44,5],WD=[.50,.34,.20,0],GL=[.10,.13,.15,3],WH=[.90,.90,.88,2],LW=[1,.84,.58,4],LC=[1,.93,.82,4],TI=[.5,.5,.5,6],TP=[.5,.5,.5,1],BK=[.06,.06,.065,2],RD=[.70,.10,.08,2];
const ST=[.66,.62,.54,0];
export const hash=(i,k=1)=>{let h=Math.imul(i+1,374761393)+Math.imul(k,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
const M={
 lampA(){const b=new PB();b.lathe([[.17,-.1],[.17,.14],[.115,.22],[.085,.95],[.065,1.02],[.042,3.15],[.07,3.25],[.03,3.40]],9,IR);b.tube([-.24,3.0,0],[.24,3.0,0],.016,.016,5,IR);b.box(0,3.40,0,.20,.46,.20,LW,1.62);for(const[x,z]of[[1,1],[1,-1],[-1,1],[-1,-1]])b.tube([x*.105,3.38,z*.105],[x*.168,3.88,z*.168],.011,.011,4,IR);b.box(0,3.87,0,.38,.04,.38,IR);b.lathe([[.26,3.91],[.12,4.08],[.045,4.14],[.045,4.2],[.001,4.30]],8,IR);return b;},
 lampB(){const b=new PB();b.tube([0,-.1,0],[0,.9,0],.075,.07,8,DG);b.tube([0,.9,0],[0,5.0,0],.052,.042,8,DG);b.tube([0,4.95,0],[.62,5.08,0],.028,.024,6,DG);b.box(.72,5.05,0,.62,.055,.22,DG);b.box(.72,5.035,0,.50,.02,.17,LC);return b;},
 lampC(){const b=new PB();b.tube([0,-.1,0],[0,8.6,0],.095,.055,8,GR);b.tube([0,8.5,0],[1.5,8.85,0],.04,.032,6,GR);b.box(1.75,8.82,0,.85,.08,.28,DG);b.box(1.78,8.80,0,.66,.02,.22,LC);return b;},
 bench(){const b=new PB();for(const z of[-.75,.75]){b.box(0,0,z,.42,.40,.06,DG);b.push(-.20,.40,z,0,0,.18);b.box(0,0,0,.05,.46,.06,DG);b.pop();}for(let k=0;k<4;k++)b.box(-.15+k*.115,.42,0,.095,.035,1.85,WD);for(let k=0;k<3;k++){b.push(-.225-k*.022,.52+k*.13,0,0,0,.18);b.box(0,0,0,.03,.10,1.85,WD);b.pop();}return b;},
 bin(){const b=new PB();b.lathe([[.21,0],[.23,.05],[.23,.82],[.26,.84],[.26,.92],[.12,1.02],[.001,1.03]],12,DG);b.box(.21,.66,0,.05,.12,.24,BK);return b;},
 rack(){const b=new PB();for(const x of[-.3,.3]){b.path([[x,0,-.02],[x,.72,-.02],[x+.0,.72,.02],[x,0,.02]],.022,5,GR);}return b;},
 stop(){const b=new PB();for(const x of[-1.7,0,1.7])b.box(x,0,-.62,.07,2.35,.07,DG);for(const x of[-1.7,1.7])b.box(x,0,.52,.06,2.35,.06,DG);b.box(0,2.35,-.05,3.8,.11,1.55,DG);b.box(0,2.33,-.05,3.0,.02,.12,LC);for(const x of[-.85,.85])b.box(x,.25,-.62,1.58,1.95,.02,GL);b.box(-1.7,.25,-.05,.02,1.95,1.05,GL);b.box(1.7,.25,-.05,.10,1.85,1.05,[.86,.84,.78,4]);b.box(-.35,.45,-.42,2.2,.05,.34,WD);b.tube([2.6,0,.5],[2.6,2.9,.5],.035,.035,6,GR);b.box(2.6,2.4,.5,.46,.46,.05,[.96,.78,.10,2]);b.box(2.6,1.3,.5,.36,.55,.05,WH);return b;},
 stopB(){const b=new PB();b.tube([0,0,0],[0,2.9,0],.035,.035,6,GR);b.box(0,2.4,0,.46,.46,.05,[.96,.78,.10,2]);b.box(0,1.25,0,.36,.55,.05,WH);return b;},
 bollard(){const b=new PB();b.lathe([[.085,-.05],[.085,.12],[.062,.16],[.062,.74],[.082,.76],[.082,.84],[.05,.92],[.001,.94]],9,IR);b.lathe([[.0655,.58],[.0655,.68]],9,WH);return b;},
 art0(){const b=new PB();b.box(0,0,0,1.1,.95,1.1,ST,.94);const B=[.30,.24,.15,5];b.lathe([[.20,.95],[.30,1.05],[.34,1.3],[.22,1.75],[.26,2.05],[.23,2.35],[.10,2.5]],10,B);b.ball(0,2.72,0,.17,B,10,1.15);b.tube([.18,2.32,.05],[.62,2.0,.22],.07,.05,6,B);b.tube([-.2,2.32,0],[-.42,1.72,.12],.07,.05,6,B);return b;},
 art1(){const b=new PB(),B=[.48,.17,.10,2];b.box(0,0,0,1.4,.25,1.4,ST);const p=[];for(let i=0;i<=44;i++){const u=i/44,t=u*Math.PI*3;p.push([Math.cos(t)*(.55-.31*u),.2+u*2.78,Math.sin(t)*(.55-.31*u)]);}b.path(p,.10,9,B);b.ball(p[44][0],p[44][1],p[44][2],.10,B,9);return b;},
 art2(){const b=new PB(),B=[.62,.60,.55,0];b.box(0,0,0,1.3,.4,1.3,ST);b.push(0,.4,0,.4,0,.16);b.box(0,0,0,.55,1.5,.5,B,.8);b.pop();b.push(.1,1.8,0,1.1,0,-.2);b.box(0,0,0,.9,.55,.55,B,.75);b.pop();b.ball(0,2.65,0,.30,B,10);return b;},
 fountain(){const b=new PB();b.lathe([[1.75,0],[1.75,.42],[1.62,.52],[1.45,.52],[1.45,.30]],24,ST);b.disc(0,.34,0,1.46,24,[.20,.30,.30,3]);b.lathe([[.26,.1],[.20,.9],[.62,1.18],[.60,1.24],[.12,1.22],[.10,1.62],[.001,1.72]],14,ST);b.disc(0,1.225,0,.56,14,[.20,.30,.30,3]);return b;},
 post(){const b=new PB(),O=[.86,.32,.06,2];b.box(0,.35,0,.52,.95,.48,O,.97);b.box(0,0,0,.30,.36,.26,DG);b.box(0,1.29,0,.55,.04,.51,[.20,.20,.22,2]);b.box(.262,1.05,0,.012,.05,.34,BK);return b;},
 charger(){const b=new PB();b.box(0,0,0,.26,1.35,.22,[.88,.90,.90,2],.96);b.box(.13,.95,0,.02,.18,.14,BK);b.box(.135,1.18,0,.012,.03,.12,[.25,.9,.45,4]);b.path([[.10,.85,.12],[.18,.4,.22],[.12,.3,.3],[.06,.7,.13]],.018,5,BK);return b;},
 board(){const b=new PB();for(const z of[-.42,.42])b.box(0,0,z,.06,2.0,.06,DG);b.box(0,.75,0,.05,1.15,.80,[.80,.79,.72,2]);b.box(.03,.95,0,.012,.80,.66,[.36,.48,.42,0]);b.box(.032,1.35,.1,.012,.3,.12,[.75,.68,.45,0]);return b;},
 tap(){const b=new PB();b.lathe([[.14,0],[.12,.05],[.10,.92],[.19,1.0],[.19,1.05],[.001,1.03]],12,[.16,.42,.62,2]);b.tube([.02,1.03,0],[.10,1.14,0],.014,.014,5,GR);return b;},
 table(){const b=new PB();b.lathe([[.22,0],[.22,.02],[.03,.05],[.03,.71],[.36,.72],[.36,.745],[.001,.746]],14,[.62,.61,.58,5]);for(const a of[.4,2.6,4.4]){b.push(Math.cos(a)*.66,0,Math.sin(a)*.66,-a,0,0);chair(b);b.pop();}return b;},
 parasol(){const b=new PB();b.lathe([[.22,0],[.22,.02],[.03,.05],[.03,.71],[.40,.72],[.40,.745],[.001,.746]],14,[.62,.61,.58,5]);for(const a of[.3,1.9,3.5,5.0]){b.push(Math.cos(a)*.70,0,Math.sin(a)*.70,-a,0,0);chair(b);b.pop();}b.tube([0,.7,0],[0,2.62,0],.026,.022,6,[.80,.78,.72,2]);const n=8,R=1.45;const o=[0,2.72,0];for(let k=0;k<n;k++){const a=k/n*Math.PI*2,c=(k+1)/n*Math.PI*2,p=[Math.cos(a)*R,2.24,-Math.sin(a)*R],q=[Math.cos(c)*R,2.24,-Math.sin(c)*R],p2=[p[0],2.08,p[2]],q2=[q[0],2.08,q[2]];b.q(p,q,o,o,TI);b.q(q,p,o,o,[.40,.40,.40,6]);b.q(p2,q2,q,p,TI);b.q(q2,p2,p,q,[.40,.40,.40,6]);}return b;},
 recycle(){const b=new PB();for(const z of[-1.1,0,1.1]){b.box(0,0,z,.72,1.15,.66,[.50,.52,.52,5],.95);b.box(.33,.72,z,.10,.30,.40,BK);b.box(.0,1.15,z,.66,.05,.60,DG);}return b;},
 gate(){const b=new PB();b.box(0,0,0,.36,1.05,.36,[.88,.55,.10,2]);for(let k=0;k<7;k++)b.box(.45+k*.5,.92,0,.5,.10,.06,k%2?WH:RD);return b;},
 mast(){const b=new PB(),R=.9,H=34;for(let k=0;k<3;k++){const a=k*2.094,c=a+2.094;const P=(t,h)=>[Math.cos(t)*R*(1-h*.7),h*H,Math.sin(t)*R*(1-h*.7)];b.tube(P(a,0),P(a,1),.07,.05,5,GR);for(let i=0;i<14;i++){b.tube(P(a,i/14),P(c,(i+1)/14),.03,.03,3,GR);b.tube(P(a,i/14),P(c,i/14),.025,.025,3,GR);}}for(let k=0;k<6;k++){const a=k*1.05;b.box(Math.cos(a)*.75,H-4+(k%2)*2,Math.sin(a)*.75,.22,1.9,.30,WH);}b.ball(0,H+.6,0,.16,[1,.12,.08,4],6);b.tube([0,H-1,0],[0,H+.5,0],.04,.03,4,GR);return b;},
 silo(){const b=new PB();b.lathe([[1,0],[1,7],[.86,7.5],[.001,7.9]],20,[.80,.80,.76,2]);for(const y of[2.3,4.6,6.9])b.lathe([[1.012,y],[1.012,y+.08]],20,[.58,.58,.55,2]);return b;},
 tank(){const b=new PB();b.lathe([[1,0],[1,.82],[.94,.88],[.001,.96]],26,[.82,.82,.79,2]);for(const y of[.27,.55])b.lathe([[1.004,y],[1.004,y+.012]],26,[.60,.60,.57,2]);return b;},
 signal(){const b=new PB();b.tube([0,-.1,0],[0,2.35,0],.055,.05,8,DG);b.box(0,2.30,0,.16,.94,.30,BK);b.box(-.02,2.24,0,.03,1.06,.42,BK);for(let k=0;k<3;k++){b.push(.085,2.45+k*.29,0,Math.PI/2,0,0);b.disc(0,0,0,.10,12,[.05,.05,.05,2],'z');b.pop();}return b;},
 dot(){const b=new PB();b.push(0,0,0,Math.PI/2,0,0);b.disc(0,0,.0,1,12,[1,1,1,7],'z');b.pop();return b;},
 orb(){const b=new PB();b.ball(0,0,0,1,[1,1,1,7],8);return b;},
};
function chair(b){const c=[.44,.35,.24,2];b.box(0,.42,0,.42,.03,.42,c);b.push(.20,.45,0,0,0,-.14);b.box(0,0,0,.025,.44,.40,c);b.pop();for(const[x,z]of[[-1,-1],[1,-1],[1,1],[-1,1]])b.tube([x*.18,0,z*.18],[x*.17,.43,z*.17],.012,.012,4,GR);}
export const geo=n=>M[n]().geo();
const KIND={10:'bench',11:'bin',12:'rack',13:'stop',14:'bollard',15:'art0',16:'fountain',17:'post',18:'charger',19:'board',21:'tap',22:'table',23:'parasol',24:'recycle',26:'gate',27:'mast',28:'silo'};
const CAP={bench:140,bin:90,rack:160,stop:30,stopB:20,bollard:260,art0:16,art1:16,art2:16,fountain:12,post:20,charger:30,board:20,tap:10,table:160,parasol:160,recycle:30,gate:20,mast:12,silo:24,tank:24,lampA:240,lampB:360,lampC:240,signal:70};
const RAD={mast:1e4,silo:1500,tank:1500,lampA:1,lampB:1,lampC:1};
// how solid things are for the physics: radius, height, mass class (0 = fixed, 1 = breaks loose)
export const SOLID={bench:[.55,.9,1],bin:[.28,1,1],rack:[.35,.7,0],stop:[0,0,0],stopB:[.08,3,1],bollard:[.12,.9,1],art0:[.75,3,0],art1:[.8,3,0],art2:[.8,3,0],fountain:[1.8,.5,0],post:[.35,1.3,1],charger:[.2,1.4,1],board:[.4,2,1],tap:[.16,1,1],table:[.75,.8,1],parasol:[.8,2.6,1],recycle:[1.1,1.2,0],gate:[.25,1,1],mast:[1.1,30,0],silo:[1,8,0],tank:[1,9,0]};
const I={};export const P={I,dead:new Set(),carGone:new Set()};
const CT=[['mini',.18],['hatch',.36],['estate',.15],['sedan',.09],['suv',.17],['van',.05]];
const PAINT=[[.10,.10,.11],[.10,.10,.11],[.35,.36,.38],[.35,.36,.38],[.55,.56,.57],[.74,.75,.76],[.84,.84,.83],[.84,.84,.83],[.13,.19,.31],[.11,.27,.42],[.44,.09,.10],[.58,.12,.10],[.20,.27,.22],[.42,.37,.30],[.72,.42,.14],[.30,.45,.50]];
export const carType=i=>{let h=hash(i,3);for(const[n,p]of CT){if((h-=p)<0)return n;}return'hatch';};
export const carPaint=i=>PAINT[hash(i,7)*PAINT.length|0];
let fg,lg,cg,sg,carY,fx,fz,sp=[];
/** where every kind of car keeps its wheels: [x, half track, radius] */
export const wheelsOf=n=>{const s=C.SPEC[n]||{};if(n==='truck')return[[2.85,1.05,.46],[-2.6,1.05,.46]];if(n==='vlaaikar')return[[.62,0,.2],[-.85,.56,.2]];const o=s.wo||0,h=s.W/2-.115;return[[s.wb/2+o,h,s.R],[-s.wb/2+o,h,s.R]];};
export function bodyGeo(n,lod,wheels){const b=n==='police'?C.police(lod):n==='taxi'?C.taxi(lod):n==='truck'?C.truck(lod):n==='vlaaikar'?C.vlaaikar():n==='scooter'?C.scooter():n==='bike'?C.bike():n==='bakfiets'?C.bakfiets():C.carBody(n,{lod});if(wheels&&!lod)for(const[x,h,r]of wheelsOf(n==='police'?'estate':n==='taxi'?'sedan':n))for(const z of h?[-1,1]:[0]){const w=C.wheel(r,.2,1);const g=w;const o=b.p.length/3;for(let k=0;k<g.p.length;k+=3)b.p.push(g.p[k]+x,g.p[k+1]+r,g.p[k+2]*1+z*h);b.n.push(...g.n);b.c.push(...g.c);for(const q of g.i)b.i.push(q+o);}return b;}
export function initProps(q){
  const inst=(n,g,cap,o)=>I[n]=new Inst(g,cap,o);
  for(const n in CAP){if(n==='dot')continue;inst(n,M[n]().geo(),CAP[n],{far:n==='mast'||n==='silo'||n==='tank'});}
  inst('dot',M.dot().geo(),120,{shadow:false});inst('orb',M.orb().geo(),200,{shadow:false});inst('bikeP',C.bike().geo(),90);inst('bikeL',C.bikeFar().geo(),420);
  for(const[n]of CT){inst('p_'+n,bodyGeo(n,0,true).geo(),24);inst('q_'+n,bodyGeo(n,1).geo(),n==='van'?50:170);}
  const[x0,y0,x1,y1]=D.box,mk=(n,X,Y,cs)=>new Grid(n,i=>D.x0+X[i]*.1,i=>-(D.y0+Y[i]*.1),cs,x0,-y1,x1-x0,y1-y0);
  fg=mk(D.f_x.length,D.f_x,D.f_y,40);lg=mk(D.l_x.length,D.l_x,D.l_y,60);cg=mk(D.c_x.length,D.c_x,D.c_y,40);P.fg=fg;P.lg=lg;P.cg=cg;
  carY=new Float32Array(D.c_x.length).fill(NaN);
  // squares whose car parks are underground, or that have no cars at all
  for(let i=0;i<D.c_x.length;i++){const x=D.x0+D.c_x[i]*.1,z=-(D.y0+D.c_y[i]*.1);if(x>-622&&x<-452&&z>-908&&z<-766||x>-425&&x<-285&&z>-1180&&z<-1028||Math.hypot(x+232,z+642)<48)P.carGone.add(i);}
  if(q.trees)for(let i=0;i<D.c_x.length;i++){const x=D.x0+D.c_x[i]*.1,z=-(D.y0+D.c_y[i]*.1);let hit=false;q.trees.grid.each(x,z,1.7,t=>{if(D.t_k[t]!==5&&(q.trees.x[t]-x)**2+(q.trees.z[t]-z)**2<2.9)hit=true;});if(hit)P.carGone.add(i);}
  // traffic lights stand on the right hand side of their lane
  const o={};for(let i=0;i<D.s_e.length;i++){const e=D.s_e[i],d=D.s_d[i],w=D.e_w[e]*.05+.55;edgeAt(e,D.s_s[i]*.1+d*.6,o);const x=o.x-o.dz*d*w,z=o.z+o.dx*d*w;sp.push({x,z,y:terrain(x,z),a:Math.atan2(o.dz*d,-o.dx*d),c:D.s_c[i],g:D.s_g[i],lx:o.x,lz:o.z,ly:o.y});}
  P.signals=sp;walls();
}
export const kindName=i=>{const k=D.f_k[i];if(k===13)return D.f_v[i]===1?'stopB':'stop';if(k===15)return'art'+(i%3);if(k===28&&D.f_v[i]>36)return'tank';return KIND[k];};
export const fPos=i=>[D.x0+D.f_x[i]*.1,-(D.y0+D.f_y[i]*.1),D.f_a[i]/256*Math.PI*2];
export const cPos=i=>[D.x0+D.c_x[i]*.1,-(D.y0+D.c_y[i]*.1),D.c_a[i]/256*Math.PI*2];
export const lPos=i=>[D.x0+D.l_x[i]*.1,-(D.y0+D.l_y[i]*.1),D.l_a[i]/256*Math.PI*2];
const CG={};
export function carGround(i,x,z){let y=carY[i];if(y!==y){y=floorAt(x,z,terrain(x,z)+1,.6,CG).h;if(surfAt(x,z)>=0)carY[i]=y;}return y;}
const PAR=[[.80,.76,.66],[.45,.10,.10],[.16,.27,.22],[.82,.80,.76],[.18,.22,.34],[.66,.44,.18]];
const racks=[];
/** put everything around the player into the instance buffers */
export function propsUpdate(x,z,q){
  racks.length=0;
  for(const k in I)if(k!=='dot'&&k!=='orb')I[k].begin();
  const R=q.prop;fg.each(x,z,R>1500?R:1500,i=>{if(P.dead.has(i))return;const k=D.f_k[i];const n=kindName(i);if(!n)return;const px=D.x0+D.f_x[i]*.1,pz=-(D.y0+D.f_y[i]*.1),d=Math.hypot(px-x,pz-z);if(d>(RAD[n]||(k===14||k===22?R*.7:R)))return;const a=D.f_a[i]/256*Math.PI*2,y=terrain(px,pz)-(k===12&&0);let r=1,g=1,b=1,s=1;if(n==='parasol'){const c=PAR[D.f_v[i]%PAR.length];r=c[0];g=c[1];b=c[2];}if(n==='silo'||n==='tank')s=Math.max(.8,D.f_v[i]*.1);
    I[n].add(px,y,pz,a,r,g,b,-1,0,0,s);
    if(k===12&&d<R*.7)racks.push([d,i,px,pz,a,y]);});
  racks.sort((a,b)=>a[0]-b[0]);
  for(const[d,i,px,pz,a,y]of racks){const nb=Math.min(8,Math.max(2,D.f_v[i]*2)),ca=Math.cos(a),sa=Math.sin(a);for(let j=0;j<nb;j++){if(hash(i*9+j)<.3)continue;const u=(j-(nb-1)/2)*.42,c=carPaint(i*7+j),bx=px+ca*u,bz=pz-sa*u;I[d<Math.min(24,q.carN)&&I.bikeP.n<I.bikeP.max?'bikeP':'bikeL'].add(bx,terrain(bx,bz),bz,a+Math.PI/2+(j%2?Math.PI:0),c[0],c[1],c[2],0,0,(hash(i+j)-.5)*.16);}
    if(nb>2&&d<R*.55)for(let j=1;j<nb/2;j++){const u=(j*2-(nb-1)/2-.4)*.42;I.rack.add(px+ca*u,y,pz-sa*u,a);}}
  lg.each(x,z,q.lamp,i=>{const px=D.x0+D.l_x[i]*.1,pz=-(D.y0+D.l_y[i]*.1);if((px-x)**2+(pz-z)**2>q.lamp*q.lamp||P.dead.has('l'+i))return;const k=D.l_k[i];I[k===0?'lampA':k===1?'lampB':'lampC'].add(px,terrain(px,pz),pz,D.l_a[i]/256*Math.PI*2,1,1,1,-1);});
  const R1=q.car,R0=q.carN;cg.each(x,z,R1,i=>{if(P.carGone.has(i))return;const px=D.x0+D.c_x[i]*.1,pz=-(D.y0+D.c_y[i]*.1),d=Math.hypot(px-x,pz-z);if(d>R1)return;const n=carType(i),c=carPaint(i);const near=d<R0&&I['p_'+n].n<I['p_'+n].max;const a=D.c_a[i]/256*Math.PI*2+(hash(i,5)<.5?Math.PI:0);I[(near?'p_':'q_')+n].add(px,carGround(i,px,pz),pz,a,c[0],c[1],c[2],0);});
  for(const s of sp)if((s.x-x)**2+(s.z-z)**2<q.lamp*q.lamp)I.signal.add(s.x,s.y,s.z,s.a);
  for(const k in I)if(k!=='dot'&&k!=='orb')I[k].end();
}
/** 0 red, 1 orange, 2 green */
export function phase(c,g,t){const u=((t+c*3.7+(g?13:0))%26+26)%26;return u<10?2:u<12.6?1:0;}
/** every frame: lamp light, glows, signal lights */
export function propsFrame(x,z,t,q){
  const on=U.uEnv.value.w,LR=(G.lmR||80)+14;
  if(on>.02)lg.each(x,z,q.glow,i=>{const px=D.x0+D.l_x[i]*.1,pz=-(D.y0+D.l_y[i]*.1),d=(px-x)**2+(pz-z)**2;if(d>q.glow*q.glow||P.dead.has('l'+i))return;const k=D.l_k[i],a=D.l_a[i]/256*Math.PI*2;const w=k===0?[1.0,.60,.27]:k===1?[1.0,.74,.44]:[1.0,.70,.38];const e=k===0?0:k===1?.72:1.75,lx=px+Math.cos(a)*e,lz=pz-Math.sin(a)*e;const f=.46*on;if(d<LR*LR)lights.add(lx,lz,k===2?19:k===1?14.5:13,w[0]*f,w[1]*f,w[2]*f);const h=k===0?3.65:k===1?5:8.75;glows.add(lx,terrain(px,pz)+h,lz,k===2?1.1:.85,w[0]*on*.9,w[1]*on*.9,w[2]*on*.9);});
  const D_=I.dot;D_.begin();for(const s of sp){const d=(s.x-x)**2+(s.z-z)**2;if(d>q.lamp*q.lamp)continue;const p=phase(s.c,s.g,t),k=2-p;const ca=Math.cos(s.a),sa=Math.sin(s.a),y=s.y+2.45+(p===0?2:p===1?1:0)*.29;const c=p===0?[1,.08,.05]:p===1?[1,.52,.06]:[.12,1,.42];D_.add(s.x+ca*.095,y,s.z-sa*.095,s.a,c[0],c[1],c[2],1,0,0,.088);glows.add(s.x+ca*.12,y,s.z-sa*.12,.42,c[0]*.5,c[1]*.5,c[2]*.5);}
  if(P.extraDots)P.extraDots(D_);D_.end();
}
// ---------- walls, fences and hedges
export const wallSegs=[];   // [x0,z0,x1,z1,height,half thickness,ground]: short pieces, because walls run up and down slopes
let bridgeEnds=null;
/** openings where a street or path runs through a wall: [from, to, head room] along the wall from a to b */
function openings(a,b,h){if(!bridgeEnds){bridgeEnds=new Set();for(let e=0;e<D.e_c.length;e++)if(D.e_lev[e]>0){bridgeEnds.add(D.e_a[e]);bridgeEnds.add(D.e_b[e]);}}
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),es=new Set(),o=[];for(let i=0,n=Math.ceil(L/7);i<=n;i++)for(const[u,v]of[[0,0],[6,6],[-6,-6]])for(const p of[0,1])for(const e of edgesNear(a[0]+(b[0]-a[0])*i/n+u,-(a[1]+(b[1]-a[1])*i/n+v),p)||[])es.add(e);
  for(const e of es){const lv=D.e_lev[e];const c=D.e_c[e],rd=c<10||c===15;for(let v=D.e_vo[e];v<D.e_vo[e+1]-1;v++){const px=D.x0+D.e_x[v]*.1,py=D.y0+D.e_y[v]*.1,qx=D.x0+D.e_x[v+1]*.1,qy=D.y0+D.e_y[v+1]*.1,ux=b[0]-a[0],uy=b[1]-a[1],vx=qx-px,vy=qy-py,k=ux*vy-uy*vx;if(Math.abs(k)<1e-6)continue;const t=((px-a[0])*vy-(py-a[1])*vx)/k,w=((px-a[0])*uy-(py-a[1])*ux)/k;const vl=Math.hypot(vx,vy)||1,e0=v===D.e_vo[e]?(bridgeEnds.has(D.e_a[e])?1.6:.12)/vl:0,e1=v===D.e_vo[e+1]-2?(bridgeEnds.has(D.e_b[e])?1.6:.12)/vl:0;if(w<-e0||w>1+e1||t<-.2||t>1.2)continue;if(lv<0){const zo=D.e_zo[e]+v-D.e_vo[e],z=(D.e_z[zo]+(D.e_z[zo+1]-D.e_z[zo])*w)*.01;if(terrain(a[0]+ux*t,-(a[1]+uy*t))-z>(rd?4.2:2.9))continue;}else if(lv>0){const zo=D.e_zo[e]+v-D.e_vo[e],z=(D.e_z[zo]+(D.e_z[zo+1]-D.e_z[zo])*w)*.01,g=terrain(a[0]+ux*t,-(a[1]+uy*t));if(z>g+h-.05||z<g-1.5)continue;}const sn=Math.max(.35,Math.abs(k)/(L*(Math.hypot(vx,vy)||1))),hw=(D.e_w[e]*.05+(rd?.7:.25))/sn;if(t*L+hw<0||t*L-hw>L)continue;o.push([Math.max(0,t*L-hw),Math.min(L,t*L+hw),rd?4.3:2.8]);}}
  o.sort((p,q)=>p[0]-q[0]);const r=[];for(const g of o){const l=r[r.length-1];if(l&&g[0]<l[1]+.8){l[1]=Math.max(l[1],g[1]);l[2]=Math.max(l[2],g[2]);}else r.push(g);}return r;}
function walls(){const mbs=new Map(),mb=(x,y)=>{const i=Math.floor((x-D.x0)/500),j=Math.floor((y-D.y0)/500),k=j*20+i;let m=mbs.get(k);if(!m)mbs.set(k,m=new MB(D.x0+(i+.5)*500,-(D.y0+(j+.5)*500),2048));return m;};
  for(let w=0;w<D.wl_k.length;w++){const k=D.wl_k[w],h=D.wl_h[w]*.1,r=[];for(let v=D.wl_vo[w];v<D.wl_vo[w+1];v++)r.push([D.x0+D.wl_x[v]*.1,D.y0+D.wl_y[v]*.1]);if(r.length<2)continue;
    const st={0:[S.ashlar,.50,.47,.41,.8],1:[S.brick,.50,.40,.34,.16],2:[S.ashlar,.52,.50,.46,.22],3:[S.metal,.20,.24,.22,.03],4:[S.woods,.40,.62,.34,.34],5:[S.ashlar,.50,.47,.41,.8]}[k];
    if(k===5&&r.length>3){let g=1e9;for(const p of r)g=Math.min(g,terrain(p[0],-p[1]));let ar=0;for(let i=0;i<r.length-1;i++)ar+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];const q=(ar<0?r.slice().reverse():r).map(p=>[p[0],-p[1]]);const l=q[q.length-1];if(Math.hypot(l[0]-q[0][0],l[1]-q[0][1])<.2)q.pop();const m=mb(r[0][0],r[0][1]);m.mat(st[0],st[1],st[2],st[3]);m.gy=g;m.ring(q,g-1,g+h);m.cap(q,g+h);for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8));for(let j=0;j<n;j+=1){const t=(j+.5)/n;m.box(a[0]+(b[0]-a[0])*t,g+h,g+h+.9,a[1]+(b[1]-a[1])*t,.42,.22,Math.atan2(b[1]-a[1],b[0]-a[0]));}wallSegs.push([a[0],a[1],b[0],b[1],h,.1,g]);}continue;}
    const T_=st[4],ps=[];for(let i=0;i<r.length-1;i++){const a=r[i],b=r[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.15)continue;const at=t=>[a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L];let t=0;for(const[u,v,hd]of openings(a,b,h)){if(u-t>.3)ps.push([at(t),at(u)]);t=v;
        if(k===0&&h>hd+.5&&v-u>.6){const c=at((u+v)/2),m=mb(c[0],c[1]),g=terrain(c[0],-c[1]),an=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);m.mat(st[0],st[1],st[2],st[3]);m.gy=g;m.box(c[0],g+hd,g+h,-c[1],(v-u)/2,T_,an);for(let q=u+.9;q<v;q+=1.9){const w=at(q);for(const o of[-1,1])m.box(w[0]+(b[1]-a[1])/L*T_*.8*o,g+h-.05,g+h+.75,-(w[1]-(b[0]-a[0])/L*T_*.8*o),.5,.16,an);}}}
      if(L-t>.3)ps.push([at(t),b]);}
    for(const[a,b]of ps){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.15||waterAt((a[0]+b[0])/2,-(a[1]+b[1])/2)!==null)continue;const m=mb(a[0],a[1]),n=Math.max(1,Math.ceil(L/6)),dx=(b[0]-a[0])/L,dy=(b[1]-a[1])/L,nx=dy*T_,ny=-dx*T_;
      for(let q=0;q<n;q++){const p0=[a[0]+(b[0]-a[0])*q/n,a[1]+(b[1]-a[1])*q/n],p1=[a[0]+(b[0]-a[0])*(q+1)/n,a[1]+(b[1]-a[1])*(q+1)/n],y0=terrain(p0[0],-p0[1]),y1=terrain(p1[0],-p1[1]);if(k===3&&Math.abs(y1-y0)>1.2*L/n)continue;wallSegs.push([p0[0],-p0[1],p1[0],-p1[1],h+Math.abs(y1-y0),T_,Math.min(y0,y1)]);
        if(k===3){m.mat(st[0],st[1],st[2],st[3]);m.gy=y0;const ang=Math.atan2(-dy,dx);m.box(p0[0],y0-.1,y0+h,-p0[1],.035,.035,ang);for(const u of[.18,.55,.94]){const A=(p,y,s)=>[p[0]+nx*.5*s,y,-(p[1]+ny*.5*s)];const e=.03;m.quad(A(p0,y0+h*u-e,1),A(p1,y1+h*u-e,1),A(p1,y1+h*u+e,1),A(p0,y0+h*u+e,1));m.quad(A(p1,y1+h*u-e,-1),A(p0,y0+h*u-e,-1),A(p0,y0+h*u+e,-1),A(p1,y1+h*u+e,-1));}
          if(h>.8)for(let s=.5;s<L/n;s+=.5){const t=s/(L/n),x=p0[0]+(p1[0]-p0[0])*t,y=p0[1]+(p1[1]-p0[1])*t,g=y0+(y1-y0)*t;const A=(o,yy,q)=>[x+dx*o+nx*.3*q,yy,-(y+dy*o+ny*.3*q)];m.quad(A(-.014,g+.05,1),A(.014,g+.05,1),A(.014,g+h*.94,1),A(-.014,g+h*.94,1));m.quad(A(.014,g+.05,-1),A(-.014,g+.05,-1),A(-.014,g+h*.94,-1),A(.014,g+h*.94,-1));}continue;}
        const P0=[p0[0]+nx,-(p0[1]+ny)],P1=[p1[0]+nx,-(p1[1]+ny)],Q0=[p0[0]-nx,-(p0[1]-ny)],Q1=[p1[0]-nx,-(p1[1]-ny)];m.mat(st[0],st[1],st[2],st[3]);m.gy=y0;const Y0=y0+h,Y1=y1+h;const u=L*q/n;
        m.quad([P0[0],y0-.5,P0[1]],[P1[0],y1-.5,P1[1]],[P1[0],Y1,P1[1]],[P0[0],Y0,P0[1]],u);m.quad([Q1[0],y1-.5,Q1[1]],[Q0[0],y0-.5,Q0[1]],[Q0[0],Y0,Q0[1]],[Q1[0],Y1,Q1[1]],u);
        if(k===1||k===2)m.mat(S.conc,.62,.60,.55);m.quad([P0[0],Y0,P0[1]],[P1[0],Y1,P1[1]],[Q1[0],Y1,Q1[1]],[Q0[0],Y0,Q0[1]]);if(q===0){m.mat(st[0],st[1],st[2],st[3]);m.quad([Q0[0],y0-.5,Q0[1]],[P0[0],y0-.5,P0[1]],[P0[0],Y0,P0[1]],[Q0[0],Y0,Q0[1]]);}if(q===n-1){m.mat(st[0],st[1],st[2],st[3]);m.quad([P1[0],y1-.5,P1[1]],[Q1[0],y1-.5,Q1[1]],[Q1[0],Y1,Q1[1]],[P1[0],Y1,P1[1]]);}
        if(k===0)for(let s=.9;s<L/n;s+=1.9){const t=s/(L/n),x=p0[0]+(p1[0]-p0[0])*t,y=p0[1]+(p1[1]-p0[1])*t,g=Y0+(Y1-Y0)*t;m.mat(st[0],st[1],st[2],st[3]);for(const o of[-1,1])m.box(x+nx*.8*o,g-.05,g+.75,-(y+ny*.8*o),.5,.16,Math.atan2(-dy,dx));}}}}
  for(const m of mbs.values())m.build(G.scene,{far:false});}
