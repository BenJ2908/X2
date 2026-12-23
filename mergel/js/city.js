// Generic buildings: footprints + measured heights -> walls, roofs, styles.
import {D,terrain} from './data.js';
import {T,G,cast} from './gfx.js';
import {MB,triangulate} from './mesh.js';
import {S,C} from './tex.js';
const rnd=(s)=>{let x=(s*2654435761)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return(x>>>0)/4294967296;};
const pick=(a,r)=>a[Math.min(a.length-1,(r*a.length)|0)];
const BRO=[[.47,.30,.25],[.51,.335,.275],[.43,.275,.235],[.54,.37,.30],[.49,.335,.295],[.45,.31,.27]],STU=[[.90,.87,.79],[.86,.81,.70],[.80,.80,.77],[.72,.75,.73],[.89,.79,.66],[.70,.62,.55],[.93,.91,.87],[.78,.71,.60],[.83,.74,.68],[.66,.69,.72]],MAR=[[.82,.71,.51],[.78,.68,.50]],
 BR2=[[.52,.34,.275],[.55,.375,.295],[.48,.315,.26],[.57,.41,.325]],BR3=[[.54,.39,.31],[.60,.48,.375],[.49,.345,.29],[.62,.53,.42],[.51,.375,.32]],BR4=[[.60,.43,.33],[.70,.60,.46],[.48,.33,.29],[.66,.50,.38],[.42,.31,.28]],BR5=[[.36,.29,.27],[.62,.54,.47],[.74,.68,.58],[.44,.31,.27],[.80,.78,.73]];
