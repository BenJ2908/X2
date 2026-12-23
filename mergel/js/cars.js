// Vehicle bodies: lofted from a few measurements. x forward, y up, z right, origin on the ground in the middle.
import {PB} from './kit.js';
const P1=[.5,.5,.5,1],GL=[.045,.055,.065,3],DK=[.05,.05,.055,0],BK=[.07,.07,.075,2],CH=[.72,.73,.75,5],HL=[.95,.96,1,4],TL=[.75,.05,.04,4],OR=[.95,.50,.08,0],YP=[.92,.74,.12,0];
const lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a,b)=>x<a?a:x>b?b:x,sm=t=>{t=cl(t,0,1);return t*t*(3-2*t);};
export const SPEC={
 mini:{L:3.6,W:1.64,H:1.5,wb:2.34,R:.29,nose:.72,cowl:.98,cx:.95,rf:.32,rr:-1.36,tx:-1.72,deck:.98,belt:.93,win:[[.86,-.12],[-.20,-1.05],[-1.12,-1.5]],mass:950,pow:1},
 hatch:{L:4.1,W:1.78,H:1.46,wb:2.58,R:.315,nose:.70,cowl:.97,cx:.88,rf:.18,rr:-1.36,tx:-1.92,deck:.99,belt:.92,win:[[.78,-.24],[-.32,-1.18],[-1.26,-1.66]],mass:1250,pow:1.1},
 estate:{L:4.65,W:1.84,H:1.47,wb:2.76,R:.325,nose:.70,cowl:.96,cx:.98,rf:.26,rr:-2.02,tx:-2.24,deck:1.0,belt:.92,win:[[.86,-.18],[-.26,-1.16],[-1.24,-2.05]],mass:1450,pow:1.15},
 sedan:{L:4.75,W:1.84,H:1.44,wb:2.84,R:.33,nose:.68,cowl:.95,cx:.92,rf:.16,rr:-1.02,tx:-1.72,deck:1.04,belt:.92,win:[[.82,-.22],[-.30,-1.22]],mass:1500,pow:1.2},
 suv:{L:4.55,W:1.88,H:1.68,wb:2.70,R:.36,nose:.88,cowl:1.12,cx:1.02,rf:.38,rr:-1.78,tx:-2.12,deck:1.14,belt:1.07,win:[[.92,-.16],[-.24,-1.16],[-1.24,-1.88]],mass:1700,pow:1.15,lift:.07},
 sport:{L:4.35,W:1.86,H:1.26,wb:2.52,R:.335,nose:.60,cowl:.84,cx:.62,rf:-.10,rr:-.72,tx:-1.72,deck:.92,belt:.82,win:[[.52,-.62],[-.70,-1.02]],mass:1300,pow:1.75},
 van:{L:5.2,W:1.98,H:2.22,wb:3.2,R:.34,nose:1.0,cowl:1.28,cx:1.72,rf:1.02,rr:-2.52,tx:-2.58,deck:1.1,belt:1.18,win:[[1.62,.72]],mass:2100,pow:1.0,lift:.03,box:1},
 bus:{L:11.8,W:2.5,H:3.05,wb:6.1,R:.48,nose:.95,cowl:1.12,cx:5.72,rf:5.52,rr:-5.78,tx:-5.86,deck:1.2,belt:1.08,win:[[5.55,3.9],[3.8,2.0],[1.9,.1],[0,-1.8],[-1.9,-3.7],[-3.8,-5.5]],mass:11000,pow:1.1,lift:.08,box:1,wo:.35},
 cab:{L:2.3,W:2.4,H:2.75,wb:1.2,R:.46,nose:1.1,cowl:1.5,cx:1.02,rf:.80,rr:-1.05,tx:-1.12,deck:1.4,belt:1.38,win:[[.95,-.35]],mass:6500,pow:1.0,lift:.2,box:1,one:1},
};
function section(s,x,arch,lod){ // half profile points [y,z] at station x
  const t=x/(s.L/2),at=Math.abs(t),W=s.W/2,e=s.L/2-Math.abs(x);
  let w=W*(1-.035*Math.pow(at,4));const rnd=s.box?.10:.30;if(e<rnd){const k=1-e/rnd;w-=W*(s.box?.07:.17)*k*k;}
  let yb=.19+(s.lift||0);if(e<.5&&!s.box)yb+=.07*sm(1-e/.5);if(arch>0)yb=Math.max(yb,arch);
  // top line
  const fx=s.L/2;let h,cab=0;const hood=x2=>s.nose+(s.cowl-s.nose)*Math.pow(cl((fx-x2)/(fx-s.cx),0,1),.55);
  if(x>=s.cx)h=hood(x);else if(x>s.rf){const q=(s.cx-x)/(s.cx-s.rf);h=lerp(s.cowl,s.H-.02,Math.pow(q,.86));cab=q;}else if(x>=s.rr){const m=(x-s.rr)/(s.rf-s.rr);h=s.H-.02+.03*Math.sin(m*Math.PI)-(s.box?0:.05*(1-m)*(1-m));cab=1;}else if(x>s.tx){const q=(s.rr-x)/(s.rr-s.tx);h=lerp(s.H-.07*(s.box?0:1),s.deck,Math.pow(q,1.15));cab=1-q;}else h=lerp(s.deck,s.deck-.05,cl((s.tx-x)/(s.tx+fx+1e-6),0,1));
  if(e<.12&&!s.box){h-=.13*Math.pow(1-e/.12,2);}
  const belt=Math.min(s.belt+.03*(-t),h-.035);const y3=Math.max(lerp(yb,belt,.34),arch>0?yb+.015:0),y4=Math.max(lerp(yb,belt,.72),y3+.02);
  const p=[[yb,0],[yb,w*.90],[yb+(arch>0?.0:.05),w*(arch>0?.985:.955)],[y3,w],[y4,w*.992],[belt,w*.955]];
  const wr=w*(s.box?.93:.745),k=sm(cab*1.6);
  if(cab>.001){const top=h;p.push([lerp(Math.min(h-.02,belt+.02),belt+.02,k),w*lerp(.90,.925,k)]);p.push([Math.max(belt+.025,top-.075),lerp(w*.84,wr,k)]);p.push([top-.012,lerp(w*.78,wr*.90,k)]);p.push([top+.012,0]);}
  else{p.push([h-.018,w*.90]);p.push([h-.002,w*.80]);p.push([h+.012,w*.46]);p.push([h+.018,0]);}
  p.w=w;p.h=h;p.belt=belt;return p;}
