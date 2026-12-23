// Furniture for rooms: small models around their own middle, front towards +x, standing on y = 0.
import {PB} from './kit.js';
const MET=[.40,.41,.42,5],CHR=[.62,.63,.64,5],BLK=[.085,.085,.095,2],DRK=[.15,.155,.165,0],WHT=[.90,.89,.86,2],OAK=[.62,.47,.31,2],GLA=[.40,.50,.50,3],TI=(a=.5)=>[a,a,a,6],P=()=>new PB();
/** four people can lean on it: seat .45 m high, back towards -x */
export const chair=()=>{const p=P();for(const s of[-1,1]){p.path([[.21,.012,s*.20],[-.21,.012,s*.20],[-.17,.44,s*.185]],.011,4,CHR);p.tube([.21,.012,s*.20],[.17,.44,s*.185],.011,.011,4,CHR);}
  p.box(.005,.435,0,.41,.028,.42,TI());p.push(-.20,.46,0,0,0,.17);p.box(0,.0,0,.022,.36,.40,TI());p.pop();return p.geo();};
/** black bentwood chair */
export const bistro=()=>{const p=P();for(const[x,z]of[[.17,.16],[.17,-.16],[-.17,.16],[-.17,-.16]])p.tube([x*1.15,0,z*1.15],[x,.44,z],.013,.016,5,BLK);p.lathe([[.001,.43],[.205,.43],[.21,.45],[.20,.465],[.001,.462]],12,BLK);p.path([[-.17,.45,.16],[-.225,.74,.17],[-.24,.88,.10],[-.245,.90,0],[-.24,.88,-.10],[-.225,.74,-.17],[-.17,.45,-.16]],.013,5,BLK);p.path([[-.18,.46,.08],[-.235,.74,.07],[-.24,.80,0],[-.235,.74,-.07],[-.18,.46,-.08]],.009,4,BLK);return p.geo();};
/** bar stool, seat at .76 */
export const stool=()=>{const p=P();for(let i=0;i<4;i++){const a=i*Math.PI/2+.785;p.tube([Math.cos(a)*.24,0,Math.sin(a)*.24],[Math.cos(a)*.13,.74,Math.sin(a)*.13],.013,.013,4,BLK);}p.lathe([[.19,.27],[.205,.28],[.19,.29]],12,BLK);p.lathe([[.001,.73],[.17,.735],[.175,.765],[.001,.772]],12,BLK);return p.geo();};
const legs=(p,l,w,h,c,i=.06)=>{for(const x of[-1,1])for(const z of[-1,1])p.box(x*(l/2-i),0,z*(w/2-i),.035,h,.035,c);};
/** plain table, long side along x */
export const table=(l=1.4,w=.7,top=WHT,leg=MET,h=.74)=>()=>{const p=P();legs(p,l,w,h-.03,leg);p.box(0,h-.03,0,l,.03,w,top);p.box(0,h-.075,0,l-.14,.045,w-.14,leg);return p.geo();};
/** round table on one foot */
export const round=(r=.38,top=OAK,leg=BLK,h=.74)=>()=>{const p=P();p.lathe([[.21,0],[.21,.018],[.03,.05],[.03,h-.03],[r,h-.028],[r,h],[.001,h+.001]].map((q,i)=>i>2?[...q,top]:[...q,leg]),16,leg);return p.geo();};
/** a seat of the lecture hall; up: folded away */
export const fold=up=>()=>{const p=P(),G=TI();p.push(-.13,.40,0,0,0,.20);p.box(0,0,0,.035,.47,.44,G);p.box(-.028,.02,0,.018,.40,.40,BLK);p.pop();if(up){p.push(-.08,.42,0,0,0,.10);p.box(.03,0,0,.045,.36,.42,G);p.box(.058,.02,0,.012,.32,.38,BLK);p.pop();}else{p.box(.11,.405,0,.41,.045,.43,G);p.box(.10,.39,0,.36,.015,.38,BLK);}
  p.box(.05,.60,.262,.30,.03,.045,BLK);p.box(-.07,0,.262,.06,.60,.03,BLK);p.box(.0,0,.262,.20,.02,.05,BLK);return p.geo();};
