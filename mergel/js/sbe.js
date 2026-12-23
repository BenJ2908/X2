// The School of Business and Economics on the Tongersestraat, once the college of the Jesuits, from outside.
// Outline and heights are measured (aerial photograph, height model), the fronts follow photographs of the street and the forecourt.
import {D,terrain} from './data.js';
import {T,G} from './gfx.js';
import {MB,triangulate} from './mesh.js';
import {S,C,CELLS} from './tex.js';
import {Fr,passages,lmLamps} from './landmarks.js';
import {LINES} from './ground.js';
export const OX=-812.66,OZ=-355.22,DEG=24.2;
/** all heights below are measured above the Maas in the national height model; the terrain of the game lies this much higher here */
export const DY=2.25;
/** every painted window: ends [u,v] on the outer wall, bottom, top, arched or not. The rooms cut their openings where these are */
export const WIN=[];
const BR=[S.brick,.445,.37,.325,.3],LIME=[S.ashlar,.68,.64,.57],TRIM=[S.plain,.61,.575,.515],CREAM=[S.plain,.74,.67,.52],TILE=[S.pant,.33,.285,.265],RED=[S.pant,.60,.33,.24],EAVE=[S.plain,.86,.85,.81],ZINC=[S.zinc,.50,.52,.54],IRON=[S.metal,.13,.14,.14],PIPE=[S.metal,.33,.34,.35],DOOR=[S.plain,.075,.125,.10],STONE=[S.conc,.50,.455,.385];
let m,mm,mw;
/** what stops the sun outside but not for somebody standing in a room behind it */
export const SHADE=[];
/** a stretch of wall a->b (outside on the right), y0..y1, with groups of windows [from, to, how many, cell] */
function row(F,a,b,y0,y1,g,mat=BR){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.02)return;const at=s=>[a[0]+(b[0]-a[0])*s/L,a[1]+(b[1]-a[1])*s/L];
  const seg=(s0,s1,n,cell)=>{if(s1-s0<.01||n<0)return;const p=at(s0),q=at(s1);if(n&&LIT.has(cell))m=mw;m.mat(...mat);m.gy=F.gl+y0-4.5;if(n){m.bw=(s1-s0)/n*50;m.gh=225;m.fh=(y1-y0)*50;m.nf=2;m.win=C[cell];m.gf=0;const r=CELLS[C[cell]][1],w=(s1-s0)/n;for(let i=0;i<n;i++){const f=s=>{const e=at(s),P=F.P(e[0],e[1],0);return loc(P[0],P[2]);};WIN.push({a:f(s0+(i+r.r[0])*w),b:f(s0+(i+r.r[1])*w),y0:F.gl+y0+r.r[2]*(y1-y0),y1:F.gl+y0+r.r[3]*(y1-y0),arch:r.a[0]===2,cell});}}
    m.quad(F.P(p[0],p[1],y0),F.P(q[0],q[1],y0),F.P(q[0],q[1],y1),F.P(p[0],p[1],y1),0,s1-s0);m.win=m.gf=m.nf=0;m=mm;};
  let s=0;for(const[s0,s1,n,c]of g||[]){if(s0>=L-.3)break;seg(s,s0);seg(s0,Math.min(s1,L),n,c);s=Math.min(s1,L);}seg(s,L);}
const LIT=new Set(['cja','cjr','cjb','cjg','cjv','cjs','cjo']);
const C0=Math.cos(DEG*Math.PI/180),S0=Math.sin(DEG*Math.PI/180);
export const loc=(x,z)=>{const dx=x-OX,dz=z-OZ;return[dx*C0-dz*S0,-(dx*S0+dz*C0)];};
/** the same rows of windows all along: rows = [y0,y1,cell or 0,pitch,material] */
const even=(F,a,b,rows,mat)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(const[y0,y1,c,w,k]of rows){const n=c?Math.max(1,Math.round((L-.3)/w)):0;row(F,a,b,y0,y1,n?[[.15,L-.15,n,c]]:0,k||mat);}};
/** plane figure: pts = [s,y] counter-clockwise seen from outside, f maps them into space */
function face(pts,f,mat){m.mat(...mat);m.gy=0;for(const t of triangulate(pts.map(p=>new T.Vector2(p[0],p[1])))){let[a,b,c]=t.map(i=>pts[i]);if((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])<0)[b,c]=[c,b];m.tr(f(...a),f(...b),f(...c));}}
const up=(a,b,c,d,flip)=>{const y=(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]);(y>0)!==!!flip?m.quad(a,b,c,d):m.quad(a,d,c,b);};
/** projecting eaves with their gutter */
function eave(F,a,b,y,w=.62,h=.34,mat=EAVE){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/L*w,-(b[0]-a[0])/L*w],A=[a[0]+n[0],a[1]+n[1]],B=[b[0]+n[0],b[1]+n[1]],P=(p,q)=>F.P(p[0],p[1],q);m.mat(...mat);m.gy=0;m.quad(P(A,y-h),P(B,y-h),P(B,y),P(A,y));m.quad(P(a,y-h),P(b,y-h),P(B,y-h),P(A,y-h));m.quad(P(A,y),P(B,y),P(b,y),P(a,y));m.quad(P(a,y-h),P(A,y-h),P(A,y),P(a,y));m.quad(P(B,y-h),P(b,y-h),P(b,y),P(B,y));}
/** corner stones, long and short by turns. su, sv: which way the two faces look */
function quoin(F,u,v,su,sv,y0,y1,mat=TRIM){const n=Math.round((y1-y0)/.37),h=(y1-y0)/n;for(let i=0;i<n;i++){const l=i%2?.34:.58,k=i%2?.58:.34,y=y0+i*h,e=.03,f=(a,b)=>{m.mat(...mat);m.gy=0;m.quad(F.P(a[0],a[1],y+.015),F.P(b[0],b[1],y+.015),F.P(b[0],b[1],y+h),F.P(a[0],a[1],y+h));};
    const p=[u+su*e,v+sv*e],q=[u+su*e,v-sv*l],r=[u-su*k,v+sv*e];su*sv>0?(f(q,p),f(p,r)):(f(p,q),f(r,p));}}
const pipe=(F,u,v,y0,y1)=>F.box(u-.055,u+.055,v-.055,v+.055,y0,y1,{mat:PIPE},false);
/** pointed dormer in a slope that rises from the eaves (v = ve, y = ye) towards -v */
function dormer(F,u,ve,ye,sl,o={}){const w=(o.w||1.35)/2,vf=ve-(o.in||.85),y0=ye+(ve-vf)*sl-.12,y1=y0+(o.h||1.62),yr=y1+(o.g||.95),back=y=>ve-(y-ye)/sl,P=(a,b,c)=>F.P(a,b,c),wm=o.mat||EAVE;row(F,[u+w,vf],[u-w,vf],y0,y1,[[0,w*2,1,o.cell||'cjd']],wm);m.mat(...wm);m.gy=0;m.tr(P(u+w,vf,y1),P(u-w,vf,y1),P(u,vf,yr));
  m.mat(...TILE);const b1=back(y1),br=back(yr);m.tr(P(u+w,back(y0),y0),P(u+w,vf,y0),P(u+w,vf,y1));m.tr(P(u+w,back(y0),y0),P(u+w,vf,y1),P(u+w,b1,y1));m.tr(P(u-w,vf,y0),P(u-w,back(y0),y0),P(u-w,vf,y1));m.tr(P(u-w,vf,y1),P(u-w,back(y0),y0),P(u-w,b1,y1));
  const e=.17,f=vf+.24,yl=y1-e*(yr-y1)/w;up(P(u+w+e,f,yl),P(u+w+e,b1-.1,yl),P(u,br,yr),P(u,f,yr));up(P(u-w-e,f,yl),P(u-w-e,b1-.1,yl),P(u,br,yr),P(u,f,yr));m.mat(...EAVE);for(const s of[1,-1]){const A=P(u+s*(w+e),f,yl-.10),B=P(u,f,yr-.12),c=P(u,f,yr+.03),d=P(u+s*(w+e),f,yl+.03);s>0?m.quad(A,B,c,d):m.quad(B,A,d,c);}}