export function carBody(name,o={}){
  const s=SPEC[name],b=o.pb||new PB(),lod=o.lod||0;const fx=s.L/2,wx=[s.wb/2+(s.wo||0),-s.wb/2+(s.wo||0)];if(s.one)wx.length=1,wx[0]=.1;const Ra=s.R+.06;
  const st=new Map();const add=(x,a)=>{const k=Math.round(x*2000);if(!st.has(k)||a!==undefined)st.set(k,[x,a]);};
  for(const d of lod?[0,.16]:[0,.03,.09,.2,.36])add(fx-d),add(-fx+d);
  for(const x of[s.cx,s.rf,s.rr,s.tx])add(x);if(!lod){add(lerp(s.cx,s.rf,.5));add(lerp(s.rr,s.tx,.5));add(lerp(s.rf,s.rr,.35));add(lerp(s.rf,s.rr,.7));add(lerp(fx,s.cx,.6));}
  for(const w of s.win){add(w[0]);add(w[1]);}
  if(!lod)for(const c of wx)for(const f of[1,.93,.74,.42,0,-.42,-.74,-.93,-1]){const x=c+f*Ra,y=s.R+Math.sqrt(Math.max(0,Ra*Ra-(x-c)*(x-c)));add(x,Math.max(y,.2));if(Math.abs(f)===1)add(x+Math.sign(f)*.012,0);}
  const xs=[...st.values()].sort((a,b)=>b[0]-a[0]);
  // stations inside an arch need its height too
  const secs=xs.map(([x,a])=>{let arch=a||0;if(!lod&&a===undefined)for(const c of wx)if(Math.abs(x-c)<Ra)arch=s.R+Math.sqrt(Ra*Ra-(x-c)*(x-c));return{x,p:section(s,x,arch,lod)};});
  const M=secs[0].p.length,F=[];const V=(i,j,sd)=>[secs[i].x,secs[i].p[j][0],secs[i].p[j][1]*sd];
  const inWin=x=>s.win.some(w=>x<w[0]+1e-4&&x>w[1]-1e-4);
  for(let i=0;i<secs.length-1;i++){const xm=(secs[i].x+secs[i+1].x)/2;for(let j=0;j<M-1;j++){let c=P1;if(j===0)c=DK;else if(j===1)c=DK;
      if(j===6&&xm<s.cx&&xm>s.tx&&inWin(xm))c=GL;if(j===8&&(xm<s.cx&&xm>s.rf||xm<s.rr&&xm>s.tx&&!(s.box&&name==='van'||s.one)))c=GL;if(j===6&&xm<s.cx&&xm>s.tx&&!inWin(xm)&&!s.box)c=BK;if(s.box&&j===7&&xm>s.rf&&xm<s.cx)c=BK;if(name==='bus'&&j===6&&!inWin(xm))c=BK;
      F.push([i,j,c]);}}
  // normals with creases, per quad corner
  const fn=(a,b,c,d)=>{const u=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],v=[d[0]-b[0],d[1]-b[1],d[2]-b[2]];const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;return[n[0]/l,n[1]/l,n[2]/l,l];};
  const N=new Map(),C=new Map();for(const[i,j,c]of F){const n=fn(V(i,j,1),V(i,j+1,1),V(i+1,j+1,1),V(i+1,j,1));N.set(i*64+j,n);C.set(i*64+j,c);}
  const vn=(i,j,f,c)=>{const n0=N.get(f);let x=0,y=0,z=0;for(const[a,q]of[[i-1,j-1],[i-1,j],[i,j-1],[i,j]]){const k=a*64+q,n=N.get(k);if(!n||a<0||q<0)continue;if((C.get(k)===GL)!==(c===GL)||(C.get(k)===DK)!==(c===DK))continue;if(n[0]*n0[0]+n[1]*n0[1]+n[2]*n0[2]<.55)continue;const w=Math.min(n[3],.2);x+=n[0]*w;y+=n[1]*w;z+=n[2]*w;}if(j===M-1)z=0;const l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l];};
  for(const[i,j,c]of F){const f=i*64+j,A=V(i,j,1),B=V(i,j+1,1),Cc=V(i+1,j+1,1),E=V(i+1,j,1);const na=vn(i,j,f,c),nb=vn(i,j+1,f,c),nc=vn(i+1,j+1,f,c),ne=vn(i+1,j,f,c);
    // orientation: outward normal must point away from the axis
    const q=N.get(f),m=[(A[0]+Cc[0])/2,(A[1]+Cc[1])/2-.6,(A[2]+Cc[2])/2];const flip=q[1]*m[1]+q[2]*m[2]<0?-1:1;
    for(const sd of[1,-1]){const pt=(p,n)=>b.v(p[0],p[1],p[2]*sd,n[0]*flip,n[1]*flip,n[2]*flip*sd,c);const a=pt(A,na),d=pt(B,nb),e=pt(Cc,nc),g=pt(E,ne);if((flip>0)===(sd>0))b.i.push(a,d,e,a,e,g);else b.i.push(a,e,d,a,g,e);}}
  // end caps
  for(const[k,sg]of[[0,1],[secs.length-1,-1]]){const p=secs[k].p,x=secs[k].x;for(let j=0;j<M-1;j++){const y0=p[j][0],z0=p[j][1],y1=p[j+1][0],z1=p[j+1][1];const c=y1<.36?DK:P1;const q=[[x,y0,-z0],[x,y0,z0],[x,y1,z1],[x,y1,-z1]];sg>0?b.q(q[1],q[0],q[3],q[2],c):b.q(q[0],q[1],q[2],q[3],c);}}
  const W=s.W/2;
  if(!lod){ // trim
    const f=secs[0].p,hy=s.nose-(s.box?.12:.10),hw=W*.66;
    for(const z of[-1,1]){b.push(fx-(s.box?.03:.10),hy-.07,z*hw,-z*(s.box?0:.32));b.box(0,0,0,.14,s.box?.2:.12,W*.36,HL);b.box(-.005,-.012,0,.13,s.box?.224:.144,W*.40,BK);b.pop();
      b.push(-fx+(s.box?.02:.075),s.box?.95:s.deck-.25,z*W*(s.box?.74:.70),z*(s.box?0:-.34));b.box(0,0,0,.11,s.box?.34:.13,W*(s.box?.34:.28),TL);b.pop();
      if(!s.one||1){b.box(s.cx-.18,s.belt+.03,z*(W+.09),.10,.13,.17,P1);b.box(s.cx-.235,s.belt+.045,z*(W+.09),.01,.10,.14,BK);}
      const dz=z*(W+.004);if(!s.box)for(const x of[s.win[0][0]+.02,s.win[0][1]-.04,s.win[1]?s.win[1][1]+.02:0])if(x){b.box(x,.30,z*(W*.992),.012,s.belt-.36,.02,DK);}
      if(!s.box)for(const x of[s.win[0][1]+.10,s.win[1]?s.win[1][1]+.12:s.win[0][1]+.10])b.box(x,s.belt-.13,dz*.985,.16,.025,.03,CH);
      b.box(0,.20+(s.lift||0),z*(W*.95),s.wb-.8,.07,.05,DK);}
    b.box(fx-.045,s.box?.5:.36,0,.08,s.box?.22:.17,W*1.15,BK);if(!s.box)b.box(fx-.055,.56,0,.08,.07,W*.9,BK);
    b.box(fx-.012,s.box?.42:.44,0,.04,.11,.50,YP);b.box(-fx+.012,s.box?.62:.60,0,.04,.11,.50,YP);b.box(-fx+.05,.30+(s.lift||0)*.5,0,.08,.13,W*1.4,DK);
    if(name==='van'){b.box(-.6,.45,W-.012,.02,1.45,.03,DK);b.box(-1.9,.45,W-.012,.02,1.45,.03,DK);b.box(-fx-.004,.5,0,.02,1.5,.02,DK);b.box(-fx-.002,1.35,-.42,.02,.45,.62,GL);b.box(-fx-.002,1.35,.42,.02,.45,.62,GL);}
    if(name==='bus'){b.box(fx-.03,2.62,0,.10,.26,1.8,BK);b.box(fx+.015,2.67,0,.03,.16,1.5,[.95,.62,.12,4]);for(const x of[4.75,.5,-2.6]){b.box(x,.36,W-.0,.04+1.15,2.05,.03,GL);b.box(x,.36,W+.012,.03,2.05,.02,BK);}b.box(-1,3.0,0,3.2,.22,1.7,P1);b.box(2.8,3.0,0,1.6,.18,1.5,P1);}
  }else for(const z of[-1,1]){b.box(fx-.05,s.nose-.16,z*W*.66,.10,.12,W*.34,HL);b.box(-fx+.05,s.box?.95:s.deck-.22,z*W*.74,.10,s.box?.3:.14,W*.3,TL);for(const x of wx)b.tube([x,s.R,z*(W-.2)],[x,s.R,z*(W+.005)],s.R,s.R,8,DK,true);}
  return b;
}
export function wheel(R=.32,w=.21,lod=0){const b=new PB(),n=lod?10:18;b.push(0,0,0,0,Math.PI/2,0);const r=R*.66;b.lathe([[R*.6,-w/2],[R*.93,-w/2],[R,-w*.32],[R,w*.32],[R*.93,w/2],[r+.01,w/2],[r,w/2-.015]],n,[.055,.055,.06,0]);b.pop();for(const z of[-1,1]){const zz=z*(w/2-.045);if(z>0){b.disc(0,0,zz-.03,r,n,[.10,.10,.11,0],'z');for(let k=0;k<5;k++){b.push(0,0,zz-.02,0,0,k/5*Math.PI*2);b.box(0,r*.12,0,r*.26,r*.86,.03,CH,.8);b.pop();}b.push(0,0,zz-.02,0,Math.PI/2,0);b.lathe([[r*.24,0],[r*.24,.035],[.001,.04]],8,CH);b.lathe([[r*.90,-.01],[r*.90,.03],[r,.03]],n,CH);b.pop();}else{b.push(0,0,0,0,Math.PI,0);b.disc(0,0,-zz-.03,r,n,[.10,.10,.11,0],'z');for(let k=0;k<5;k++){b.push(0,0,-zz-.02,0,0,k/5*Math.PI*2);b.box(0,r*.12,0,r*.26,r*.86,.03,CH,.8);b.pop();}b.push(0,0,-zz-.02,0,Math.PI/2,0);b.lathe([[r*.24,0],[r*.24,.035],[.001,.04]],8,CH);b.lathe([[r*.90,-.01],[r*.90,.03],[r,.03]],n,CH);b.pop();b.pop();}}return b;}
// ---- special vehicles
export function police(lod){const b=carBody('estate',{lod}),s=SPEC.estate,W=s.W/2;const B=[.05,.16,.48,0],O=[.95,.42,.08,0];if(!lod){for(const z of[-1,1])for(let k=0;k<9;k++){const x=1.55-k*.38;b.push(x,.50,z*(W+.002),0,0,-.5);b.box(0,0,0,.13,.26,.012,k%2?B:O);b.pop();}}else for(const z of[-1,1]){b.box(0,.5,z*(W+.004),3.2,.2,.02,B);}
  b.box(-.25,s.H-.005,0,.30,.10,1.15,BK);b.box(-.25,s.H+.02,-.36,.27,.10,.40,[.15,.35,1,4]);b.box(-.25,s.H+.02,.36,.27,.10,.40,[.15,.35,1,4]);return b;}
