// The street network as a graph: lane positions, routes (A*), random driving and walking paths.
import {D,terrain} from './data.js';
import {edgeAt,SINK} from './ground.js';
import {SHUT,THIN} from './shut.js';
export const R={};                 // adjacency etc.
const DRV=new Uint8Array(16);for(let i=0;i<9;i++)DRV[i]=1;
const WALKC=new Set([4,5,6,7,8,9,10,12,13,14,3,2]),BIKEC=new Set([3,4,5,6,7,8,11,2]);
export const LIMIT=[27,24,14,14,13.5,9,5,10,5,4,3,5,4,2,5,20];      // metres per second by class
export function initRoads(){const nE=D.e_n.length,nN=D.n_x.length;const c=new Uint32Array(nN+1);for(let e=0;e<nE;e++){c[D.e_a[e]+1]++;c[D.e_b[e]+1]++;}for(let i=0;i<nN;i++)c[i+1]+=c[i];const f=c.slice(),adj=new Int32Array(c[nN]);for(let e=0;e<nE;e++){adj[f[D.e_a[e]]++]=e+1;adj[f[D.e_b[e]]++]=-(e+1);}   // sign = direction leaving the node
  R.o=c;R.adj=adj;R.nx=i=>D.x0+D.n_x[i]*.1;R.nz=i=>-(D.y0+D.n_y[i]*.1);
  R.drive=e=>DRV[D.e_c[e]]&&!(D.e_fl[e]&1)&&!SHUT.has(e);R.walk=e=>WALKC.has(D.e_c[e])&&!SHUT.has(e);R.bike=e=>BIKEC.has(D.e_c[e])&&!SHUT.has(e);R.cart=e=>D.e_c[e]>1&&D.e_c[e]<15&&D.e_c[e]!==13&&D.e_c[e]!==12&&!SHUT.has(e)&&!THIN.has(e);
  // keep to the big connected part of the driving network, so nobody gets lost in a courtyard
  const comp=new Int32Array(nN).fill(-1),size=[];for(let s=0;s<nN;s++){if(comp[s]>=0)continue;const k=size.length;let q=[s],cnt=0;comp[s]=k;while(q.length){const n=q.pop();cnt++;for(let j=c[n];j<c[n+1];j++){const w=adj[j],e=Math.abs(w)-1;if(!R.drive(e))continue;const m=w>0?D.e_b[e]:D.e_a[e];if(comp[m]<0){comp[m]=k;q.push(m);}}}size.push(cnt);}
  let best=0;size.forEach((v,i)=>{if(v>size[best])best=i;});R.main=n=>comp[n]===best;
  // spatial index of edges by midpoint chunks
  const CS=60,W=Math.ceil((D.box[2]-D.x0)/CS)+1,cell=new Map();for(let e=0;e<nE;e++){if(D.e_c[e]===15)continue;const L=D.e_len[e],n=Math.max(1,Math.ceil(L/30)),seen=new Set();for(let k=0;k<=n;k++){edgeAt(e,L*k/n,T0);const q=Math.floor((-T0.z-D.y0)/CS)*W+Math.floor((T0.x-D.x0)/CS);if(!seen.has(q)){seen.add(q);let l=cell.get(q);if(!l)cell.set(q,l=[]);l.push(e);}}}
  R.each=(x,z,r,fn)=>{const a0=Math.floor((x-r-D.x0)/CS),a1=Math.floor((x+r-D.x0)/CS),b0=Math.floor((-z-r-D.y0)/CS),b1=Math.floor((-z+r-D.y0)/CS);for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const l=cell.get(b*W+a);if(l)for(const e of l)fn(e);}};}
