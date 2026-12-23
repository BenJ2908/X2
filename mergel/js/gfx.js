// Renderer core: shared light model, sky, day cycle, shadow maps, night light map, glow sprites.
import * as T from '../vendor/three.module.min.js';
import {TEX} from './tex.js';
export {T};
const v=(x)=>({value:x}),V3=(a=0,b=0,c=0)=>v(new T.Vector3(a,b,c)),V4=(a=0,b=0,c=0,d=0)=>v(new T.Vector4(a,b,c,d));
export const U={uSun:V3(0,1,0),uSunC:V3(),uSkyA:V3(),uGndA:V3(),uZen:V3(),uHor:V3(),uGlow:V3(),uFogP:V4(.00055,0,.012,.98),uEnv:V4(),uTime:v(0),uExpo:v(1),
 uShA:v(null),uShB:v(null),uShMA:v(new T.Matrix4()),uShMB:v(new T.Matrix4()),uShP:V4(),uSvf:v(null),uSvfR:V4(),uLm:v(null),uLmR:V4(),uGl:v(null),uGlR:V4(),uSurf:v(null),uFac:v(null),uNoise:v(null),uCloud:V4(.45,0,0,0),uEye:V3(),uFoc:V4(),uFocD:v(0),uLampC:V3(1,.94,.84),uDayC:V3()};
