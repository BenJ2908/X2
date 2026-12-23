// The city plan: drawn from the same data as the streets. Round map on screen and the big one in the menu.
import {D,zoneAt} from './data.js';
import {W,cl} from './bus.js';
// ---- a floor of a house you are in: rooms, doors as gaps, stairs
const PL=new Map();
const floors=H=>{let p=PL.get(H);if(p)return p;const at=(u,v)=>{const w=H.P(u,v,0);return[w[0]-H.ox,w[2]-H.oz];};p={rooms:[],gaps:[],wins:[],steps:[]};
  for(const r of H.rooms){const P=new Path2D();r.poly.forEach((q,i)=>{const w=at(...q);i?P.lineTo(w[0],w[1]):P.moveTo(w[0],w[1]);});P.closePath();const c=at(r.cu,r.cv);p.rooms.push({r,P,c});}
  for(const q of H.ops)(q.kind==='win'||q.kind==='glass'?p.wins:p.gaps).push({y:q.y0,l:[at(...q.a),at(...q.b)]});
  for(const s of H.steps||[]){const l=[],c=Math.cos(s.a),t=Math.sin(s.a);for(let i=0;i<=s.run/.42;i++){const k=i*.42;l.push([at(s.u+c*k-t*s.w/2,s.v+t*k+c*s.w/2),at(s.u+c*k+t*s.w/2,s.v+t*k-c*s.w/2)]);}p.steps.push({...s,l});}PL.set(H,p);return p;};
/** the height of the floor somebody is on, for the plan */
export const level=(r,y)=>r.tall&&y>r.y+r.tall*.5?r.y+r.tall:r.y;
function plan(g,H,room,lev,lw){const p=floors(H),on=r=>Math.abs(r.y-lev)<1.1||r.tall&&Math.abs(r.y+r.tall-lev)<1.1;g.lineCap='butt';g.lineJoin='round';const rs=p.rooms.filter(q=>on(q.r));
  g.strokeStyle='#5E4B25';g.lineWidth=.46+lw;for(const q of rs)g.stroke(q.P);for(const q of rs){g.fillStyle=q.r===room?'#F9DF9F':'#FFFBEE';g.fill(q.P);}
  const seg=(l,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(const[a,b]of l){g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);}g.stroke();};seg(p.wins.filter(q=>q.y>lev-.4&&q.y<lev+2.1).map(q=>q.l),'#6FA9B4',.30+lw);seg(p.gaps.filter(q=>Math.abs(q.y-lev)<1.1).map(q=>q.l),'#FFF1CC',.9+lw);
  for(const s of p.steps)if(lev>s.y0-1.1&&lev<s.y1+1.1)seg(s.l,'#A8905A',.12+lw*.4);return rs;}
