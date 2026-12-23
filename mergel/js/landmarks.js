// The buildings everybody knows, modelled by hand on their measured footprints and heights.
import {D,terrain} from './data.js';
import {T,G,U,lights,glows} from './gfx.js';
import {MB} from './mesh.js';
import {S,C} from './tex.js';
import {building} from './city.js';
import {decks,deckH,CUSTOM,waterAt,SINK,PADS} from './ground.js';
import {PB,Inst} from './kit.js';
import {plates} from './detail.js';
const SL=[S.slate,.31,.32,.35],GOLD=[S.plain,.80,.62,.24],TRIM=[S.conc,.78,.74,.64];
/** local frame: u along the building, v to its left, y above the ground line */
export class Fr{
  constructor(m,ox,oz,deg,gl){this.m=m;this.ox=ox;this.oz=oz;this.a=deg*Math.PI/180;this.c=Math.cos(this.a);this.s=Math.sin(this.a);this.gl=gl;this.st=null;}
  P(u,v,y){return[this.ox+u*this.c-v*this.s,this.gl+y,this.oz-(u*this.s+v*this.c)];}
  turn(u,v,deg){const p=this.P(u,v,0);return new Fr(this.m,p[0],p[2],this.a*180/Math.PI+deg,this.gl);}
  use(st){const m=this.m;m.mat(...st.mat,st.seed||0);m.gy=this.gl;return st;}
  /** wall from a to b (outside on the right hand when walking a->b ... rings run counter-clockwise) */
  wall(a,b,y0,y1,st){const m=this.m;this.use(st);const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(st.win!==undefined&&L>1.2){const nb=Math.max(1,Math.round(L/(st.bw||4)));m.bw=Math.min(255,L/nb*50);m.gh=Math.min(255,(st.gh||4)*50);m.fh=Math.min(255,(st.fh||4)*50);m.nf=st.nf||1;m.win=st.win;m.gf=st.gf||0;}m.quad(this.P(a[0],a[1],y0),this.P(b[0],b[1],y0),this.P(b[0],b[1],y1),this.P(a[0],a[1],y1),0,L);m.win=m.gf=0;m.nf=0;}
  ring(r,y0,y1,st,cap){for(let i=0;i<r.length;i++)this.wall(r[i],r[(i+1)%r.length],y0,y1,st);if(cap){this.m.mat(...(cap===true?st.mat:cap));this.m.gy=this.gl;this.m.cap(r.map(p=>{const q=this.P(p[0],p[1],0);return[q[0],q[2]];}),this.gl+y1);}}
  box(u0,u1,v0,v1,y0,y1,st,cap=true){this.ring([[u0,v0],[u1,v0],[u1,v1],[u0,v1]],y0,y1,st.mat?st:{mat:st},cap);}
  /** pitched roof, ridge along u; h0/h1 = how far the ridge ends stand back (hips) */
  roof(u0,u1,v0,v1,ye,yr,o={}){const m=this.m,e=o.over??.35,h0=o.h0||0,h1=o.h1||0,vm=(v0+v1)/2+(o.off||0),P=(u,v,y)=>this.P(u,v,y);const sl=(yr-ye)/((v1-v0)/2),d=e*sl*.8;if(o.gable){this.use(o.gable);const g=o.gable;const tri=(a,b,c)=>m.tr(a,b,c);if(!h1)tri(P(u1,v0,ye),P(u1,v1,ye),P(u1,vm,yr));if(!h0)tri(P(u0,v1,ye),P(u0,v0,ye),P(u0,vm,yr));}
    m.mat(...(o.mat||SL));m.gy=this.gl;const a0=u0-(h0?e:(o.gable?.12:0)),a1=u1+(h1?e:(o.gable?.12:0)),b0=v0-e,b1=v1+e,y=ye-d;m.quad(P(a0,b0,y),P(a1,b0,y),P(a1-h1-(h1?e:0),vm,yr),P(a0+h0+(h0?e:0),vm,yr));m.quad(P(a1,b1,y),P(a0,b1,y),P(a0+h0+(h0?e:0),vm,yr),P(a1-h1-(h1?e:0),vm,yr));if(h1)m.tr(P(a1,b0,y),P(a1,b1,y),P(a1-h1-e,vm,yr));if(h0)m.tr(P(a0,b1,y),P(a0,b0,y),P(a0+h0+e,vm,yr));}
  roofV(u0,u1,v0,v1,ye,yr,o){this.turn(0,0,90).roof(v0,v1,-u1,-u0,ye,yr,o);}
  /** lean-to: low edge at v0, high edge at v1 */
  lean(u0,u1,v0,v1,y0,y1,o={}){const m=this.m,P=(u,v,y)=>this.P(u,v,y),s=v1>v0?1:-1,e=.3*s;m.mat(...(o.mat||SL));m.gy=this.gl;const a=[P(u0,v0-e,y0),P(u1,v0-e,y0),P(u1,v1,y1),P(u0,v1,y1)];s>0?m.quad(...a):m.quad(a[1],a[0],a[3],a[2]);const sd=o.side;if(sd){this.use(sd);const L=[P(u0,v1,y0),P(u0,v0,y0),P(u0,v1,y1)],R=[P(u1,v0,y0),P(u1,v1,y0),P(u1,v1,y1)];if(s>0){m.tr(...L);m.tr(...R);}else{m.tr(L[1],L[0],L[2]);m.tr(R[1],R[0],R[2]);}}}
  /** pointed roof over a ring of n corners */
  spire(u,v,r,y0,y1,n=4,o={}){const m=this.m,p=this.P(u,v,0),a0=this.a+(o.rot??Math.PI/n);m.mat(...(o.mat||SL));m.gy=this.gl;const fl=o.flare??.10,H=y1-y0;m.lathe(p[0],p[2],[[r*1.06,this.gl+y0-.15],[r*(1-fl*1.6),this.gl+y0+H*fl],[.05,this.gl+y1]],n,a0,a0+Math.PI*2,false);if(o.top!==0){m.mat(...GOLD);m.lathe(p[0],p[2],[[.03,this.gl+y1-.3],[.03,this.gl+y1+1.6],[.001,this.gl+y1+1.7]],5);m.lathe(p[0],p[2],[[.001,this.gl+y1+.15],[.19,this.gl+y1+.38],[.001,this.gl+y1+.6]],8);const q=o.top||1;for(const g of[0,Math.PI/2])m.box(p[0],this.gl+y1+1.02,this.gl+y1+1.14,p[2],.42*q,.03,-this.a+g);}}
  cyl(u,v,r,y0,y1,st,n=14,cap){const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2+(st.rot||0);p.push([u+Math.cos(a)*r,v+Math.sin(a)*r]);}this.ring(p,y0,y1,st,cap);}
  /** something solid along points [u,v], y0 to y1 */
  solid(p,y0,y1){for(let i=1;i<p.length;i++){const a=this.P(...p[i-1],0),b=this.P(...p[i],0);blocks.push([a[0],a[2],b[0],b[2],this.gl+y0,this.gl+y1]);}}
  /** a floor to stand on, h0 high at v0 and h1 at v1 */
  pad(u0,u1,v0,v1,h0,h1=h0,m=S.slab){PADS.push({x:this.ox,z:this.oz,c:this.c,s:this.s,u0,u1,v0,v1,h0:this.gl+h0,h1:this.gl+h1,m});}
  /** iron railing from a to b, both [u,v,y]: posts, a handrail and two bars that follow the slope */
  rail(a,b,h=.95){const m=this.m,l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nu=(a[1]-b[1])/l,nv=(b[0]-a[0])/l,mat=[S.metal,.13,.14,.14],n=Math.max(1,Math.round(l/1.05));m.mat(...mat);m.gy=this.gl;
    for(const[y,w,t]of[[h,.035,.025],[h*.62,.014,.014],[h*.26,.014,.014]]){const A=(i,k)=>this.P(a[0]+nu*w*i,a[1]+nv*w*i,a[2]+y+t*k),B=(i,k)=>this.P(b[0]+nu*w*i,b[1]+nv*w*i,b[2]+y+t*k);m.quad(B(1,-1),A(1,-1),A(1,1),B(1,1));m.quad(A(-1,-1),B(-1,-1),B(-1,1),A(-1,1));m.quad(A(-1,1),B(-1,1),B(1,1),A(1,1));m.quad(A(1,-1),B(1,-1),B(-1,-1),A(-1,-1));}
    for(let k=0;k<=n;k++){const u=a[0]+(b[0]-a[0])*k/n,v=a[1]+(b[1]-a[1])*k/n,y=a[2]+(b[2]-a[2])*k/n;this.box(u-.025,u+.025,v-.025,v+.025,y-.16,y+h,{mat});}}
  /** corner strips and string courses make a tower read as masonry */
  dress(u0,u1,v0,v1,y0,y1,mat,o={}){const w=o.w||.9,t=o.t||.16;for(const[a,b]of[[u0,v0],[u1-w,v0],[u1-w,v1-w],[u0,v1-w]])this.box(a-(a===u0?t:-0),a+w+(a===u0?0:t),b-(b===v0?t:0),b+w+(b===v0?0:t),y0,y1,{mat});for(const y of o.bands||[])this.box(u0-t*1.6,u1+t*1.6,v0-t*1.6,v1+t*1.6,y,y+.38,{mat});if(o.lis)for(let k=1;k<o.lis;k++){const u=u0+(u1-u0)*k/o.lis;for(const[p,q]of[[v0-t*.8,v0],[v1,v1+t*.8]])this.box(u-.28,u+.28,p,q,y0,y1,{mat});}}
}
export const arcP=(u,v,r,a0,a1,n)=>{const o=[];for(let i=0;i<=n;i++){const a=(a0+(a1-a0)*i/n)*Math.PI/180;o.push([u+Math.cos(a)*r,v+Math.sin(a)*r]);}return o;};
function apse(f,u,v,r,y1,ya,st,n=9,a0=-90,a1=90,mat=SL){const p=arcP(u,v,r,a0,a1,n);for(let i=0;i<n;i++)f.wall(p[i],p[i+1],0,y1,st);const m=f.m;m.mat(...mat);m.gy=f.gl;const q=arcP(u,v,r+.35,a0,a1,n);for(let i=0;i<n;i++)m.tr(f.P(q[i][0],q[i][1],y1-.15),f.P(q[i+1][0],q[i+1][1],y1-.15),f.P(u,v,ya));}
export const lmLamps=[];          // [x,y,z] lanterns on bridges and monuments
export const passages=[];         // footprints you can walk through: building index -> solid boxes instead
export const extraWalls=[];       // [x0,z0,x1,z1] extra colliders
export const blocks=[];           // [x0,z0,x1,z1,bottom,top] the same with a height
const partsOf=l=>{const o=[];for(let i=0;i<D.b_lm.length;i++)if(D.b_lm[i]===l){const a=D.b_vo[D.b_ro[i]],b=D.b_vo[D.b_ro[i]+1];let x=0,y=0,A=0;for(let k=a,p=b-1;k<b;p=k++){const z=D.b_x[p]*D.b_y[k]-D.b_x[k]*D.b_y[p];A+=z;x+=(D.b_x[p]+D.b_x[k])*z;y+=(D.b_y[p]+D.b_y[k])*z;}o.push({i,x:x/(3*A)*.02+D.x0,z:-(y/(3*A)*.02+D.y0),A:Math.abs(A)/2*.0004});}return o;};
const near=(l,x,z)=>l.reduce((a,b)=>Math.hypot(b.x-x,b.z-z)<Math.hypot(a.x-x,a.z-z)?b:a).i;
const setB=(i,he,hr,k)=>{D.b_he[i]=he*20;D.b_hr[i]=(hr??he)*20;D.b_k[i]=k||0;};
const mk=(x,z)=>new MB(x,z,16384);
const done=m=>m.build(G.scene,{far:true});
function servaas(){
  const m=mk(-620,-798),L=partsOf(1),f=new Fr(m,-656.9,-790.8,13.4,8.2),A=[S.ashlar,.62,.565,.455],B=[S.marl,.74,.66,.50],W={mat:A,win:C.roman,bw:3.6,gh:14.6,fh:5.4,nf:2},P={mat:A};
  const cl=near(L,-640.6,-830.7);setB(cl,8.6);building(m,cl,{base:S.marl,tint:[.76,.68,.52],win:C.cross,back:C.gothic,gf:C.gothic,bw:3.4,gH:4.6,fh:3.6,shop:0,one:0,top:[S.slate,.34,.34,.36]});
  f.box(5.3,62.8,-6.6,6.8,0,20.5,W,false);f.roof(5.2,70,-6.6,6.8,20.5,31);                                             // nave and choir
  f.box(62.8,75.1,-7,6.7,0,20.5,{...W,gh:8,fh:6,nf:3},false);f.roof(69,75.2,-7,6.7,20.5,31,{gable:{mat:A}});
  f.box(48.6,62.8,-22,22,0,20.5,{...W,gh:7,fh:6.5,nf:3,win:C.roman,bw:4.6},false);f.roofV(48.6,62.8,-22,22,20.5,31,{gable:{mat:A}});f.dress(48.6,62.8,-22,22,0,20.5,B,{w:1.1,bands:[13.4]});
  f.spire(55.7,0,2.1,30,38,8,{top:.8});                                                                                // flèche over the crossing
  f.box(5.3,48.6,6.8,13.3,0,9.6,{...W,gh:3,fh:6,nf:2,bw:4.8},false);f.lean(5.3,48.6,13.3,6.8,9.6,14.4,{side:P});
  f.box(5.3,48.6,-13.2,-6.6,0,11.5,{...W,win:C.gothic,gh:3,fh:8,nf:2,bw:4.8},false);f.lean(5.3,48.6,-13.2,-6.6,11.5,14.6,{side:P});
  for(let k=0;k<5;k++){const u=22.6+k*5.2;f.box(u,u+5.2,-18.3,-13.2,0,10.6,{mat:B,win:C.gothic,bw:5.2,gh:2.2,fh:8,nf:2},false);f.roofV(u,u+5.2,-18.3,-13.2,10.6,14,{gable:{mat:B},over:.1});f.box(u-.4,u+.4,-19.2,-18.3,0,9.4,{mat:B});}
  f.box(4.8,21.8,-25.6,-13.2,0,13,{mat:B,win:C.gothic,bw:5.6,gh:2,fh:10,nf:2},false);f.roof(4.8,21.8,-25.6,-13.2,13,19.5,{h0:4,h1:4});for(const u of[4.8,10.4,16.1,21.8])f.box(u-.55,u+.55,-26.8,-25.6,0,12,{mat:B});   // the south porch
  // westwork with its two towers
  f.box(-5.5,5.4,-5,5,0,29,{...W,gh:10,fh:6,nf:4,bw:3.4},false);f.roofV(-5.5,5.4,-5,5,29,36.5);
  for(const s of[1,-1]){const v0=s>0?5:-13.4,v1=s>0?13.4:-5;f.box(-5.5,5.4,v0,v1,0,37,{...W,gh:16,fh:6.8,nf:4,bw:2.8},A);f.dress(-5.5,5.4,v0,v1,0,37,B,{w:.9,t:.22,bands:[15.6,22.6,29.4,36.4],lis:3});f.spire(0,(v0+v1)/2,6.35,37,58,4,{flare:.16,top:1.3});
    f.box(-9.4,-5.4,s>0?3.1:-17,s>0?17.3:-3.1,0,16.5,{...W,gh:6,fh:5,nf:3,bw:4},A);f.lean(-9.4,-5.4,s>0?17.3:-17,s>0?12:-12,16.5,16.6);f.turn(0,0,90).lean(s>0?3.1:-17,s>0?17.3:-3.1,9.4,5.4,16.5,23.5,{side:P});
    f.box(-5.5,5.4,s>0?13.4:-17.1,s>0?17.3:-13.4,0,16,{...W,gh:6,fh:5,nf:3,bw:4},A);f.lean(-5.5,5.4,s>0?17.3:-17.1,s>0?13.4:-13.4,16,23,{side:P});}
  // choir towers and apse, the view from the Vrijthof
  for(const s of[1,-1]){const v0=s>0?5.3:-10.2,v1=s>0?10.3:-5.5;f.box(69.9,75.3,v0,v1,0,31.5,{...W,gh:12,fh:4.8,nf:5,bw:2.5},A);f.dress(69.9,75.3,v0,v1,0,31.5,B,{w:.7,t:.16,bands:[11.6,16.6,21.4,26.2,31]});f.spire(72.6,(v0+v1)/2,3.65,31.5,43.5,4,{flare:.1});}
  f.box(74.6,75.4,-6.3,6.3,0,18,P);apse(f,75.2,0,6.2,13.4,13.5,{mat:A,win:C.roman,bw:3.2,gh:4.6,fh:7.8,nf:2},11);apse(f,75.2,0,6.0,17.6,24,{mat:B,win:C.roman,bw:.98,gh:14,fh:3.1,nf:2},22);{const q=arcP(75.2,0,6.5,-90,90,22);for(const y of[13.4,17.1])for(let i=0;i<22;i++){f.wall(q[i],q[i+1],y,y+.42,{mat:B});m.quad(f.P(...q[i],y+.42),f.P(...q[i+1],y+.42),f.P(75.2,0,y+.42),f.P(75.2,0,y+.42));}}
  f.box(62.8,68.8,-25.2,-7.2,0,10.6,{mat:B,win:C.gothic,bw:4,gh:3,fh:6,nf:2},false);f.roofV(62.8,68.8,-25.2,-7.2,10.6,16.6,{gable:{mat:B}});
  f.box(60.2,69.1,6.8,31,0,11.6,{mat:B,win:C.gothic,bw:4.2,gh:4,fh:6,nf:2},false);f.roofV(60.2,69.1,6.8,31,11.6,19.4,{gable:{mat:B}});
  done(m);
}
function jan(){
  const m=mk(-600,-760),f=new Fr(m,-614.4,-754.5,14,6.9),RED=[S.ashlar,.53,.20,.155],Y=[S.marl,.84,.76,.60],PL=[S.stucco,.88,.82,.66],Gt={mat:PL,win:C.gothic,bw:5,gh:3,fh:10,nf:2};
  // the red tower
  f.box(-5.5,5.5,-5.2,5.4,-.5,31,{mat:RED,win:C.gothic,bw:5.4,gh:15.4,fh:13.4,nf:2,gf:0},Y);f.dress(-5.5,5.5,-5.2,5.4,-.5,31,RED,{w:1.5,t:.5});
  for(const y of[7.6,15.2,30.6])f.box(-6.2,6.2,-5.9,6.1,y,y+.45,{mat:Y});
  for(const a of[-1,1])for(const b of[-1,1]){const u=a*5.2,v=.1+b*5;f.box(u-.9,u+.9,v-.9,v+.9,0,31.4,{mat:RED});f.box(u-.62,u+.62,v-.62,v+.62,31.4,35.6,{mat:Y});f.spire(u,v,.95,35.6,40.4,4,{mat:Y,top:0});}
  for(let k=0;k<7;k++)for(const[u,v]of[[-4.5+k*1.5,-5.6],[-4.5+k*1.5,5.8],[-5.9,-4.2+k*1.45],[5.9,-4.2+k*1.45]])f.box(u-.16,u+.16,v-.16,v+.16,31.05,32.2,{mat:Y});for(const[u0,u1,v0,v1]of[[-5.9,5.9,-5.8,-5.4],[-5.9,5.9,5.6,6],[-6.1,-5.7,-5.6,5.8],[5.7,6.1,-5.6,5.8]])f.box(u0,u1,v0,v1,32.1,32.4,{mat:Y});
  f.cyl(0,.1,4.25,31,45,{mat:RED,win:C.gothic,bw:3.3,gh:32.4,fh:11.4,nf:2,rot:Math.PI/8},8,Y);for(let k=0;k<8;k++){const a=k/8*Math.PI*2+Math.PI/8,u=Math.cos(a)*4.4,v=.1+Math.sin(a)*4.4;f.cyl(u,v,.42,31,46.2,{mat:Y},6);f.spire(u,v,.55,46.2,49.6,4,{mat:Y,top:0});}
  f.cyl(0,.1,4.8,44.7,45.3,{mat:Y,rot:Math.PI/8},8,Y);f.spire(0,.1,3.7,45.3,51.5,8,{mat:SL,top:0,flare:.3});f.cyl(0,.1,1.15,48,53.4,{mat:[S.zinc,.46,.55,.52],win:C.gothic,bw:.9,gh:49.5,fh:3,nf:2},8);f.spire(0,.1,1.5,53.4,58.6,8,{mat:[S.zinc,.46,.55,.52],top:1.1});
  f.box(4.8,32.8,-4.7,5.6,0,16.6,{...Gt,gh:9,fh:7.2},false);f.roof(4.8,34,-4.7,5.6,16.6,26);
  for(const s of[1,-1]){const a=s>0?-5.5:4.5,b=s>0?41.5:40.5,v1=s>0?10.3:-9.8,v0=s>0?5.6:-4.7;f.box(a,b,Math.min(v0,v1),Math.max(v0,v1),0,8.6,{...Gt,gh:1.4,fh:7},false);f.lean(a,b,v1,v0,8.6,13.2,{side:{mat:PL}});for(let u=a+.4;u<b;u+=5.05)f.box(u-.35,u+.35,s>0?v1:v1-1.1,s>0?v1+1.1:v1,0,7.6,{mat:Y});}
  const ch=[[32,-5.4],[41.5,-5.4],[46.6,-2.9],[47.6,.4],[45.8,4],[41,6.2],[32,5.8]];f.ring(ch,0,18,{mat:PL,win:C.gothic,bw:4.4,gh:3.2,fh:12.8,nf:2});m.mat(...SL);m.gy=6.9;const R0=f.P(33,.3,29.5),R1=f.P(41,.3,29.5),E=ch.map(p=>f.P(p[0]+(p[0]>40?.3:0),p[1]*1.05,17.8));m.quad(E[0],E[1],R1,R0);for(let i=1;i<5;i++)m.tr(E[i],E[i+1],R1);m.quad(E[5],E[6],R0,R1);m.tr(E[6],E[0],R0);
  for(const p of ch.slice(1,6))f.box(p[0]-.35,p[0]+.55,p[1]*1.08-.4,p[1]*1.08+.4,0,15.5,{mat:Y});f.spire(34,.3,.8,28.6,35,8,{top:.7});
  done(m);
}
function olv(){
  const m=mk(-170,-655),L=partsOf(3),f=new Fr(m,-195.7,-645.2,5,3.3),A=[S.ashlar,.50,.455,.375],DK=[S.ashlar,.42,.385,.325],B=[S.marl,.70,.62,.47],W={mat:A,win:C.roman,bw:4.4,gh:11,fh:7,nf:2},P={mat:A};
  const cl=near(L,-169.6,-674.7);setB(cl,8.4);building(m,cl,{base:S.marl,tint:[.74,.67,.52],win:C.cross,back:C.roman,gf:C.roman,bw:3.4,gH:4.4,fh:3.6,shop:0,one:0,top:[S.slate,.33,.33,.35]});
  // the fortress-like westwork and its two stair turrets
  f.box(-3.9,3.7,-6.6,6.8,0,19,{mat:DK},A);f.box(-3.9,3.7,-6.6,6.8,19,28,{mat:A,win:C.roman,bw:2.2,gh:20.2,fh:3.6,nf:3},A);for(const y of[8.4,13.6,18.8,23.4,27.6])f.box(-4.15,3.7,-6.6,6.8,y,y+.4,{mat:B});f.roofV(-3.9,3.7,-6.6,6.8,28,36,{h0:3,h1:3});
  for(const s of[1,-1]){f.cyl(.4,s>0?8.1:-7.9,2.25,0,36,{mat:DK,win:C.slit,bw:3.4,gh:9,fh:9,nf:3},14);for(const y of[18.8,27.6,35.6])f.cyl(.4,s>0?8.1:-7.9,2.45,y,y+.4,{mat:B},14,B);const p=f.P(.4,s>0?8.1:-7.9,0);m.mat(...SL);m.lathe(p[0],p[2],[[2.6,39.1],[2.2,40],[.05,47.4]],14);m.mat(...GOLD);m.lathe(p[0],p[2],[[.03,47],[.03,49],[.001,49.1]],5);m.lathe(p[0],p[2],[[.001,47.4],[.17,47.6],[.001,47.8]],8);}
  f.box(3.6,52,-6.6,6.8,0,19,W,false);f.roof(3.7,58,-6.6,6.8,19,29.2,{h1:5});
  for(const s of[1,-1]){const v1=s>0?13:-12.9,v0=s>0?6.8:-6.6;f.box(3.7,39.6,Math.min(v0,v1),Math.max(v0,v1),0,10,{...W,gh:3,fh:6,bw:4.6},false);f.lean(3.7,39.6,v1,v0,10,15.4,{side:P});for(let u=8.3;u<39;u+=4.6)f.box(u-.4,u+.4,s>0?v1:v1-.35,s>0?v1+.35:v1,0,9.6,{mat:B});}
  f.box(39.5,51.3,-21.8,22.8,0,19,{...W,gh:5,fh:6.5,nf:3},false);f.roofV(39.5,51.3,-21.8,22.8,19,28.4,{gable:{mat:A}});f.dress(39.5,51.3,-21.8,22.8,0,19,B,{w:1,bands:[12.2]});
  f.box(51,58,-9.8,9.9,0,9.4,{...W,gh:3,fh:5.4,nf:2,bw:3.4},false);apse(f,56.6,0,9.6,9.4,13.6,{...W,gh:3,fh:5.4,nf:2,bw:3.2},13);f.lean(51,57,-9.8,-6,9.4,13);f.lean(51,57,9.9,6,9.4,13);
  f.box(51,57,-6.3,6.3,9,19,{...W,gh:12,fh:6,nf:2,bw:3.2},false);apse(f,56.8,0,6.2,18.4,26,{mat:A,win:C.roman,bw:1.9,gh:12.6,fh:5,nf:2},12);
  for(const s of[1,-1]){const v0=s>0?10:-16.2,v1=s>0?16.3:-10;f.box(51,57,v0,v1,0,22,{...W,gh:10,fh:5.6,nf:3,bw:2.9},A);f.dress(51,57,v0,v1,0,22,B,{w:.8,bands:[9.6,15.4,21.6]});f.spire(54,(v0+v1)/2,4.35,22,32,4);}
  f.box(.2,10.8,7.4,19,0,9.6,{mat:B,win:C.gothic,bw:3.8,gh:2.4,fh:6.4,nf:2},false);f.roofV(.2,10.8,7.4,19,9.6,16,{gable:{mat:B}});
  done(m);
}
function stadhuis(){
  const m=mk(-328,-1089),f=new Fr(m,-328.3,-1089.1,11.5,4),A=[S.ashlar,.655,.665,.645],B=[S.conc,.74,.74,.70],W={mat:A,win:C.sash,gf:C.cross,bw:3.1,gh:5.4,fh:4.7,nf:3},Z=[S.zinc,.40,.47,.45];
  f.box(-16,16,-18.4,18.4,-.6,15,W,B);for(const y of[4.9,9.8])f.box(-16.12,16.12,-18.52,18.52,y,y+.32,{mat:B});f.box(-16.5,16.5,-18.9,18.9,14.4,15.2,{mat:B});
  for(const s of[1,-1]){for(let k=0;k<=8;k++){const v=-18.1+k*4.525;f.box(s>0?16:-16.24,s>0?16.24:-16,v-.36,v+.36,5.2,14.4,{mat:B});}for(let k=0;k<=8;k++){const u=-15.7+k*3.925;f.box(u-.36,u+.36,s>0?18.4:-18.64,s>0?18.64:-18.4,5.2,14.4,{mat:B});}}
  // hipped slate roof up to the lantern tower
  m.mat(...SL);m.gy=4;const r0=[[-16.6,-19],[16.6,-19],[16.6,19],[-16.6,19]],r1=[[-6.6,-9],[6.6,-9],[6.6,9],[-6.6,9]];for(let i=0;i<4;i++){const a=r0[i],b=r0[(i+1)%4],c=r1[(i+1)%4],d=r1[i];m.quad(f.P(a[0],a[1],15.2),f.P(b[0],b[1],15.2),f.P(c[0],c[1],22.6),f.P(d[0],d[1],22.6));}m.mat(S.zinc,.42,.45,.46);m.quad(f.P(-6.6,-9,22.6),f.P(6.6,-9,22.6),f.P(6.6,9,22.6),f.P(-6.6,9,22.6));
  for(const s of[-1,1])for(const[u,v]of[[s*11,-11],[s*11,11]]){f.box(u-.7,u+.7,v-1.1,v+1.1,16,24.6,{mat:[S.brick,.52,.34,.28]});}
  // west front: pediment, portico and the double stair
  f.box(-17.2,-16,-6.2,6.2,-.6,15,{...W,win:C.sash,bw:3.1},B);const w=f.turn(0,0,90);w.roof(-6.6,6.6,-2,17.4,15.2,19.4,{h0:0,h1:0});m.mat(...A);m.gy=4;m.tr(f.P(-17.42,6.4,15.2),f.P(-17.42,-6.4,15.2),f.P(-17.42,0,19));
  f.box(-20.8,-17.2,-4.4,4.4,-.6,3.3,{mat:B});for(let k=0;k<11;k++)for(const s of[1,-1]){const v=4.4+k*.42;f.box(-20.8,-18.2,Math.min(s*v,s*(v+.42)),Math.max(s*v,s*(v+.42)),-.6,3.3-(k+1)*.3,{mat:B});}
  for(const v of[-4,-1.4,1.4,4]){const p=f.P(-20.2,v,0);m.mat(...B);m.lathe(p[0],p[2],[[.34,7.3],[.30,7.6],[.27,12.6],[.40,12.9]],10);}f.box(-20.8,-17.2,-4.6,4.6,8.9,9.7,{mat:B});f.box(-20.8,-20.5,-4.6,4.6,9.7,10.6,{mat:B});
  // the double stair can be walked: two flights, the landing between them, railings on the outside
  for(const p of partsOf(4))if(D.b_he[p.i]<220)passages.push(p.i);
  const sy=v=>3.3-(v-4.4)/.42*.3;f.pad(-20.8,-17.2,-4.4,4.4,3.3);f.pad(-20.8,-18.2,4.4,9,sy(4.61),sy(9.21));f.pad(-20.8,-18.2,-9,-4.4,sy(9.21),sy(4.61));
  f.solid([[-16,-8.2],[-16,-6.2],[-17.2,-6.2],[-17.2,6.2],[-16,6.2],[-16,8.2]],-1,15);f.solid([[-20.72,-4.4],[-20.72,4.4]],-1,4.2);f.rail([-20.7,-4.4,3.3],[-20.7,4.4,3.3]);
  for(const v of[-4,-1.4,1.4,4])f.solid([[-20.45,v-.25],[-19.95,v-.25],[-19.95,v+.25],[-20.45,v+.25],[-20.45,v-.25]],0,12.9);
  for(const s of[-1,1]){f.rail([-20.7,s*4.4,3.3],[-20.7,s*7.9,sy(7.9)]);f.rail([-18.2,s*4.4,3.3],[-17.25,s*4.4,3.3]);f.solid([[-18.2,s*4.4],[-17.2,s*4.4]],-1,4.2);for(let k=0;k<4;k++){const a=4.4+k*.9,b=a+.9;f.solid([[-20.72,s*a],[-20.72,s*b]],-1,sy(a)+.9);f.solid([[-18.2,s*a],[-18.2,s*b]],-1,sy(a));}}
  // tower: square stage with clocks, octagonal carillon, bell roof
  f.box(-6.15,6.15,-6.05,6.05,15,28.4,{mat:A,win:C.sash,bw:4,gh:20,fh:5.6,nf:2},B);f.dress(-6.15,6.15,-6.05,6.05,15,28.4,B,{w:.8,bands:[22.6]});f.box(-6.7,6.7,-6.6,6.6,28,28.7,{mat:B});m.mat(...SL);m.gy=4;{const a=[[-6.5,-6.4],[6.5,-6.4],[6.5,6.4],[-6.5,6.4]];for(let i=0;i<4;i++){const p=a[i],q=a[(i+1)%4];m.quad(f.P(p[0],p[1],28.7),f.P(q[0],q[1],28.7),f.P(q[0]*.62,q[1]*.62,31),f.P(p[0]*.62,p[1]*.62,31));}}
  for(const[u,v,a]of[[-6.3,0,1],[6.3,0,1],[0,-6.2,0],[0,6.2,0]]){const p=f.P(u,v,26.2);m.mat(S.plain,.12,.16,.24);m.gy=4;{const sg=a?Math.sign(u):Math.sign(v),N=20,at=(k,r,o)=>{const t=k/N*Math.PI*2,h=Math.cos(t)*r,y=26.2+Math.sin(t)*r;return a?f.P(u+sg*o,v+h*sg,y):f.P(u-h*sg,v+sg*o,y);};for(let k=0;k<N;k++)m.tr(at(k,1.42,.03),at(k+1,1.42,.03),at(k,0,.03));m.mat(...GOLD);for(let k=0;k<N;k++)m.quad(at(k,1.42,.035),at(k,1.58,.035),at(k+1,1.58,.035),at(k+1,1.42,.035));}m.mat(...GOLD);for(let k=0;k<12;k++){const t=k/12*Math.PI*2,o=Math.cos(t)*1.12,y=Math.sin(t)*1.12,c=a?f.P(u+Math.sign(u)*.08,v+o,26.2+y):f.P(u+o,v+Math.sign(v)*.08,26.2+y);m.box(c[0],c[1]-.10,c[1]+.10,c[2],.05,.05,-f.a);}}
  f.cyl(0,0,3.9,30.6,37.6,{mat:B,win:C.roman,bw:3,gh:31.2,fh:5.6,nf:2,rot:Math.PI/8},8,Z);f.cyl(0,0,4.35,37.2,37.9,{mat:B,rot:Math.PI/8},8,Z);const p=f.P(0,0,0);m.mat(...Z);m.gy=4;m.lathe(p[0],p[2],[[4.4,41.9],[4.1,42.9],[3.3,44.1],[1.7,45],[1.25,45.6]],8,f.a+Math.PI/8,f.a+Math.PI/8+Math.PI*2,false);f.cyl(0,0,1.15,41.4,43.8,{mat:B,win:C.roman,bw:.9,gh:41.6,fh:2,nf:2,rot:Math.PI/8},8);f.spire(0,0,1.5,43.8,46.4,8,{mat:Z,top:1.2});
  done(m);
}
function helpoort(){
  const m=mk(-105,-447),L=partsOf(5),f=new Fr(m,-109.1,-447.5,-3,3.6),A=[S.ashlar,.53,.50,.44],R={mat:[S.rock,.60,.57,.50]},W={mat:A,win:C.cross,bw:3.4,gh:7.2,fh:3.4,nf:3};
  for(const p of L){if([[-109.1,-447.5],[-104.9,-443.5],[-113,-442.9]].some(q=>Math.hypot(q[0]-p.x,q[1]-p.z)<1.5)){passages.push(p.i);continue;}building(m,p.i,{base:S.ashlar,tint:[.53,.50,.44],win:0,back:0,gf:0,door:0,shop:0,top:[S.ashlar,.5,.48,.43]});}
  const g=1.75;for(const s of[1,-1]){const u0=s>0?g:-3.7,u1=s>0?3.7:-g;f.box(u0,u1,-4.6,5,-.5,5.2,{mat:A});extraWalls.push([f.P(u0,-4.6,0),f.P(u1,-4.6,0),f.P(u1,5,0),f.P(u0,5,0)]);}
  f.box(-3.7,3.7,-4.6,5,5.2,14,W,A);m.mat(S.ashlar,.36,.34,.30);m.gy=3.6;m.quad(f.P(-g,5,5.2),f.P(g,5,5.2),f.P(g,-4.6,5.2),f.P(-g,-4.6,5.2));f.roofV(-3.7,3.7,-4.6,5,14,18.2,{gable:{mat:A}});
  for(const v of[-4.65,5.05]){m.mat(...A);m.gy=3.6;const n=7;for(let k=0;k<n;k++){const a=k/n*Math.PI,b=(k+1)/n*Math.PI,q=(t)=>[Math.cos(t)*g,3.3+Math.sin(t)*1.75];const A0=q(a),B0=q(b);const s=v<0?1:-1;const P1=f.P(A0[0],v,A0[1]),P2=f.P(B0[0],v,B0[1]),P3=f.P(B0[0],v,5.3),P4=f.P(A0[0],v,5.3);s>0?m.quad(P2,P1,P4,P3):m.quad(P1,P2,P3,P4);}}
  for(const s of[1,-1]){const u=s*3.95,v=-4.4;f.cyl(u,v,2.1,-.5,15.5,{mat:A,win:C.slit,bw:3.2,gh:5,fh:5,nf:3},14);f.cyl(u,v,2.3,15.1,15.6,{mat:A},14,A);const p=f.P(u,v,0);m.mat(...SL);m.lathe(p[0],p[2],[[2.55,18.9],[2.2,19.7],[.04,25.4]],14);m.mat(...GOLD);m.lathe(p[0],p[2],[[.03,25.2],[.03,26.7],[.001,26.8]],5);const n=8,r=[];for(let k=0;k<n;k++)r.push(f.P(u+Math.cos(k/n*6.283)*2.05,v+Math.sin(k/n*6.283)*2.05,0));extraWalls.push(r);}
  done(m);
}
function fort(){const m=mk(-841,618),L=partsOf(6);for(const p of L){const big=p.A>2500,mid=p.A>1000&&!big;building(m,p.i,{base:S.brick2,tint:[.56,.36,.28],win:big||mid?0:C.slit,back:big||mid?0:C.slit,gf:0,door:0,shop:0,bw:5,roof:S.slate,rt:[.32,.32,.34],top:big||mid?[S.grass,.5,.5,.45]:undefined});if(big){const a=D.b_vo[D.b_ro[p.i]],b=D.b_vo[D.b_ro[p.i]+1],y=D.b_gl[p.i]*.01+D.b_he[p.i]*.05;for(let k=a;k<b;k++){const q=k+1<b?k+1:a,x0=D.x0+D.b_x[k]*.02,z0=-(D.y0+D.b_y[k]*.02),x1=D.x0+D.b_x[q]*.02,z1=-(D.y0+D.b_y[q]*.02),l=Math.hypot(x1-x0,z1-z0);if(l<1)continue;m.mat(S.marl,.80,.72,.56);m.gy=y-8;m.box((x0+x1)/2,y-2.6,y-2.1,(z0+z1)/2,l/2+.15,.28,Math.atan2(z1-z0,x1-x0));m.mat(S.marl,.78,.70,.55);m.box(x0,y-13,y-.2,z0,.65,.65,Math.atan2(z1-z0,x1-x0));}}}done(m);}
/** Aldo Rossi's museum of 1995: a letter E of red brick, open towards the river, and in the middle the tower, whitewashed below and zinc above */
function bonnefanten(){const m=mk(395,-108),X0=359.1,Z0=-103.35,ZI=[S.zinc,.58,.61,.63],WH=[S.stucco,.90,.89,.85],RS=[S.ashlar,.52,.36,.31],L=[];let gl=terrain(X0,Z0);
  for(let i=0;i<D.b_os.length;i++){if(D.b_yr[i]!==1992)continue;const a=D.b_vo[D.b_ro[i]],b=D.b_vo[D.b_ro[i]+1];let x=0,z=0;for(let k=a;k<b;k++){x+=(D.x0+D.b_x[k]*.02)/(b-a);z-=(D.y0+D.b_y[k]*.02)/(b-a);}if(Math.abs(x-391)<44&&Math.abs(z+109)<46)L.push(i);}
  const band=(i,y0,y1,t,mat)=>{const a=D.b_vo[D.b_ro[i]],n=D.b_vo[D.b_ro[i]+1]-a,P=k=>[D.x0+D.b_x[a+k%n]*.02,-(D.y0+D.b_y[a+k%n]*.02)];m.mat(...mat);m.gy=gl;for(let k=0;k<n;k++){const p=P(k),q=P(k+1),l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<.05)continue;const ux=(q[0]-p[0])/l*t,uz=(q[1]-p[1])/l*t,A=[p[0]-uz-ux,p[1]+ux-uz],B=[q[0]-uz+ux,q[1]+ux+uz];m.quad([A[0],gl+y0,A[1]],[B[0],gl+y0,B[1]],[B[0],gl+y1,B[1]],[A[0],gl+y1,A[1]]);m.quad([A[0],gl+y1,A[1]],[B[0],gl+y1,B[1]],[q[0],gl+y1,q[1]],[p[0],gl+y1,p[1]]);}};
  for(const i of L){const he=D.b_he[i]*.05;gl=D.b_gl[i]*.01;D.b_lm[i]=8;if(he>23&&he<27)continue;         // the tower is made below
    if(he>27){building(m,i,{base:WH[0],tint:WH.slice(1),win:0,back:0,gf:0,door:0,shop:0,top:ZI});continue;}
    building(m,i,{base:S.brick,tint:[.54,.31,.25],win:C.tall19,back:C.tall19,gf:C.tall19,door:C.doorp,shop:0,cor:0,bw:4.1,gH:4.6,fh:4.1,top:[S.zinc,.50,.52,.53]});band(i,-.4,1.1,.12,RS);band(i,4.5,4.85,.10,RS);band(i,he-.75,he+.1,.22,RS);}
  const f=new Fr(m,X0,Z0,0,gl),n=24,r=7.3,ring=(...q)=>m.lathe(X0,Z0,q.map(p=>[p[0],gl+p[1]]),32);
  m.mat(...RS);m.gy=gl;ring([7.45,-.4],[7.45,1.05],[r,1.15]);for(let k=0;k<n;k++){const a=k/n*6.2832,b=(k+1)/n*6.2832;f.wall([Math.cos(a)*r,Math.sin(a)*r],[Math.cos(b)*r,Math.sin(b)*r],1.1,15.1,k%3?{mat:WH}:{mat:WH,win:C.square,bw:1.9,gh:4,fh:3.9,nf:3});}
  f.box(6.8,12.1,.05,2.35,0,17,{mat:ZI},ZI);
  m.mat(...ZI);m.gy=gl;ring([7.62,14.9],[7.62,15.4],[7.36,15.5],[7.36,21.1],[7.8,21.2],[7.8,21.55],[6.95,21.6],[6.85,22.8],[6.35,24.2],[5.4,25.5],[3.9,26.6],[2.2,27.25],[1.35,27.4],[1.35,28.1],[.001,28.35]);
  for(let k=0;k<16;k++){const a=(k+.5)/16*6.2832;m.mat(S.zinc,.42,.44,.46);m.box(X0+Math.cos(a)*7.36,gl+18.7,gl+20.1,Z0-Math.sin(a)*7.36,.09,.68,-a);m.mat(S.plain,.05,.06,.07);m.box(X0+Math.cos(a)*7.4,gl+18.85,gl+19.95,Z0-Math.sin(a)*7.4,.09,.53,-a);}
  m.mat(S.zinc,.40,.42,.44);for(let k=0;k<32;k++){const a=k/32*6.2832;m.box(X0+Math.cos(a)*7.65,gl+21.5,gl+22.5,Z0-Math.sin(a)*7.65,.03,.03,-a);}ring([7.68,22.45],[7.68,22.52],[7.62,22.52],[7.62,22.45]);
  m.build(G.scene,{far:true});}