export const HEAD=`precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec3 cameraPosition;uniform float uTime;uniform vec4 uEnv;
`;
export const LIGHT=`
uniform vec3 uSun,uSunC,uSkyA,uGndA,uZen,uHor,uGlow,uLampC,uDayC;uniform vec4 uFogP,uShP,uSvfR,uLmR,uGlR;uniform float uExpo;
// whatever stands between the camera and the player (uFoc, radius w) becomes see-through, and so does what touches the lens; w<0: nothing does
uniform vec4 uFoc;uniform float uFocD;
void peek(vec3 p){if(uFoc.w<0.)return;vec3 q=p-cameraPosition;float ns=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),l=length(q);if(l<1.3&&ns>smoothstep(.45,1.3,l))discard;if(uFoc.w==0.)return;vec3 d=normalize(uFoc.xyz-cameraPosition);float t=dot(q,d);if(t<0.||t>uFocD)return;float r=length(q-d*t)/uFoc.w;if(r<1.&&ns>mix(.14,1.,smoothstep(.5,1.,r)))discard;}
uniform mat4 uShMA,uShMB;uniform sampler2DShadow uShA,uShB;uniform sampler2D uSvf,uLm,uGl,uNoise;
vec3 lin(vec3 c){return c*c*(c*.305+.682)+c*.0125;}
vec3 skyCol(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(h,.42));float s=max(dot(d,uSun),0.);float lo=exp(-h*4.5);c+=uGlow*(pow(s,5.)*.45*lo+pow(s,40.)*.7);return c;}
float pcf(sampler2DShadow m,vec3 c,float t){
#if SHQ>1
 float s=texture(m,c)*.24;s+=texture(m,vec3(c.xy+vec2(t,t*.4),c.z))*.19;s+=texture(m,vec3(c.xy+vec2(-t*.4,t),c.z))*.19;s+=texture(m,vec3(c.xy+vec2(-t,-t*.4),c.z))*.19;s+=texture(m,vec3(c.xy+vec2(t*.4,-t),c.z))*.19;return s;
#else
 return texture(m,c);
#endif
}
float shadow(vec3 p,vec3 n){
#if SHQ>0
 float k=1.-clamp(dot(n,uSun),0.,1.);
 vec3 a=(uShMA*vec4(p+n*uShP.x*(.6+1.6*k),1.)).xyz;vec2 d=abs(a.xy-.5);float m=max(d.x,d.y);
 float s=1.;vec3 b=(uShMB*vec4(p+n*uShP.y*(.6+1.6*k),1.)).xyz;vec2 e=abs(b.xy-.5);float mb=max(e.x,e.y);
 float far=mb<.495?mix(pcf(uShB,b,uShP.w),1.,smoothstep(.42,.495,mb)):1.;
 if(m<.49){s=pcf(uShA,a,uShP.z);s=min(s,mix(1.,far,step(.0,-1.)));s=mix(s,far,smoothstep(.40,.49,m));}else s=far;return s;
#else
 return 1.;
#endif
}
float svf(vec3 p,vec3 n,float hg){float s=texture(uSvf,((p.xz+n.xz*1.6)-uSvfR.xy)*uSvfR.zw).r;return mix(s,1.,clamp(hg/17.,0.,1.)*(.35+.65*clamp(n.y+.6,0.,1.)));}
vec3 lamps(vec3 p,vec3 n,float hg){vec2 q=((p.xz+n.xz*.9)-uLmR.xy)*uLmR.z;vec3 g=texture(uGl,((p.xz+n.xz*2.)-uGlR.xy)*uGlR.zw).rgb*.8*uEnv.w;float m=max(abs(q.x),abs(q.y));vec3 c=g;if(m<.5){c=mix(texture(uLm,q+.5).rgb*2.4,g,smoothstep(.40,.5,m));}
 float f=hg<0.?1.:exp(-max(hg-3.6,0.)*.42)*(.74+.26*n.y);return c*f;}
// hg below -99: inside a room. The number holds the light there: lamps (0..31) + daylight (0..31) * 32, 16 = normal
vec3 lit(vec3 alb,vec3 n,vec3 p,float hg,float ao){if(hg<-99.){float q=-100.-hg,nl=dot(n,uSun);return alb*(uLampC*(mod(q,32.)/16.*(.72+.34*n.y))+uDayC*(floor(q/32.)/16.*(.82+.24*n.y))+(nl>0.?uSunC*nl*shadow(p,n):vec3(0.)))*ao;}if(hg<-15.)return alb*(vec3(.95,.80,.56)*(.62+.25*n.y)+lamps(p,n,0.)*.5);float nl=dot(n,uSun);float sh=nl>0.?shadow(p,n):0.;float sv=svf(p,n,hg)*ao;
 vec3 am=mix(uGndA,uSkyA,n.y*.5+.5)*(sv*.8+.2);vec3 bounce=uSunC*(.055*(1.-n.y*.6)*sv+.088*(1.-sv));
 return alb*(uSunC*max(nl,0.)*sh+am+bounce+lamps(p,n,hg)*ao);}
vec3 fogged(vec3 c,vec3 p){vec3 d=p-cameraPosition;float l=length(d);d/=max(l,1e-4);float hh=(1.-exp(-(p.y-cameraPosition.y)*uFogP.z))/max(abs((p.y-cameraPosition.y)*uFogP.z),1e-4);hh=abs(p.y-cameraPosition.y)<.5?1.:abs(hh)*1.;float f=1.-exp(-l*uFogP.x*clamp(hh*exp(-max(cameraPosition.y,0.)*uFogP.z*.35),.15,1.6));f=min(f*f*(.65+.35*f)+f*.12,uFogP.w);vec3 h=skyCol(normalize(vec3(d.x,max(d.y,0.)*.4+.015,d.z)));return mix(c,h,f);}
vec3 tone(vec3 c){c*=uExpo;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec4 fin(vec3 c,vec3 p){vec3 t=tone(fogged(c,p));return vec4(t+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.006,1.);}
`;
export const SHQ={v:2};
const mats=[];
/** material with the shared light model; extra uniforms are own, the rest are shared by reference */
export function mat(vs,fs,uni={},o={}){
  const u={...uni};for(const k in U)if(!(k in u))u[k]=U[k];
  const def=`#define SHQ ${o.noShadow?0:SHQ.v}\n`+Object.entries(o.def||{}).map(([k,x])=>`#define ${k} ${x}\n`).join('');
  const m=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:def+HEAD+vs,fragmentShader:def+HEAD+(o.plain?'':LIGHT)+'out vec4 o;\n'+fs,uniforms:u,side:o.side??T.FrontSide,transparent:!!o.blend,depthWrite:o.depthWrite??!o.blend,depthTest:o.depthTest??true});
  if(o.blend==='add'){m.blending=T.CustomBlending;m.blendSrc=T.OneFactor;m.blendDst=T.OneFactor;m.blendEquation=T.AddEquation;}
  else if(o.blend==='pre'){m.blending=T.CustomBlending;m.blendSrc=T.OneFactor;m.blendDst=T.OneMinusSrcAlphaFactor;m.blendEquation=T.AddEquation;}
  if(o.offset){m.polygonOffset=true;m.polygonOffsetFactor=o.offset;m.polygonOffsetUnits=o.offset;}
  mats.push(m);return m;
}
export const DEPTH_FS='void main(){o=vec4(1.);}';
export const G={scene:new T.Scene(),shN:new T.Scene(),shF:new T.Scene(),cam:new T.PerspectiveCamera(60,1,.12,9000),r:null,q:null};
for(const s of [G.scene,G.shN,G.shF])s.matrixWorldAutoUpdate=true;
/** register a caster: twins share geometry and matrices */
export function cast(m,dm,near=true,far=false){m.userData.tw=[];for(const[on,s] of [[near,G.shN],[far,G.shF]])if(on){const t=new T.Mesh(m.geometry,dm);t.matrixAutoUpdate=false;t.matrixWorldAutoUpdate=false;t.matrix=m.matrix;t.matrixWorld=m.matrixWorld;t.frustumCulled=m.frustumCulled;t.visible=m.visible;s.add(t);m.userData.tw.push(t);}return m;}
export function show(m,b){if(m.visible===b)return;m.visible=b;const t=m.userData.tw;if(t)for(const x of t)x.visible=b;}
export function drop(m){m.parent&&m.parent.remove(m);const t=m.userData.tw;if(t)for(const x of t)x.parent&&x.parent.remove(x);m.geometry.dispose();}
export function still(m){m.matrixAutoUpdate=false;m.updateMatrix();m.updateMatrixWorld(true);m.matrixWorldAutoUpdate=false;return m;}
// ---- shadow maps
class Sh{constructor(n){this.n=n;const d=new T.DepthTexture(n,n,T.UnsignedIntType);d.compareFunction=T.LessEqualCompare;d.minFilter=d.magFilter=T.LinearFilter;this.rt=new T.WebGLRenderTarget(n,n,{format:T.RedFormat,type:T.UnsignedByteType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,depthTexture:d});this.cam=new T.OrthographicCamera(-1,1,1,-1,1,2000);this.m=new T.Matrix4();this.c=new T.Vector3(1e9);}
 render(r,scene,center,R,depth,out,dir){const c=this.cam;c.left=c.bottom=-R;c.right=c.top=R;c.near=1;c.far=depth*2;c.updateProjectionMatrix();
  const z=dir,x=new T.Vector3(0,1,0).cross(z);if(x.lengthSq()<1e-4)x.set(1,0,0);x.normalize();const y=z.clone().cross(x),t=2*R/this.n;
  const a=Math.round(center.dot(x)/t)*t,b=Math.round(center.dot(y)/t)*t,d=center.dot(z);const p=new T.Vector3().addScaledVector(x,a).addScaledVector(y,b).addScaledVector(z,d);
  c.matrixAutoUpdate=false;c.matrix.makeBasis(x,y,z).setPosition(p.x+z.x*depth,p.y+z.y*depth,p.z+z.z*depth);c.matrixWorld.copy(c.matrix);c.matrixWorldInverse.copy(c.matrix).invert();c.matrixWorldAutoUpdate=false;
  r.setRenderTarget(this.rt);r.clear();r.render(scene,c);r.setRenderTarget(null);
  out.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);this.c.copy(center);this.R=R;}}