const C={land:'#E6D9B7',green:'#C3CB9C',wood:'#A9BB8B',field:'#D8D3A2',hard:'#EDE4CC',water:'#7DB1B4',edge:'#5C9499',house:'#CBB389',houseL:'#B59A6A',mark:'#B5483A',road:'#FFFDF6',main:'#F2C36B',case:'#BFA97C',path:'#F7F0DD',cyc:'#D9A58E',rail:'#8D8168'};
const MATC={6:C.green,7:C.green,9:C.field,10:C.wood,11:C.green,13:C.hard,16:C.green,5:C.hard,4:C.hard,3:C.hard};
const cache=new Map();
/** one square of the plan. ts metres, z pixels per metre */
function draw(i,j,ts,z,lo){const c=document.createElement('canvas'),S=Math.round(ts*z);c.width=c.height=S;const g=c.getContext('2d'),ox=D.x0+i*ts,oy=D.y0+j*ts;g.fillStyle=C.land;g.fillRect(0,0,S,S);g.setTransform(z,0,0,-z,-ox*z,(oy+ts)*z);   // map frame: x east, y north
  const[gt,gx,gy]=D.gtile;const a0=Math.max(0,Math.floor((ox-D.x0)/gt)),a1=Math.min(gx-1,Math.floor((ox+ts-D.x0-.01)/gt)),b0=Math.max(0,Math.floor((oy-D.y0)/gt)),b1=Math.min(gy-1,Math.floor((oy+ts-D.y0-.01)/gt));
  const by={};for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const t=b*gx+a,X=D.x0+a*gt,Y=D.y0+b*gt;for(let p=D.g_po[t];p<D.g_po[t+1];p++){const col=MATC[D.g_m[p]];if(!col)continue;const P=by[col]||(by[col]=new Path2D());for(let r=D.g_ro[p];r<D.g_ro[p+1];r++){for(let v=D.g_vo[r];v<D.g_vo[r+1];v++){const x=X+D.g_x[v]*.04,y=Y+D.g_y[v]*.04;v===D.g_vo[r]?P.moveTo(x,y):P.lineTo(x,y);}P.closePath();}}}
  for(const k in by){g.fillStyle=k;g.fill(by[k],'evenodd');}
  const W_=new Path2D();for(let p=0;p<D.w_k.length;p++)for(let r=D.w_ro[p];r<D.w_ro[p+1];r++){for(let v=D.w_vo[r];v<D.w_vo[r+1];v++){const x=D.x0+D.w_x[v]*.05,y=D.y0+D.w_y[v]*.05;v===D.w_vo[r]?W_.moveTo(x,y):W_.lineTo(x,y);}W_.closePath();}g.fillStyle=C.water;g.fill(W_,'evenodd');g.strokeStyle=C.edge;g.lineWidth=1/z;g.stroke(W_);
  // streets
  const pad=30,hit=(e)=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let v=D.e_vo[e];v<D.e_vo[e+1];v++){const x=D.e_x[v]*.1+D.x0,y=D.e_y[v]*.1+D.y0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}return x1>ox-pad&&x0<ox+ts+pad&&y1>oy-pad&&y0<oy+ts+pad;};
  const L={p:[],s:[],m:[],r:[],c:[],br:[]};for(let e=0;e<D.e_n.length;e++){const k=D.e_c[e];if(lo&&(k>9||k===8))continue;if(!hit(e))continue;(k===15?L.r:k===11?L.c:k>8?L.p:D.e_lev[e]>0?L.br:k<4?L.m:L.s).push(e);}
  const line=(l,col,w,x=0)=>{g.strokeStyle=col;for(const e of l){g.lineWidth=Math.max((D.e_w[e]*.1)*w+x,(lo?1.1:.9)/z);g.beginPath();for(let v=D.e_vo[e];v<D.e_vo[e+1];v++){const X=D.x0+D.e_x[v]*.1,Y=D.y0+D.e_y[v]*.1;v===D.e_vo[e]?g.moveTo(X,Y):g.lineTo(X,Y);}g.stroke();}};
  g.lineCap='round';g.lineJoin='round';line(L.p,C.path,1);line(L.c,C.cyc,.8);line(L.s,C.case,1,1.6);line(L.m,C.case,1,2);line(L.s,C.road,1);line(L.m,C.main,1);line(L.r,C.rail,.45);
  // houses
  const[bt,bx,byy]=D.btile;const H=new Path2D(),M=new Path2D();for(let b=Math.max(0,Math.floor((oy-40-D.y0)/bt));b<=Math.min(byy-1,Math.floor((oy+ts+40-D.y0)/bt));b++)for(let a=Math.max(0,Math.floor((ox-40-D.x0)/bt));a<=Math.min(bx-1,Math.floor((ox+ts+40-D.x0)/bt));a++){const t=b*bx+a;for(let q=D.b_tile[t];q<D.b_tile[t+1];q++){if(D.b_base[q]>30)continue;const P=D.b_lm[q]||D.b_os[q]===7&&D.b_he[q]>160?M:H;for(let r=D.b_ro[q];r<D.b_ro[q+1];r++){const s=D.b_vo[r],e=D.b_vo[r+1];let first=true;for(let v=s;v<e;v++){const x=D.x0+D.b_x[v]*.02,y=D.y0+D.b_y[v]*.02;first?P.moveTo(x,y):P.lineTo(x,y);first=false;}P.closePath();}}}
  g.fillStyle=C.house;g.fill(H,'evenodd');if(!lo){g.strokeStyle=C.houseL;g.lineWidth=.55/z;g.stroke(H);}g.fillStyle=C.mark;g.fill(M,'evenodd');
  line(L.br,C.case,1,2);line(L.br,C.main,1);return c;}