/** clock face looking along the frame angle t */
function dial(f,u,v,t,y,r){const m=f.m,c=Math.cos(t),s=Math.sin(t),N=24,at=(a,q,o)=>{const h=Math.cos(a)*q;return f.P(u+c*o-s*h,v+s*o+c*h,y+Math.sin(a)*q);};m.gy=f.gl;m.mat(S.plain,.90,.88,.80);for(let k=0;k<N;k++)m.tr(at(k/N*6.2832,r,.03),at((k+1)/N*6.2832,r,.03),at(0,0,.03));m.mat(S.metal,.13,.14,.15);for(let k=0;k<N;k++){const a=k/N*6.2832,b=(k+1)/N*6.2832;m.quad(at(a,r*.96,.05),at(a,r*1.1,.05),at(b,r*1.1,.05),at(b,r*.96,.05));}
  const bar=(a,q0,q1,w)=>{const d=w/2,p=(q,e)=>{const x=Math.cos(a)*q-Math.sin(a)*e,z=Math.sin(a)*q+Math.cos(a)*e;return f.P(u+c*.06-s*x,v+s*.06+c*x,y+z);};m.quad(p(q0,-d),p(q1,-d),p(q1,d),p(q0,d));};for(let k=0;k<12;k++)bar(k*Math.PI/6,r*.78,r*.92,r*(k%3?.05:.10));bar(Math.PI/2-1.9*Math.PI/6,-r*.12,r*.52,r*.11);bar(Math.PI/2+.1*Math.PI*2,-r*.12,r*.80,r*.07);}