// ---- light sprites (used by the night map and by the glow pass)
const MAXL=1400;
function sprites(vs,fs,o,n=MAXL){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4),b=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);b.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',a);g.setAttribute('iB',b);g.instanceCount=0;const m=new T.Mesh(g,mat(vs,fs,o.u||{},{plain:o.plain,blend:'add',depthTest:o.dt,depthWrite:false,noShadow:1}));m.frustumCulled=false;return m;}
const LV=`in vec3 position;in vec4 iA,iB;out vec2 u;out vec3 c;flat out float k;uniform vec4 uR;void main(){u=position.xy;k=iB.w;float a=floor(iB.w/8.)*.02454369;vec2 q=position.xy*iA.z;k=mod(iB.w,8.);if(k>.5)q=vec2(position.x*.5+.5,position.y*.42)*iA.z;q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;c=iB.rgb;vec2 p=(iA.xy+q-uR.xy)*uR.zw;gl_Position=vec4(p*2.,0.,1.);}`;
const LF=`in vec2 u;in vec3 c;flat in float k;void main(){float a;if(k<.5){float r=dot(u,u);a=max(1.-r,0.);a=a*a*(.55+.45*a);}else{float x=u.x*.5+.5;float w=u.y/(.16+.95*x);a=max(1.-w*w,0.);a*=a*smoothstep(0.,.07,x)*(1.-x)*(1.-x)*1.5;}o=vec4(c*a,1.);}`;
export const lights={n:0,a:null,b:null,add(x,z,r,R,Gc,B,ang=-1){if(this.n>=MAXL)return;const i=this.n++*4,A=this.a,b=this.b;A[i]=x;A[i+1]=z;A[i+2]=r;b[i]=R;b[i+1]=Gc;b[i+2]=B;b[i+3]=ang<0?0:Math.round((ang/(Math.PI*2)%1+1)%1*256)*8+1;}};
export const glows={n:0,a:null,b:null,add(x,y,z,s,R,Gc,B){if(this.n>=MAXL)return;const i=this.n++*4,A=this.a,b=this.b;A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=s;b[i]=R;b[i+1]=Gc;b[i+2]=B;}};
// ---- sky
const SKY_V=`in vec3 position;out vec3 d;uniform mat4 uInv;void main(){vec4 a=uInv*vec4(position.xy,1.,1.);d=a.xyz/a.w-cameraPosition;gl_Position=vec4(position.xy,1.,1.);}`;
const SKY_F=`in vec3 d;uniform vec4 uCloud;uniform vec3 uMoon;
float sh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 r=normalize(d);vec3 c=skyCol(r);float up=max(r.y,0.);
 if(uEnv.x>.05){vec2 s=vec2(atan(r.z,r.x)*95.,r.y*120.);vec2 i=floor(s);float h=sh(i);vec2 f=fract(s)-.5-(vec2(sh(i+3.),sh(i+7.))-.5)*.7;float st=smoothstep(.12,.0,length(f*vec2(1.-up*.7,1.)))*step(.972,h);c+=st*uEnv.x*(.25+.75*sh(i+1.))*vec3(.9,.95,1.)*smoothstep(.02,.25,r.y);
  float m=dot(r,uMoon);c+=vec3(.95,.95,.88)*smoothstep(.99965,.99975,m)*uEnv.x+vec3(.10,.12,.17)*pow(max(m,0.),300.)*uEnv.x;}
 float su=dot(r,uSun);if(uEnv.x<.6)c+=uSunC*smoothstep(.99985,.99993,su)*9.*(1.-uCloud.x*.6);
 if(r.y>.005){vec2 p=r.xz/(r.y+.085)*.055+uTime*vec2(.00042,.00016)+cameraPosition.xz*.00001;float n=texture(uNoise,p).r*.62+texture(uNoise,p*3.1+.37).g*.28+texture(uNoise,p*9.7).b*.10;float cv=1.-uCloud.x;float a=smoothstep(cv*.62+.13,cv*.62+.34,n);vec2 sd=normalize(uSun.xz+1e-4)*.012;float n2=texture(uNoise,p+sd).r*.62+texture(uNoise,(p+sd)*3.1+.37).g*.28;float lt=clamp(.62+(n-n2-.07)*3.2,.0,1.3);
  vec3 cl=uSunC*(.16+.17*lt)*(1.-uCloud.x*.35)+uSkyA*(.62+.35*lt)+uGlow*.22*pow(max(su,0.),6.);cl*=1.-.40*smoothstep(.5,.95,n)*uCloud.x;c=mix(c,cl,a*smoothstep(.0,.16,r.y)*.94);}
 o=vec4(tone(c)+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.008,1.);}`;