/** a long dormer with a flat lid */
function strip(F,u0,u1,ve,ye,sl,y0,y1,o={}){const vf=ve-(y0-ye)/sl,b1=ve-(y1-ye)/sl,P=(a,b,c)=>F.P(a,b,c);row(F,[u1,vf],[u0,vf],y0,y1,[[.1,u1-u0-.1,Math.max(1,Math.round((u1-u0)/(o.w||1.75))),'cjl']],o.mat||EAVE);m.mat(...ZINC);m.gy=0;m.tr(P(u1,b1,y1),P(u1,vf,y0),P(u1,vf,y1));m.tr(P(u0,vf,y0),P(u0,b1,y1),P(u0,vf,y1));up(P(u0-.15,vf+.35,y1+.02),P(u1+.15,vf+.35,y1+.02),P(u1+.15,b1-.3,y1+.14),P(u0-.15,b1-.3,y1+.14));eave(F,[u1+.15,vf],[u0-.15,vf],y1+.03,.35,.16);}
const turned=(F,u,v,pr,mat,n=10,smooth=true)=>{const p=F.P(u,v,0);m.mat(...mat);m.gy=0;m.lathe(p[0],p[2],pr.map(q=>[q[0],q[1]+F.gl]),n,0,Math.PI*2,smooth);};
/** the outside walls as something solid, with gaps [u,v,half width,bottom,top] for doors */
function shell(F,p,gaps=[],y0=0,y1=30){for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.02)continue;const d=[(b[0]-a[0])/L,(b[1]-a[1])/L],at=s=>[a[0]+d[0]*s,a[1]+d[1]*s],g=[];for(const[u,v,w,lo,hi]of gaps){const s=(u-a[0])*d[0]+(v-a[1])*d[1],t=Math.abs((v-a[1])*d[0]-(u-a[0])*d[1]);if(t<.5&&s>-w&&s<L+w)g.push([Math.max(0,s-w),Math.min(L,s+w),lo,hi]);}
  g.sort((x,y)=>x[0]-y[0]);let s=0;for(const[s0,s1,lo,hi]of g){if(s0-s>.02)F.solid([at(s),at(s0)],y0,y1);F.solid([at(s0),at(s1)],y0,lo);F.solid([at(s0),at(s1)],hi,y1);s=s1;}if(L-s>.02)F.solid([at(s),at(L)],y0,y1);}}
const HI=[[11.1,15.2],[15.2,19.2],[19.2,23.2]];
// ---------------------------------------------------------------- the wing on the street, with its gable of scrolls
function street(F){
  const E=F.turn(24.6,38.5,2.4),A=[47.1,9.75],K=33.6,V=9.2,L=13.5;
  // corner bay: three cellar lights, three arched windows, twice five windows in one stone frame
  {const a=A,b=[K,9.75];row(E,a,b,7.4,8.95,0,LIME);row(E,a,b,8.95,10.55,[[4.22,8.6,3,'cjc']],LIME);row(E,a,b,10.55,11.1);row(E,a,b,11.1,15.2,[[4.22,8.6,3,'cja']]);for(const[y0,y1]of HI.slice(1))row(E,a,b,y0,y1,[[2.9,10.35,5,'cjb']]);row(E,a,b,23.2,23.6);
    m.mat(...LIME);m.quad(E.P(a[0]+.04,a[1]+.06,10.4),E.P(b[0],b[1]+.06,10.4),E.P(b[0],b[1]+.06,10.56),E.P(a[0]+.04,a[1]+.06,10.56));eave(E,[a[0]-.25,a[1]],[b[0]-.1,b[1]],23.55,.85,.36);}
  // stair bay with an iron bell cage
  {const a=[K,9.65],b=[30,9.65],n=[[.4,3.2,3,'cjn']];row(E,a,b,7.4,8.95,0,LIME);row(E,a,b,8.95,10.55,[[.55,3.05,2,'cjc']],LIME);row(E,a,b,10.55,11.5);row(E,a,b,11.5,15.5,n);row(E,a,b,15.5,19.5,n);row(E,a,b,19.5,23.2,n);
    face([[0,23.2],[3.6,23.2],[3.6,24.5],[2.15,26.5],[1.45,26.5],[0,24.5]],(s,y)=>E.P(K-s,9.65,y),BR);m.mat(...BR);m.quad(E.P(K,8.2,22.6),E.P(K,9.65,22.6),E.P(K,9.65,24.5),E.P(K,8.2,24.5));m.quad(E.P(30,9.65,22.6),E.P(30,8.2,22.6),E.P(30,8.2,24.5),E.P(30,9.65,24.5));
    row(E,[33.1,9.67],[30.5,9.67],23.25,25.15,[[0,2.6,1,'cjo']]);E.roofV(30.1,33.5,5.6,9.5,24.35,26.35,{over:0,mat:TILE});m.gy=0;
    for(const s of[0,1]){const u=s?30:K,d=s?1:-1;E.box(Math.min(u,u+d*.42)-.05,Math.max(u,u+d*.42)+.05,9.2,9.75,22.5,24.55,{mat:TRIM});E.box(Math.min(u,u+d*.3)-.05,Math.max(u,u+d*.3)+.05,9.2,9.72,21.6,22.5,{mat:TRIM});m.mat(...TRIM);const p=(k,y,v)=>E.P(u+d*k,v,y);up(p(-.1,24.5,9.8),p(-.1,24.5,9.2),p(1.5,26.72,9.2),p(1.5,26.72,9.8));}
    E.box(31.35,32.25,9.1,9.72,26.3,27.35,{mat:TRIM});for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]])E.box(31.8+x*.27-.025,31.8+x*.27+.025,9.4+y*.24-.025,9.4+y*.24+.025,27.35,28.55,{mat:IRON});for(const y of[27.6,28.05,28.5])E.box(31.5,32.1,9.13,9.67,y,y+.05,{mat:IRON});E.spire(31.8,9.4,.42,28.6,29.5,4,{mat:IRON,top:0,flare:.2});turned(E,31.8,9.4,[[.03,29.4],[.03,30.1],[.001,30.15]],IRON,5);}
  // twelve windows in a row on two floors, arches in pairs below
  {const a=[30,V],b=[0,V],pr=[],ce=[];for(let k=0;k<6;k++){pr.push([5*k+1.04,5*k+3.96,2,'cja']);ce.push([5*k+1.77,5*k+3.23,1,'cjc']);}row(E,a,b,7.4,8.95,0,LIME);row(E,a,b,8.95,10.55,ce,LIME);row(E,a,b,10.55,11.1);row(E,a,b,11.1,15.2,pr);for(const[y0,y1]of HI.slice(1))row(E,a,b,y0,y1,[[0,30,12,'cjr']]);eave(E,a,b,23.35,.7,.34);
    m.mat(...LIME);m.quad(E.P(30,V+.05,10.42),E.P(0,V+.05,10.42),E.P(0,V+.05,10.56),E.P(30,V+.05,10.56));for(const u of[29.85,15])pipe(E,u,V+.1,9,23.1);pipe(E,K+.12,9.86,9,23.3);pipe(E,45.9,9.86,8.9,23.3);}
  // the back, over the courtyard and the forecourt
  for(const[p,q]of[[0,26.72],[37.12,47.1]])even(E,[p,0],[q,0],[[7.4,11.1,0,1],[11.1,15.2,'cjr',2.6],[15.2,19.2,'cjr',2.6],[19.2,23.2,'cjr',2.6]],BR);row(E,[26.72,0],[37.12,0],22.2,23.2);eave(E,[0,0],[46.6,0],23.35,.6,.3);for(const u of[6,27,44.5])pipe(E,u,-.1,9,23.1);
  const sl=(28.6-23.3)/4.65;E.roof(0,46.7,0,9.3,23.3,28.6,{over:.5,mat:TILE});for(const u of[42.84,38.34])dormer(E,u,9.6,23.2,sl);for(const u of[27.5,22.5,17.5,12.5,7.5,2.5])dormer(E,u,9.3,23.3,sl);const Bk=E.turn(47.1,0,180);for(const u of[6,11,16,21,26,31,36,41])dormer(Bk,u,0,23.3,sl);
  // the gable: four steps of scrolls and a little pediment
  const c=4.87,X=47.1,H=[[4.87,23.2],[4.87,24.0],[4.62,24.35],[4.2,24.5],[3.98,25.0],[3.86,25.75],[3.62,26.05],[3.22,26.15],[3.02,26.6],[2.9,27.25],[2.66,27.5],[2.3,27.6],[2.08,28.05],[1.98,28.55],[1.74,28.75],[1.42,28.8],[1.28,29.2],[1.22,29.55]],O=[...H.map(p=>[c+p[0],p[1]]),[c+1.45,29.62],[c+1.45,29.78],[c,30.85],[c-1.45,29.78],[c-1.45,29.62],...H.slice().reverse().map(p=>[c-p[0],p[1]])];
  {const a=[X,0],b=[X,9.75];row(E,a,b,7.4,8.95,0,LIME);row(E,a,b,8.95,10.55,0,LIME);row(E,a,b,10.55,11.1);row(E,a,b,11.1,15.2,[[4.03,8.41,3,'cja']]);for(const[y0,y1]of HI.slice(1))row(E,a,b,y0,y1,[[.95,3.45,1,'cjr'],[6.45,8.95,1,'cjr']]);
    face(O,(v,y)=>E.P(X,v,y),BR);face(O.map(p=>[-p[0],p[1]]).reverse(),(v,y)=>E.P(X-.55,-v,y),BR);row(E,[X+.02,3.72],[X+.02,6.02],23.25,26.35,[[0,2.3,1,'cjt']]);
    const w=y=>{for(let i=1;i<H.length;i++)if(H[i][1]>=y)return H[i][0]+(H[i-1][0]-H[i][0])*(H[i][1]-y)/Math.max(.01,H[i][1]-H[i-1][1]);return 1;};
    for(const[y,h]of[[24.62,.13],[25.42,.13],[26.7,.14],[27.35,.14],[28.65,.14]]){m.mat(...CREAM);const W=w(y+.1)-.12,q=(p,r)=>m.quad(E.P(X+.03,p,y),E.P(X+.03,r,y),E.P(X+.03,r,y+h),E.P(X+.03,p,y+h));if(y<26){q(c-W,c-.78);q(c+.78,c+W);}else q(c-W,c+W);}
    m.mat(...CREAM);for(let i=1;i<O.length;i++){const p=O[i-1],q=O[i];const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<.02)continue;const n=[(q[1]-p[1])/d,-(q[0]-p[0])/d],k=.05,t=.20,a1=[p[0]+n[0]*k,p[1]+n[1]*k],b1=[q[0]+n[0]*k,q[1]+n[1]*k],a2=[p[0]-n[0]*t,p[1]-n[1]*t],b2=[q[0]-n[0]*t,q[1]-n[1]*t],P=(e,r)=>E.P(X+e,r[0],r[1]);m.quad(P(.10,a1),P(-.62,a1),P(-.62,b1),P(.10,b1));m.quad(P(.10,a2),P(.10,a1),P(.10,b1),P(.10,b2));}
    for(const s of[1,-1])for(const[k,y,r]of[[4.74,24.12,.36],[3.86,25.86,.31],[2.84,27.36,.27],[1.88,28.62,.23]]){const n=12,P=(a,e,q)=>E.P(X+e,c+s*k+Math.cos(a)*q,y+Math.sin(a)*q);m.mat(...CREAM);for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;m.quad(P(a,-.6,r),P(a,.2,r),P(b,.2,r),P(b,-.6,r));m.tr(P(0,.2,0),P(a,.2,r),P(b,.2,r));}m.mat(S.plain,.50,.44,.33);for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;m.quad(P(a,.215,r*.42),P(a,.215,r*.62),P(b,.215,r*.62),P(b,.215,r*.42));}}
    turned(E,X-.25,c,[[.09,30.8],[.10,31.1],[.24,31.3],[.27,31.5],[.16,31.78],[.02,31.95]],CREAM,9);quoin(E,X,9.75,1,1,10.55,24.2);quoin(E,X,0,1,-1,10.55,23.4);E.box(X-.42,X+.14,9.3,9.95,20.9,21.3,{mat:TRIM});E.box(X-.3,X+.1,9.4,9.9,20.4,20.9,{mat:TRIM});}
  shell(E,[[0,9.2],[30,9.2],[30,9.65],[33.6,9.65],[33.6,9.75],[47.1,9.75],[47.1,0],[37.12,0]]);shell(E,[[26.72,0],[0,0]]);return E;}