export function taxi(lod){const b=carBody('sedan',{lod}),s=SPEC.sedan;b.box(-.1,s.H,0,.16,.13,.42,[1,.85,.35,4]);if(!lod)b.box(-.1,s.H-.01,0,.2,.03,.48,BK);return b;}
export function truck(lod){const b=new PB();b.push(2.75,0,0);carBody('cab',{pb:b,lod});b.pop();b.box(-1.05,.72,0,6.1,.16,1.0,DK);b.box(-1.25,.95,0,5.5,2.35,2.46,[.5,.5,.5,1]);b.box(-1.25,.90,0,5.54,.07,2.5,BK);b.box(-4.02,.80,0,.05,.18,2.3,BK);for(const z of[-1,1]){b.box(-4.03,.84,z*.95,.05,.13,.3,TL);if(!lod)for(let k=0;k<3;k++)b.box(-3.4+k*1.9,1.0,z*1.235,.05,2.25,.02,[.38,.38,.38,1]);}return b;}
/** the bakery three-wheeler with a pie on the roof */
export function vlaaikar(){const b=new PB(),C=[.5,.5,.5,1],CRM=[.93,.88,.76,2];
  b.box(.55,.34,0,.86,.62,1.08,C,.96);b.box(.50,.95,0,.74,.56,1.02,C,.84);b.box(.89,.98,0,.03,.42,.84,GL,.92);for(const z of[-1,1]){b.box(.50,1.0,z*.475,.5,.36,.05,GL,.9);b.box(.96,.60,z*.34,.06,.17,.17,HL);b.box(-1.29,.52,z*.52,.05,.13,.12,TL);}
  b.box(.985,.47,0,.05,.10,.6,BK);b.box(-.58,.42,0,1.42,1.02,1.22,CRM);b.box(-.58,.40,0,1.46,.06,1.26,C);b.box(-.58,1.42,0,1.46,.05,1.26,C);b.box(.05,.28,0,2.3,.10,.7,DK);for(const z of[-1,1])for(let i=0;i<10;i++){const P=k=>{const q=k*Math.PI/5+Math.PI/2,r=k%2?.14:.34;return[-.58+Math.cos(q)*r*z,.93+Math.sin(q)*r,.617*z];};b.q([-.58,.93,.617*z],P(i),P((i+1)%10),P((i+1)%10),C);}
  // the pie: crust, cherry filling and lattice
  b.push(-.58,1.49,0);const CR=[.80,.56,.27,0];b.lathe([[.50,0],[.62,.06],[.66,.16],[.60,.20],[.56,.15],[.02,.15]],22,CR);b.disc(0,.165,0,.565,22,[.62,.07,.09,2]);for(let k=-3;k<=3;k++){const h=Math.sqrt(Math.max(0,.56*.56-(k*.155)**2))*2;b.box(k*.155,.165,0,.055,.03,h,CR);b.box(0,.175,k*.155,h,.03,.055,CR);}b.pop();return b;}