const get=(i,j,ts,z,lo,make)=>{const k=(lo?'L':'H')+i+'_'+j;let c=cache.get(k);if(!c&&make){c=draw(i,j,ts,z,lo);cache.set(k,c);if(cache.size>90)for(const q of cache.keys()){if(q[0]==='H'&&q!==k){cache.delete(q);break;}}}return c;};
const TS=200,TZ=1.5,LS=1000,LZ=.42;
/** symbols: k = kind, r = size */
export function blip(g,x,y,k,r,col){g.save();g.translate(x,y);g.lineWidth=Math.max(1.5,r*.22);g.strokeStyle='#0E2422';
  if(k==='star'||k==='job'||k==='goal'){g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.48:r*1.12;g.lineTo(Math.cos(a)*q,Math.sin(a)*q);}g.closePath();g.stroke();g.fillStyle=col||(k==='job'?'#2C7A78':'#C8281E');g.fill();}
  else if(k==='dot'||k==='enemy'||k==='friend'){g.beginPath();g.arc(0,0,r*.7,0,7);g.stroke();g.fillStyle=col||'#C8281E';g.fill();}
  else if(k==='block'){g.beginPath();g.rect(-r*.7,-r*.45,r*1.4,r*.9);g.stroke();g.fillStyle=col||'#D9A441';g.fill();}
  else{g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=col||'#0E3A3B';g.stroke();g.fill();g.strokeStyle='#F6EBCF';g.fillStyle='#F6EBCF';g.lineWidth=r*.2;g.lineCap='round';g.lineJoin='round';const q=r*.55;g.beginPath();
    if(k==='pie'){g.arc(0,0,q,0,7);g.moveTo(-q,0);g.lineTo(q,0);g.moveTo(0,-q);g.lineTo(0,q);g.stroke();}
    else if(k==='wrench'){g.arc(q*.35,-q*.35,q*.5,-.2,4.6);g.moveTo(0,0);g.lineTo(-q*.8,q*.8);g.stroke();}
    else if(k==='shirt'){g.moveTo(-q,-q*.6);g.lineTo(-q*.35,-q*.9);g.lineTo(q*.35,-q*.9);g.lineTo(q,-q*.6);g.lineTo(q*.6,0);g.lineTo(q*.6,q);g.lineTo(-q*.6,q);g.lineTo(-q*.6,0);g.closePath();g.fill();}
    else if(k==='horn'){g.moveTo(-q,0);g.lineTo(q*.8,-q*.9);g.lineTo(q*.8,q*.9);g.closePath();g.fill();}
    else if(k==='cup'){g.moveTo(-q*.8,-q*.6);g.lineTo(q*.5,-q*.6);g.lineTo(q*.3,q*.7);g.lineTo(-q*.6,q*.7);g.closePath();g.fill();g.beginPath();g.arc(q*.6,-q*.1,q*.35,0,7);g.stroke();}
    else if(k==='wheel'){g.arc(0,0,q,0,7);for(let i=0;i<4;i++){const a=i*Math.PI/4;g.moveTo(Math.cos(a)*q,Math.sin(a)*q);g.lineTo(-Math.cos(a)*q,-Math.sin(a)*q);}g.stroke();}
    else if(k==='flag'){g.moveTo(-q*.6,q);g.lineTo(-q*.6,-q);g.lineTo(q*.8,-q*.5);g.lineTo(-q*.6,0);g.stroke();}
    else if(k==='bed'){g.moveTo(-q,q*.6);g.lineTo(-q,-q*.5);g.moveTo(-q,q*.2);g.lineTo(q,q*.2);g.lineTo(q,q*.6);g.stroke();}
    else if(k==='cross'){g.moveTo(-q,0);g.lineTo(q,0);g.moveTo(0,-q);g.lineTo(0,q);g.stroke();}
    else if(k==='anchor'){g.moveTo(0,-q);g.lineTo(0,q);g.moveTo(-q*.5,-q*.4);g.lineTo(q*.5,-q*.4);g.moveTo(-q,q*.2);g.quadraticCurveTo(-q*.6,q,0,q);g.quadraticCurveTo(q*.6,q,q,q*.2);g.stroke();}
    else if(k==='info'){g.moveTo(0,-q*.1);g.lineTo(0,q*.8);g.stroke();g.beginPath();g.arc(0,-q*.72,q*.16,0,7);g.fill();}
    else if(k==='lift'){for(const s of[-1,1]){g.moveTo(s*q*.45,q*.75);g.lineTo(s*q*.45,-q*.75);g.moveTo(s*q*.45-q*.35,-s*q*.35);g.lineTo(s*q*.45,-s*q*.8);g.lineTo(s*q*.45+q*.35,-s*q*.35);}g.stroke();}
    else if(k==='note'){g.arc(-q*.45,q*.55,q*.30,0,7);g.fill();g.beginPath();g.moveTo(-q*.18,q*.5);g.lineTo(-q*.18,-q*.8);g.lineTo(q*.7,-q*.45);g.stroke();}
    else if(k==='cap'){g.moveTo(0,-q*.9);g.lineTo(q*1.15,-q*.3);g.lineTo(0,q*.3);g.lineTo(-q*1.15,-q*.3);g.closePath();g.fill();g.beginPath();g.moveTo(-q*.62,q*.12);g.lineTo(-q*.62,q*.66);g.quadraticCurveTo(0,q*1.05,q*.62,q*.66);g.lineTo(q*.62,q*.12);g.stroke();}
    else if(k==='view'){g.moveTo(-q,0);g.quadraticCurveTo(0,-q*1.1,q,0);g.quadraticCurveTo(0,q*1.1,-q,0);g.stroke();g.beginPath();g.arc(0,0,q*.3,0,7);g.fill();}
  }g.restore();}
