// Puts the whole city together and keeps the surroundings of the player filled in.
import {D,loadCity,fetchBytes,terrain,zoneAt} from './data.js';
import {T,G,U,initGfx,setSky,sky,resize,draw,bakeLampMap,lights,glows} from './gfx.js';
import {bakeTextures,TEX} from './tex.js';
import {cityTile,cityOrder} from './city.js';
import * as GR from './ground.js';
import {flora,initFlora,floraUpdate,floraEye} from './flora.js';
import {initProps,propsUpdate,propsFrame,P} from './props.js';
import {initDetail,detailUpdate,detailLights} from './detail.js';
import {claimDecks,initLandmarks,landmarkLights} from './landmarks.js';
import {buildSbe} from './sbe.js';
import {buildRooms} from './sberooms.js';
import {initPhys} from './phys.js';
import {initRoads} from './roads.js';
import {initPlaces} from './places.js';
import {planFair,initFair} from './fair.js';
import {W} from './bus.js';
export const BYTES=6466188+180630;
const tick=()=>new Promise(r=>setTimeout(r,0));
export const city={todo:[],left:0,total:0};
export async function loadWorld(canvas,q,o,prog){let got=0;const step=async(p,k)=>{prog&&prog(p,k,got);await tick();};
  await step(0,'dl');const add=n=>{got+=n;prog&&prog(Math.min(.55,got/BYTES*.55),'dl',got);};
  const[,sk]=await Promise.all([loadCity(add),fetchBytes('data/sky.webp',add)]);await step(.56,'unpack');
  initPlaces();G.box=D.box;initGfx(canvas,q);await step(.58,'paint');bakeTextures(G.r,q.tex,q.tex/2,q.aniso);U.uSurf.value=TEX.surf;U.uFac.value=TEX.fac;U.uNoise.value=TEX.noise;
  const url=URL.createObjectURL(sk),im=await new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(new Error('sky map'));i.src=url;});const st=new T.Texture(im);st.flipY=false;st.generateMipmaps=false;st.minFilter=T.LinearFilter;st.needsUpdate=true;U.uSvf.value=st;U.uSvfR.value.set(D.box[0],-D.box[3],1/(D.box[2]-D.box[0]),1/(D.box[3]-D.box[1]));
  await step(.62,'ground');GR.initGround(GR.farMap());await step(.67,'water');GR.initWater();claimDecks();await step(.69,'bridges');GR.initDecks();await step(.74,'marks');initLandmarks();buildSbe();buildRooms();setSky();
  for(let i=0;i<D.l_x.length;i++){const x=D.x0+D.l_x[i]*.1,z=-(D.y0+D.l_y[i]*.1),f=GR.floorAt(x,z,1e3,.6);if(f.deck&&f.deck.lev>0&&f.h-terrain(x,z)>.8)P.dead.add('l'+i);}   // lamps that would stick through a bridge
  const lam=[];for(let i=0;i<D.l_x.length;i++)if(!P.dead.has('l'+i))lam.push([D.x0+D.l_x[i]*.1,-(D.y0+D.l_y[i]*.1),D.l_k[i]===2?15:11,1.0,.62,.30]);bakeLampMap(lam);
  await step(.76,'trees');q.trees=flora;initFlora(q,o.winter?0:.3,!!o.winter);initProps(q);initDetail();planFair(o.winter);initFair();await step(.81,'walls');initPhys();await step(.84,'streets');initRoads();
  await step(.86,'houses');const l=cityOrder(o.x,o.z);city.total=l.length;let n=0;const near=o.near??650;for(;n<l.length;n++){const t=l[n],[ts,nx]=D.btile;if(Math.hypot(D.x0+(t%nx+.5)*ts-o.x,-(D.y0+((t/nx|0)+.5)*ts)-o.z)>near)break;cityTile(t);if(n%2===0)await step(.86+.10*Math.min(1,n/18),'houses');}
  city.todo=l.slice(n);city.left=city.todo.length;await step(.965,'pave');let k=0;while(GR.groundUpdate(o.x,o.z,q.ground,o.fast?1e9:40)&&k++<200)await step(.965+Math.min(.02,k*.001),'pave');
  fill(o.x,o.z,q);while(detailUpdate(o.x,o.z,q.detail,1e9)>0);await step(.99,'ready');}
let fx=1e9,fz=1e9,ft=0,gt=0;
export function fill(x,z,q){floraEye(x,z);floraUpdate(x,z,q);propsUpdate(x,z,q);fx=x;fz=z;W.propsDirty=false;}
let lx=0,lz=0;
/** every frame: x,z = player; heavy work is spread out */
export function worldUpdate(x,z,q,frame,ms){const sp=Math.hypot(x-lx,z-lz);lx=x;lz=z;floraEye(W.cx,W.cz);
  const d=Math.hypot(x-fx,z-fz);let busy=false;if(d>14||W.propsDirty&&frame%6===0||d>5&&sp<.02){fill(x,z,q);busy=true;}
  if(!busy){const a=frame%3;if(a===0)GR.groundUpdate(x+W.vx*2.2,z+W.vz*2.2,q.ground,2.5);else if(a===1)detailUpdate(x+W.vx*1.2,z+W.vz*1.2,q.detail,2);else if(city.todo.length&&(frame%(q.slow?12:6)===2)){cityTile(city.todo.shift());city.left=city.todo.length;}}
  propsFrame(x,z,W.t,q);detailLights(x,z);landmarkLights(x,z);}
/** make sure the ground exists before somebody is put down somewhere else */
export async function jump(x,z,q){city.todo.sort((a,b)=>{const[ts,nx]=D.btile,f=t=>Math.hypot(D.x0+(t%nx+.5)*ts-x,-(D.y0+((t/nx|0)+.5)*ts)-z);return f(a)-f(b);});let n=0;while(city.todo.length&&n++<8){const[ts,nx]=D.btile,t=city.todo[0];if(Math.hypot(D.x0+(t%nx+.5)*ts-x,-(D.y0+((t/nx|0)+.5)*ts)-z)>500)break;cityTile(city.todo.shift());await tick();}city.left=city.todo.length;while(GR.groundUpdate(x,z,q.ground,30))await tick();fill(x,z,q);while(detailUpdate(x,z,q.detail,30)>0)await tick();}
export {resize,draw,setSky,sky,G,U,D,terrain,zoneAt,lights,glows,P};