export function scooter(){const b=new PB(),C=[.5,.5,.5,1];b.box(.02,.24,0,.52,.07,.30,C);b.box(.36,.28,0,.10,.55,.32,C,.7);b.box(-.42,.34,0,.62,.32,.30,C,.86);b.box(-.40,.66,0,.66,.10,.27,[.08,.07,.07,0]);b.tube([.36,.70,0],[.30,1.02,0],.03,.03,6,DK);b.tube([.28,1.03,-.30],[.28,1.03,.30],.017,.017,6,DK);b.ball(.40,.93,0,.085,HL,8);b.box(-.75,.56,0,.05,.08,.16,TL);b.tube([.52,.24,0],[.36,.72,0],.03,.03,6,CH);return b;}
export function bike(){const b=new PB(),C=[.5,.5,.5,1],w=.013;const R=.34;for(const x of[.53,-.52]){b.push(x,R,0,0,Math.PI/2,0);b.lathe([[R-.035,-.016],[R,-.012],[R,.012],[R-.035,.016]],20,DK);b.lathe([[R-.05,-.006],[R-.036,-.01],[R-.036,.01],[R-.05,.006]],20,CH);b.pop();for(let k=0;k<5;k++){const a=k/5*Math.PI;b.tube([x+Math.cos(a)*(R-.04),R+Math.sin(a)*(R-.04),0],[x-Math.cos(a)*(R-.04),R-Math.sin(a)*(R-.04),0],.0025,.0025,3,CH);}}
  b.path([[-.52,R,0],[-.06,.29,0],[.34,.80,0],[-.16,.66,0],[-.06,.29,0]],w,5,C);b.path([[-.52,R,.02],[-.20,.84,0]],w,5,C);b.path([[.53,R,0],[.40,.70,0],[.34,.98,0]],w,5,C);b.tube([-.06,.29,0],[-.20,.90,0],w,w,5,C);b.box(-.23,.90,0,.26,.05,.16,[.10,.06,.04,0],.8);b.path([[.18,1.02,-.29],[.31,1.02,-.2],[.35,1.0,0],[.31,1.02,.2],[.18,1.02,.29]],.012,5,DK);b.box(-.56,.70,0,.36,.02,.14,DK);b.box(-.73,.62,0,.03,.05,.05,TL);b.ball(.44,.86,0,.035,HL,6);b.box(-.52,.56,0,.5,.03,.05,C);return b;}