/** lectern of the big hall: dark blue grey, wide, with a sloping top and a microphone */
export const lectern=()=>{const p=P(),C=[.20,.24,.30,2];p.box(0,0,0,.62,1.02,2.2,C);p.push(-.02,1.02,0,0,0,-.10);p.box(0,0,0,.74,.05,2.3,[.13,.15,.19,2]);p.pop();p.tube([.18,1.05,.5],[.10,1.38,.5],.008,.006,4,BLK);p.ball(.10,1.40,.5,.022,BLK,6);p.box(-.05,1.05,-.45,.03,.30,.50,BLK);p.box(-.067,1.08,-.45,.005,.24,.45,[.30,.50,.62,4]);p.box(.312,.10,0,.006,.80,2.0,[.24,.28,.35,2]);return p.geo();};lectern.lamp=.10;
/** screen, keyboard and mouse for a table .74 high */
export const pc=()=>{const p=P();p.box(-.12,.74,0,.20,.012,.24,BLK);p.box(-.16,.75,0,.03,.14,.05,BLK);p.box(-.14,.86,0,.025,.33,.55,BLK);p.box(-.126,.875,0,.004,.30,.52,[.42,.58,.70,4]);p.box(.12,.74,0,.14,.015,.42,DRK);p.box(.12,.74,.28,.09,.02,.05,BLK);return p.geo();};pc.lamp=.11;
/** an open laptop */
export const laptop=()=>{const p=P();p.box(0,.742,0,.22,.014,.32,MET);p.push(-.11,.75,0,0,0,.28);p.box(0,0,0,.008,.21,.32,MET);p.box(.006,.012,0,.003,.185,.295,[.45,.60,.72,4]);p.pop();return p.geo();};laptop.lamp=.11;
/** papers, a book and a cup */
export const papers=()=>{const p=P();p.push(0,.741,-.08,.2);p.box(0,0,0,.21,.004,.297,[.93,.93,.90,0]);p.pop();p.push(.04,.741,.18,-.35);p.box(0,0,0,.17,.03,.24,TI());p.pop();p.lathe([[.001,.741],[.028,.741],[.038,.83],[.034,.83],[.001,.76]],8,WHT);p.pop;return p.geo();};
/** tray with a plate, a bowl and a glass */
export const tray=()=>{const p=P();p.box(0,.742,0,.33,.012,.44,TI());p.lathe([[.001,.754],[.07,.754],[.11,.77],[.001,.765]],12,WHT);p.push(.0,0,.0);p.lathe([[.06,.765],[.045,.80],[.001,.805]],8,[.66,.46,.22,0]);p.pop();p.push(.09,0,-.15);p.lathe([[.001,.754],[.028,.754],[.033,.85],[.001,.84]],8,[.78,.55,.22,3]);p.pop();p.push(.08,0,.15);p.lathe([[.03,.754],[.055,.79],[.045,.79],[.001,.785]],8,[.36,.55,.24,0]);p.pop();return p.geo();};
/** cup of coffee */
export const cup=()=>{const p=P();p.lathe([[.001,.741],[.065,.744],[.03,.75],[.040,.80],[.035,.80],[.001,.79]],9,WHT);p.lathe([[.034,.793],[.001,.794]],8,[.26,.15,.09,2]);return p.geo();};
/** upholstered seat for one, deep and low */
export const lounge=()=>{const p=P();p.box(.02,.14,0,.66,.26,.74,TI());p.push(-.27,.32,0,0,0,.20);p.box(0,0,0,.17,.48,.74,TI(.47));p.pop();for(const s of[-1,1])p.box(0,.12,s*.40,.68,.44,.10,TI(.45));legs(p,.70,.84,.14,BLK);return p.geo();};
/** bench without a back, l long along z */
export const bench=(l=1.8)=>()=>{const p=P();p.box(0,.36,0,.46,.09,l,TI());p.box(0,.32,0,.40,.04,l-.1,OAK);for(const s of[-1,1])p.box(0,0,s*(l/2-.2),.38,.32,.05,BLK);return p.geo();};
/** wall bench with a cushion, l long along z, back at -x */
export const pew=(l=2)=>()=>{const p=P();p.box(.0,0,0,.44,.38,l,OAK);p.box(.02,.38,0,.44,.08,l-.03,TI());p.push(-.20,.46,0,0,0,.10);p.box(0,0,0,.05,.50,l,OAK);p.box(.035,.06,0,.045,.36,l-.03,TI(.47));p.pop();return p.geo();};
/** plant in a tub */
export const plant=(h=1.5,n=15)=>()=>{const p=P();p.lathe([[.001,0],[.17,0],[.22,.42],[.20,.42],[.19,.38],[.001,.38]],12,[.86,.86,.83,2]);p.lathe([[.19,.385],[.001,.39]],10,[.20,.15,.11,0]);let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<n;i++){const a=i*2.4+r()*.5,t=.25+r()*.55,L=h*(.55+r()*.45)-.35,w=.055+r()*.05,g=.75+r()*.5;const C=[.20*g,.36*g,.17*g,0];const at=(k,o)=>{const q=t*k*k*.95,R=Math.sin(q)*L*k+.03,Y=.38+Math.cos(q*.9)*L*k;return[Math.cos(a)*R-Math.sin(a)*o,Y,-(Math.sin(a)*R+Math.cos(a)*o)];};const W=k=>w*Math.sin(Math.min(1,k*1.05)*Math.PI*.92+.12);for(let k=0;k<4;k++){const u=k/4,v=(k+1)/4,A=at(u,-W(u)),B=at(u,W(u)),D=at(v,W(v)),E=at(v,-W(v));p.q(A,B,D,E,C);p.q(B,A,E,D,C);}}return p.geo();};
/** row of lockers, l long along z, front at +x */
export const lockers=(l=2.4)=>()=>{const p=P(),n=Math.round(l/.3);p.box(0,0,0,.46,1.92,l,DRK);for(let i=0;i<n;i++)for(let k=0;k<4;k++){const z=-l/2+(i+.5)*l/n;p.box(.235,.08+k*.455,z,.014,.435,l/n-.022,TI((i*7+k*3)%5===0?.56:.5));p.box(.246,.30+k*.455,z+.09,.012,.03,.02,CHR);}return p.geo();};
/** a closed door in its frame, for a wall; front at +x */
export const door=(pane=true,w=.93)=>()=>{const p=P(),F=[.80,.80,.77,2];for(const s of[-1,1])p.box(.02,0,s*(w/2+.035),.10,2.16,.07,F);p.box(.02,2.09,0,.10,.07,w+.14,F);p.box(.012,.01,0,.045,2.08,w,TI());if(pane){p.box(.034,1.05,.0,.006,.85,.20,[.30,.38,.40,3]);}p.box(.055,1.02,w/2-.11,.05,.02,.02,CHR);p.box(.075,1.02,w/2-.16,.015,.02,.13,CHR);return p.geo();};
/** doors of the lift */
export const lift=()=>{const p=P(),S=[.66,.67,.68,5];for(const s of[-1,1])p.box(.03,0,s*.60,.12,2.24,.12,S);p.box(.03,2.12,0,.12,.14,1.32,S);for(const s of[-1,1])p.box(-.005,.01,s*.268,.03,2.11,.53,[.55,.56,.57,5]);p.box(.03,.95,.86,.02,.26,.11,S);for(const y of[1.02,1.12])p.push(.042,y,.86,0,0,-Math.PI/2).lathe([[.018,0],[.018,.006],[.001,.006]],10,[.95,.72,.35,4]).pop();p.box(.092,2.15,0,.004,.075,.22,BLK);p.box(.096,2.165,0,.002,.045,.10,[.95,.45,.18,4]);return p.geo();};lift.lamp=.35;
/** radiator under a window, l long along z */
export const radiator=(l=1.4)=>()=>{const p=P();p.box(.0,.12,0,.10,.55,l,[.88,.88,.85,2]);const n=Math.round(l/.11);for(let i=0;i<n;i++)p.box(.052,.15,-l/2+(i+.5)*l/n,.012,.49,.05,[.80,.80,.77,2]);p.tube([0,0,l/2-.06],[0,.14,l/2-.06],.011,.011,5,WHT);return p.geo();};
/** three bins for paper, plastic and the rest */
export const bins=()=>{const p=P();[[.16,.40,.62],[.84,.52,.14],[.35,.36,.37]].forEach((c,i)=>{p.box(0,0,(i-1)*.42,.40,.92,.40,[.72,.73,.73,5]);p.box(0,.92,(i-1)*.42,.40,.03,.40,[...c,2]);p.box(.202,.70,(i-1)*.42,.006,.16,.30,[...c,2]);p.box(.0,.951,(i-1)*.42,.22,.004,.16,BLK);});return p.geo();};
/** fire extinguisher on the wall */
export const extinguisher=()=>{const p=P();p.push(.10,.0,0);p.lathe([[.001,.62],[.07,.63],[.075,.68],[.075,1.02],[.05,1.09],[.02,1.11],[.02,1.15],[.001,1.15]],10,[.74,.10,.08,2]);p.box(.03,1.13,0,.10,.03,.03,BLK);p.path([[.0,1.12,.03],[.02,1.0,.09],[.03,.76,.085]],.010,4,BLK);p.pop();p.box(.006,1.34,0,.006,.22,.22,[.80,.10,.08,0]);return p.geo();};
/** machine with cans and bars behind glass; front at +x */
export const vending=()=>{const p=P();p.box(0,0,0,.80,1.85,.92,TI());p.box(.402,.42,-.09,.008,1.32,.66,[.55,.62,.66,4]);let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;const CO=[[.75,.20,.14],[.85,.62,.16],[.20,.44,.30],[.18,.32,.58],[.88,.87,.83],[.45,.22,.40]];for(let k=0;k<5;k++){p.box(.408,.46+k*.25,-.09,.006,.012,.64,[.3,.3,.32,0]);for(let i=0;i<7;i++){const c=CO[r()*6|0];p.box(.410,.474+k*.25,-.375+i*.095,.01,.13+r()*.05,.065,[...c,4]);}}p.box(.402,.10,-.09,.012,.20,.60,BLK);p.box(.402,1.05,.35,.012,.34,.14,BLK);p.box(.41,1.25,.35,.006,.08,.10,[.35,.70,.55,4]);return p.geo();};vending.lamp=.16;
/** coffee machine on a cupboard, with cups */
export const coffee=()=>{const p=P();p.box(0,0,0,.62,.86,.98,OAK);p.box(0,.86,0,.66,.035,1.02,DRK);p.box(-.02,.895,-.10,.48,.66,.46,[.12,.125,.135,2]);p.box(.222,1.28,-.10,.008,.18,.30,[.62,.72,.76,4]);p.box(.235,1.13,-.10,.05,.08,.10,CHR);p.box(.20,.905,-.10,.16,.02,.24,MET);for(let i=0;i<3;i++)for(let j=0;j<2;j++){p.push(-.10+j*.12,.895,.24+i*.10);p.lathe([[.026,0],[.036,.09+.05*((i+j)%2)],[.001,.09+.05*((i+j)%2)]],8,WHT);p.pop();}return p.geo();};coffee.lamp=.14;
/** 1.2 m of counter: steel top, glass shield, dishes. kind 0 hot food, 1 salads, 2 plain with till; front at +x */
export const counter=kind=>()=>{const p=P();p.box(-.02,.10,0,.74,.76,1.2,TI());p.box(-.02,0,0,.64,.10,1.2,DRK);p.box(0,.86,0,.86,.04,1.2,CHR);p.box(.50,.80,0,.24,.025,1.2,CHR);for(const s of[-.45,.45])p.box(.42,.74,s,.14,.05,.03,CHR);
  if(kind<2){const F=kind?[[.36,.56,.22],[.80,.26,.16],[.88,.76,.30],[.55,.24,.36]]:[[.70,.42,.16],[.86,.70,.36],[.55,.26,.14],[.42,.52,.22]];for(let i=0;i<4;i++){p.box(-.02,.895,-.45+i*.30,.42,.012,.26,MET);p.box(-.02,.905,-.45+i*.30,.36,.03,.22,[...F[i],0]);for(let k=0;k<3;k++)p.ball(-.12+k*.10,.935,-.48+i*.30+(k%2)*.06,.035,[F[i][0]*1.12,F[i][1]*1.12,F[i][2]*1.12,0],6,.6);}for(const s of[-.58,.58])p.box(.05,.90,s,.03,.42,.02,CHR);p.box(.10,1.32,0,.42,.012,1.2,GLA);p.push(.30,1.10,0,0,0,.35);p.box(0,0,0,.010,.24,1.18,GLA);p.pop();p.box(.02,1.29,0,.10,.025,1.1,[1,.88,.66,4]);}
  else{p.box(-.10,.90,-.15,.30,.04,.34,BLK);p.push(-.02,.94,-.15,0,0,.35);p.box(0,0,0,.03,.24,.34,BLK);p.box(-.017,.02,0,.003,.20,.30,[.45,.62,.72,4]);p.pop();p.box(.16,.90,.25,.12,.03,.09,BLK);for(let i=0;i<4;i++)p.box(-.08+i*.0,.90+i*.012,.42,.30,.01,.24,[.55,.36,.22,0]);}return p.geo();};