/** wall top in steps, both sides alike: u0..u1 across, thickness v0..v1, from y0 to y1 */
function steps(f,uc,hw,v0,v1,y0,y1,n,A,B){const h=(y1-y0)/n;for(let k=0;k<n;k++){const w=hw*(1-k/n)+.35,y=y0+k*h;f.box(uc-w,uc+w,v0,v1,y,y+h,{mat:A},false);f.box(uc-w-.09,uc+w+.09,v0-.09,v1+.09,y+h-.02,y+h+.17,{mat:B});}}
/** the railway station of G.W. van Heukelom: brick on granite, stepped gables, a saddleback tower; the glass entrance is from 2010 */
function station(){const C0=[649.3,-912.4],m=mk(670,-880),f=new Fr(m,C0[0],C0[1],107.1,3),A=[S.brick2,.55,.35,.29],B=[S.ashlar,.64,.62,.59],K=[S.conc,.72,.71,.68],RF=[S.slate,.36,.35,.37],L=[];
  for(let i=0;i<D.b_os.length;i++){const v=D.b_vo[D.b_ro[i]],x=D.x0+D.b_x[v]*.02,z=-(D.y0+D.b_y[v]*.02);if(Math.abs(x-660)<75&&z>-1000&&z<-850&&(D.b_os[i]===10||D.b_he[i]*.05<8.2&&!D.b_os[i]&&D.b_yr[i]===1915))L.push(i);}
  const mid=i=>{const a=D.b_vo[D.b_ro[i]],b=D.b_vo[D.b_ro[i]+1];let x=0,z=0;for(let k=a;k<b;k++){x+=D.x0+D.b_x[k]*.02;z-=D.y0+D.b_y[k]*.02;}return[x/(b-a),z/(b-a)];};
  for(const i of L){D.b_lm[i]=7;const he=D.b_he[i]*.05,c=mid(i);if(he>21&&he<25||he>30||he<7&&Math.hypot(c[0]-647.2,c[1]+910.9)<4)continue;                       // hall, tower and glass entrance are made below
    if(he<6&&!D.b_os[i]){D.b_base[i]=47;building(m,i,{base:K[0],tint:K.slice(1),win:0,back:0,gf:0,door:0,shop:0,top:[S.flat,.44,.44,.45]});continue;}
    for(let e=D.b_vo[D.b_ro[i]];e<D.b_vo[D.b_ro[i+1]];e++)if(D.b_et[e]===3)D.b_et[e]=1;                 // the platform roof is open now, so walls start at the ground
    building(m,i,{base:A[0],tint:A.slice(1),win:C.tall19,back:C.tall19,gf:C.arch19,door:C.doorp,shop:0,bw:2.7,gH:4.7,fh:3.9,top:[S.flat,.40,.40,.41]});}
  // wings: granite base and string courses
  for(const[u0,u1,v]of[[-162,-51,-12.98],[-43.2,-30.6,-9.58],[13.7,40.8,-5.35],[46.2,66.9,8.32]]){f.box(u0,u1,v-.05,v+.13,-.4,.95,{mat:B});for(const y of[4.75,8.7,12.55])f.box(u0,u1,v-.05,v+.10,y,y+.26,{mat:B});f.box(u0-.1,u1+.1,v-.05,v+.28,15.8,16.45,{mat:B});}
  // hall
  f.box(-13.6,13.6,-17,0,-.6,15.2,{mat:A},false);f.roofV(-13.6,13.6,-16.6,-.3,15.2,26.4,{mat:RF,over:.25});steps(f,0,13.6,-.3,.34,15.2,27.2,8,A,B);steps(f,0,13.6,-17.3,-16.7,15.2,27.2,8,A,B);f.box(-13.75,13.75,-.1,.5,-.4,1.1,{mat:B});
  const G_=[S.metal,.20,.24,.25];for(const[u0,u1,y1,nf]of[[-2.7,2.7,20.1,6],[-9.3,-3.9,17.1,5],[3.9,9.3,17.1,5]]){f.wall([u1,.40],[u0,.40],8.1,y1,{mat:G_,win:C.steel,bw:1.8,gh:5.1,fh:3,nf});for(const u of[u0,u1])f.box(u-.32,u+.32,.1,.66,7.8,y1,{mat:B});f.box(u0-.6,u1+.6,.1,.78,y1,y1+.55,{mat:B});f.box(u0-.6,u1+.6,.1,.86,7.5,8.1,{mat:B});for(const k of[1,2])f.box(u0+(u1-u0)*k/3-.13,u0+(u1-u0)*k/3+.13,.3,.56,8.1,y1,{mat:B});}
  for(const u of[-13.2,-9.95,9.95,13.2])f.box(u-.4,u+.4,.1,.6,1.1,15.4,{mat:B});dial(f,0,.42,Math.PI/2,22.6,1.35);
  // glass entrance and what stands on its edge
  f.box(-11.8,11.3,.2,3.2,-.4,6.0,{mat:[S.zinc,.42,.45,.47],win:C.curtain,gf:C.lobby,bw:2.9,gh:3.7,fh:2.3,nf:2},false);f.box(-5.6,5.1,3.1,4.2,-.4,6.0,{mat:[S.zinc,.42,.45,.47],win:C.curtain,gf:C.lobby,bw:2.7,gh:3.7,fh:2.3,nf:2},false);f.box(-12.4,11.9,.1,5.4,6.0,6.5,{mat:[S.zinc,.62,.64,.65]});
  const pl=f.P(0,5.46,6.25);plates.push({name:'Station Maastricht',x:pl[0],y:pl[1]+1.02,z:pl[2],a:f.a+Math.PI/2,w:8.6,col:[.97,.95,.88,.8]});f.box(-4.5,4.5,5.2,5.4,6.62,7.92,{mat:[S.plain,.10,.17,.20]});
  for(const u of[-6.6,0,6.6]){const p=f.P(u,1.7,0),y=p[1]+(u?6.5:6.5),bx=(du,dv,y0,y1,hu,hv,t=1)=>{const q=f.P(u+du,1.7+dv,0);m.box(q[0],y+y0,y+y1,q[2],hu,hv,-f.a,{taper:t});};m.gy=3;m.mat(...B);bx(0,0,0,.35,.75,.75);bx(0,-.25,.35,1.35,.42,.42,.72);bx(0,.12,.35,1.6,.34,.26,.9);for(const s of[-1,1])bx(s*.22,.42,.35,1.05,.10,.12);const h=f.P(u,1.98,0);m.lathe(h[0],h[2],[[.001,y+1.42],[.36,y+1.62],[.44,y+1.9],[.32,y+2.18],[.001,y+2.28]],10);const n=f.P(u,2.36,0);m.lathe(n[0],n[2],[[.001,y+1.62],[.20,y+1.72],[.20,y+1.9],[.001,y+2.0]],8);
    m.mat(S.plain,.72,.13,.11);bx(0,.72,.38,1.22,.33,.05);m.mat(S.plain,.95,.94,.90);const st=k=>{const a=Math.PI/2+k*Math.PI/5,r=k%2?.10:.25;return f.P(u-Math.cos(a)*r,1.7+.785,y-3+.84+Math.sin(a)*r);};for(let k=0;k<10;k++)m.tr(st(k),st(k+1),f.P(u,1.7+.785,y-3+.84));}
  // tower
  const T0=[-50.8,-43.3,-15,-9.1];f.box(...T0,-.6,29.4,{mat:A,win:C.slit,bw:2.5,gh:5,fh:4.1,nf:5},false);f.box(-50.9,-43.2,-15.1,-9,-.4,1.1,{mat:B});f.dress(...T0,1,29.4,B,{w:.55,t:.10,bands:[16.4,21.6,28.9]});for(const[a,b]of[[[-44,-9.02],[-50.1,-9.02]],[[-50.1,-15.08],[-44,-15.08]],[[-43.22,-14.4],[-43.22,-9.7]],[[-50.88,-9.7],[-50.88,-14.4]]])f.wall(a,b,21.95,28.8,{mat:A,win:C.roman,bw:1.9,gh:5,fh:4.7,nf:6});
  f.roofV(T0[0],T0[1],-14.7,-9.4,29.4,34.6,{mat:RF,over:.2});for(const[a,b]of[[-9.6,-8.95],[-15.15,-14.5]])steps(f,-47.05,3.75,a,b,29.4,35.6,5,A,B);dial(f,-47.05,-8.9,Math.PI/2,31.1,.95);dial(f,-47.05,-15.2,-Math.PI/2,31.1,.95);
  // platforms: paving, edge line, concrete roofs on posts
  const edge=[[-161.8,-26,-31.4],[-151.5,-26,-33.1],[-136.3,-26,-35.5],[-125.3,-26,-36.7],[-111.7,-26,-37.9],[-96.3,-26,-39],[-90.1,-26,-39.2],[-90,-30.7,-39.2],[-84.6,-30.7,-39.4],[70,-30.7,-39.4]],eg=u=>{for(let k=0;k<edge.length-1;k++){const a=edge[k],b=edge[k+1];if(u<=b[0]){const t=(u-a[0])/(b[0]-a[0]||1);return[a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}}return[-30.7,-39.4];},gp=(u,v,h)=>{const p=f.P(u,v,0);p[1]=terrain(p[0],p[2])+h;return p;};
  for(let u=-161.5;u<69.5;u+=3.5){const w=Math.min(69.9,u+3.5),a=eg(u),b=eg(w);m.mat(S.slab,.66,.66,.65);m.gy=3;m.quad(gp(u,a[1],.03),gp(w,b[1],.03),gp(w,b[0],.03),gp(u,a[0],.03));m.mat(S.plain,.93,.92,.88);m.quad(gp(u,a[1]+.75,.045),gp(w,b[1]+.75,.045),gp(w,b[1]+.95,.045),gp(u,a[1]+.95,.045));}
  const post=(p,q,h)=>{const g=terrain(p[0],p[2]);m.mat(...K);m.gy=g;m.box(p[0],g-.3,g+h,p[2],.19,.19,q,{taper:.86});extraWalls.push([[p[0]-.2,0,p[2]-.2],[p[0]+.2,0,p[2]-.2],[p[0]+.2,0,p[2]+.2],[p[0]-.2,0,p[2]+.2]].reverse());};
  for(let u=-150;u<69;u+=9){const e=eg(u),p=f.P(u,e[1]+3.4,0);post(p,-f.a,4.8);}
  const IP=[[692,-950],[701.4,-919],[713.2,-880],[724.1,-840],[734,-795]];for(let k=0;k<IP.length-1;k++){const a=IP[k],b=IP[k+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,W=k>2?2.6:3.6,q=(t,s,y)=>{const x=a[0]+ux*t-uz*s,z=a[1]+uz*t+ux*s;return[x,terrain(a[0]+ux*t,a[1]+uz*t)+y,z];};m.gy=3;
    for(const s of[1,-1]){m.mat(...K);const P0=q(0,0,4.35),P1=q(l,0,4.35),E0=q(0,s*W,4.75),E1=q(l,s*W,4.75),U0=q(0,0,4.12),U1=q(l,0,4.12),F0=q(0,s*W,4.6),F1=q(l,s*W,4.6);if(s>0){m.quad(U1,U0,F0,F1);m.quad(E1,E0,F0,F1);m.mat(S.flat,.44,.44,.45);m.quad(P0,P1,E1,E0);}else{m.quad(U0,U1,F1,F0);m.quad(E0,E1,F1,F0);m.mat(S.flat,.44,.44,.45);m.quad(P1,P0,E0,E1);}}
    for(let t=4;t<l;t+=9.2){const p=q(t,0,0);post(p,Math.atan2(uz,ux),4.2);}}
  done(m);}
/** the oldest bridge in the country: seven stone arches and a steel lift span */
function servaasbrug(){const d=decks.find(d=>d.lev>0&&d.box[0]<0&&d.box[2]>0&&-d.box[3]<-878&&-d.box[1]>-878&&d.es.length<4);if(!d)return;
  const A=[-103,-872],B=[92,-882],L=Math.hypot(B[0]-A[0],B[1]-A[1]),deg=Math.atan2(-(B[1]-A[1]),B[0]-A[0])*180/Math.PI,m=mk(-5,-877),f=new Fr(m,A[0],A[1],deg,0),ST=[S.ashlar,.63,.605,.55],CP=[S.conc,.66,.64,.59],hw=4.95;
  const Y=u=>{const p=f.P(Math.max(.2,Math.min(L-.2,u)),0,0);return deckH(d,p[0],-p[2]);};const wl=0;
  // piers are islands in the river outline: find where they cut the axis
  const isl=[];let on=null;for(let u=0;u<=L;u+=.25){const p=f.P(u,0,0),w=waterAt(p[0],p[2])!==null;if(!w){if(on===null)on=u;}else if(on!==null){isl.push([on,u]);on=null;}}if(on!==null)isl.push([on,L]);const U0=8.2;if(isl.length&&isl[0][0]<U0)isl[0][0]=U0;   // the river road runs in a tunnel below the first metres
  const vq=(a,b,c,e)=>m.quad(a,b,c,e);
  const wallV=(u0,u1,y0a,y0b)=>{for(const s of[1,-1]){const v=s*hw,a=f.P(u0,v,y0a),b=f.P(u1,v,y0b),c=f.P(u1,v,Y(u1)+.02),e=f.P(u0,v,Y(u0)+.02);m.mat(...ST);m.gy=-1.2;s>0?vq(b,a,e,c):vq(a,b,c,e);}};
  const spans=[];for(let k=0;k<isl.length;k++){const[a,b]=isl[k];for(let u=a;u<b-.01;u+=6){const q=Math.min(b,u+6);wallV(u,q,-1.5,-1.5);}if(k+1<isl.length)spans.push([b,isl[k+1][0]]);}
  if(isl.length&&isl[0][0]>U0+1)spans.unshift([U0,isl[0][0]]);if(isl.length&&isl[isl.length-1][1]<L-1)spans.push([isl[isl.length-1][1],L]);
  for(const[a,b]of spans){const w=b-a,um=(a+b)/2;if(w>24||a>L*.80){ // steel lift span
      m.mat(S.metal,.40,.47,.46);m.gy=0;for(const v of[-3.6,0,3.6])f.box(a-.4,b+.4,v-.25,v+.25,Y(um)-1.5,Y(um)-.25,{mat:[S.metal,.38,.46,.45]});f.box(a-.4,b+.4,-hw,hw,Y(um)-.45,Y(um)-.13,{mat:[S.metal,.44,.50,.48]});m.mat(S.metal,.35,.40,.40);m.quad(f.P(a,hw,Y(um)-.46),f.P(b,hw,Y(um)-.46),f.P(b,-hw,Y(um)-.46),f.P(a,-hw,Y(um)-.46));
      for(const s of[1,-1])for(let u=a;u<b;u+=1.6){f.box(u-.03,u+.03,s*hw-.04,s*hw+.04,Y(u)-.2,Y(u)+1.05,{mat:[S.metal,.38,.46,.45]});}for(const s of[1,-1])for(const y of[.35,.7,1.05])f.box(a,b,s*hw-.03,s*hw+.03,Y(um)+y-.03,Y(um)+y+.03,{mat:[S.metal,.38,.46,.45]});
      continue;}
    const n=14,yc=Math.min(Y(um)-1.05,1+w*.5),y0=.7,ar=u=>{const t=(u-um)/(w/2);return y0+(yc-y0)*Math.sqrt(Math.max(0,1-t*t));};for(let k=0;k<n;k++){const t0=-Math.cos(k/n*Math.PI),t1=-Math.cos((k+1)/n*Math.PI),u0=um+t0*w/2,u1=um+t1*w/2,h0=ar(u0),h1=ar(u1);wallV(u0,u1,h0,h1);m.mat(S.ashlar,.46,.44,.40);m.gy=-6;m.quad(f.P(u0,hw,h0),f.P(u1,hw,h1),f.P(u1,-hw,h1),f.P(u0,-hw,h0));
      // voussoirs
      for(const s of[1,-1]){const o=s*(hw+.10),q=.62;const P_=(u,h,e)=>{const tx=(u-um)/(w/2);return f.P(um+(u-um)*(1+e/(w/2)),o,h+e*(1-Math.abs(tx)*.55));};m.mat(S.ashlar,.70,.67,.60);m.gy=-1.2;const a_=P_(u0,h0,0),b_=P_(u1,h1,0),c_=P_(u1,h1,q),d_=P_(u0,h0,q);s>0?m.quad(b_,a_,d_,c_):m.quad(a_,b_,c_,d_);}}
    for(const u of[a,b]){f.box(u-.05,u+.05,-hw,hw,-1.5,y0,{mat:ST});}}
  // the landing on the town side crosses the road along the river
  {const u0=-5.7,y=Y(0),y0=y-SINK;m.gy=y-1;m.mat(...ST);for(const s of[1,-1]){const a=s*hw,b=s*(hw-.4);f.box(u0,0,Math.min(a,b),Math.max(a,b),y-1.35,y+1.02,{mat:ST});f.box(0,U0,Math.min(a,b),Math.max(a,b),y-1.35,y+.02,{mat:ST});f.box(u0,.05,Math.min(a,b)-.09,Math.max(a,b)+.09,y+1.02,y+1.18,{mat:CP});}
   f.box(U0,U0+.3,-hw,hw,-1.5,y-.2,{mat:ST});f.box(u0,.1,-hw+.1,hw-.1,y-.95,y0,{mat:[S.slab,.54,.53,.50]});f.box(.1,U0,-hw+.1,hw-.1,y-.95,y0-.05,{mat:[S.slab,.54,.53,.50]});m.mat(S.cob,.5,.5,.5);m.quad(f.P(u0,-2.6,y0+.012),f.P(.1,-2.6,y0+.012),f.P(.1,2.6,y0+.012),f.P(u0,2.6,y0+.012));}
  // deck surface and parapets
  const n=Math.ceil(L/5);for(let k=0;k<n;k++){const u0=k*L/n,u1=(k+1)*L/n,um=(u0+u1)/2;const lift=spans.some(s=>(s[1]-s[0]>24||s[0]>L*.8)&&um>s[0]-1&&um<s[1]+1);const y0=Y(u0)-SINK,y1=Y(u1)-SINK;m.mat(S.slab,.54,.53,.50);m.gy=y0;m.quad(f.P(u0,-hw,y0),f.P(u1,-hw,y1),f.P(u1,hw,y1),f.P(u0,hw,y0));m.mat(S.cob,.5,.5,.5);m.quad(f.P(u0,-2.6,y0+.012),f.P(u1,-2.6,y1+.012),f.P(u1,2.6,y1+.012),f.P(u0,2.6,y0+.012));
    if(!lift)for(const s of[1,-1]){const a=s*(hw-.36),b=s*(hw+.02),t=1.02;const y=[Y(u0),Y(u1)];m.mat(...ST);m.gy=y[0]-3;const I0=f.P(u0,a,y[0]-.15),I1=f.P(u1,a,y[1]-.15),I2=f.P(u1,a,y[1]+t),I3=f.P(u0,a,y[0]+t),O0=f.P(u0,b,y[0]-.2),O1=f.P(u1,b,y[1]-.2),O2=f.P(u1,b,y[1]+t),O3=f.P(u0,b,y[0]+t);if(s>0){m.quad(I0,I1,I2,I3);m.quad(O1,O0,O3,O2);}else{m.quad(I1,I0,I3,I2);m.quad(O0,O1,O2,O3);}m.mat(...CP);const a2=s*(hw-.46),b2=s*(hw+.14);const C0=f.P(u0,Math.min(a2,b2),y[0]+t),C1=f.P(u1,Math.min(a2,b2),y[1]+t),C2=f.P(u1,Math.max(a2,b2),y[1]+t),C3=f.P(u0,Math.max(a2,b2),y[0]+t);const up=q=>[q[0],q[1]+.16,q[2]];m.quad(up(C0),up(C1),up(C2),up(C3));m.quad(C0,C1,up(C1),up(C0));m.quad(C2,C3,up(C3),up(C2));m.quad(C3,C2,C1,C0);}
    if(k%4===2)for(const s of[1,-1]){const p=f.P(um,s*(hw-.16),Y(um)+1.18);m.mat(S.metal,.12,.15,.14);m.lathe(p[0],p[2],[[.10,p[1]],[.05,p[1]+.2],[.04,p[1]+1.9],[.07,p[1]+2]],7);m.mat(S.plain,1,.80,.5);m.win=251;m.fl=0;m.box(p[0],p[1]+2,p[1]+2.42,p[2],.13,.13,0,{taper:1.4});m.win=0;m.mat(S.metal,.12,.15,.14);m.box(p[0],p[1]+2.42,p[1]+2.62,p[2],.21,.21,0,{taper:.2});lmLamps.push([p[0],p[1]+2.2,p[2]]);}}
  done(m);}
/** the high footbridge with its single steel arch */
function hogebrug(){const d=decks.find(d=>d.lev>0&&d.box[0]<0&&d.box[2]>200&&d.box[2]<230&&-d.box[3]<-520&&-d.box[1]>-520);if(!d)return;const m=mk(75,-520);const A=[-14,-506.5],B=[152,-530.5];let best=null;
  // follow the measured centre line
  const L=Math.hypot(B[0]-A[0],B[1]-A[1]),n=30,yd=t=>deckH(d,A[0]+(B[0]-A[0])*t,-(A[1]+(B[1]-A[1])*t));const ax=Math.atan2(B[1]-A[1],B[0]-A[0]);const P=t=>{const y=2.2+4*21.5*t*(1-t);return[A[0]+(B[0]-A[0])*t,y,A[1]+(B[1]-A[1])*t];};
  m.mat(S.metal,.80,.81,.80);m.gy=-10;for(let k=0;k<n;k++){const a=P(k/n),b=P((k+1)/n),nx=-Math.sin(ax),nz=Math.cos(ax),w=.55,h=.5;const q=(p,s,t)=>[p[0]+nx*w*s,p[1]+h*t,p[2]+nz*w*s];m.quad(q(a,1,-1),q(b,1,-1),q(b,1,1),q(a,1,1));m.quad(q(b,-1,-1),q(a,-1,-1),q(a,-1,1),q(b,-1,1));m.quad(q(a,1,1),q(b,1,1),q(b,-1,1),q(a,-1,1));m.quad(q(a,-1,-1),q(b,-1,-1),q(b,1,-1),q(a,1,-1));}
  for(let k=2;k<n-1;k++){const p=P(k/n),y=yd(k/n);if(p[1]<y+1.2)continue;m.mat(S.metal,.62,.63,.63);m.box(p[0],y-.2,p[1],p[2],.05,.05,ax);}
  m.mat(S.conc,.62,.61,.58);for(const q of[A,B])m.box(q[0],-3,3.2,q[1],2.6,2.2,ax);done(m);}
/** hide the generic look of the decks we model ourselves; call before initDecks */
export function claimDecks(){for(let i=0;i<D.d_l.length;i++){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let v=D.d_vo[D.d_ro[i]];v<D.d_vo[D.d_ro[i]+1];v++){const x=D.d_x[v]*.05+D.x0,y=D.d_y[v]*.05+D.y0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}if(D.d_l[i]>0&&x0>-110&&x1<100&&y0>860&&y1<892&&x1-x0>150)CUSTOM.add(i);}}
export function initLandmarks(){servaas();jan();olv();stadhuis();helpoort();fort();bonnefanten();station();servaasbrug();hogebrug();}
export function landmarkLights(x,z){const on=U.uEnv.value.w;if(on<.02)return;for(const l of lmLamps){const d=(l[0]-x)**2+(l[2]-z)**2;if(d<8100)lights.add(l[0],l[2],10,.42*on,.26*on,.12*on);if(d<250000)glows.add(l[0],l[1],l[2],.8,.9*on,.56*on,.26*on);}
  // floodlit monuments
  for(const q of FL){const d=(q[0]-x)**2+(q[1]-z)**2;if(d<1e4)lights.add(q[0],q[1],q[2],.34*on,.24*on,.13*on);}}
const FL=[[-572,-806,16],[-606,-742,14],[-203,-645,14],[-349,-1085,16],[-109,-438,10],[-560,-800,16],[-690,-790,14]];