let made=0;
/** round map, up = where the camera looks. o:{yaw,zoom,route,blips,wanted} */
export function miniMap(g,S,o){const R=S/2,z=o.zoom*S/200;g.save();g.clearRect(0,0,S,S);g.beginPath();g.arc(R,R,R-1,0,7);g.clip();g.fillStyle=C.land;g.fillRect(0,0,S,S);const cy=R*1.22,rot=o.yaw-Math.PI/2;g.translate(R,cy);g.rotate(rot);g.scale(z,z);const x=o.x,z0=o.z,r=S/z*.95;made=0;
  const i0=Math.floor((x-r-D.x0)/TS),i1=Math.floor((x+r-D.x0)/TS),j0=Math.floor((-z0-r-D.y0)/TS),j1=Math.floor((-z0+r-D.y0)/TS);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=get(i,j,TS,TZ,false,made<1);if(!c)continue;if(!c.u){c.u=1;made++;}g.drawImage(c,D.x0+i*TS-x-.15,-(D.y0+(j+1)*TS)-z0-.15,TS+.3,TS+.3);}
  if(o.room){g.fillStyle='rgba(14,36,34,.50)';g.fillRect(-r*1.6,-r*1.6,r*3.2,r*3.2);const H=o.room.house;g.save();g.translate(H.ox-x,H.oz-z0);plan(g,H,o.room,level(o.room,o.y),.5/z);g.restore();}
  if(o.route&&o.route.length>1){g.lineCap=g.lineJoin='round';for(const[w,c]of[[7.5,'rgba(14,36,34,.55)'],[5,o.rc||'#C8281E']]){g.lineWidth=w/z*S/200;g.strokeStyle=c;g.beginPath();o.route.forEach((p,i)=>i?g.lineTo(p[0]-x,p[1]-z0):g.moveTo(p[0]-x,p[1]-z0));g.stroke();}}
  g.restore();g.save();const c=Math.cos(rot),s=Math.sin(rot),q=S/200;for(const b of o.blips){let dx=(b.x-x)*z,dy=(b.z-z0)*z;let X=R+dx*c-dy*s,Y=cy+dx*s+dy*c;const ex=X-R,ey=Y-R,d=Math.hypot(ex,ey),m=R-11*q;if(d>m){if(!b.edge)continue;X=R+ex/d*m;Y=R+ey/d*m;}blip(g,X,Y,b.k,(b.s||8)*q,b.c);}
  if(o.fov){const a=o.a-o.yaw;g.translate(R,cy);g.rotate(-a);g.beginPath();g.moveTo(0,-9*q);g.lineTo(6.5*q,7*q);g.lineTo(0,3.6*q);g.lineTo(-6.5*q,7*q);g.closePath();g.fillStyle='#0E3A3B';g.strokeStyle='#FFFDF6';g.lineWidth=2.4*q;g.stroke();g.fill();}g.restore();}
