// Collision world: every exposed wall in a spatial hash, plus trees, lamps, street furniture and parked cars.
import {D,terrain} from './data.js';
import {flora,KIND} from './flora.js';
import {P,SOLID,kindName,carType,carGround,wallSegs} from './props.js';
import {SPEC} from './cars.js';
import {passages,extraWalls,blocks} from './landmarks.js';
import {decks,deckH,wallTop,SINK,foot} from './ground.js';
const CS=12;let W=0,H=0,X0=0,Z0=0,off,ids,n=0;
export let sx,sz,ex,ez,y0,y1,rad,own;
export function initPhys(){
  const nv=D.b_x.length,cap=nv+60000;sx=new Float32Array(cap);sz=new Float32Array(cap);ex=new Float32Array(cap);ez=new Float32Array(cap);y0=new Float32Array(cap);y1=new Float32Array(cap);rad=new Float32Array(cap);own=new Int32Array(cap);n=0;
  const add=(a,b,c,d,lo,hi,r,o)=>{if(n>=cap)return;sx[n]=a;sz[n]=b;ex[n]=c;ez[n]=d;y0[n]=lo;y1[n]=hi;rad[n]=r;own[n++]=o;};
  const skip=new Set(passages);
  for(let i=0;i<D.b_he.length;i++){if(skip.has(i))continue;const gl=D.b_gl[i]*.01,b=D.b_base[i]*.1,top=gl+Math.max(D.b_he[i],(D.b_he[i]+D.b_hr[i])*.5)*.05,lo=b?gl+b:gl-4;for(let r=D.b_ro[i];r<D.b_ro[i+1];r++){const a=D.b_vo[r],e=D.b_vo[r+1];for(let v=a;v<e;v++){const t=D.b_et[v];if(!t)continue;const w=v+1<e?v+1:a;add(D.x0+D.b_x[v]*.02,-(D.y0+D.b_y[v]*.02),D.x0+D.b_x[w]*.02,-(D.y0+D.b_y[w]*.02),t===3?gl+D.b_eh[v]*.25:lo,top,0,i);}}}
  for(const q of extraWalls)for(let k=0;k<q.length;k++){const a=q[k],b=q[(k+1)%q.length];add(a[0],a[2],b[0],b[2],a[1]-3,a[1]+12,.02,-1);}
  for(const b of blocks)add(...b,.02,-1);
  for(const w of wallSegs)add(w[0],w[1],w[2],w[3],w[6]-1,w[6]+w[4]+1,w[5],-1);
  for(const d of decks){for(let r=0;r<d.rs.length;r++){const R=d.rs[r],F=d.fl[r];for(let k=0;k<R.length;k++){if(!F[k])continue;const a=R[k],b=R[(k+1)%R.length];const h=Math.min(deckH(d,a[0],a[1]),deckH(d,b[0],b[1])),h2=Math.max(deckH(d,a[0],a[1]),deckH(d,b[0],b[1])),t=terrain(a[0],-a[1]);if(d.lev>0)add(a[0],-a[1],b[0],-b[1],Math.min(h-.6,foot(d,a,b)??1e3),h2+1.05,.12,-1);else{const[u,w]=wallTop(d,a,b);add(a[0],-a[1],b[0],-b[1],h-1,Math.max(u,w)+.1,.1,-1);}}}}
  X0=D.box[0];Z0=-D.box[3];W=Math.ceil((D.box[2]-D.box[0])/CS)+1;H=Math.ceil((D.box[3]-D.box[1])/CS)+1;
  // two passes: count, then fill
  const cnt=new Uint32Array(W*H+1);const each=(i,fn)=>{const m=rad[i]+.3,a0=Math.max(0,((Math.min(sx[i],ex[i])-m-X0)/CS)|0),a1=Math.min(W-1,((Math.max(sx[i],ex[i])+m-X0)/CS)|0),b0=Math.max(0,((Math.min(sz[i],ez[i])-m-Z0)/CS)|0),b1=Math.min(H-1,((Math.max(sz[i],ez[i])+m-Z0)/CS)|0);if(a0===a1||b0===b1){for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++)fn(b*W+a);return;}
    const dx=ex[i]-sx[i],dz=ez[i]-sz[i],L=Math.hypot(dx,dz)||1,nx=-dz/L,nz=dx/L,k=CS*.5*(Math.abs(nx)+Math.abs(nz))+m;for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const cx=X0+(a+.5)*CS-sx[i],cz=Z0+(b+.5)*CS-sz[i];if(Math.abs(cx*nx+cz*nz)<=k)fn(b*W+a);}};
  for(let i=0;i<n;i++)each(i,c=>cnt[c+1]++);for(let c=0;c<W*H;c++)cnt[c+1]+=cnt[c];off=cnt;const f=cnt.slice();ids=new Uint32Array(cnt[W*H]);for(let i=0;i<n;i++)each(i,c=>{ids[f[c]++]=i;});
}
export const segCount=()=>n;
export const HIT={n:0,nx:new Float32Array(24),nz:new Float32Array(24),d:new Float32Array(24),k:new Uint8Array(24),id:new Int32Array(24)};
const put=(nx,nz,d,k,id)=>{if(HIT.n>=24)return;const i=HIT.n++;HIT.nx[i]=nx;HIT.nz[i]=nz;HIT.d[i]=d;HIT.k[i]=k;HIT.id[i]=id;};
/** contacts of an upright cylinder. kinds: 0 wall, 1 tree, 2 lamp, 3 street furniture, 4 parked car. step = what you can walk over */
export function contacts(x,z,r,y,h,step=.45,parked=true){HIT.n=0;
  const a0=Math.max(0,((x-r-1-X0)/CS)|0),a1=Math.min(W-1,((x+r+1-X0)/CS)|0),b0=Math.max(0,((z-r-1-Z0)/CS)|0),b1=Math.min(H-1,((z+r+1-Z0)/CS)|0);
  for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const c=b*W+a;for(let j=off[c],e=off[c+1];j<e;j++){const i=ids[j];if(y0[i]>y+h||y1[i]<y+step)continue;const dx=ex[i]-sx[i],dz=ez[i]-sz[i],px=x-sx[i],pz=z-sz[i],q=dx*dx+dz*dz;if(q<1e-6)continue;let t=(px*dx+pz*dz)/q;const R=r+rad[i];
      if(own[i]>=0&&t>=0&&t<=1){const L=Math.sqrt(q),nx=-dz/L,nz=dx/L,s=px*nx+pz*nz;   // outside is on the right of the ring direction
        if(s<R&&s>-1.3)put(nx,nz,R-s,0,i);continue;}
      t=t<0?0:t>1?1:t;const cx=px-dx*t,cz=pz-dz*t,d=cx*cx+cz*cz;if(d<R*R){const l=Math.sqrt(d)||1e-3;put(cx/l,cz/l,R-l,0,i);}}}
  const circ=(px,pz,R,k,id)=>{const cx=x-px,cz=z-pz,d=cx*cx+cz*cz,s=r+R;if(d<s*s){const l=Math.sqrt(d)||1e-3;put(cx/l,cz/l,s-l,k,id);}};
  flora.grid.each(x,z,r+.8,i=>{const k=D.t_k[i];if(k===5||flora.gone.has(i))return;if(y>flora.y[i]+3||y<flora.y[i]-3)return;circ(flora.x[i],flora.z[i],Math.max(.09,.021*KIND[k][0]*D.t_s[i]*.01),1,i);});
  P.lg.each(x,z,r+.4,i=>{if(P.dead.has('l'+i))return;const px=D.x0+D.l_x[i]*.1,pz=-(D.y0+D.l_y[i]*.1),g=terrain(px,pz);if(y>g+4||y<g-2.5)return;circ(px,pz,.13,2,i);});
  P.fg.each(x,z,r+2.2,i=>{if(P.dead.has(i))return;const s=SOLID[kindName(i)];if(!s||!s[0])return;const px=D.x0+D.f_x[i]*.1,pz=-(D.y0+D.f_y[i]*.1);const g=terrain(px,pz);if(y>g+s[1]-.15||y<g-2.5)return;circ(px,pz,(D.f_k[i]===28?Math.max(.8,D.f_v[i]*.1):s[0]),3,i);});
  if(parked)P.cg.each(x,z,r+3.2,i=>{if(P.carGone.has(i))return;const px=D.x0+D.c_x[i]*.1,pz=-(D.y0+D.c_y[i]*.1),a=D.c_a[i]/256*Math.PI*2,s=SPEC[carType(i)];if(Math.abs(carGround(i,px,pz)-y)>1.9)return;boxHit(x,z,r,px,pz,a,s.L/2-.12,s.W/2-.03,4,i);});
  return HIT.n;}