// ---------------------------------------------------------------- middle part with the old main entrance and the lantern, and what follows to the west
function middle(F){
  const a=[24.6,48.3],b=[8.6,48.3];row(F,a,b,7.4,9.4,0,LIME);row(F,a,b,9.4,11.1,[[1.4,4.3,2,'cjc'],[11.7,14.6,2,'cjc']],LIME);row(F,a,b,11.1,15.2,[[1.4,4.32,2,'cja'],[6.8,9.2,-1],[11.68,14.6,2,'cja']]);row(F,[17.8,48.3],[15.4,48.3],14,15.2);row(F,a,b,15.2,20.2,[[4.25,11.75,3,'cjv']]);row(F,a,b,20.2,24.2,[[.5,15.5,6,'cjr']]);row(F,a,b,24.2,24.6);eave(F,a,b,24.75,.8,.38);
  row(F,[8.6,48.3],[8.6,47.7],7.4,24.6);row(F,[24.6,47.7],[24.6,48.3],7.4,24.6);quoin(F,24.6,48.3,1,1,11.1,24.4);quoin(F,8.6,48.3,-1,1,11.1,24.4);
  // portal
  {const u=16.6,V=48.3;F.box(u-1.95,u-1.2,V,V+.32,9.6,14.0,{mat:TRIM});F.box(u+1.2,u+1.95,V,V+.32,9.6,14.0,{mat:TRIM});F.box(u-2.15,u+2.15,V,V+.45,14.0,14.55,{mat:TRIM});m.mat(...TRIM);m.quad(F.P(u-2.15,V,14),F.P(u+2.15,V,14),F.P(u+2.15,V+.45,14),F.P(u-2.15,V+.45,14));face([[-1.6,14.55],[1.6,14.55],[1.05,15.05],[0,15.35],[-1.05,15.05]],(s,y)=>F.P(u-s,V+.12,y),TRIM);
    for(let i=0;i<5;i++)F.box(u-2.1,u+2.1,V,V+.4+.34*(4-i),9.4,10.35+i*.17,{mat:LIME});{const q=F.turn(u,V,0);q.pad(-2.1,2.1,-.02,.45,11.05);q.pad(-2.1,2.1,.45,1.9,11.05,10.3);}F.solid([[u-2.1,V],[u-2.1,V+1.7]],9,11);F.solid([[u+2.1,V],[u+2.1,V+1.7]],9,11);lmLamps.push([...F.P(u+2.6,V+.5,13)]);lmLamps.push([...F.P(u-2.6,V+.5,13)]);}
  even(F,[14.7,33.4],[24.6,33.4],[[7.4,11.1,0,1],[11.1,15.2,'cjr',2.6],[15.2,19.2,'cjr',2.6],[19.2,23.2,'cjr',2.6]],BR);row(F,[8.6,33.4],[24.6,33.4],23.2,24.6);row(F,[8.6,33.4],[14.7,33.4],22.2,23.2);eave(F,[8.6,33.4],[24.6,33.4],24.7,.6,.3);F.roof(8.6,24.6,33.4,48.3,24.6,33.3,{over:.55,off:.65,mat:TILE,gable:{mat:BR}});row(F,[24.6,38.6],[24.6,48],23,24.6);row(F,[8.6,48],[8.6,33.5],23,24.6);
  // the lantern, stone coloured, on the ridge
  {const u=16.4,v=41.5;F.box(u-1.75,u+1.75,v-1.75,v+1.75,30.6,33.7,{mat:BR});F.box(u-1.95,u+1.95,v-1.95,v+1.95,33.7,34.05,{mat:CREAM});for(let i=0;i<12;i++){const a=i*Math.PI/6;F.cyl(u+Math.cos(a)*1.68,v+Math.sin(a)*1.68,.055,34.05,34.7,{mat:CREAM},5,false);}F.cyl(u,v,1.78,34.68,34.84,{mat:CREAM},12,true);
    F.cyl(u,v,1.02,34.05,36.6,{mat:[S.plain,.16,.17,.17]},8,false);for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;F.cyl(u+Math.cos(a)*1.16,v+Math.sin(a)*1.16,.17,34.05,36.35,{mat:CREAM},6,false);}F.cyl(u,v,1.36,36.3,36.72,{mat:CREAM},16,true);
    turned(F,u,v,[[.88,36.7],[.84,37.0],[.80,38.2],[.98,38.32],[.98,38.46],[.80,38.6],[.66,38.95],[.34,39.3],[.16,39.45],[.13,39.8],[.24,39.95],[.20,40.15],[.02,40.3]],CREAM,14);turned(F,u,v,[[.02,40.2],[.02,41.3],[.001,41.35]],IRON,5);for(let i=0;i<6;i++){const a=i*Math.PI/3+.3;m.mat(S.plain,.17,.18,.18);const q=(d,y)=>F.P(u+Math.cos(a+d)*.86,v+Math.sin(a+d)*.86,y);m.quad(q(-.2,37.1),q(.2,37.1),q(.2,38.0),q(-.2,38.0));}}
  // west of it: two more roofs and a low end
  {const p=[8.6,48.1],q=[-9.5,48.1];row(F,p,q,7.4,10.2,0,LIME);row(F,p,q,10.2,11.3,0,LIME);row(F,p,q,11.3,15.2,[[1.6,4.5,2,'cja'],[7.6,10.5,2,'cja'],[13.6,16.5,2,'cja']]);for(const[y0,y1]of HI.slice(1))row(F,p,q,y0,y1,[[.3,17.8,7,'cjr']]);eave(F,p,q,23.35,.7,.34);even(F,[-9.5,33.5],[8.6,33.5],[[7.4,11.1,0,1],[11.1,15.2,'cjr',2.6],[15.2,19.2,'cjr',2.6],[19.2,23.2,'cjr',2.6]],BR);eave(F,[-9.5,33.5],[8.6,33.5],23.35,.6,.3);F.roof(-9.6,8.6,33.5,48.1,23.3,29,{over:.5,mat:TILE});for(const u of[6.2,1.6,-3,-7.6])dormer(F,u,48.1,23.3,.78);pipe(F,8.3,48.2,10,23);pipe(F,-9.4,48.2,10,23);}
  {const p=[-9.5,48.8],q=[-34.5,48.8];row(F,p,q,7.4,10.3,0,LIME);row(F,p,q,10.3,11.4,0,LIME);row(F,p,q,11.4,15.2,[0,1,2,3].map(k=>[6.1*k+1.8,6.1*k+4.7,2,'cja']));for(const[y0,y1]of HI.slice(1))row(F,p,q,y0,y1,[[0,25,10,'cjr']]);row(F,[-9.5,48],[-9.5,48.9],7.4,23.4);eave(F,p,q,23.4,.7,.34);even(F,[-34.5,34.4],[-9.5,34.4],[[7.4,11.1,0,1],[11.1,15.2,'cjr',2.6],[15.2,19.2,'cjr',2.6],[19.2,23.4,'cjr',2.6]],BR);eave(F,[-34.5,34.4],[-9.5,34.4],23.5,.6,.3);even(F,[-34.5,48.8],[-34.5,34.4],[[7.4,14.6,0,1],[14.6,19.2,'cjr',3],[19.2,23.4,'cjr',3]],BR);
    F.roof(-34.5,-9.5,34.4,48.8,23.4,29.8,{over:.5,mat:TILE,gable:{mat:BR}});strip(F,-29,-13,48.8,23.4,.89,24.4,26.1);const Bk=F.turn(-9.5,34.4,180);strip(Bk,2,23,0,23.4,.89,24.4,26.1);F.cyl(-10.7,32.3,1.9,7.4,24.2,{mat:BR,win:C.cjn,bw:1.5,gh:3,fh:4.05,nf:9},8,false);F.spire(-10.7,32.3,2.1,24.2,28,10,{mat:TILE,top:0});m.gy=0;F.cyl(-33,49.4,1.25,9,24.4,{mat:BR,win:C.cjn,bw:1.2,gh:3,fh:4.05,nf:9},6,false);F.spire(-33,49.4,1.45,24.4,27.6,8,{mat:TILE,top:0});m.gy=0;}
  {const o=[[-40.3,37.1],[-34.5,37.1],[-34.5,49],[-40.3,49]];even(F,o[3],o[0],[[7.4,11.1,0,1],[11.1,14.6,'cjr',3]],BR);even(F,o[2],o[3],[[7.4,11.1,0,1],[11.1,14.6,'cjr',2.6]],BR);even(F,o[0],o[1],[[7.4,11.1,0,1],[11.1,14.6,'cjr',2.6]],BR);F.roof(-40.3,-34.5,37.1,49,14.6,20,{over:.4,h0:3.4,mat:TILE});}
  shell(F,[[24.6,48.3],[8.6,48.3],[8.6,48.1],[-9.5,48.1],[-9.5,48.8],[-34.5,48.8],[-34.5,49],[-40.3,49],[-40.3,37.1],[-34.5,37.1],[-34.5,34.4],[-9.5,34.4],[-9.5,33.5],[5.7,33.5]],[[16.6,48.3,1.2,11.1,14]]);shell(F,[[14.7,33.4],[24.6,33.4],[24.6,38.5]]);F.solid([[-12.3,34.4],[-12,31],[-9.4,31],[-9,33.5]],0,24);}