// palette by sun height (sine): zenith, horizon, sun, ambient up, ambient down, glow, exposure
const K=[
 [-.35,[.0045,.0085,.022],[.016,.022,.042],[.05,.07,.13],[.145,.175,.262],[.074,.079,.100],[0,0,0],1.45],
 [-.14,[.010,.018,.052],[.055,.052,.085],[.05,.06,.11],[.150,.173,.268],[.074,.076,.096],[.05,.025,.02],1.36],
 [-.03,[.045,.085,.235],[.50,.27,.20],[.30,.13,.08],[.205,.225,.345],[.09,.083,.085],[.75,.32,.12],1.10],
 [.05,[.10,.19,.46],[.92,.52,.27],[2.2,1.0,.42],[.30,.33,.47],[.13,.11,.09],[1.1,.55,.22],.92],
 [.18,[.13,.28,.64],[.80,.70,.56],[3.2,2.1,1.22],[.42,.50,.68],[.20,.175,.14],[.75,.5,.28],.78],
 [.42,[.125,.30,.72],[.58,.70,.84],[3.75,3.1,2.35],[.50,.62,.86],[.25,.23,.19],[.45,.38,.28],.70],
 [.95,[.11,.28,.72],[.52,.68,.88],[4.0,3.55,2.95],[.54,.68,.94],[.27,.255,.22],[.35,.32,.26],.66]];