/** the same bicycle for a row at some distance */
export function bikeFar(){const b=new PB(),C=[.5,.5,.5,1],R=.34;for(const x of[.53,-.52]){b.push(x,R,0,0,Math.PI/2,0);b.lathe([[R-.04,-.012],[R,0],[R-.04,.012]],9,DK);b.pop();}
  for(const[p,q]of[[[-.52,R,0],[-.06,.29,0]],[[-.06,.29,0],[.36,.80,0]],[[-.52,R,0],[-.18,.72,0]],[[-.06,.29,0],[-.20,.90,0]],[[.53,R,0],[.35,.98,0]]])b.tube(p,q,.016,.016,3,C);b.box(-.23,.90,0,.26,.05,.14,[.10,.06,.04,0],.8);b.box(.28,1.0,0,.06,.03,.54,DK);b.box(-.56,.62,0,.36,.10,.10,DK);return b;}
export function bakfiets(){const b=bike();b.push(.95,0,0);b.box(-.02,.36,0,.86,.42,.60,[.52,.34,.18,0],1.12);b.box(-.02,.77,0,.94,.03,.66,[.35,.22,.12,0]);b.pop();return b;}
export function sloop(){const b=new PB(),C=[.5,.5,.5,1],T_=[.52,.33,.18,0];const N=10,L=6.2;let p=null;for(let i=0;i<=N;i++){const t=i/N,x=L/2-t*L,w=1.12*Math.pow(Math.sin(Math.min(1,t*1.35+.02)*Math.PI/2),.7)*(t>.8?1-.12*(t-.8)/.2:1),k=-.30+.18*Math.pow(1-t,3),top=.62+.22*Math.pow(1-t,2);const q=[[x-.1*(1-t),k,0],[x,.02,w*.72],[x+.05*(1-t),.38,w*.95],[x+.12*(1-t),top,w]];if(p)for(let j=0;j<3;j++)for(const s of[1,-1]){const f=a=>[a[0],a[1],a[2]*s];const A=f(p[j]),B=f(p[j+1]),D=f(q[j+1]),E=f(q[j]);s>0?b.q(E,A,B,D,j<1?[.45,.10,.08,0]:C):b.q(A,E,D,B,j<1?[.45,.10,.08,0]:C);const top=j===2;if(top){const B2=[B[0],B[1],B[2]-.07*s],D2=[D[0],D[1],D[2]-.07*s];s>0?b.q(D,B,B2,D2,T_):b.q(B,D,D2,B2,T_);const B3=[B2[0],.18,B2[2]*.86],D3=[D2[0],.18,D2[2]*.86];s>0?b.q(D2,B2,B3,D3,[.86,.84,.78,0]):b.q(B2,D2,D3,B3,[.86,.84,.78,0]);const B4=[B3[0],.18,0],D4=[D3[0],.18,0];s>0?b.q(D3,B3,B4,D4,T_):b.q(B3,D3,D4,B4,T_);}}p=q;}
  b.box(-L/2+.02,-.1,0,.06,.72,1.9,C);b.box(-1.9,.18,0,.5,.38,1.6,[.80,.76,.68,0]);b.box(.9,.18,0,.4,.36,1.7,[.80,.76,.68,0]);b.box(-.5,.18,.35,.5,.75,.6,C);b.box(-.32,.92,.35,.04,.30,.6,GL);b.box(-L/2-.12,.0,0,.28,.95,.32,[.12,.12,.13,2]);return b;}