// ---------------------------------------------------------------- the wings around the courtyard and the garden
/** where the curved wing runs: west and east face from north to south */
export const CW=[[49.5,17.7],[49.5,-.9],[49.5,-18.8],[50,-25.9],[50.6,-31.3],[51.5,-37.2],[52.5,-43.9],[54.6,-53.4]],CE=[[61.9,17.7],[62.7,4.4],[62.8,-18.4],[63.3,-24.4],[64,-30.4],[64.9,-36.2],[66,-43.6],[67.5,-50.8]];
function courts(F){
  // south wing: the dining hall behind the orange awnings
  {const a=[2.4,-.8],b=[50,-.9];row(F,a,b,5.5,8);row(F,a,b,8,11.1,[[34.5,39.5,2,'cjg'],[39.5,42,-1],[42,47,2,'cjg']]);row(F,[41.9,-.88],[44.4,-.89],8,10.5,[[.4,2.1,-1]]);row(F,[41.9,-.88],[44.4,-.89],10.5,11.1);
    row(F,a,[9.55,-.815],11.1,14.75,[[.01,7.15,3,'cjg']]);row(F,[9.55,-.815],[11.93,-.82],11.1,13.5,[[.44,1.94,-1]]);row(F,[9.55,-.815],[11.93,-.82],13.5,14.75);row(F,[11.93,-.82],b,11.1,14.75,[[0,14.28,6,'cjg'],[14.28,17.88,2,'cjg'],[17.88,27.4,4,'cjg']]);
    shell(F,[[-.4,10.2],[-.4,.1],[2.4,.1],[2.4,-.8],[49.5,-.9]],[[10.74,-.82,.75,11.1,13.5],[43.15,-.88,.85,8,10.5]]);shell(F,[[49.5,14.6],[14.7,14.6]]);shell(F,[[5.7,14.6],[2.4,14.6],[2.4,10.2],[-.4,10.2]]);for(const[y0,y1]of[[14.75,18.4],[18.4,22.05]])row(F,a,b,y0,y1,[[.3,47.3,20,'cjg']]);eave(F,a,b,22.2,.65,.32);
    even(F,[49.5,14.6],[14.7,14.6],[[5.5,8,0,1],[14.75,18.4,'cjg',2.5],[18.4,22.05,'cjg',2.5]],BR);row(F,[49.5,14.6],[14.7,14.6],8,11.1,[[12.5,22.5,4,'cjg']]);row(F,[49.5,14.6],[14.7,14.6],11.1,14.75,[[11,33.4,9,'cjg']]);even(F,[5.7,14.6],[2.4,14.6],[[5.5,22.05,0,1]],BR);eave(F,[50,14.6],[2.4,14.6],22.2,.6,.3);const sl=(29.3-22.1)/7.7;F.roof(2.4,51,-.8,14.6,22.1,29.3,{over:.5,mat:TILE,gable:{mat:BR}});even(F,[2.4,14.6],[2.4,-.8],[[5.5,19,0,1],[19,22.1,0,1]],BR);
    const Bk=F.turn(50,-.8,180);strip(Bk,4,20,0,22.1,sl,23.6,25.4);strip(Bk,24,43,0,22.1,sl,23.6,25.4);strip(F,7,24,14.6,22.1,sl,23.6,25.4);strip(F,27,45,14.6,22.1,sl,23.6,25.4);
    F.box(-.4,2.4,.1,10.2,5.5,19,{mat:BR,win:C.cjg,bw:2.4,gh:3.8,fh:3.65,nf:9},[S.flat,.5,.5,.5]);}
  {const q=F.turn(43.15,-.9,0);F.box(41.9,44.4,-2.2,-.9,6.8,7.99,{mat:LIME},LIME);F.box(41.9,44.4,-2.55,-2.2,6.8,7.7,{mat:LIME},LIME);q.pad(-1.25,1.25,-1.3,.1,8,8);q.pad(-1.25,1.25,-2.0,-1.3,7.4,8);}
  // wing between the old entrance and the dining hall
  {const u0=5.7,u1=14.7;even(F,[u0,33.4],[u0,14.6],[[5.5,11.1,0,1],[11.1,14.75,'cjg',2.4],[14.75,18.4,'cjg',2.4],[18.4,22.2,'cjg',2.4]],BR);even(F,[u1,14.6],[u1,33.4],[[5.5,11.1,0,1],[14.75,18.4,'cjg',2.4],[18.4,22.2,'cjg',2.4]],BR);row(F,[u1,14.6],[u1,23.6],11.1,14.75,[[.5,8.8,3,'cjg']]);row(F,[u1,23.6],[u1,26.4],11.1,13.5,[[.6,2.2,-1]]);row(F,[u1,23.6],[u1,26.4],13.5,14.75);row(F,[u1,26.4],[u1,33.4],11.1,14.75,[[.2,6.8,3,'cjg']]);shell(F,[[u1,14.6],[u1,33.4]],[[u1,25,.8,11.1,13.5]]);shell(F,[[u0,14.6],[u0,16.1],[3.6,16.1],[3.6,27.9],[u0,27.9],[u0,33.5]]);F.roofV(u0,u1,13,34,22.2,26.5,{over:.5,mat:TILE});eave(F,[u0,33.4],[u0,14.6],22.3,.55,.3);eave(F,[u1,14.6],[u1,33.4],22.3,.55,.3);
    F.box(3.6,5.7,16.1,27.9,5.5,16.6,{mat:BR,win:C.cjg,bw:2.4,gh:3.8,fh:3.65,nf:9},[S.flat,.5,.5,.5]);}
  // east wing over the forecourt, with the tiled annex and its three round windows
  {const u0=51.3,u1=61.7;even(F,[u0,39.62],[u0,17.7],[[5.5,14.75,0,1],[14.75,18.4,'cjg',2.4],[18.4,22.2,'cjg',2.4]],BR);shell(F,[[u0,39.62],[u0,17.7],[49.5,17.7],[49.5,14.6]]);even(F,[u1,13.4],[u1,40.05],[[5.5,14.75,0,1],[14.75,18.4,0,1],[18.4,22.2,'cjs',2.6]],BR);F.roofV(u0,u1,13,44,22.2,28.9,{over:.5,mat:TILE,off:.2});eave(F,[u1,17.7],[u1,40],22.35,.5,.3);eave(F,[u0,40],[u0,17.7],22.35,.5,.3);
    const a=[63.5,13.4],b=[63.5,36.3];row(F,a,b,5.5,8.15);row(F,a,b,8.15,10.1,0);row(F,a,b,10.1,11.95,0);row(F,a,b,11.95,14.15,[[2.6,5.6,1,'cjo'],[10.1,13.1,1,'cjo'],[17.6,20.6,1,'cjo']]);row(F,a,b,14.15,14.5);row(F,[61.7,13.4],a,5.5,14.5);row(F,b,[61.7,36.3],5.5,14.5);
    eave(F,[63.5,13.3],[63.5,36.4],14.62,.32,.22);eave(F,[61.7,13.4],[63.8,13.4],14.62,.2,.22);m.mat(...RED);m.gy=0;const P=(u,v,y)=>F.P(u,v,y);m.quad(P(63.8,13.2,14.45),P(63.8,36.5,14.45),P(61.7,36.5,18.4),P(61.7,15.4,18.4));m.tr(P(61.7,13.2,14.45),P(63.8,13.2,14.45),P(61.7,15.4,18.4));m.mat(...BR);m.tr(P(63.8,36.5,14.45),P(61.7,36.5,14.45),P(61.7,36.5,18.4));
    // pairs of small dark windows, white frames at the foot, the blue and white board
    for(const v of[16.4,24.2,32]){for(const d of[-.62,.62]){m.mat(S.plain,.86,.85,.82);const q=(x,w,y0,y1)=>m.quad(P(63.5+x,v+d-w,y0),P(63.5+x,v+d+w,y0),P(63.5+x,v+d+w,y1),P(63.5+x,v+d-w,y1));q(.06,.5,8.3,9.45);F.box(63.5,63.56,v+d-.5,v+d+.5,8.3,9.45,{mat:EAVE});m.mat(S.plain,.17,.18,.19);q(.07,.2,8.5,9.25);m.mat(S.plain,.09,.10,.115);q(.02,.34,9.95,11.25);m.mat(...TRIM);q(.03,.42,9.85,9.95);}}
    F.box(63.7,66.4,36.3,40.5,5.5,14.6,{mat:BR,win:C.cjs,bw:2.4,gh:3.8,fh:3.65,nf:9},[S.flat,.5,.5,.5]);F.solid([[61.7,13.4],[63.5,13.4],[63.5,36.3],[66.4,36.3],[66.4,40.3]],0,18);row(F,[62.19,12.95],[62.16,13.4],8,14);}
  // the curved wing
  {const rows=[[4.5,8,0],[8,11.1,0],[11.1,14.75,'cjg'],[14.75,18.4,'cjg'],[18.4,22.05,'cjg'],[22.05,25.7,'cjg']],n=CW.length;for(let i=0;i<n-1;i++){const a=CW[i],b=CW[i+1],c=CE[i+1],d=CE[i];for(const[y0,y1,w]of rows){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),M=Math.hypot(d[0]-c[0],d[1]-c[1]),low=y0===8;
        if(i===6&&low){row(F,a,b,8,10.4,[[3.95,6.25,-1]]);row(F,a,b,10.4,11.1);}else if(i>0)row(F,a,b,y0,y1,w?[[.1,L-.1,Math.round(L/2.35),'cjg']]:low&&i===1?[[.1,9.5,4,'cjg']]:0);else if(y0>22)row(F,a,b,y0,y1,[[.1,L-.1,Math.round(L/2.35),'cjg']]);
        if(i===5&&low){row(F,c,d,8,10.3,[[.1,5.5,2,'cjg'],[5.66,7.06,-1]]);row(F,c,d,10.3,11.1);}else if(i>0||y0>14)row(F,c,d,y0,y1,w||low&&i>0?[[.1,M-.1,Math.round(M/2.35),i===0?'cjs':'cjg']]:0);}
      eave(F,a,b,25.85,.7,.34);eave(F,c,d,25.85,.7,.34);}
    row(F,[49.5,17.7],[49.5,14.6],4.5,22.05);row(F,[51.3,17.7],[49.5,17.7],5.5,20);shell(F,CW.slice(1),[[53.6,-48.88,1.1,8,10.4]]);shell(F,[[62.8,-1],...CE.slice(2,6)]);shell(F,[[48.69,-54.8],[49.2,-53],[49.2,-44.4],[52.6,-44.4]]);
    const R=CW.map((a,i)=>[(a[0]+CE[i][0])/2,(a[1]+CE[i][1])/2]),o=(p,q)=>{const L=Math.hypot(p[0]-q[0],p[1]-q[1]);return[p[0]+(p[0]-q[0])/L*.6,p[1]+(p[1]-q[1])/L*.6];};m.mat(...TILE);m.gy=0;const y0=25.4,yr=31.1;for(let i=0;i<n-1;i++){const a=o(CW[i],R[i]),b=o(CW[i+1],R[i+1]),c=o(CE[i],R[i]),d=o(CE[i+1],R[i+1]),P=(p,y)=>F.P(p[0],p[1],y);up(P(a,y0),P(b,y0),P(R[i+1],yr),P(R[i],yr));up(P(c,y0),P(d,y0),P(R[i+1],yr),P(R[i],yr));}
    const e=n-1;row(F,CW[e],CE[e],5,11);for(const[a,b]of[[11.1,14.75],[14.75,18.4],[18.4,22.05],[22.05,25.7]])row(F,CW[e],CE[e],a,b,[[1.2,12,4,'cjg']]);face([[0,25.7],[13.2,25.7],[6.6,31.1]],(s,y)=>F.P(CW[e][0]+(CE[e][0]-CW[e][0])*s/13.2,CW[e][1]+(CE[e][1]-CW[e][1])*s/13.2,y),BR);
    row(F,CE[0],CW[0],20,25.7);face([[0,25.7],[12.4,25.7],[6.2,31.1]],(s,y)=>F.P(61.9-s,17.7,y),BR);
    // dormers in both slopes, a cross gable near the end
    const sl=(31.1-25.7)/6.5;for(let i=0;i<n-1;i++){const f=(p,q,skip)=>{const L=Math.hypot(q[0]-p[0],q[1]-p[1]),K=F.turn(q[0],q[1],Math.atan2(p[1]-q[1],p[0]-q[0])*180/Math.PI);for(let s=2.4;s<L-1.6;s+=4.7)if(!skip||!skip(s))strip(K,s-.95,s+.95,0,25.7,sl,27,28.7,{w:.95});};f(CW[i],CW[i+1]);if(i!==0&&i!==5)f(CE[i+1],CE[i],i===1?s=>s>16:null);}
    const X=F.turn(58.6,-41.6,-8.5);X.box(0,9.4,-4.9,4.9,18,25.6,{mat:BR,win:C.cjg,bw:2.3,gh:3.8,fh:3.65,nf:9},false);X.roof(-2,9.4,-4.9,4.9,25.6,30.4,{over:.5,mat:TILE,gable:{mat:BR}});m.gy=0;row(X,[9.43,-1.15],[9.43,1.15],25.6,28.7,[[0,2.3,1,'cjt']]);X.box(7.5,12.4,-5,4.4,5,14.2,{mat:BR,win:C.cjg,bw:2.4,gh:3.8,fh:3.65,nf:9},false);X.roof(6,12.4,-5,4.4,14.2,19.6,{over:.3,h1:3.2,mat:TILE});m.gy=0;
    row(F,[52.6,-44.4],[49.2,-44.4],5,11.1);row(F,[49.2,-44.4],[49.2,-53],5,11.1);F.box(49.2,54.4,-53,-44.4,11.1,19.2,{mat:BR,win:C.cjg,bw:2.4,gh:3.65,fh:3.65,nf:9},[S.flat,.5,.5,.5]);m.gy=0;}
  // stair tower that sticks out beside the glass entrance
  {const u0=62.6,u1=65.6,v0=-1,v1=4.5;for(const[a,b]of[[[u1,v0],[u1,v1]]])for(const[y0,y1]of[[8,11.1],[11.1,14.75],[14.75,18.4],[18.4,22.05],[22.05,25.7]])row(F,a,b,y0,y1,[[1.35,4.15,2,'cjs']]);row(F,[u1,v0],[u1,v1],4.5,8);row(F,[u1,v0],[u1,v1],25.7,30);for(const[a,b]of[[[u1,v1],[u0,v1]],[[u0,v0],[u1,v0]]])row(F,a,b,4.5,30);row(F,[u0,v1],[u0,v0],25,30);F.roof(u0-.1,u1,v0,v1,30,31.5,{over:.45,h0:1.2,h1:1.2,mat:TILE});eave(F,[u1,v0-.2],[u1,v1+.2],30.1,.45,.3);eave(F,[u1+.2,v1],[u0,v1],30.1,.45,.3);eave(F,[u0,v0],[u1+.2,v0],30.1,.45,.3);F.solid([[62.7,v0],[u1,v0],[u1,v1],[62.7,v1]],0,30);}
  // lid of the glass entrance
  F.box(61.5,66.35,4.35,13.55,14,14.2,{mat:[S.metal,.42,.50,.56]},[S.metal,.46,.52,.57]);m.mat(S.plain,.80,.80,.78);{const P=(u,v,y)=>F.P(u,v,y);m.quad(P(61.7,13.5,14),P(66.3,13.5,14),P(66.3,4.4,14),P(61.7,4.4,14));}
  // low building in the courtyard
  even(F,[39.4,17],[50.2,17],[[8,10.4,0,1],[10.4,13.6,'cjg',2.5]],BR);even(F,[50.2,17],[50.2,37.6],[[8,10.4,0,1],[10.4,13.6,'cjg',2.6]],BR);even(F,[50.2,37.6],[39.4,37.6],[[8,13.6,0,1]],BR);even(F,[39.4,37.6],[39.4,17],[[8,10.4,0,1],[10.4,13.6,'cjg',2.6]],BR);F.turn(39.4,17,90).roof(0,20.6,-10.8,0,13.6,17.9,{over:.4,h0:4.5,h1:4.5,mat:RED});m.gy=0;F.solid([[39.4,17],[50.2,17],[50.2,37.6],[39.4,37.6],[39.4,17]],0,18);}
