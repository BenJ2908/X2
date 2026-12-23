// Things that only the player sees: light columns at a goal, arrows above people and cars, marl blocks to find.
import {T,G,mat,still,glows} from './gfx.js';
import {PB,Inst} from './kit.js';
import {W} from './bus.js';
const N=24;let cA,cB,cm,aI,bI,vI,pI;
export const marks=new Set();          // {x,y,z,r,c:[r,g,b],arrow:height,col:true}
export const STAR=[.86,.20,.13],OCH=[.95,.66,.20],TEAL=[.20,.62,.60];
/** add one, returns it; set .off to hide */
export const mark=o=>{const m={x:0,y:0,z:0,r:2,c:STAR,...o};marks.add(m);return m;};
export const unmark=m=>{m&&marks.delete(m);};
export function initMarks(){const g=new T.InstancedBufferGeometry(),P=[],I=[],n=36;for(let i=0;i<=n;i++){const a=i/n*6.28318;P.push(Math.cos(a),0,Math.sin(a),Math.cos(a),1,Math.sin(a));if(i<n)I.push(i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2);}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const mk=()=>{const a=new T.InstancedBufferAttribute(new Float32Array(N*4),4);a.setUsage(T.DynamicDrawUsage);return a;};cA=mk();cB=mk();g.setAttribute('iA',cA);g.setAttribute('iB',cB);g.instanceCount=0;
  cm=new T.Mesh(g,mat(`in vec3 position;in vec4 iA,iB;out vec3 vP;out float h;out vec4 c;void main(){h=position.y;c=iB;vP=iA.xyz+vec3(position.x*iA.w,position.y*iB.w,position.z*iA.w);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,`in vec3 vP;in float h;in vec4 c;void main(){float d=length(vP-cameraPosition);float a=pow(1.-h,2.2)*.34+smoothstep(.10,.03,h)*.30*(.8+.2*sin(uTime*4.));a*=smoothstep(.6,3.,d);vec3 q=c.rgb*(1.05-.35*uEnv.x);o=vec4(q*a,a*.75);}`,{},{plain:1,blend:'pre',side:T.DoubleSide,depthWrite:false}));cm.frustumCulled=false;cm.renderOrder=56;still(cm);G.scene.add(cm);
  const b=new PB(),c=[.5,.5,.5,7];for(let i=0;i<4;i++){const a=i*Math.PI/2,q=a+Math.PI/2,A=[Math.cos(a)*.30,.42,Math.sin(a)*.30],B=[Math.cos(q)*.30,.42,Math.sin(q)*.30];b.q(B,A,[0,0,0],[0,0,0],c);b.q(A,B,[0,.52,0],[0,.52,0],c);}aI=new Inst(b.geo(),24,{shadow:false});
  const k=new PB(),M=[.86,.74,.47],M2=[.74,.61,.36];k.box(0,-.17,0,.56,.34,.34,M);k.box(0,-.175,0,.565,.05,.345,M2);for(const s of[-1,1]){const p=[];for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,r=i%2?.05:.115;p.push([Math.cos(a)*r*s,Math.sin(a)*r,.174*s]);}for(let i=0;i<10;i++)k.q([0,0,.176*s],p[i],p[(i+1)%10],p[(i+1)%10],[.74,.16,.11]);}bI=new Inst(k.geo(),30);
  const v=new PB();v.lathe([[.001,0],[.16,0],[.20,.06],[.18,.065],[.001,.055]],12,[.82,.58,.30]);v.lathe([[.17,.058],[.001,.075]],12,[.70,.09,.11]);for(let i=-1;i<=1;i++){v.push(0,.07,i*.085,0);v.box(0,0,0,.30,.018,.03,[.90,.68,.38]);v.pop();v.push(0,.072,0,Math.PI/2);v.box(0,0,i*.085,.30,.018,.03,[.90,.68,.38]);v.pop();}vI=new Inst(v.geo(),24);
  const x=new PB();x.box(0,0,0,.40,.13,.40,[.90,.86,.74]);x.box(0,.128,0,.41,.012,.07,[.80,.18,.13]);x.box(0,.128,0,.07,.013,.41,[.80,.18,.13]);pI=new Inst(x.geo(),24);}
export const blocks=[],pies=[],boxes=[];     // drawn this frame: [x,y,z,a,pitch,roll,scale]
export function drawMarks(){let n=0;aI.begin();const a=cA.array,b=cB.array,t=W.t;for(const m of marks){if(m.off)continue;const d=Math.hypot(m.x-W.cx,m.z-W.cz);if(d>900)continue;if(m.r&&n<N){const k=n++*4,s=1+Math.max(0,d-60)*.006;a[k]=m.x;a[k+1]=m.y-.15;a[k+2]=m.z;a[k+3]=m.r*(m.r<4?s:1);b[k]=m.c[0];b[k+1]=m.c[1];b[k+2]=m.c[2];b[k+3]=(m.h||2.6)+Math.min(40,d*.10);}
    if(m.arrow!==undefined){const s=Math.min(3.2,1+d*.016);aI.add(m.x,m.y+m.arrow+Math.sin(t*3.4)*.09*s,m.z,t*1.8,m.c[0],m.c[1],m.c[2],.22,0,0,s);}}
  cm.geometry.instanceCount=n;cm.visible=n>0;for(const q of[cA,cB]){q.clearUpdateRanges();q.addUpdateRange(0,n*4);q.needsUpdate=true;}aI.end();
  bI.begin();for(const p of blocks){bI.add(p[0],p[1]+Math.sin(t*2+p[0])*.05,p[2],t*1.1+p[0],1,1,1,0,0,0,p[3]||1);glows.add(p[0],p[1],p[2],1.1,.42,.30,.10);}bI.end();blocks.length=0;
  vI.begin();for(const p of pies)vI.add(p[0],p[1],p[2],p[3]||0,1,1,1,0,p[4]||0,p[5]||0,p[6]||1);vI.end();pies.length=0;pI.begin();for(const p of boxes)pI.add(p[0],p[1],p[2],p[3]||0,1,1,1,0,p[4]||0,p[5]||0,p[6]||1);pI.end();boxes.length=0;}