/** long river barge / tour boat */
export function barge(tour){const b=new PB(),C=[.5,.5,.5,1],L=tour?32:46,W=tour?5.6:6.6,H=tour?1.1:1.6;const n=8;let p=null;for(let i=0;i<=n;i++){const t=i/n,x=L/2-t*L,e=Math.min(1,t*n/1.6),w=W/2*(i===0?.12:Math.pow(Math.sin(e*Math.PI/2),.6))*(i===n?.86:1),q=[[x-1.6*(i===0?1:0),-.9,w*.8],[x,H,w]];if(p)for(const s of[1,-1]){const f=a=>[a[0],a[1],a[2]*s],A=f(p[0]),B=f(p[1]),D=f(q[1]),E=f(q[0]);s>0?b.q(E,A,B,D,C):b.q(A,E,D,B,C);const B2=[B[0],B[1],0],D2=[D[0],D[1],0];s>0?b.q(D,B,B2,D2,[.42,.40,.38,0]):b.q(B,D,D2,B2,[.42,.40,.38,0]);}p=q;}b.box(-L/2+.03,-.9,0,.1,H+.9,W*.86,C);
  if(tour){b.box(-1,H,0,L*.74,.5,W*.86,[.93,.92,.88,2]);b.box(-1,H+.5,0,L*.73,1.25,W*.84,GL);for(let k=0;k<13;k++)b.box(L*.35-k*1.93,H+.5,0,.10,1.25,W*.86,[.93,.92,.88,2]);b.box(-1,H+1.75,0,L*.76,.12,W*.9,[.93,.92,.88,2]);b.box(L*.30,H+1.85,0,2.4,1.5,2.4,GL,.9);b.box(L*.30,H+3.3,0,2.7,.1,2.7,[.93,.92,.88,2]);for(let k=0;k<20;k++)for(const z of[-1,1])b.box(L*.24-k*1.15,H+1.87,z*W*.42,.04,.95,.04,CH);for(const z of[-1,1])b.box(-2.2,H+2.8,z*W*.42,L*.70,.04,.05,CH);}
  else{for(let k=0;k<5;k++)b.box(L*.30-k*6.1,H,0,5.8,.9,W*.80,k%2?[.34,.37,.36,0]:[.40,.33,.28,0],.94);b.box(-L*.40,H,0,5.6,2.5,W*.74,[.92,.91,.87,2],.96);b.box(-L*.40+2.2,H+1.4,0,1.3,.9,W*.66,GL);b.box(-L*.40,H+2.5,0,3.0,1.6,3.0,GL,.94);b.box(-L*.40,H+4.1,0,3.3,.12,3.3,[.92,.91,.87,2]);b.tube([-L/2+.6,H,0],[-L/2-.6,H+3,0],.05,.03,5,CH);b.box(-L/2-.35,H+2.0,0,.02,.8,1.2,[.62,.08,.10,0]);}return b;}