// ---------------------------------------------------------------- the lecture hall and what leads to it
/** centre of the quarter circle, radius, first and last direction in degrees */
export const HC=[80.8,-49.2],HR=32.6,HA=[189.9,264.9];
function lecture(F){
  const CON=[S.form,.60,.60,.58],pt=(a,r)=>[HC[0]+Math.cos(a*Math.PI/180)*r,HC[1]+Math.sin(a*Math.PI/180)*r],n=20,A=[];for(let i=0;i<=n;i++)A.push(pt(HA[0]+(HA[1]-HA[0])*i/n,HR));
  for(let i=0;i<n;i++){const a=A[i],b=A[i+1];row(F,a,b,.8,8.2,0,CON);row(F,a,b,8.2,10.2,0,CON);m.mat(S.form,.6,.6,.58);m.gy=F.gl+6;m.gh=210;m.fh=1.5*50;m.nf=2;m.bw=Math.hypot(b[0]-a[0],b[1]-a[1])/2*50;m.win=C.curtain;m.quad(F.P(...a,10.2),F.P(...b,10.2),F.P(...b,11.7),F.P(...a,11.7),0);m.win=0;row(F,a,b,11.7,12.2,0,ZINC);}
  const z=A[n];row(F,z,HC,2.2,6.8,0,CON);row(F,z,HC,6.8,11.7,0,CON);row(F,z,HC,11.7,12.2,0,ZINC);row(F,HC,A[0],11,12.2,0,CON);row(F,HC,[79,-49.51],2.2,11,0,CON);
  {const r=[...A,HC];m.mat(S.flat,.52,.52,.50);m.gy=0;m.cap(r.map(p=>{const q=F.P(p[0],p[1],0);return[q[0],q[2]];}),F.gl+12.2);}
  // the glazed link between the curved wing and the hall
  const o=[[66,-49.6],[71.1,-50],[79,-49.1],[77.4,-40.8],[79,-40.9],[79.6,-33.9],[65,-36.2]],GL={mat:[S.metal,.40,.47,.50],win:C.curtain,bw:1.6,gh:3.6,fh:3.4,nf:2};const Z=new Fr(m,F.ox,F.oz,DEG,F.gl+4);for(const[i,j]of[[3,4],[4,5],[5,6]])Z.wall(o[i],o[j],0,7,GL);{const at=s=>[79-1.6*s/8.453,-49.1+8.3*s/8.453];Z.wall(at(0),at(2.2),0,7,GL);Z.wall(at(4),at(8.453),0,7,GL);Z.wall(at(2.2),at(4),2.8,7,{...GL,nf:1});}m.gy=0;for(const[i,j]of[[2,3],[3,4],[4,5],[5,6]]){eave(F,o[i],o[j],11.25,.12,.32,ZINC);row(F,o[i],o[j],2.5,4);}m.mat(S.flat,.55,.55,.53);m.cap(o.map(p=>{const q=F.P(p[0],p[1],0);return[q[0],q[2]];}),F.gl+11.1);
  {const q=F.turn(78.41,-46.05,100.9);q.box(-1.25,1.25,-1.2,0,3.2,4.39,{mat:STONE},STONE);q.box(-1.25,1.25,-1.55,-1.2,3.2,4.17,{mat:STONE},STONE);q.pad(-1.25,1.25,-1.2,.1,4.4,4.4);q.pad(-1.25,1.25,-1.8,-1.2,3.95,4.4);}
  F.solid([...A,HC],0,12);shell(F,[HC,[79,-49.51],o[2],o[3],o[4],o[5],o[6]],[[78.41,-46.05,.9,4.4,6.8]],0,11);}