const RED=[[.50,.305,.245],[.46,.29,.24],[.53,.335,.265],[.42,.285,.25],[.47,.32,.27]],DRK=[[.315,.31,.325],[.275,.28,.305],[.35,.335,.335],[.30,.29,.29]];
const st={};
/** decide how building i looks */
export function style(i){
  const yr=D.b_yr[i],os=D.b_os[i],u=D.b_u[i]&15,dw=D.b_u[i]>>4,cat=D.b_cat[i],sd=D.b_seed[i],he=D.b_he[i]*.05,r=rnd(sd),r2=rnd(sd+7777),r3=rnd(sd+31337),s=st;
  s.top=null;s.one=0;s.base=S.brick;s.tint=BR2[0];s.win=C.pair;s.back=C.small;s.gf=0;s.door=0;s.bw=2.5;s.gH=2.9;s.fh=2.8;s.roof=S.pant;s.rt=pick(RED,r3);s.cor=0;s.shop=0;s.old=yr<1900?1:0;
  if(os===7){ // churches
    const t=yr<1600?r<.55:r<.2;s.base=t?S.marl:yr>1930&&r<.5?S.brick:yr<1700?S.ashlar:S.brick2;s.tint=s.base===S.marl?MAR[0]:s.base===S.ashlar?[.66,.63,.57]:pick(BR2,r);s.win=s.gf=yr<1100||yr>1920&&r2<.5?C.roman:C.gothic;s.back=s.win;s.bw=4.6;s.gH=Math.min(he*.94,14);s.fh=9;s.roof=S.slate;s.rt=pick(DRK,r3);s.one=1;return s;}
  s.one=0;
  if(os===6||he<3.0&&u===0){s.base=yr>1960&&r<.4?S.wood:S.brick;s.tint=s.base===S.wood?[.42,.32,.25]:pick(BR3,r);s.win=0;s.back=0;s.gf=os===6?C.garage:0;s.door=0;s.bw=2.9;s.gH=Math.min(he,2.6);s.roof=S.flat;s.rt=[.34,.34,.345];return s;}
  if(os===5||u===5){if(yr<1945){s.base=S.brick2;s.tint=pick(BR2,r);s.win=C.steel;s.back=C.steel;s.gf=r2<.4?C.roller:C.steel;s.bw=3.9;s.gH=4.4;s.fh=4.0;s.old=1;}else{s.base=r<.6?S.metal:S.conc;s.tint=pick([[.62,.65,.68],[.50,.56,.62],[.72,.72,.70],[.40,.45,.50],[.66,.62,.54]],r2);s.win=he>8?C.band:0;s.back=0;s.gf=C.roller;s.bw=4.8;s.gH=4.6;s.fh=3.8;}s.roof=S.flat;s.rt=[.40,.40,.41];return s;}
  if(yr<1800){
    if(r<.46){s.base=S.brick2;s.tint=pick(BRO,r2);s.win=r3<.5?C.sash:C.cross;}else if(r<.84){s.base=S.stucco;s.tint=pick(STU,r2);s.win=r3<.45?C.sash:r3<.75?C.shut:C.cross;}else if(r<.94){s.base=S.marl;s.tint=pick(MAR,r2);s.win=C.cross;}else{s.base=S.ashlar;s.tint=[.60,.60,.59];s.win=C.sash;}
    s.back=s.win===C.shut?C.sash:s.win;s.bw=2.05+r2*.3;s.gH=3.5;s.fh=3.1;s.rt=r3<.62?pick(RED,r2):pick(DRK,r2);if(r3>.8){s.roof=S.slate;}s.cor=1;
  }else if(yr<1915){
    if(r<.5){s.base=S.stucco;s.tint=pick(STU,r2);}else{s.base=S.brick;s.tint=pick(BR2,r2);}s.win=r3<.55?C.tall19:C.arch19;s.back=C.tall19;s.bw=2.0+r2*.25;s.gH=3.7;s.fh=3.4;s.rt=r3<.5?pick(RED,r2):pick(DRK,r2);if(r3>.7)s.roof=S.slate;s.cor=1;
  }else if(yr<1946){s.base=S.brick;s.tint=pick(BR2,r2);s.win=r<.75?C.glaslood:C.pair;s.back=C.pair;s.bw=2.7;s.gH=3.0;s.fh=2.9;s.rt=pick(RED,r3);s.cor=2;}
  else if(yr<1966){s.base=S.brick;s.tint=pick(BR3,r2);s.win=r<.5?C.wide:C.pair;s.back=C.pair;s.bw=s.win===C.wide?3.1:2.6;s.rt=r3<.6?pick(RED,r2):pick(DRK,r2);}
  else if(yr<1986){s.base=r<.8?S.brick:S.conc;s.tint=s.base===S.conc?[.70,.69,.66]:pick(BR4,r2);s.win=r3<.6?C.wide:C.band;s.back=C.wide;s.bw=3.2;s.rt=pick(DRK,r2);}
  else if(yr<2006){s.base=r<.86?S.brick:S.stucco;s.tint=s.base===S.stucco?[.88,.86,.80]:pick(BR4,r2);s.win=r3<.4?C.square:r3<.75?C.pair:C.balc;s.back=C.pair;s.bw=2.7;s.rt=r2<.5?pick(RED,r3):pick(DRK,r3);}
  else{s.base=r<.72?S.brick:r<.9?S.stucco:S.wood;s.tint=s.base===S.stucco?[.90,.89,.86]:s.base===S.wood?[.50,.38,.28]:pick(BR5,r2);s.win=r3<.35?C.slit:r3<.7?C.balc:C.square;s.back=C.balc;s.bw=2.6;s.rt=pick(DRK,r3);}
  if((u===4||os===4||os===9||u===7||u===6)&&yr>1945){s.win=yr>1985&&r<.45?C.curtain:C.ribbon;s.back=s.win;s.bw=3;s.fh=3.4;s.gH=3.8;if(s.win===C.curtain){s.base=S.zinc;s.tint=[.45,.48,.50];}s.gf=C.lobby;s.door=C.doorm;}
  else if(os===2&&yr>1955){s.win=r3<.5?C.balc:C.band;s.back=C.wide;}
  // ground floor
  if(u===1){s.shop=1;s.gf=yr<1945?(r3<.6?C.shop1:C.shop3):C.shop2;s.door=C.shopd;s.gH=Math.max(3.6,s.gH);}
  else if(u===2&&os!==9){s.shop=2;s.gf=r3<.6?C.cafe:C.shop1;s.door=C.shopd;s.gH=Math.max(3.6,s.gH);}
  else if(u===3){s.gf=s.win;s.door=C.doorp;s.gH=Math.max(3.8,s.gH);}
  else if(!s.gf){s.gf=s.win;s.door=yr<1800?C.door1:yr<1925?C.door2:yr<1990?C.door3:C.doorm;if(yr<1925&&yr>1700&&r2>.93&&he>7)s.door=C.doorp;if(yr>1995&&os===1&&r2<.35)s.door=C.garage;}
  return s;
}
// ---- roof shape as a height function with break lines
const R={k:0,he:0,hr:0,cx:0,cy:0,nx:0,ny:0,W:1,We:1,Lh:0,e0:0,f:[]};
function roof(i,xs,ys,n){
  const k=D.b_k[i];R.k=k;R.he=D.b_he[i]*.05;R.hr=D.b_hr[i]*.05;R.f.length=0;if(k===0||k===7)return;
  const th=D.b_th[i]/65535*Math.PI;R.nx=-Math.sin(th);R.ny=Math.cos(th);const tx=Math.cos(th),ty=Math.sin(th);let a=1e9,b=-1e9,c=1e9,d=-1e9;
  for(let j=0;j<n;j++){const v=xs[j]*R.nx+ys[j]*R.ny,w=xs[j]*tx+ys[j]*ty;if(v<a)a=v;if(v>b)b=v;if(w<c)c=w;if(w>d)d=w;}
  R.W=(b-a)/2||1;R.m=(a+b)/2;R.We=R.W;R.tx=tx;R.ty=ty;R.e0=(c+d)/2;R.Lh=(d-c)/2;
  if(k===2){let A=0,x=0,y=0;for(let j=0,q=n-1;j<n;q=j++){const z=xs[q]*ys[j]-xs[j]*ys[q];A+=z;x+=(xs[q]+xs[j])*z;y+=(ys[q]+ys[j])*z;}x/=3*A;y/=3*A;R.m=x*R.nx+y*R.ny;R.We=Math.min(R.W,7);R.f.push([1,0,0],[1,0,R.We],[1,0,-R.We]);}
  else if(k===1)R.f.push([1,0,0]);else if(k===4)R.f.push([1,0,0],[1,0,R.W*.72],[1,0,-R.W*.72]);
  else if(k===3){const q=Math.max(0,R.Lh-R.W);R.q=q;R.f.push([1,0,0],[1,-1,-q],[1,1,q],[1,1,-q],[1,-1,q]);}
}
function rh(x,y){const k=R.k;if(k===0||k===7||k===5)return R.he;const d=Math.abs(x*R.nx+y*R.ny-R.m),D_=R.hr-R.he;
  if(k===1)return R.hr-D_*Math.min(1,d/R.W);if(k===2)return R.hr-D_*Math.min(1,d/R.We);
  if(k===3){const e=Math.abs(x*R.tx+y*R.ty-R.e0);return R.hr-D_*Math.min(1,Math.max(d,e-R.q)/R.W);}
  const b=R.W*.72;return d<b?R.hr-D_*.30*d/b:R.hr-D_*(.30+.70*Math.min(1,(d-b)/(R.W-b)));}