/** night tint etc. is done in css. The big map: v = {x,z,s} centre and pixels per metre */
export function bigMap(g,w,h,v,o){g.setTransform(1,0,0,1,0,0);g.fillStyle='#8FA9A2';g.fillRect(0,0,w,h);const X=x=>w/2+(x-v.x)*v.s,Y=z=>h/2+(z-v.z)*v.s;g.imageSmoothingEnabled=true;let more=false;
  const x0=v.x-w/2/v.s,x1=v.x+w/2/v.s,z0=v.z-h/2/v.s,z1=v.z+h/2/v.s;const lay=(ts,z,lo,max)=>{let n=0;for(let j=Math.max(0,Math.floor((-z1-D.y0)/ts));j<=Math.floor((-z0-D.y0)/ts)&&D.y0+j*ts<D.box[3];j++)for(let i=Math.max(0,Math.floor((x0-D.x0)/ts));i<=Math.floor((x1-D.x0)/ts)&&D.x0+i*ts<D.box[2];i++){let c=get(i,j,ts,z,lo,false);if(!c){if(n>=max){more=true;continue;}c=get(i,j,ts,z,lo,true);n++;}const a=Math.floor(X(D.x0+i*ts)),b=Math.floor(Y(-(D.y0+(j+1)*ts)));g.drawImage(c,a,b,Math.ceil(ts*v.s)+1,Math.ceil(ts*v.s)+1);}};
  lay(LS,LZ,true,o.fast?1:2);if(v.s>.75*o.dpr*.8)lay(TS,TZ,false,2);
  if(o.room){const H=o.room.house,lev=level(o.room,o.y);g.save();g.translate(X(H.ox),Y(H.oz));g.scale(v.s,v.s);const rs=plan(g,H,o.room,lev,.6/v.s);g.restore();if(v.s>2.2*o.dpr){g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.font=`600 ${13*o.dpr}px "Barlow Condensed",sans-serif`;const seen=new Set(),box=[],size=q=>{let s=0;const p=q.r.poly;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1];}return Math.abs(s)+(q.r===o.room?1e4:/E\d\./.test(q.r.name)?120:0);};for(const q of rs.slice().sort((a,b)=>size(b)-size(a))){const n=(q.r.name.match(/E\d\.\d+/)||[q.r.short||q.r.name])[0];if(seen.has(n))continue;const a=X(H.ox+q.c[0]),b=Y(H.oz+q.c[1]),k=g.measureText(n).width/2+3*o.dpr,j=8*o.dpr;if(box.some(e=>Math.abs(e[0]-a)<e[2]+k&&Math.abs(e[1]-b)<e[3]+j))continue;box.push([a,b,k,j]);seen.add(n);g.strokeStyle='rgba(255,251,238,.92)';g.lineWidth=3.5*o.dpr;g.strokeText(n,a,b);g.fillStyle='#3A2E14';g.fillText(n,a,b);}}}
  const B=D.play;g.strokeStyle='rgba(14,36,34,.55)';g.setLineDash([8*o.dpr,6*o.dpr]);g.lineWidth=2*o.dpr;g.strokeRect(X(B[0]),Y(-B[3]),(B[2]-B[0])*v.s,(B[3]-B[1])*v.s);g.setLineDash([]);
  if(o.route&&o.route.length>1){g.lineCap=g.lineJoin='round';for(const[lw,c]of[[7,'rgba(14,36,34,.5)'],[4.4,'#C8281E']]){g.lineWidth=lw*o.dpr;g.strokeStyle=c;g.beginPath();o.route.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.stroke();}}
  if(!o.room||v.s<2.2*o.dpr)names(g,X,Y,v,w,h,o.dpr);for(const b of o.blips)blip(g,X(b.x),Y(b.z),b.k,(b.s||8)*o.dpr*1.15,b.c);
  g.save();g.translate(X(o.x),Y(o.z));g.rotate(Math.PI/2-o.a);g.beginPath();const q=o.dpr*1.25;g.moveTo(0,-10*q);g.lineTo(7*q,8*q);g.lineTo(0,4*q);g.lineTo(-7*q,8*q);g.closePath();g.fillStyle='#0E3A3B';g.strokeStyle='#FFFDF6';g.lineWidth=2.6*q;g.stroke();g.fill();g.restore();return more;}