// ---------------------------------------------------------------- the powder store of 1790
export const KF=[93.6,-56.3,-9.46],KW=12.8,KL=18.9;
function kruithuis(F){const K=F.turn(...KF),B=[S.brick2,.50,.41,.37,.6],M=[S.marl,.66,.60,.48],y=5.95,yr=12.5,w=KW,l=KL,dw=1.05,c=w/2;
  row(K,[0,0],[w,0],2.6,y,0,B);row(K,[w,0],[w,l],2.6,y,0,B);row(K,[0,l],[0,0],2.6,y,0,B);for(const[a,b]of[[[w,l],[c+dw,l]],[[c-dw,l],[0,l]]])row(K,a,b,2.6,y,0,B);
  for(const[v,s]of[[0,1],[l,-1]]){const f=(p,q)=>K.P(s>0?p:w-p,v,q);if(s>0)face([[0,y],[w,y],[c,yr]],f,B);else face([[0,y],[c-dw,y],[c-dw,6.35],[c+dw,6.35],[c+dw,y],[w,y],[c,yr]],f,B);}
  K.turn(0,0,90).roof(0,l,-w,0,y,yr,{over:.35,mat:[S.pant,.55,.33,.26]});m.gy=0;for(const v of[3.4,9.4,15.4])for(const s of[0,1]){const u=s?w:-.75;K.box(u,u+.75,v-.5,v+.5,2.6,5.0,{mat:B},M);}K.box(-.06,w+.06,-.06,0,y-.25,y,{mat:M});quoin(K,0,l,-1,1,3.9,y,M);quoin(K,w,l,1,1,3.9,y,M);quoin(K,0,0,-1,-1,3.9,y,M);quoin(K,w,0,1,-1,3.9,y,M);
  // stone frame of the door
  K.box(c-dw-.3,c-dw,l-.05,l+.1,3.5,6.35,{mat:M});K.box(c+dw,c+dw+.3,l-.05,l+.1,3.5,6.35,{mat:M});K.box(c-dw-.4,c+dw+.4,l-.05,l+.16,6.35,6.7,{mat:M});row(K,[c,l+.02],[c-.01,l+.02],8.2,8.3);{const P=(u,q)=>K.P(u,l+.03,q);m.mat(S.plain,.10,.11,.12);for(let i=0;i<10;i++){const a=i/10*6.283,b=(i+1)/10*6.283;m.tr(P(c,9.2),P(c-Math.cos(a)*.42,9.2+Math.sin(a)*.42),P(c-Math.cos(b)*.42,9.2+Math.sin(b)*.42));}}
  K.solid([[c-dw,l],[0,l],[0,0],[w,0],[w,l],[c+dw,l]],2,12);lmLamps.push([...K.P(c+dw+.7,l+.3,6.4)]);}