const mix3=(a,b,t,o)=>o.set(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t);
export const sky={hour:15.5,cloud:.42,wet:0,snow:0,rain:0,el:0,night:0};
export function setSky(){
  const h=sky.hour,day=(h-6.6)/(20.1-6.6),a=day*Math.PI,el=Math.sin(a)*.86+(day<0||day>1?0:0);
  // sun arc: rises east, culminates south, sets west
  const s=U.uSun.value,isDay=el>-.06&&day>-.06&&day<1.06;const az=(day-.5)*Math.PI*1.02;
  s.set(Math.sin(az),Math.max(el,-.4),Math.cos(az)*.62);const e=day<-.02||day>1.02?Math.max(-.4,-Math.min(Math.abs(day<0?day:day-1),Math.abs(day<0?day+1.78:day-1.78))*2.2):el;sky.el=e;
  let i=0;while(i<K.length-2&&e>K[i+1][0])i++;const p=K[i],q=K[i+1],t=Math.min(1,Math.max(0,(e-p[0])/(q[0]-p[0])));
  mix3(p[1],q[1],t,U.uZen.value);mix3(p[2],q[2],t,U.uHor.value);mix3(p[3],q[3],t,U.uSunC.value);mix3(p[4],q[4],t,U.uSkyA.value);mix3(p[5],q[5],t,U.uGndA.value);mix3(p[6],q[6],t,U.uGlow.value);U.uExpo.value=p[7]+(q[7]-p[7])*t;
  if(e<-.035){s.set(-.45,.72,.38);}                                   // moonlight
  else s.y=Math.max(s.y,.045);
  s.normalize();sky.night=Math.min(1,Math.max(0,(-e+.02)/.13));
  // overcast
  const c=Math.max(0,(sky.cloud-.55)/.45),lum=(w)=>w.x*.3+w.y*.55+w.z*.15,g=(w,k,m=1)=>{const l=lum(w);w.set(w.x+(l-w.x)*k,w.y+(l*1.02-w.y)*k,w.z+(l*1.08-w.z)*k).multiplyScalar(m);};
  g(U.uZen.value,c*.85,1+c*.55);g(U.uHor.value,c*.8,1-c*.22);g(U.uSunC.value,c*.5,1-c*.86);g(U.uSkyA.value,c*.7,1+c*.18);g(U.uGlow.value,c*.5,1-c*.9);
  {const k=1/U.uExpo.value,a=U.uSkyA.value,b=U.uSunC.value;U.uLampC.value.set(1.02*k,.94*k,.83*k);U.uDayC.value.set(a.x+b.x*.16,a.y+b.y*.16,a.z+b.z*.16);}      // lamps look the same all day, daylight follows the sky
  U.uEnv.value.set(sky.night,sky.wet,sky.snow,Math.min(1,Math.max(0,(-e+.10)/.12)));U.uCloud.value.x=sky.cloud;U.uFogP.value.x=(.00034+sky.rain*.0016+sky.snow*.0004+(1-Math.min(1,Math.abs(e)*3))*.00016)*(G.q?G.q.fog:1);
}
export function initGfx(canvas,q){
  G.q=q;SHQ.v=q.shq;const r=G.r=new T.WebGLRenderer({canvas,antialias:q.aa,powerPreference:'high-performance',alpha:false,stencil:false});r.autoClear=false;r.outputColorSpace=T.LinearSRGBColorSpace;r.toneMapping=T.NoToneMapping;r.info.autoReset=false;
  G.sA=new Sh(q.shA);G.sB=new Sh(q.shB);U.uShA.value=G.sA.rt.depthTexture;U.uShB.value=G.sB.rt.depthTexture;
  const mk=(w,h)=>{const t=new T.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:false});t.texture.minFilter=t.texture.magFilter=T.LinearFilter;return t;};
  G.lm=mk(256,256);U.uLm.value=G.lm.texture;G.gl=mk(1075,1500);U.uGl.value=G.gl.texture;
  const lm=G.lmesh=sprites(LV,LF,{plain:1,dt:false,u:{uR:V4()}});lm.geometry.attributes.iA.array;lights.a=lm.geometry.attributes.iA.array;lights.b=lm.geometry.attributes.iB.array;G.lsc=new T.Scene();G.lsc.add(lm);G.ocam=new T.Camera();
  const gm=G.gmesh=sprites(`in vec3 position;in vec4 iA,iB;out vec2 u;out vec3 c;void main(){u=position.xy;vec4 p=viewMatrix*vec4(iA.xyz,1.);float d=-p.z;p.z+=min(.6,d*.2);p.xy+=position.xy*iA.w*(1.+d*.004);c=iB.rgb*clamp(1.6-d*.0016,0.,1.);gl_Position=projectionMatrix*p;}`,`in vec2 u;in vec3 c;void main(){float r=length(u);float a=max(1.-r,0.);a=a*a*a*.55+smoothstep(.16,.05,r)*.8;o=vec4(c*a,1.);}`,{plain:1,dt:true});
  glows.a=gm.geometry.attributes.iA.array;glows.b=gm.geometry.attributes.iB.array;gm.renderOrder=60;G.scene.add(gm);
  const sm=new T.Mesh(new T.PlaneGeometry(2,2),mat(SKY_V,SKY_F,{uInv:v(new T.Matrix4()),uMoon:V3(-.45,.72,.38)},{noShadow:1,depthWrite:false}));sm.material.uniforms.uMoon.value.normalize();sm.material.depthFunc=T.LessEqualDepth;sm.frustumCulled=false;sm.renderOrder=40;G.sky=sm;G.scene.add(sm);
}
export function resize(w,h,dpr){G.r.setPixelRatio(dpr);G.r.setSize(w,h,false);G.cam.aspect=w/h;G.cam.updateProjectionMatrix();}
export function bakeLampMap(list){ // every street lamp into one coarse map, for towers and distance
  const m=G.lmesh,u=m.material.uniforms.uR.value,[x0,y0,x1,y1]=G.box;u.set((x0+x1)/2,-(y0+y1)/2,1/(x1-x0),1/(y1-y0));U.uGlR.value.set(x0,-y1,1/(x1-x0),1/(y1-y0));
  // render targets are bottom-up: v grows with z here because both the write and the read use the same mapping
  G.r.setRenderTarget(G.gl);G.r.setClearColor(0,1);G.r.clear();for(let i=0;i<list.length;i+=MAXL){lights.n=0;for(let k=i;k<Math.min(list.length,i+MAXL);k++){const l=list[k];lights.add(l[0],l[1],l[2]*1.35,l[3]*.42,l[4]*.42,l[5]*.42);}flush(m,lights);G.r.render(G.lsc,G.ocam);}G.r.setRenderTarget(null);lights.n=0;
}
function flush(m,l){const g=m.geometry;g.instanceCount=l.n;for(const k of['iA','iB']){const a=g.attributes[k];a.clearUpdateRanges();a.addUpdateRange(0,l.n*4);a.needsUpdate=true;}}
let fr=0;const last=new T.Vector3(),fc=new T.Vector3(1e9,0,0);
/** one frame: light map, shadow maps, scene */
export function draw(focus){
  const r=G.r,q=G.q;r.info.reset();fr++;U.uEye.value.copy(G.cam.position);
  const R=G.lmR||80,u=G.lmesh.material.uniforms.uR.value,st=2*R/256;const lx=Math.round(focus.x/st)*st,lz=Math.round(focus.z/st)*st;u.set(lx,lz,1/(2*R),1/(2*R));U.uLmR.value.set(lx,lz,1/(2*R),0);
  r.setRenderTarget(G.lm);r.setClearColor(0,1);r.clear();if(lights.n){flush(G.lmesh,lights);r.render(G.lsc,G.ocam);}r.setRenderTarget(null);lights.n=0;
  flush(G.gmesh,glows);G.gmesh.visible=glows.n>0;glows.n=0;
  if(q.shq){const d=U.uSun.value,RN=q.rN,RF=q.rF;U.uShP.value.set(2*RN/q.shA*1.5,2*RF/q.shB*1.6,1.35/q.shA,1.2/q.shB);
    G.sA.render(r,G.shN,focus,RN,260,U.uShMA.value,d);
    if(fc.distanceTo(focus)>RF*.12||last.distanceTo(d)>.012||fr<4||fr%240===0){G.sB.render(r,G.shF,focus,RF,900,U.uShMB.value,d);fc.copy(focus);last.copy(d);}}
  const c=G.cam;c.updateMatrixWorld();const inv=G.sky.material.uniforms.uInv.value;inv.copy(c.projectionMatrix).multiply(c.matrixWorldInverse).invert();
  r.setClearColor(0,1);r.clear();r.render(G.scene,c);
}
export function compileAll(){G.r.compile(G.scene,G.cam);}