let zn=null,sn=null;
function prep(){zn=[];const m=new Map(),[s,w,h]=D.zdim;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=D.zone[j*w+i];if(!k)continue;let o=m.get(k);if(!o)m.set(k,o=[0,0,0]);o[0]+=D.x0+(i+.5)*s;o[1]-=D.y0+(j+.5)*s;o[2]++;}for(const[k,o]of m)zn.push([D.znames[k-1],o[0]/o[2],o[1]/o[2],o[2]]);
  const st=new Map();for(let e=0;e<D.e_n.length;e++){const n=D.e_nm[e];if(!n||D.e_c[e]>9)continue;let L=0;for(let v=D.e_vo[e];v<D.e_vo[e+1]-1;v++)L+=Math.hypot(D.e_x[v+1]-D.e_x[v],D.e_y[v+1]-D.e_y[v])*.1;let l=st.get(n);if(!l)st.set(n,l=[]);l.push([L,e]);}sn=[];for(const[n,l]of st){l.sort((a,b)=>b[0]-a[0]);let tot=0;for(const q of l)tot+=q[0];const used=[];for(const[L,e]of l.slice(0,8)){if(L<22)break;const a=D.e_vo[e],b=D.e_vo[e+1]-1,m=(a+b)>>1,p=Math.max(a,m-1),q=Math.min(b,m+1),x=D.x0+(D.e_x[p]+D.e_x[q])*.05,z=-(D.y0+(D.e_y[p]+D.e_y[q])*.05);if(used.some(u=>Math.hypot(u[0]-x,u[1]-z)<260))continue;used.push([x,z]);let an=Math.atan2(-(D.e_y[q]-D.e_y[p]),D.e_x[q]-D.e_x[p]);if(an>Math.PI/2)an-=Math.PI;if(an<-Math.PI/2)an+=Math.PI;sn.push([D.names[n-1],x,z,an,D.e_c[e],tot]);}}sn.sort((a,b)=>a[4]-b[4]||b[5]-a[5]);}
function names(g,X,Y,v,w,h,dpr){if(!zn)prep();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';const box=[];const free=(x,y,a,b)=>{for(const q of box)if(Math.abs(q[0]-x)<q[2]+a&&Math.abs(q[1]-y)<q[3]+b)return false;box.push([x,y,a,b]);return true;};
  if(v.s<1.5*dpr){g.font=`700 ${13*dpr}px "Barlow Condensed",sans-serif`;for(const[n,x,z,k]of zn){const a=X(x),b=Y(z);if(a<-60||b<-20||a>w+60||b>h+20||k*50*50*v.s*v.s<2600*dpr*dpr)continue;const t=n.toUpperCase(),q=g.measureText(t).width/2+4;if(!free(a,b,q,10*dpr))continue;g.strokeStyle='rgba(246,235,207,.85)';g.lineWidth=3.5*dpr;g.strokeText(t,a,b);g.fillStyle='#5E4B25';g.fillText(t,a,b);}}
  if(v.s>.62*dpr){g.font=`600 ${11.5*dpr}px "Barlow Condensed",sans-serif`;let c=0;for(const[n,x,z,an,k]of sn){if(k>4&&v.s<1.0*dpr)continue;const a=X(x),b=Y(z);if(a<0||b<0||a>w||b>h||c>90)continue;const q=g.measureText(n).width/2+6;if(!free(a,b,Math.max(10*dpr,Math.abs(Math.cos(an))*q),Math.max(9*dpr,Math.abs(Math.sin(an))*q)))continue;c++;g.save();g.translate(a,b);g.rotate(an);g.strokeStyle='rgba(255,253,246,.9)';g.lineWidth=3*dpr;g.strokeText(n,0,0);g.fillStyle='#2B3A34';g.fillText(n,0,0);g.restore();}}}
/** prepare the overview while nothing else is going on */
export function warmMap(){for(let j=0;j*LS<D.box[3]-D.y0;j++)for(let i=0;i*LS<D.box[2]-D.x0;i++)if(!cache.has('L'+i+'_'+j)){get(i,j,LS,LZ,true,true);return true;}return false;}