// ---------------------------------------------------------------- the old gate to the forecourt
function gate(F){const Q=F.turn(79.1,49.1,7),y=8.8,M=STONE,D2=[S.conc,.56,.515,.44],arc=u=>y+4.35+.85*(1-(u/1.95)**2),P=(u,v,h)=>Q.P(u,v,h),n=14;
  for(const s of[-1,1]){const a=s<0?-3.35:1.95,b=a+1.4;Q.box(a,b,-.75,.75,y-.6,y+4.55,{mat:M});Q.box(a-.07,b+.07,-.85,.85,y-.6,y+1.0,{mat:M});Q.box(a+.32,b-.32,.75,.84,y+1.3,y+4.1,{mat:D2});Q.box(a-.1,b+.1,-.9,.9,y+4.1,y+4.3,{mat:D2});Q.box(s<0?a-.28:a-.05,s<0?b+.05:b+.28,-1.02,1.02,y+4.75,y+5.05,{mat:D2});Q.box(a-.12,b+.12,-.92,.92,y+4.5,y+4.75,{mat:D2});
    // the sweep up to the side vase
    const o=[[0,0],[1.45,0],[1.42,.18],[1.1,.42],[.98,.85],[.95,1.25],[.45,1.25],[.42,.85],[.3,.42],[0,.22]].map(p=>[(s<0?-3.4:1.95)+p[0],y+5.05+p[1]]);face(o.map(p=>[-p[0],p[1]]).reverse(),(q,h)=>P(-q,.42,h),M);face(o,(q,h)=>P(q,-.42,h),M);m.mat(...M);for(let i=1;i<o.length;i++){const p=o[i-1],q=o[i];m.quad(P(p[0],.42,p[1]),P(p[0],-.42,p[1]),P(q[0],-.42,q[1]),P(q[0],.42,q[1]));}
    const c=(s<0?-3.4:1.95)+.7;turned(Q,c,0,[[.34,y+6.3],[.36,y+6.42],[.16,y+6.5],[.14,y+6.62],[.27,y+6.8],[.24,y+7.05],[.13,y+7.1],[.33,y+7.18],[.30,y+7.3],[.10,y+7.36],[.08,y+7.5],[.001,y+7.56]],D2,9);turned(Q,s*1.72,.98,[[.28,y-.1],[.26,y+.35],[.17,y+.75],[.01,y+.88]],D2,8);}
  const L=(f0,f1,v0,v1,mat,lip)=>{m.mat(...mat);for(let i=0;i<n;i++){const a=-1.98+3.96*i/n,b=-1.98+3.96*(i+1)/n;m.quad(P(b,v1,f0(b)),P(a,v1,f0(a)),P(a,v1,f1(a)),P(b,v1,f1(b)));m.quad(P(a,v0,f0(a)),P(b,v0,f0(b)),P(b,v0,f1(b)),P(a,v0,f1(a)));m.quad(P(a,v1,f0(a)),P(b,v1,f0(b)),P(b,v0,f0(b)),P(a,v0,f0(a)));m.quad(P(a,v1,f1(a)),P(a,v0,f1(a)),P(b,v0,f1(b)),P(b,v1,f1(b)));}};
  L(arc,u=>arc(u)+.45,-.75,.75,M);L(u=>arc(u)+.45,u=>arc(u)+.62,-.88,.88,D2);L(u=>arc(u)+.62,u=>arc(u)+.85,-1.02,1.02,D2);Q.box(-.22,.22,.75,1.0,y+4.75,y+5.75,{mat:D2});
  {const o=[[-1.75,5.75],[1.75,5.75],[1.42,5.98],[1.2,6.3],[1.14,6.75],[1.3,7.05],[-1.3,7.05],[-1.14,6.75],[-1.2,6.3],[-1.42,5.98]].map(p=>[p[0],y+p[1]]);face(o,(q,h)=>P(-q,.36,h),M);face(o,(q,h)=>P(q,-.36,h),M);m.mat(...M);for(let i=1;i<=o.length;i++){const p=o[i-1],q=o[i%o.length];m.quad(P(p[0],.36,p[1]),P(p[0],-.36,p[1]),P(q[0],-.36,q[1]),P(q[0],.36,q[1]));}Q.box(-1.5,1.5,-.5,.5,y+7.05,y+7.27,{mat:D2});Q.box(-.75,.75,.36,.45,y+6.05,y+6.85,{mat:D2});
    turned(Q,0,0,[[.36,y+7.27],[.38,y+7.4],[.17,y+7.5],[.15,y+7.65],[.42,y+7.95],[.47,y+8.2],[.36,y+8.38],[.42,y+8.45],[.40,y+8.62],[.22,y+8.8],[.26,y+8.95],[.08,y+9.15],[.001,y+9.2]],D2,11);}
  // doors: a fixed panel under the arch, both leaves open to the inside
  {const o=[[-1.95,y+3.45],[1.95,y+3.45]];for(let i=0;i<=n;i++){const u=1.95-3.9*i/n;o.push([u,arc(u)]);}for(const s of[1,-1])face(o,(q,h)=>P(-s*q,-.2*1+s*.05,h),DOOR);const G2=[S.plain,.12,.19,.16];for(const s of[-1,1]){const p=[[.16,y+3.68],[1.75,y+3.68],[1.75,y+4.1],[1.2,y+4.55],[.16,y+4.82]].map(q=>[s*q[0],q[1]]);const r=s>0?p:p.slice().reverse();face(r.map(q=>[-q[0],q[1]]).reverse(),(q,h)=>P(-q,-.13,h),G2);face(r,(q,h)=>P(q,-.27,h),G2);}Q.box(-1.95,1.95,-.3,-.1,y+3.38,y+3.52,{mat:G2});m.mat(...DOOR);m.quad(P(-1.95,-.1,y+3.38),P(1.95,-.1,y+3.38),P(1.95,-.3,y+3.38),P(-1.95,-.3,y+3.38));
    for(const s of[-1,1]){const W=Q.turn(s*1.9,-.35,s<0?-96:276),e=.05;W.box(0,1.86,-e,e,y+.05,y+3.38,{mat:DOOR});for(const v of[e,-e-.025])for(const[a,b,h0,h1]of[[.15,.85,.2,.62],[1.0,1.7,.2,.62],[.15,1.7,.75,1.1],[.15,.85,1.25,1.95],[1.0,1.7,1.25,1.95],[.15,.85,2.3,3.2],[1.0,1.7,2.3,3.2],[.62,1.24,1.8,2.45]])W.box(a,b,v,v+.025,y+h0,y+h1,{mat:G2});W.solid([[0,0],[1.86,0]],y-1,y+3.4);}}
  Q.solid([[-3.4,-.8],[-1.95,-.8],[-1.95,.8],[-3.4,.8]],0,14);Q.solid([[3.4,.8],[1.95,.8],[1.95,-.8],[3.4,-.8]],0,14);
  // walls to both sides, each with a little lodge behind
  const W0=(p,q,d,s)=>{const L=Math.hypot(q[0]-p[0],q[1]-p[1]);const R=F.turn(p[0],p[1],Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI);R.box(0,L,-d,0,7.6,11.75,{mat:[S.brick,.44,.35,.30,.5]},[S.flat,.5,.5,.5]);R.box(-.05,L+.05,-d-.1,.12,11.75,12.02,{mat:LIME},LIME);R.box(0,L,0,.07,7.6,9.35,{mat:LIME});R.solid([[0,0],[L,0],[L,-d],[0,-d],[0,0]],0,12);
    if(s<0){R.box(1.55,1.85,0,.13,9.0,11.35,{mat:LIME});R.box(2.95,3.25,0,.13,9.0,11.35,{mat:LIME});R.box(1.55,3.25,0,.15,11.35,11.62,{mat:LIME});R.box(1.85,2.95,0,.05,8.8,11.35,{mat:DOOR});for(const[a,b]of[[9.1,9.8],[10,11.1]])R.box(2,2.8,.05,.08,a,b,{mat:[S.plain,.12,.19,.16]});R.box(3.42,3.8,.02,.16,9.35,10.15,{mat:[S.plain,.09,.13,.27]});R.box(-.25,.32,-.2,.18,7.6,11.9,{mat:LIME},LIME);
      R.box(.55,1.2,.07,.12,10.05,11.0,{mat:[S.plain,.82,.30,.16]});R.box(.62,1.13,.12,.13,10.13,10.92,{mat:[S.plain,.12,.20,.34]});}
    else{R.box(.35,.75,0,.13,7.6,11.75,{mat:LIME});R.box(1.35,1.65,0,.13,8.6,11.2,{mat:LIME});R.box(3,3.3,0,.13,8.6,11.2,{mat:LIME});R.box(1.35,3.3,0,.15,11.2,11.5,{mat:LIME});R.box(1.65,3,0,.03,8.6,11.2,{mat:[S.plain,.10,.10,.11]});}};
  W0([71.7,50.15],[75.75,49.65],2.7,-1);W0([82.45,50.45],[85.7,51.5],3.6,1);}
// ---------------------------------------------------------------- awnings, hedge and flags
function garden(F){const OR=[S.plain,.86,.42,.13];
  const dome=(u,w,V,y)=>{const n=4,k=8,r=.95,P=(i,j)=>{const a=j/n*Math.PI/2,b=i/k*Math.PI;return F.P(u-Math.cos(b)*w/2*Math.cos(a),V-Math.sin(b)*r*Math.cos(a),y+Math.sin(a)*r);};m.mat(...OR);m.gy=0;for(let j=0;j<n;j++)for(let i=0;i<k;i++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);m.quad(a,b,c,d);m.quad(b,a,d,c);}};
  for(let i=0;i<10;i++)dome(3.6+i*2.38,1.96,-.82,13.15);dome(28.01,3.7,-.86,13.15);for(let i=0;i<4;i++)dome(31+i*2.38,1.96,-.86,13.15);
  // the banners in front of the curved wing
  for(const[u,v]of[[69,-13],[70.5,-7]]){F.cyl(u,v,.05,6.5,15.6,{mat:[S.metal,.62,.63,.64]},6,false);F.box(u-.02,u+.02,v+.1,v+1.45,10,15.3,{mat:[S.plain,.90,.90,.88]});F.box(u-.025,u+.025,v+.1,v+1.45,14.6,15.3,{mat:[S.plain,.10,.46,.68]});}}