const T0={},T1={};
const other=(w)=>w>0?D.e_b[w-1]:D.e_a[-w-1],from=(w)=>w>0?D.e_a[w-1]:D.e_b[-w-1];
export{other,from};
/** may you drive edge |w| in direction sign(w)? */
export const okDir=(w)=>{const e=Math.abs(w)-1,o=D.e_one[e];return !o||(o>0)===(w>0);};
/** lateral offset (to the right of travel) of the driving lane */
export function laneOff(w,rnd=0){const e=Math.abs(w)-1,W=D.e_w[e]*.1,c=D.e_c[e];if(c>8)return D.e_one[e]?0:Math.min(.55,W*.12);if(D.e_one[e]){if(W>6.2){const n=Math.max(1,Math.round(W/3.4)),k=Math.min(n-1,(rnd*n)|0);return(k+.5)*W/n-W/2;}return 0;}if(W<4.6)return Math.min(.75,W*.16);if(c===4&&W>=6.2)return Math.min(1.75,W/4);return Math.max(1.35,Math.min(W/4+.1,W/2-1.25));}
/** nearest point of the network. filter(e) -> bool. returns {e,s,d,x,z,y,dx,dz} */
export function nearest(x,z,filter,r=60,y){let best=null,bd=r;R.each(x,z,r,e=>{if(!filter(e))return;const b0=best,d0=bd;let s0=0;for(let v=D.e_vo[e],b=D.e_vo[e+1];v<b-1;v++){const ax=D.x0+D.e_x[v]*.1,az=-(D.y0+D.e_y[v]*.1),bx=D.x0+D.e_x[v+1]*.1,bz=-(D.y0+D.e_y[v+1]*.1),dx=bx-ax,dz=bz-az,q=dx*dx+dz*dz||1e-6;let t=((x-ax)*dx+(z-az)*dz)/q;t=t<0?0:t>1?1:t;const d=Math.hypot(ax+dx*t-x,az+dz*t-z),L=Math.sqrt(q);if(d<bd){bd=d;best={e,s:s0+t*L,d,x:ax+dx*t,z:az+dz*t,dx:dx/L,dz:dz/L};}s0+=L;}if(y!==undefined&&best!==b0){edgeAt(e,best.s,T0);const k=bd+Math.max(0,Math.abs(T0.y-y)-1.6)*7;if(k<d0||!b0&&k<r)bd=k;else{best=b0;bd=d0;}}});if(best){edgeAt(best.e,best.s,T0);best.y=T0.y;}return best;}
/** append lane points of edge w between arc positions a..b (in travel direction) */
function lanePts(w,off,a,b,out,step=4){const e=Math.abs(w)-1,L=D.e_len[e];const n=Math.max(1,Math.ceil((b-a)/step));for(let k=0;k<=n;k++){const u=a+(b-a)*k/n,s=w>0?u:L-u;edgeAt(e,s,T0);const g=w>0?1:-1,dx=T0.dx*g,dz=T0.dz*g;out.push({x:T0.x-dz*off,z:T0.z+dx*off,y:T0.y,w,u});}}
/** where the junction area of edge w begins and ends */
function trims(w,N=DRIVE){const e=Math.abs(w)-1,L=D.e_len[e],f=n=>{let m=0,k=0;for(let j=R.o[n];j<R.o[n+1];j++){const q=Math.abs(R.adj[j])-1;if(q===e||!N.ok(q))continue;k++;m=Math.max(m,D.e_w[q]*.05);}return k<2?.6:m+1.2;};const a=Math.min(L*.4,f(from(w))),b=Math.min(L*.4,f(other(w)));return[a,L-b];}
/** pick a road to continue on */
export function nextEdge(w,rnd,goal,N=DRIVE){const n=other(w),e0=Math.abs(w)-1;edgeAt(e0,w>0?D.e_len[e0]:0,T0);const g=w>0?1:-1,ix=T0.dx*g,iz=T0.dz*g;let best=0,bs=-1e9,back=0;for(let j=R.o[n];j<R.o[n+1];j++){const q=R.adj[j],e=Math.abs(q)-1;if(!N.ok(e)||!N.dir(q))continue;if(e===e0){back=q;continue;}edgeAt(e,q>0?0:D.e_len[e],T1);const h=q>0?1:-1,dot=ix*T1.dx*h+iz*T1.dz*h;let sc=rnd()*1.6+dot*.7-(D.e_c[e]===8?1.5:0)-(D.e_c[e]>=5?.2:0)-(D.e_len[e]<14&&deadEnd(q,N)?3:0);if(dot<-.8)sc-=1.5;if(deadEnd(q,N))sc-=2.2;if(N===DRIVE&&!R.main(other(q)))sc-=3;if(N.like)sc+=N.like(e);if(N.edge&&N.edge(other(q)))sc-=2;if(goal){const m=other(q);sc-=Math.hypot(R.nx(m)-goal[0],R.nz(m)-goal[1])*.05;}if(sc>bs){bs=sc;best=q;}}return best||back;}
const deadEnd=(q,N)=>{const n=other(q);let k=0;for(let j=R.o[n];j<R.o[n+1];j++)if(N.ok(Math.abs(R.adj[j])-1))k++;return k<2;};
export const DRIVE={ok:e=>R.drive(e),dir:w=>okDir(w),off:laneOff};
export const BIKE={ok:e=>R.bike(e)&&D.e_c[e]!==2||D.e_c[e]===9&&D.e_w[e]>35,dir:()=>true,off:(w,r)=>{const e=Math.abs(w)-1,W=D.e_w[e]*.05;return Math.max(.35,Math.min(W-.55,D.e_c[e]===11?W*.5:W-.8))*(.85+r*.2);},like:e=>D.e_c[e]===11?.9:D.e_c[e]===8?-.8:0,slow:1};
/** a drivable polyline that grows as you go: points {x,z,y,w,u,v(limit),stop} */
export class Path{
  constructor(w,u,rnd,route,net){this.N=net||DRIVE;this.rnd=rnd;this.lr=rnd();this.p=[];this.w=w;this.route=route||null;const[a,b]=trims(w,this.N);const s=Math.max(u,0);this.edge(w,Math.min(s,b-.1),b);this.i=0;this.t=0;this.end=false;}
  edge(w,a,b){const e=Math.abs(w)-1,i0=this.p.length;lanePts(w,this.N.off(w,this.lr),a,Math.max(a+.1,b),this.p);const lim=Math.min(D.e_sp[e]?D.e_sp[e]/3.6:99,LIMIT[D.e_c[e]])*(D.e_w[e]<40?.8:1);for(let k=i0;k<this.p.length;k++)this.p[k].v=lim;
    // traffic lights and give-way lines
    const L=D.e_len[e];const st=D.sE.get(e);if(st)for(const i of st){if(D.s_d[i]!==(w>0?1:-1))continue;const u=w>0?D.s_s[i]*.1:L-D.s_s[i]*.1;const q=this.near(i0,u-1.2);if(q)q.sig=i+1;}
    const y=D.yE.get(e);if(y!==undefined&&D.y_d[y]===(w>0?1:-1)){const u=w>0?D.y_s[y]*.1:L-D.y_s[y]*.1;const q=this.near(i0,u-1);if(q)q.give=other(w)+1;}this.w=w;}
  near(i0,u){let b=null,bd=5;for(let k=i0;k<this.p.length;k++){const d=Math.abs(this.p[k].u-u);if(d<bd){bd=d;b=this.p[k];}}return b;}
  grow(){let w;if(this.route){w=this.route.shift();if(!w){this.end=true;return false;}}else w=nextEdge(this.w,this.rnd,this.goal,this.N);if(!w){this.end=true;return false;}
    const P=this.p,a=P[P.length-1],a0=P[P.length-2]||a;const[u0,u1]=trims(w,this.N);const i0=P.length;const tmp=[];lanePts(w,this.N.off(w,this.lr),u0,u0+.5,tmp);const b=tmp[0],b1=tmp[1];
    // bezier through the junction
    let ax=a.x-a0.x,az=a.z-a0.z,l=Math.hypot(ax,az)||1;ax/=l;az/=l;let bx=b1.x-b.x,bz=b1.z-b.z;l=Math.hypot(bx,bz)||1;bx/=l;bz/=l;const d=Math.hypot(b.x-a.x,b.z-a.z),turn=1-(ax*bx+az*bz);const same=Math.abs(w)===Math.abs(this.w);const h=same?5:d*(.38+.10*Math.min(1,turn));const n=Math.max(2,Math.ceil(d/1.8)+(same?6:0));const cl=Math.abs(w)-1,vv=same?2.5:Math.max(3.1,Math.min(LIMIT[D.e_c[cl]],(turn>1.6?3:turn>.6?5.2:turn>.18?7.5:30)));
    for(let k=1;k<n;k++){const t=k/n,m=1-t,c0=m*m*m,c1=3*m*m*t,c2=3*m*t*t,c3=t*t*t;P.push({x:c0*a.x+c1*(a.x+ax*h)+c2*(b.x-bx*h)+c3*b.x,z:c0*a.z+c1*(a.z+az*h)+c2*(b.z-bz*h)+c3*b.z,y:a.y+(b.y-a.y)*t,w,u:-1,v:vv,j:other(-w)+1||1});}
    this.edge(w,u0,u1);return true;}
  /** make sure there are m metres ahead */
  ensure(m){let g=0;for(;;){let s=0;for(let k=this.i;k<this.p.length-1&&s<m;k++)s+=Math.hypot(this.p[k+1].x-this.p[k].x,this.p[k+1].z-this.p[k].z);if(s>=m||this.end||g++>8)return s;if(!this.grow())return s;}}
  /** move d metres along; writes position */
  step(d,o){const P=this.p;while(this.i<P.length-1){const a=P[this.i],b=P[this.i+1],l=Math.hypot(b.x-a.x,b.z-a.z);if(this.t+d<=l){this.t+=d;d=0;break;}d-=l-this.t;this.t=0;this.i++;}if(this.i>24){P.splice(0,this.i-12);this.i=12;}return this.at(0,o);}
  /** point k metres ahead (or behind, negative) */
  at(m,o){const P=this.p;let i=Math.min(this.i,P.length-1),t=this.t+m;while(t<0&&i>0){i--;t+=Math.hypot(P[i+1].x-P[i].x,P[i+1].z-P[i].z);}for(;i<P.length-1;i++){const a=P[i],b=P[i+1],l=Math.hypot(b.x-a.x,b.z-a.z)||1e-4;if(t<=l||i===P.length-2){const q=Math.max(-3,Math.min(3,t/l));o.x=a.x+(b.x-a.x)*q;o.z=a.z+(b.z-a.z)*q;o.y=a.y+(b.y-a.y)*Math.max(0,Math.min(1,q));o.dx=(b.x-a.x)/l;o.dz=(b.z-a.z)/l;o.k=i;o.p=q<.5?a:b;return o;}t-=l;}const a=P[P.length-1];o.x=a.x;o.z=a.z;o.y=a.y;o.k=P.length-1;o.p=a;return o;}
}
/** the right hand lane along a route() as points [x,z], corners rounded */
export function lane(r,rnd=.3){const e=r.edges,P=new Path(e[0],e[0]>0?r.A.s:D.e_len[r.A.e]-r.A.s,()=>rnd,e.slice(1));for(let g=0;g<1500&&P.grow();g++);const q=P.p;let b=q.length-1,bd=1e9;for(let k=q.length-1;k>0&&q[k].w===e[e.length-1];k--){const d=Math.hypot(q[k].x-r.B.x,q[k].z-r.B.z);if(d<bd){bd=d;b=k;}}const o=[];for(let k=0;k<=b;k++){const l=o[o.length-1];if(!l||Math.hypot(l[0]-q[k].x,l[1]-q[k].z)>2.2)o.push([q[k].x,q[k].z]);}if(o.length<2)o.push([r.B.x,r.B.z]);return o;}
// ---- A* over nodes
class Heap{constructor(){this.a=[];}push(k,v){const a=this.a;a.push([k,v]);let i=a.length-1;while(i){const p=(i-1)>>1;if(a[p][0]<=k)break;a[i]=a[p];i=p;}a[i]=[k,v];}pop(){const a=this.a,t=a[0],l=a.pop();if(a.length){let i=0;for(;;){let c=i*2+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1][0]<a[c][0])c++;if(a[c][0]>=l[0])break;a[i]=a[c];i=c;}a[i]=l;}return t;}}
const COST=[.55,.6,.7,.75,.8,1.15,1.6,1.1,1.9,2.2,2.6,2.2,3,8,3,99];
/** route between two points. mode 'drive' | 'walk'. returns {pts:[[x,z]..],edges:[signed ids],len} */
export function route(ax,az,bx,bz,mode='drive',ay,by){const dr=mode==='drive',wl=mode==='wheels';const ok=dr?e=>R.drive(e)&&R.main(D.e_a[e]):wl?R.cart:e=>D.e_c[e]!==15&&D.e_c[e]>1&&!SHUT.has(e);const cw=wl?e=>D.e_c[e]===10?1.7:D.e_c[e]===14?1.6:1:()=>1;const A=nearest(ax,az,ok,260,ay)||nearest(ax,az,ok,260),B=nearest(bx,bz,ok,260,by)||nearest(bx,bz,ok,260);if(!A||!B)return null;
  if(A.e===B.e&&(!dr||!D.e_one[A.e]||(D.e_one[A.e]>0)===(B.s>A.s)))return{pts:sub(A.e,A.s,B.s),edges:[B.s>=A.s?A.e+1:-(A.e+1)],len:Math.abs(A.s-B.s),A,B};
  const g=new Map(),pr=new Map(),H=new Heap(),h=n=>Math.hypot(R.nx(n)-B.x,R.nz(n)-B.z)*.55;const LA=D.e_len[A.e],LB=D.e_len[B.e],cA=dr?COST[D.e_c[A.e]]:1;const st=(n,c,w)=>{if(!(g.get(n)<=c)){g.set(n,c);pr.set(n,w);H.push(c+h(n),n);}};
  if(!dr||okDir(A.e+1))st(D.e_b[A.e],(LA-A.s)*cA,A.e+1);if(!dr||okDir(-(A.e+1)))st(D.e_a[A.e],A.s*cA,-(A.e+1));
  let bestN=-1,bc=1e18,it=0;const cb=dr?COST[D.e_c[B.e]]:1;const endAt=n=>{let c=1e18;if(n===D.e_a[B.e]&&(!dr||okDir(B.e+1)))c=B.s*cb;if(n===D.e_b[B.e]&&(!dr||okDir(-(B.e+1))))c=Math.min(c,(LB-B.s)*cb);return c;};const shut=new Set();
  while(H.a.length&&it++<30000){const[f,n]=H.pop();if(f>=bc)break;if(shut.has(n))continue;shut.add(n);const c=g.get(n),q=c+endAt(n);if(q<bc){bc=q;bestN=n;}for(let j=R.o[n];j<R.o[n+1];j++){const w=R.adj[j],e=Math.abs(w)-1;if(!ok(e)||dr&&!okDir(w))continue;st(other(w),c+D.e_len[e]*(dr?COST[D.e_c[e]]:cw(e))+(dr?6:0),w);}}
  if(bestN<0)return dr||wl?route(ax,az,bx,bz,'walk',ay,by):null;const ed=[];let n=bestN,k=0;while(k++<4000){const w=pr.get(n);ed.push(w);if(Math.abs(w)-1===A.e&&(g.get(from(w))===undefined||g.get(from(w))>=g.get(n)||true)&&(n===D.e_b[A.e]&&w>0||n===D.e_a[A.e]&&w<0))break;n=from(w);}ed.reverse();
  const pts=[];let len=0;ed.forEach((w,i)=>{const e=Math.abs(w)-1,L=D.e_len[e];pts.push(...(i===0?sub(e,A.s,w>0?L:0):sub(e,w>0?0:L,w>0?L:0)));});const lw=bestN===D.e_a[B.e]&&(endAt(bestN)===B.s*cb)?B.e+1:-(B.e+1);ed.push(lw);pts.push(...(lw>0?sub(B.e,0,B.s):sub(B.e,LB,B.s)));for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return{pts,edges:ed,len,A,B};}
function sub(e,a,b){const o=[],L=Math.abs(b-a),n=Math.max(1,Math.ceil(L/12));for(let k=0;k<=n;k++){edgeAt(e,a+(b-a)*k/n,T0);o.push([T0.x,T0.z]);}return o;}