/** train coach; end = has a cab */
export function coach(end){const b=new PB(),L=24,W=2.85,A=[.90,.88,.80,2],B=[.10,.32,.28,2];b.box(0,.55,0,L,.55,W-.1,[.16,.16,.17,0]);b.box(0,1.1,0,L,.95,W,B);b.box(0,2.05,0,L,1.0,W-.02,GL);for(let k=0;k<13;k++)b.box(-L/2+.2+k*1.967,2.05,0,.34,1.0,W+.005,A);b.box(0,3.05,0,L,.45,W,A);b.box(0,3.5,0,L,.35,W,[.42,.43,.44,0],.86);for(const x of[-6,6])for(const z of[-1,1]){b.box(x,1.15,z*(W/2+.004),1.5,2.1,.02,A);b.box(x,1.9,z*(W/2+.02),1.1,1.0,.01,GL);}for(const x of[-8.6,8.6]){b.box(x,.12,0,3.0,.45,2.1,DK);for(const q of[-1,1])for(const z of[-1,1])b.tube([x+q*1.05,.46,z*.72],[x+q*1.05,.46,z*.86],.46,.46,12,[.28,.27,.27,5],true);}
  if(end){b.box(L/2+.35,1.1,0,.8,.95,W*.96,B,.96);b.box(L/2+.28,2.05,0,.7,1.0,W*.92,GL,.82);b.box(L/2+.2,3.05,0,.6,.5,W*.86,A,.8);for(const z of[-1,1])b.box(L/2+.72,1.45,z*.95,.06,.2,.3,HL);}return b;}