const bf=(f,x,y)=>f[0]*(x*R.nx+y*R.ny-R.m)+f[1]*(x*R.tx+y*R.ty-R.e0)-f[2];
function splitTris(T0,f){const out=[];for(let i=0;i<T0.length;i+=6){const p=[[T0[i],T0[i+1]],[T0[i+2],T0[i+3]],[T0[i+4],T0[i+5]]],v=p.map(q=>bf(f,q[0],q[1]));const e=.01;
  if(!(v.some(x=>x>e)&&v.some(x=>x<-e))){for(let k=0;k<6;k++)out.push(T0[i+k]);continue;}
  const A=[],B=[];for(let k=0;k<3;k++){const a=p[k],b=p[(k+1)%3],va=v[k],vb=v[(k+1)%3];if(va>=0)A.push(a);if(va<=0)B.push(a);if(va>0&&vb<0||va<0&&vb>0){const t=va/(va-vb),q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];A.push(q);B.push(q);}}
  for(const P of[A,B])for(let k=1;k<P.length-1;k++)out.push(P[0][0],P[0][1],P[k][0],P[k][1],P[k+1][0],P[k+1][1]);}return out;}
const V2=[];const v2=(i,x,y)=>{const v=V2[i]||(V2[i]=new T.Vector2());v.set(x,y);return v;};
/** ring list of building i in map metres (x, y north) */
export function rings(i){const o=[];for(let r=D.b_ro[i];r<D.b_ro[i+1];r++){const a=D.b_vo[r],b=D.b_vo[r+1],q=[];for(let k=a;k<b;k++)q.push([D.b_x[k]*.02+D.x0,D.b_y[k]*.02+D.y0]);o.push(q);}return o;}
const so={gH:0,fh:0,nf:0};
export function storeys(s,wh){let gH=s.gH,fh=s.fh,nf;if(s.one){nf=1;gH=Math.max(3,wh*.92);}else if(wh<gH+fh*.62){nf=1;gH=wh<1.9?0:Math.min(wh,gH+.4);}else{nf=1+Math.max(1,Math.round((wh-gH-.25)/fh));fh=(wh-gH-.25)/(nf-1);if(fh>4.9){nf++;fh=(wh-gH-.25)/(nf-1);}}so.gH=gH;so.fh=fh;so.nf=nf;return so;}
export function building(m,i,ov){
  const r0=D.b_ro[i],r1=D.b_ro[i+1],a0=D.b_vo[r0],n0=D.b_vo[r0+1]-a0,X=D.x0,Y=D.y0;const xs=[],ys=[];for(let k=a0;k<D.b_vo[r1];k++){xs.push(D.b_x[k]*.02+X);ys.push(D.b_y[k]*.02+Y);}
  const gl=D.b_gl[i]*.01,base=D.b_base[i]*.1,s=ov?Object.assign(style(i),ov):style(i),k=D.b_k[i],seed=D.b_seed[i]&255;roof(i,xs,ys,n0);
  const he=R.he,wh=k===0||k===7||k===5?he:he;
  const{gH,fh,nf}=storeys(s,wh);
  m.gy=gl;m.gh=gH*50;m.fh=Math.min(255,fh*50);
  let doorDone=false,longest=-1,le=-1;for(let r=r0;r<r1;r++){const a=D.b_vo[r],b=D.b_vo[r+1];for(let e=a;e<b;e++)if(D.b_et[e]===2){const f=e+1<b?e+1:a,L=Math.hypot(D.b_x[f]-D.b_x[e],D.b_y[f]-D.b_y[e]);if(L>longest){longest=L;le=e;}}}
  for(let r=r0;r<r1;r++){const a=D.b_vo[r],b=D.b_vo[r+1];
    for(let e=a;e<b;e++){const t=D.b_et[e];if(!t)continue;const f=e+1<b?e+1:a,ax=xs[e-a0],ay=ys[e-a0],bx=xs[f-a0],by=ys[f-a0],L=Math.hypot(bx-ax,by-ay);if(L<.05)continue;
      const nx=(by-ay)/L,nz=(bx-ax)/L;      // outward normal in game space (x,-y)
      m.mat(s.base,s.tint[0],s.tint[1],s.tint[2],seed);let nb=Math.max(1,Math.round(L/s.bw));
      if(t!==3&&L>1.15&&nf>0&&gH>1.9){m.nf=nf;m.bw=Math.min(255,L/nb*50);if(L/nb>5.1){nb=Math.ceil(L/5);m.bw=L/nb*50;}m.win=t===2?s.win:s.back;m.gf=t===2?s.gf:s.back;m.door=0;m.fl=15;if(t===2&&e===le){m.door=s.door;m.fl=nb<3?(seed&1)*(nb-1):Math.min(14,(seed%nb));}else if(t===2&&s.gf===s.win&&L>16&&!s.one){m.door=s.door;m.fl=Math.min(14,nb>>1);}
        if(s.gf===C.garage&&t!==2)m.gf=0;}
      let y0=gl+base,y1;if(t===3)y0=gl+D.b_eh[e]*.25;else if(!base)y0=Math.min(gl,terrain(ax,-ay),terrain(bx,-by))-.5;
      // split where the roof line breaks
      const ts=[0,1];if(R.f.length)for(const q of R.f){const va=bf(q,ax,ay),vb=bf(q,bx,by);if(va*vb<0)ts.push(va/(va-vb));}if(ts.length>2)ts.sort((p,q)=>p-q);
      for(let q=0;q<ts.length-1;q++){const t0=ts[q],t1=ts[q+1];if((t1-t0)*L<.03)continue;const x0=ax+(bx-ax)*t0,yy0=ay+(by-ay)*t0,x1=ax+(bx-ax)*t1,yy1=ay+(by-ay)*t1;let h0=gl+rh(x0,yy0),h1=gl+rh(x1,yy1);if(h0<=y0+.02&&h1<=y0+.02)continue;h0=Math.max(h0,y0);h1=Math.max(h1,y0);
        const i0=m.v(x0,y0,-yy0,nx,0,nz,t0*L);m.v(x1,y0,-yy1,nx,0,nz,t1*L);m.v(x1,h1,-yy1,nx,0,nz,t1*L);m.v(x0,h0,-yy0,nx,0,nz,t0*L);m.tri(i0,i0+1,i0+2);m.tri(i0,i0+2,i0+3);}
    }}
  // roof
  if(k===7)return;
  const holes=[],c=[];for(let j=0;j<n0;j++)c.push(v2(j,xs[j],ys[j]));let q=n0;for(let r=r0+1;r<r1;r++){const h=[];for(let e=D.b_vo[r];e<D.b_vo[r+1];e++,q++)h.push(v2(q,xs[q],ys[q]));holes.push(h);}
  if(k===5){let x=0,y=0;for(let j=0;j<n0;j++){x+=xs[j];y+=ys[j];}x/=n0;y/=n0;m.mat(S.slate,s.rt[0],s.rt[1],s.rt[2],seed);for(let j=0;j<n0;j++){const p=(j+1)%n0;m.tr([xs[j],gl+he,-ys[j]],[xs[p],gl+he,-ys[p]],[x,gl+R.hr,-y]);}return;}
  const tr=triangulate(c,holes);
  if(k===0){s.top?m.mat(...s.top):m.mat(S.flat,...(s.roof===S.flat?s.rt:[.33+.12*rnd(seed),.33+.12*rnd(seed),.335+.11*rnd(seed)]),seed);const o=m.n;for(let j=0;j<xs.length;j++)m.v(xs[j],gl+he,-ys[j],0,1,0);for(const t of tr)m.tri(o+t[0],o+t[1],o+t[2]);
    if(base){m.mat(S.stucco,.75,.73,.70,seed);const o=m.n;for(let j=0;j<xs.length;j++)m.v(xs[j],gl+base,-ys[j],0,-1,0);for(const t of tr)m.tri(o+t[0],o+t[2],o+t[1]);}return;}
  let F=[];for(const t of tr)for(const j of t)F.push(xs[j],ys[j]);for(const f of R.f)F=splitTris(F,f);
  m.mat(s.roof,s.rt[0],s.rt[1],s.rt[2],seed);
  for(let j=0;j<F.length;j+=6){const p=[F[j],gl+rh(F[j],F[j+1]),-F[j+1]],q=[F[j+2],gl+rh(F[j+2],F[j+3]),-F[j+3]],w=[F[j+4],gl+rh(F[j+4],F[j+5]),-F[j+5]];const ar=(F[j+2]-F[j])*(F[j+5]-F[j+1])-(F[j+4]-F[j])*(F[j+3]-F[j+1]);if(Math.abs(ar)<1e-4)continue;if(ar>0)m.tr(p,q,w);else m.tr(p,w,q);}
  if(base){m.mat(S.stucco,.75,.73,.70,seed);const o=m.n;for(let j=0;j<xs.length;j++)m.v(xs[j],gl+base,-ys[j],0,-1,0);for(const t of tr)m.tri(o+t[0],o+t[2],o+t[1]);}
}
export function prepRoof(i){const a=D.b_vo[D.b_ro[i]],n=D.b_vo[D.b_ro[i]+1]-a,xs=[],ys=[];for(let k=a;k<a+n;k++){xs.push(D.b_x[k]*.02+D.x0);ys.push(D.b_y[k]*.02+D.y0);}roof(i,xs,ys,n);return R;}
export const roofH=(i,x,y)=>D.b_gl[i]*.01+rh(x,y);
export const hasBreak=()=>R.f;
export const roofAt=(i,x,y)=>{const a=D.b_vo[D.b_ro[i]],n=D.b_vo[D.b_ro[i]+1]-a,xs=[],ys=[];for(let k=a;k<a+n;k++){xs.push(D.b_x[k]*.02+D.x0);ys.push(D.b_y[k]*.02+D.y0);}roof(i,xs,ys,n);return D.b_gl[i]*.01+rh(x,y);};
export const tiles=[];
/** build one 250 m tile */
export function cityTile(t){
  const[ts,nx]=D.btile,a=D.b_tile[t],b=D.b_tile[t+1];if(a===b)return null;const ox=D.x0+(t%nx+.5)*ts,oz=-(D.y0+((t/nx|0)+.5)*ts);const m=new MB(ox,oz,32768);
  for(let i=a;i<b;i++)if(!D.b_lm[i])building(m,i);
  const me=m.build(G.scene,{far:true});if(me){me.userData.t=t;me.userData.verts=m.n;tiles.push(me);}return me;
}
/** tiles sorted by distance to a point */
export function cityOrder(x,z){const[ts,nx,ny]=D.btile,o=[];for(let t=0;t<nx*ny;t++)if(D.b_tile[t+1]>D.b_tile[t]){const cx=D.x0+(t%nx+.5)*ts,cz=-(D.y0+((t/nx|0)+.5)*ts);o.push([Math.hypot(cx-x,cz-z),t]);}return o.sort((a,b)=>a[0]-b[0]).map(a=>a[1]);}