/** circle against an oriented box with rounded result */
export function boxHit(x,z,r,px,pz,a,hl,hw,k,id){const c=Math.cos(a),s=Math.sin(a),dx=x-px,dz=z-pz,u=dx*c-dz*s,v=dx*s+dz*c;const cu=u<-hl?-hl:u>hl?hl:u,cv=v<-hw?-hw:v>hw?hw:v;let ou=u-cu,ov=v-cv,d=ou*ou+ov*ov;if(d>r*r)return false;let l,pen;if(d<1e-8){const a1=hl-Math.abs(u),b1=hw-Math.abs(v);if(a1<b1){ou=Math.sign(u)||1;ov=0;pen=a1+r;}else{ou=0;ov=Math.sign(v)||1;pen=b1+r;}}else{l=Math.sqrt(d);ou/=l;ov/=l;pen=r-l;}put(ou*c+ov*s,-ou*s+ov*c,pen,k,id);return true;}
/** first wall between two points: 0..1, or 1 when the view is free */
export function ray(xa,ya,za,xb,yb,zb,pad=.0){const dx=xb-xa,dz=zb-za,L=Math.hypot(dx,dz);let best=1;if(L<1e-4)return 1;const steps=Math.ceil(L/(CS*.5));let last=-1,last2=-1;
  for(let k=0;k<=steps;k++){const x=xa+dx*k/steps,z=za+dz*k/steps,a=((x-X0)/CS)|0,b=((z-Z0)/CS)|0;if(a<0||b<0||a>=W||b>=H)continue;const c=b*W+a;if(c===last||c===last2)continue;last2=last;last=c;
    for(let j=off[c],e=off[c+1];j<e;j++){const i=ids[j],ux=ex[i]-sx[i],uz=ez[i]-sz[i],q=dx*uz-dz*ux;if(Math.abs(q)<1e-9)continue;const wx=sx[i]-xa,wz=sz[i]-za,t=(wx*uz-wz*ux)/q,s=(wx*dz-wz*dx)/q;if(t<0||t>best||s<-.002||s>1.002)continue;const y=ya+(yb-ya)*t;if(y<y0[i]-.1||y>y1[i]+.4)continue;best=t;}
    if(best<k/steps-.5)break;}
  return Math.max(0,best-pad/L);}
/** are you standing inside a footprint? used to free anyone who got stuck */
export function insideBuilding(x,z){let c=false;const b=((z-Z0)/CS)|0;if(b<0||b>=H)return false;let near=1e9,inn=false;const a=((x-X0)/CS)|0;for(let k=Math.max(0,a-3);k<=Math.min(W-1,a+3);k++)for(let j=off[b*W+k],e=off[b*W+k+1];j<e;j++){const i=ids[j];if(own[i]<0||D.b_base[own[i]])continue;const dx=ex[i]-sx[i],dz=ez[i]-sz[i],q=dx*dx+dz*dz,px=x-sx[i],pz=z-sz[i],t=(px*dx+pz*dz)/q;if(t<0||t>1)continue;const L=Math.sqrt(q),s=(-px*dz+pz*dx)/L;if(Math.abs(s)<near){near=Math.abs(s);inn=s<0;}}return inn&&near<40;}