/** the same without a definition per call */
export const counters=[0,1,2].map(k=>{const f=counter(k);f.lamp=.45;return f;});
/** cold shelf with bottles and sandwiches; front at +x */
export const fridge=()=>{const p=P();p.box(-.05,0,0,.70,2.0,1.25,[.80,.81,.81,2]);p.box(.303,.30,0,.01,1.55,1.15,[.72,.80,.84,4]);let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;const CO=[[.86,.40,.16],[.30,.52,.24],[.72,.16,.14],[.88,.84,.74],[.24,.40,.60],[.82,.72,.30]];for(let k=0;k<5;k++){p.box(.33,.32+k*.31,0,.05,.012,1.13,CHR);for(let i=0;i<12;i++){const c=CO[r()*6|0],h=k<3?.17+r()*.05:.08;p.box(.33,.332+k*.31,-.51+i*.093,.05,h,.062,[...c,4]);}}p.box(.30,1.86,0,.02,.12,1.25,TI());return p.geo();};fridge.lamp=.15;
/** tray rack on wheels */
export const rack=()=>{const p=P();legs(p,.62,.52,1.7,CHR,.02);for(let k=0;k<9;k++){p.box(0,.18+k*.17,0,.58,.012,.48,MET);if(k%3!==1)p.box(-.02,.192+k*.17,0,.42,.018,.34,[.45,.32,.24,0]);}return p.geo();};
/** whiteboard on wheels */
export const board=()=>{const p=P();for(const s of[-1,1]){p.box(0,.04,s*.80,.50,.04,.05,MET);p.box(0,.08,s*.80,.04,1.85,.04,MET);}p.box(.0,.75,0,.03,1.10,1.58,[.95,.95,.94,2]);p.box(.03,.73,0,.07,.02,1.4,MET);for(const[y,z,l,c]of[[1.62,-.4,.5,[.12,.22,.55,0]],[1.50,-.35,.62,[.12,.22,.55,0]],[1.36,-.45,.4,[.62,.12,.10,0]],[1.15,.3,.5,[.12,.12,.14,0]]])p.box(.016,y,z,.002,.012,l,c);return p.geo();};
/** ring of light that hangs from the ceiling, y = 0 is where it is fixed */
export const ring=(r=.55,d=.9)=>()=>{const p=P(),n=24;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,A=[Math.cos(a)*r,-d,Math.sin(a)*r],B=[Math.cos(b)*r,-d,Math.sin(b)*r];p.tube(A,B,.026,.026,6,[1,.86,.62,4]);}for(let i=0;i<3;i++){const a=i*2.094;p.tube([Math.cos(a)*r,-d,Math.sin(a)*r],[0,0,0],.004,.004,3,BLK);}return p.geo();};
/** black track with four spots, l long along x, y = 0 is the track */
export const track=(l=3)=>()=>{const p=P();p.box(0,-.03,0,l,.03,.035,BLK);for(let i=0;i<4;i++){const x=-l/2+(i+.5)*l/4,s=i%2?1:-1;p.push(x,-.03,0,0,s*.5);p.tube([0,0,0],[0,-.06,0],.010,.010,5,BLK);p.tube([0,-.05,0],[0,-.19,0],.034,.042,9,BLK);p.lathe([[.001,-.1905],[.036,-.1905]],9,[1,.90,.70,4]);p.pop();}return p.geo();};
/** globe lamp on a wire, y = 0 is the ceiling */
export const globe=(d=1.6,r=.20)=>()=>{const p=P();p.tube([0,0,0],[0,-d+r,0],.006,.006,4,BLK);p.lathe([[.05,-d+r+.05],[.05,-d+r-.01]],8,BLK);p.ball(0,-d,0,r,[1,.92,.76,4],14);return p.geo();};
/** old lantern of iron and glass for the big hall */
export const chandelier=(d=3)=>()=>{const p=P();p.tube([0,0,0],[0,-d+.5,0],.010,.010,5,BLK);const n=8;for(let i=0;i<n;i++){const a=i/n*6.2832,c=Math.cos(a),s=Math.sin(a),b=(i+1)/n*6.2832;p.path([[0,-d+.5,0],[c*.30,-d+.30,s*.30],[c*.62,-d+.02,s*.62]],.012,4,BLK);p.tube([c*.62,-d,s*.62],[Math.cos(b)*.62,-d,Math.sin(b)*.62],.012,.012,4,BLK);p.tube([c*.62,-d,s*.62],[c*.62,-d+.12,s*.62],.022,.022,6,[.92,.88,.78,0]);p.ball(c*.62,-d+.17,s*.62,.045,[1,.84,.52,4],6,1.35);}return p.geo();};
/** beer pumps on a counter 1.1 high */
export const taps=()=>{const p=P();p.box(0,1.10,0,.10,.05,.62,CHR);for(const s of[-1,1])p.tube([0,1.1,s*.24],[0,1.42,s*.24],.022,.022,8,CHR);p.tube([0,1.42,-.32],[0,1.42,.32],.034,.034,10,CHR,true);for(const z of[-.18,0,.18]){p.tube([.02,1.42,z],[.11,1.36,z],.012,.010,6,CHR);p.box(.02,1.45,z,.025,.13,.035,TI());}p.box(.14,1.10,0,.20,.02,.60,MET);return p.geo();};
/** a row of glasses or bottles, l long along z */
export const glasses=(l=1)=>()=>{const p=P();let s=3;const r=()=>(s=s*16807%2147483647)/2147483647;const n=Math.round(l/.085);for(let i=0;i<n;i++){p.push(r()*.03-.015,0,-l/2+(i+.5)*l/n);p.lathe([[.001,0],[.026,.002],[.034,.13],[.001,.125]],7,[.72,.78,.78,3]);p.pop();}return p.geo();};
export const bottles=(l=1)=>()=>{const p=P();let s=9;const r=()=>(s=s*16807%2147483647)/2147483647;const n=Math.round(l/.10),C=[[.16,.24,.13],[.34,.20,.09],[.50,.36,.16],[.60,.62,.60],[.12,.13,.14],[.46,.12,.10]];for(let i=0;i<n;i++){const c=C[r()*6|0],h=.22+r()*.09;p.push(0,0,-l/2+(i+.5)*l/n);p.lathe([[.001,0],[.036,.002],[.037,h*.62],[.014,h*.78],[.013,h],[.001,h]],7,[...c,2]);p.pop();}return p.geo();};
/** seat cushion shaped like a drum */
export const pouf=()=>{const p=P();p.lathe([[.001,0],[.24,0],[.27,.05],[.27,.36],[.24,.42],[.001,.43]],14,TI());return p.geo();};
/** coats on hooks, 1.5 m along z; front at +x */
export const coats=()=>{const p=P();p.box(0,1.66,0,.04,.12,1.6,OAK);const C=[[.18,.22,.30],[.42,.16,.14],[.30,.32,.26],[.13,.13,.14],[.55,.44,.30]];for(let i=0;i<8;i++){const z=-.70+i*.20;p.tube([.02,1.72,z],[.10,1.74,z],.008,.008,4,CHR);if(i!==2&&i!==5){const c=C[i*3%5],h=.80+((i*5)%3)*.10;p.push(.10,1.70-h,z);p.box(0,0,0,.17,h,.24,[...c,0],.55);p.pop();}}return p.geo();};