// ---------------------------------------------------------------- the garden: what is left of a bastion, with grass on top, and three wooden boats on the lawn
const MARL=[S.marl,.56,.52,.45],COPE=[S.ashlar,.66,.62,.54],TURF=[S.grass,.5,.5,.5],PLANK=[S.wood,.44,.27,.20];
/** a wall from a to b, outside on the right, `t` thick, its top climbing from ya to yb */
function rampart(F,a,b,t,y0,ya,yb,o={}){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/L*t,(b[0]-a[0])/L*t],Q=(p,k)=>[p[0]+n[0]*k,p[1]+n[1]*k],P=(p,k,y)=>F.P(...Q(p,k),y);m.mat(...(o.mat||MARL));m.gy=F.gl+y0;
  m.quad(P(a,0,y0),P(b,0,y0),P(b,0,yb),P(a,0,ya),0,L);m.quad(P(b,1,y0),P(a,1,y0),P(a,1,ya),P(b,1,yb),0,L);m.quad(P(a,1,y0),P(a,0,y0),P(a,0,ya),P(a,1,ya),0,t);m.quad(P(b,0,y0),P(b,1,y0),P(b,1,yb),P(b,0,yb),0,t);m.mat(...COPE);m.quad(P(a,0,ya),P(b,0,yb),P(b,1,yb),P(a,1,ya));
  F.solid(t>.5?[a,b,Q(b,1),Q(a,1),a]:[Q(a,.5),Q(b,.5)],y0-1,(ya+yb)/2);}
function bastion(F){const hA=u=>14.6+(u+17)*.075,hB=u=>u<3?14.4-(u+15)*.053:13.45-(u-3)*.21,dg=u=>5.2-(u+14.9)*.4655,inn=[[-12.7,-12.2],[-14.3,-5],[-15.5,0],[-17.3,5.2],[-18.6,12],[-20.6,18]];
  // outer walls: west, south, north, and the east side above the glass roof
  const W=[[-21.5,18.2],[-19.6,12.5],[-18.4,7.5],[-16.5,0],[-15.3,-5],[-14,-10],[-13.3,-13]];for(let i=1;i<W.length;i++)rampart(F,W[i-1],W[i],1,10.2,14.72,14.72);
  for(const[a,b]of[[-13.3,-7],[-7,-1],[-1,5.3]])rampart(F,[a,-13],[b,-13],1.2,10.2,hB(a)+.12,hB(b)+.2);rampart(F,[-6.3,18.2],[-21.5,18.2],.5,10.2,hA(-6.3)+.1,hA(-21.5)+.35);rampart(F,[-1.2,-1.1],[-6.3,18.2],.5,10.2,hA(-1.2)+.1,hA(-6.3)+.1);
  // the thin wall across: the upper lawn behind it, then the lower one, until it ends in the slope beside the path
  rampart(F,[-14.9,5.2],[-8,2],.35,13.8,hA(-14.9)+.1,hA(-8)+.1);rampart(F,[-8,2],[-1.2,-1.1],.35,13.4,hA(-8)+.1,hA(-1.2)+.1);for(const[a,b]of[[4,-1.2],[9,4],[14.1,9]])rampart(F,[a,dg(a)],[b,dg(b)],.35,9.8,Math.max(hB(a)+.25,11.75),hB(b)+.25);
  const pA=[[-20.7,17.9],[-19,12.2],[-17.6,6.8],[-17.3,5.2],[-14.9,5.2],[-1.3,-1],[-6.6,17.9]],pB=[[-17.3,5.2],[-15.5,0],[-14.3,-5],[-12.7,-12],[3,-12],[3,-3.13],[-1.2,-1.18],[-14.9,5.2]],pC=[[3,-3.13],[3,-12],[5.2,-12],[8.4,-12.6],[11.4,-11.6],[11.4,-7.0]];
  for(const[p,h]of[[pA,hA],[pB,hB],[pC,hB]])face(p,(u,v)=>F.P(u,v,h(u)),TURF);m.mat(...TURF);m.quad(F.P(-14.9,5.2,hB(-14.9)),F.P(-17.3,5.2,hB(-17.3)),F.P(-17.3,5.2,hA(-17.3)),F.P(-14.9,5.2,hA(-14.9)));
  // where to stand up there, in strips of a metre and a half
  const edge=u=>{for(let i=1;i<inn.length;i++)if(u>=inn[i][0]){const[a,b]=[inn[i-1],inn[i]];return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);}return 18;},strip=(u0,u1,v0,v1,h)=>{if(v1-v0>.1)F.turn(u0,v0,90).pad(0,v1-v0,-(u1-u0),0,h(u1),h(u0),S.grass);};
  for(let u=-20.5;u<-1.3;u+=1.5){const c=u+.75;strip(u,u+1.5,c<-14.9?Math.max(5.2,edge(c)):dg(c)+.2,Math.min(18,c>-6.3?-1.1-(c+1.2)*3.784:18),hA);}
  for(let u=-17;u<11.4;u+=1.42){const c=u+.71;strip(u,u+1.42,c<-12.7?Math.max(-12.1,edge(c)):c<5.3?-12.1:-12.8,c<-14.9?5.2:dg(c)-.05,hB);}
  // the ruin south of the path, a ledge, and low edges
  const T=[14.5,13.4,12.1,12.9,14.4,13,13.3,13,12.8,11.7,13.2,12.6,13.4,14,13.6,12.9,12.5];for(let i=0;i<16;i++)rampart(F,[-12.2+i,-18.3],[-11.2+i,-18.3],.9,10,Math.max(T[i],11.9),Math.max(T[i+1],11.9));F.box(-7.4,-2.6,-13.9,-13,10.2,12.3,{mat:MARL},COPE);F.solid([[-7.4,-13],[-7.4,-13.9],[-2.6,-13.9],[-2.6,-13]],9,12.3);
  for(const[a,b,y]of[[[-15.8,-16],[-14.6,-20.7],11.7],[[-14.6,-20.7],[-11.7,-20.9],11.7],[[-11.5,-21.2],[3.6,-21.2],11.3],[[3.6,-21.2],[3.6,-18.4],11.3]])rampart(F,a,b,.3,10.2,y,y);}
/** a flat wooden boat to sit on: bow and stern pointed, planks along */
function boat(F,u,v,deg,L,w){const c=F.P(u,v,0),y0=terrain(c[0],c[2])-F.gl,Q=F.turn(u,v,deg),p=[];for(let i=0;i<16;i++){const a=i/16*Math.PI*2,k=Math.abs(Math.cos(a));p.push([Math.sign(Math.cos(a))*Math.pow(k,.8)*L/2,Math.sin(a)*w/2]);}
  const h=.42,P=(q,y)=>Q.P(q[0],q[1],y);m.mat(...PLANK);m.gy=0;for(let i=0;i<16;i++){const a=p[i],b=p[(i+1)%16];m.quad(P(a,y0-.3),P(b,y0-.3),P(b,y0+h),P(a,y0+h));}face(p,(a,b)=>Q.P(a,b,y0+h),PLANK);
  for(let i=1;i<5;i++){const a=L*(i/5-.5),r=w*.46*Math.sqrt(1-(2*i/5-1)**2);Q.box(a-.04,a+.04,-r,r,y0+h,y0+h+.03,{mat:[S.wood,.26,.16,.12]});}
  Q.pad(-L*.36,L*.36,-w*.34,w*.34,y0+h,y0+h,S.wood);}
/** bays in front of the wing, stripes from the door towards the bicycles, bays on the car parks */
function paint(F){const l=(a,b,w=.1)=>{const p=F.P(a[0],a[1],0),q=F.P(b[0],b[1],0);LINES.push([p[0],p[2],q[0],q[2],w]);};for(let i=0;i<10;i++)l([70.4,.35-i*2.5],[75.5,.35-i*2.5]);for(let i=0;i<9;i++)l([69.2+i,6.9],[69.2+i,10.1],.5);
  for(let i=0;i<6;i++)l([112.6+i*2.5,-27.6],[112.7+i*2.5,-31.1]);for(let i=0;i<8;i++)l([87.2-i*.42,-39.8-i*3.4],[90.9-i*.46,-43.4-i*3.4]);}
export function buildSbe(){const near=[];for(let i=0;i<D.b_k.length;i++){const v=D.b_vo[D.b_ro[i]],[u,w]=loc(D.b_x[v]*.02+D.x0,-(D.b_y[v]*.02+D.y0)),y=D.b_yr[i];if(y===1930&&u>-46&&u<90&&w>-85&&w<54||y===1740&&Math.hypot(u-96.7,w+37.7)<1.5)near.push(i);}
  for(const i of near){D.b_lm[i]=7;passages.push(i);}const c=[OX+35*C0,OZ-35*S0];m=mm=new MB(c[0],c[1],65536);mw=new MB(c[0],c[1],16384);const F=new Fr(m,OX,OZ,DEG,DY);street(F);middle(F);courts(F);lecture(F);kruithuis(F);gate(F);garden(F);bastion(F);boat(F,10.5,-42.7,-51,5.9,3);boat(F,-7,-52,-102,11.6,4.9);boat(F,-32.2,-28.4,-130,6.2,2.9);paint(F);m.build(G.scene,{far:true});const w=mw.build(G.scene,{far:true});SHADE.push(w);
  return F;}
