// People: one skinned mesh drawn hundreds of times, bones in a data texture, every movement computed.
// Rest pose stands at the origin looking along +x, y up, right hand at +z.
import {T,G,mat,cast,DEPTH_FS} from './gfx.js';
const NB=13,PV=[[0,.96,0],[0,1.10,0],[0,1.50,0],[0,1.41,-.185],[0,1.135,-.205],[0,1.41,.185],[0,1.135,.205],[0,.93,-.088],[.0,.50,-.092],[-.01,.085,-.092],[0,.93,.088],[.0,.50,.092],[-.01,.085,.092]],PA=[-1,0,1,1,3,1,5,0,7,8,0,10,11];
// regions: 0 skin 1 hair 2 top 3 bottom 4 shoes 5 accent 6 lower sleeve 7 lower leg 8 shirt/white
export const F={HAIR:1,LONG:2,BUN:3,CAP:4,BEANIE:5,SKIRT:6,COAT:7,PACK:8,BAG:9,BEARD:10,SCARF:11,BROLLY:12,SHORTS:13,TEE:14,HOOD:15,APRON:16,TOPHAT:17,WILD:18};
export const bit=(...a)=>a.reduce((s,k)=>s+2**k,0);
class HB{constructor(lo){this.lo=lo;this.p=[];this.n=[];this.s=[];this.t=[];this.i=[];}
  v(p,n,b0,b1,w,reg,part){this.p.push(...p);const l=Math.hypot(...n)||1;this.n.push(n[0]/l*127,n[1]/l*127,n[2]/l*127,0);this.s.push(b0,b1,Math.round(w*255),0);this.t.push(reg,part,0,0);return this.p.length/3-1;}
  /** rings: [cx,cy,cz, half depth(x), half width(z), bone0, bone1, weight0, region] */
  loft(R0,n,part,o={}){if(this.lo)n=n>9?7:n>6?5:4;const R=[],at=[];R0.forEach((r,k)=>{if(k&&R0[k-1][8]!==r[8]){const c=r.slice();c[8]=R0[k-1][8];R.push(c);}at[k]=R.length;R.push(r);});if(o.caps)o.caps=o.caps.map(([k,u])=>[at[k],u]);const f=[];const pw=o.sq||1;for(let k=0;k<R.length;k++){const r=R[k],row=[];for(let j=0;j<=n;j++){const a=j/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a),q=(v)=>Math.sign(v)*Math.pow(Math.abs(v),pw);const x=q(c)*r[3],z=q(s)*r[4];const A=R[Math.max(0,k-1)],B=R[Math.min(R.length-1,k+1)];const dy=B[1]-A[1]||1e-4,dr=((B[3]-A[3])*Math.abs(c)+(B[4]-A[4])*Math.abs(s)),sg=dy<0?-1:1;row.push(this.v([r[0]+x,r[1],r[2]+z],[c/Math.max(r[3],.004)*.05,-dr/Math.abs(dy)*sg*.8*(.05/Math.max(.02,(r[3]+r[4])/2)),s/Math.max(r[4],.004)*.05],r[5],r[6],r[7],r[8],part));}f.push(row);}
    for(let k=0;k<R.length-1;k++)for(let j=0;j<n;j++){const a=f[k][j],b=f[k][j+1],c=f[k+1][j+1],d=f[k+1][j];if(R[k+1][1]>=R[k][1])this.i.push(a,d,c,a,c,b);else this.i.push(a,c,d,a,b,c);}
    for(const[k,up]of o.caps||[]){const r=R[k],c=this.v([r[0],r[1]+(o.dome||0)*up,r[2]],[0,up,0],r[5],r[6],r[7],r[8],part);for(let j=0;j<n;j++){const a=f[k][j],b=f[k][j+1];up>0?this.i.push(c,b,a):this.i.push(c,a,b);}}return f;}
  ball(x,y,z,rx,ry,rz,b,reg,part,n=7,y0=-1,y1=1){const R=[];const m=5;for(let k=0;k<=m;k++){const v=y0+(y1-y0)*k/m,q=Math.sqrt(Math.max(0,1-v*v));R.push([x,y+v*ry,z,Math.max(.002,rx*q),Math.max(.002,rz*q),b,b,1,reg]);}this.loft(R,n,part);}
  /** a piece of cloth over the front: rings [cx,cy, depth(x), half width(z), half angle, bone0, bone1, weight0] */
  drape(R,n,reg,part){if(this.lo)n=3;const f=R.map(([cx,cy,rx,rz,h,b0,b1,w])=>Array.from({length:n+1},(_,j)=>{const a=(j/n*2-1)*h,c=Math.cos(a),s=Math.sin(a);return this.v([cx+rx*c,cy,rz*s],[c/rx,.6,s/rz],b0,b1,w,reg,part);}));for(let k=0;k<R.length-1;k++)for(let j=0;j<n;j++){const a=f[k][j],b=f[k][j+1],c=f[k+1][j+1],d=f[k+1][j];this.i.push(a,d,c,a,c,b);}}
  box(x,y,z,sx,sy,sz,b,reg,part){for(const[a,u,v]of[[0,1,2],[1,2,0],[2,0,1]])for(const s of[1,-1]){const o=[],S=[sx/2,sy/2,sz/2],c=[x,y,z];for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const P=[0,0,0],N=[0,0,0];P[a]=c[a]+S[a]*s;P[u]=c[u]+S[u]*p*s;P[v]=c[v]+S[v]*q;N[a]=s;o.push(this.v(P,N,b,b,1,reg,part));}this.i.push(o[0],o[1],o[2],o[0],o[2],o[3]);}}
}
function build(lo){const h=new HB(lo);
  // trunk
  h.loft([[0,.845,0,.075,.10,0,0,1,3],[0,.88,0,.110,.150,0,0,1,3],[-.005,.96,0,.118,.168,0,0,1,3],[-.002,1.02,0,.112,.155,0,1,.7,2],[0,1.10,0,.104,.142,0,1,.4,2],[.002,1.20,0,.112,.152,1,1,1,2],[.006,1.30,0,.122,.170,1,1,1,2],[.0,1.38,0,.112,.176,1,1,1,2],[-.004,1.43,0,.088,.150,1,1,1,2],[-.004,1.465,0,.062,.085,1,1,1,2],[0,1.485,0,.056,.060,1,1,1,8]],12,0,{caps:[[0,-1]]});
  h.loft([[0,1.455,0,.050,.050,1,1,1,0],[.004,1.50,0,.047,.048,1,2,.5,0],[.010,1.555,0,.050,.050,2,2,1,0]],8,0);
  // head: jaw, cheeks, skull
  h.loft([[.022,1.512,0,.034,.028,2,2,1,0],[.018,1.530,0,.066,.050,2,2,1,0],[.012,1.560,0,.083,.064,2,2,1,0],[.006,1.600,0,.094,.073,2,2,1,0],[.0,1.645,0,.100,.077,2,2,1,0],[-.004,1.690,0,.096,.074,2,2,1,0],[-.006,1.725,0,.078,.060,2,2,1,0],[-.008,1.748,0,.045,.036,2,2,1,0]],12,30,{caps:[[0,-1],[7,1]],dome:.008});
  h.loft([[.098,1.586,0,.017,.016,2,2,1,0],[.099,1.60,0,.014,.012,2,2,1,0],[.090,1.635,0,.010,.008,2,2,1,0]],5,0,{caps:[[0,-1]]});for(const s of[-1,1])h.ball(-.004,1.612,.076*s,.017,.028,.010,2,0,0,5);
  // hair and hats
  h.loft([[-.058,1.560,0,.050,.066,2,2,1,1],[-.030,1.600,0,.080,.080,2,2,1,1],[-.018,1.655,0,.098,.086,2,2,1,1],[-.004,1.688,0,.106,.085,2,2,1,1],[-.004,1.728,0,.094,.074,2,2,1,1],[-.008,1.762,0,.056,.046,2,2,1,1]],10,1,{caps:[[5,1]],dome:.008});
  h.loft([[-.080,1.40,0,.035,.100,2,1,.55,1],[-.076,1.48,0,.048,.105,2,2,1,1],[-.046,1.56,0,.072,.094,2,2,1,1],[-.022,1.64,0,.102,.090,2,2,1,1],[-.006,1.69,0,.108,.086,2,2,1,1],[-.004,1.73,0,.095,.075,2,2,1,1],[-.008,1.764,0,.056,.046,2,2,1,1]],10,2,{caps:[[0,-1],[6,1]],dome:.008});
  h.loft([[-.050,1.575,0,.062,.078,2,2,1,1],[-.022,1.64,0,.098,.086,2,2,1,1],[-.004,1.69,0,.106,.084,2,2,1,1],[-.004,1.73,0,.094,.074,2,2,1,1],[-.008,1.762,0,.056,.046,2,2,1,1]],10,3,{caps:[[4,1]],dome:.008});h.ball(-.115,1.70,0,.042,.042,.042,2,1,3);
  h.loft([[-.004,1.672,0,.108,.088,2,2,1,5],[-.004,1.715,0,.108,.088,2,2,1,5],[-.010,1.762,0,.088,.074,2,2,1,5],[-.012,1.782,0,.040,.035,2,2,1,5]],10,4,{caps:[[3,1]]});h.loft([[.132,1.668,0,.068,.070,2,2,1,5],[.128,1.680,0,.066,.068,2,2,1,5]],8,4,{caps:[[0,-1],[1,1]]});
  h.loft([[-.010,1.640,0,.106,.092,2,2,1,5],[-.006,1.700,0,.112,.092,2,2,1,5],[-.008,1.755,0,.090,.076,2,2,1,5],[-.010,1.800,0,.040,.036,2,2,1,5]],10,5,{caps:[[3,1]],dome:.012});
  h.loft([[-.004,1.700,0,.150,.135,2,2,1,5],[-.004,1.712,0,.150,.135,2,2,1,5]],12,17,{caps:[[0,-1],[1,1]]});h.loft([[-.004,1.70,0,.100,.086,2,2,1,5],[-.004,1.90,0,.104,.090,2,2,1,5]],12,17,{caps:[[1,1]]});
  h.loft([[.040,1.478,0,.034,.028,2,2,1,1],[.036,1.494,0,.056,.045,2,2,1,1],[.029,1.516,0,.073,.057,2,2,1,1],[.020,1.540,0,.082,.063,2,2,1,1],[.014,1.552,0,.079,.061,2,2,1,1]],10,10,{caps:[[0,-1]]});
  for(const[x,y,z,a,b,c]of[[-.030,1.625,.088,.050,.050,.034],[-.055,1.690,.082,.050,.040,.040],[-.095,1.650,.045,.044,.062,.050],[-.012,1.672,.098,.034,.032,.026],[-.070,1.590,.062,.040,.044,.036]])for(const q of[-1,1])h.ball(x,y+(q>0?.006:0),z*q,a,b,c*(q>0?1.08:.96),2,1,18,6);h.ball(-.112,1.700,0,.036,.044,.060,2,1,18,6);
  // arms and hands
  for(const s of[-1,1]){const u=s<0?3:5,l=u+1;h.loft([[0,1.456,.138*s,.020,.022,1,u,.6,2],[0,1.447,.150*s,.042,.040,1,u,.5,2],[0,1.425,.166*s,.055,.050,1,u,.25,2],[0,1.385,.180*s,.057,.050,u,u,1,2],[0,1.31,.190*s,.051,.046,u,u,1,2],[0,1.22,.195*s,.045,.042,u,u,1,2],[-.004,1.16,.198*s,.043,.040,u,l,.7,6],[0,1.11,.200*s,.042,.039,u,l,.25,6],[.004,1.02,.203*s,.038,.036,l,l,1,6],[.006,.905,.206*s,.031,.029,l,l,1,6]],8,0,{caps:[[0,1]]});
    h.loft([[.008,.915,.212*s,.026,.022,l,l,1,0],[.010,.875,.212*s,.036,.020,l,l,1,0],[.012,.835,.210*s,.038,.021,l,l,1,0],[.014,.79,.206*s,.028,.018,l,l,1,0],[.014,.765,.203*s,.012,.010,l,l,1,0]],7,0,{caps:[[4,-1]]});h.loft([[.040,.872,.205*s,.012,.012,l,l,1,0],[.054,.835,.200*s,.010,.010,l,l,1,0]],5,0,{caps:[[1,-1]]});
    // legs and shoes
    const t=s<0?7:10,k=t+1,f=t+2;h.loft([[-.004,.955,.078*s,.100,.084,0,t,.6,3],[-.002,.88,.090*s,.094,.082,t,t,1,3],[.002,.76,.092*s,.080,.074,t,t,1,3],[.004,.60,.093*s,.064,.060,t,t,1,3],[.006,.52,.093*s,.058,.055,t,k,.6,7],[.002,.45,.093*s,.055,.052,t,k,.15,7],[-.008,.35,.093*s,.056,.050,k,k,1,7],[-.008,.20,.093*s,.042,.040,k,k,1,7],[-.006,.095,.093*s,.040,.038,k,k,1,7]],9,0);
    h.loft([[.052,.0,.096*s,.138,.046,f,f,1,4],[.052,.028,.096*s,.140,.047,f,f,1,4],[.030,.062,.095*s,.112,.045,f,f,1,4],[-.008,.100,.094*s,.056,.044,f,k,.6,4],[-.010,.130,.093*s,.050,.043,k,k,1,4]],9,0,{caps:[[0,-1]]});}
  h.box(.022,.800,.183,.074,.150,.010,6,9,19);                              // phone in the right hand
  // skirt, coat, bags, scarf, umbrella
  h.loft([[0,1.05,0,.114,.152,0,0,1,3],[0,.95,0,.130,.180,0,0,1,3],[.004,.80,0,.150,.196,0,0,1,3],[.008,.60,0,.176,.214,0,0,1,3]],12,6);h.loft([[.008,.60,0,.170,.206,0,0,1,3],[.004,.80,0,.144,.190,0,0,1,3]],12,6);
  h.loft([[0,1.36,0,.126,.182,1,1,1,2],[0,1.20,0,.124,.164,1,1,1,2],[0,1.06,0,.120,.158,0,1,.6,2],[0,.94,0,.136,.182,0,0,1,2],[.004,.76,0,.152,.196,0,0,1,2],[.006,.62,0,.160,.204,0,0,1,2]],12,7);h.loft([[.006,.62,0,.154,.196,0,0,1,2],[.004,.80,0,.140,.184,0,0,1,2]],12,7);
  h.loft([[-.175,1.08,0,.070,.120,1,1,1,5],[-.185,1.14,0,.085,.135,1,1,1,5],[-.180,1.30,0,.082,.130,1,1,1,5],[-.165,1.40,0,.060,.105,1,1,1,5],[-.150,1.43,0,.030,.070,1,1,1,5]],9,8,{caps:[[0,-1],[4,1]],sq:.7});
  h.box(-.02,.92,.235,.30,.26,.09,0,5,9);h.loft([[.09,1.0,.16,.012,.02,1,1,1,5],[.128,1.2,.05,.012,.02,1,1,1,5],[.075,1.42,-.09,.012,.02,1,1,1,5]],4,9);
  h.loft([[0,1.435,0,.092,.098,1,1,1,5],[.004,1.465,0,.096,.098,1,1,1,5],[.004,1.50,0,.084,.082,1,2,.6,5],[.004,1.52,0,.066,.066,1,2,.5,5]],10,11,{caps:[[3,1]]});h.box(.115,1.33,.03,.03,.22,.075,1,5,11);
  h.loft([[-.045,1.42,0,.080,.110,1,1,1,2],[-.055,1.48,0,.080,.105,1,1,1,2],[-.050,1.53,0,.050,.080,1,1,1,2]],9,15,{caps:[[2,1]]});
  h.drape([[.008,.645,.186,.224,.92,0,0,1],[.004,.80,.164,.208,1.0,0,0,1],[0,.95,.143,.192,1.08,0,0,1],[0,1.03,.130,.168,1.12,0,1,.7],[0,1.045,.128,.166,.72,0,1,.6],[0,1.10,.121,.156,.70,0,1,.4],[.002,1.20,.126,.164,.66,1,1,1],[.006,1.31,.135,.180,.58,1,1,1]],8,8,16);for(const q of[-1,1])h.loft([[.128,1.29,.092*q,.006,.011,1,1,1,8],[.112,1.38,.086*q,.006,.011,1,1,1,8],[.060,1.462,.066*q,.008,.010,1,1,1,8]],4,16);h.drape([[0,1.015,.140,.185,Math.PI,0,1,.75],[0,1.045,.138,.180,Math.PI,0,1,.6]],14,8,16);
  h.loft([[.24,1.05,.21,.010,.010,1,1,1,8],[.10,2.13,.10,.010,.010,1,1,1,8]],5,12);{const c=[.10,2.16,.10];h.loft([[c[0],1.90,c[2],.56,.56,1,1,1,5],[c[0],2.03,c[2],.42,.42,1,1,1,5],[c[0],2.11,c[2],.22,.22,1,1,1,5],[c[0],2.14,c[2],.01,.01,1,1,1,5]],10,12);h.loft([[c[0],2.13,c[2],.01,.01,1,1,1,5],[c[0],2.10,c[2],.22,.22,1,1,1,5],[c[0],2.02,c[2],.42,.42,1,1,1,5],[c[0],1.90,c[2],.56,.56,1,1,1,5]],10,12);}
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(h.p,3));g.setAttribute('aN',new T.BufferAttribute(new Int8Array(h.n.map(x=>Math.round(x))),4,true));g.setAttribute('aS',new T.BufferAttribute(new Uint8Array(h.s),4,false));g.setAttribute('aT',new T.BufferAttribute(new Uint8Array(h.t),4,false));g.setIndex(h.i);return g;}
const SK=`in vec3 position;in vec4 aN;in vec4 aS;in vec4 aT;in vec4 iA,iB,iC,iD;uniform sampler2D uB;
mat4x3 bn(float b){int x=int(b)*3,y=int(iB.w);vec4 r0=texelFetch(uB,ivec2(x,y),0),r1=texelFetch(uB,ivec2(x+1,y),0),r2=texelFetch(uB,ivec2(x+2,y),0);return transpose(mat3x4(r0,r1,r2));}
bool on(float k){if(k<.5||k>29.5)return true;return mod(floor(iB.z/exp2(k)),2.)>.5;}
vec3 skin(out mat4x3 m){float w=aS.z/255.;m=bn(aS.x)*w+bn(aS.y)*(1.-w);vec3 p=position;float fw=iB.y;p.z*=mix(1.,fw,smoothstep(1.02,1.24,p.y)*step(p.y,1.50));p.x*=mix(1.,.5+.5*fw,step(p.y,1.45)*step(.9,p.y));return m*vec4(p,1.);}
vec3 place(vec3 p){float c=cos(iA.w),s=sin(iA.w);return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)*iB.x+iA.xyz;}`;
const VS=SK+`out vec3 vP,vN,vF;flat out vec3 vC,vH;flat out vec2 vK;
vec3 un(float f){return vec3(floor(f/65536.),floor(mod(f,65536.)/256.),mod(f,256.))/255.;}
void main(){if(!on(aT.y)||(aT.y>29.5&&false)){gl_Position=vec4(2.,2.,2.,1.);vP=vN=vF=vC=vH=vec3(0.);vK=vec2(0.);return;}
 mat4x3 m;vec3 p=skin(m);float c=cos(iA.w),s=sin(iA.w);vec3 n=mat3(m)*aN.xyz;vN=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vP=place(p);float r=aT.x;float tee=mod(floor(iB.z/exp2(14.)),2.),sho=max(mod(floor(iB.z/exp2(13.)),2.),mod(floor(iB.z/exp2(6.)),2.));
 vec3 col=r<.5?un(iC.x):r<1.5?un(iC.y):r<2.5?un(iC.z):r<3.5?un(iC.w):r<4.5?un(iD.x):r<5.5?un(iD.y):r<6.5?(tee>.5?un(iC.x):un(iC.z)):r<7.5?(sho>.5?un(iC.x):un(iC.w)):r<8.5?un(iD.z):vec3(.07,.075,.085);
 vC=col;vH=aT.y>29.5&&!on(10.)?vec3(-1.):un(iC.y);vK=vec2(aT.y>29.5?1.:abs(r-1.)<.1?2.:0.,iD.w);vF=position-vec3(0.,1.62,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
const FS=`in vec3 vP,vN,vF;flat in vec3 vC,vH;flat in vec2 vK;
float strand(vec3 q){float a=atan(q.z,q.x+.02),k=sin(a*31.+sin(q.y*52.+a*3.)*1.3)*.5+sin(a*67.-q.y*38.)*.3;return k*(1.-smoothstep(.25,.9,fwidth(a*31.)));}
void main(){vec3 c=vC;vec3 n=normalize(vN);if(vK.x>1.5)c*=1.+.20*strand(vF);
 if(vK.x>.5&&vK.x<1.5&&vH.x>=0.){float x=abs(vF.z),top=mix(-.040,mix(-.016,.012,step(vF.x,.045)),smoothstep(.020,.052,x)+step(vF.x,.03));vec3 h=vH*(1.+.22*sin(vF.z*520.+sin(vF.y*95.)*.9)*(1.-smoothstep(.3,1.,fwidth(vF.z*520.))));c=mix(c,h,smoothstep(.004,-.002,vF.y-top)*step(-.02,vF.x));}
 if(vK.x>.5&&vK.x<1.5&&vF.x>.03){vec2 f=vec2(abs(vF.z),vF.y);float e=length((f-vec2(.034,.011))*vec2(1.,2.15));c=mix(c,vec3(.86,.85,.83),smoothstep(.0160,.0130,e));c=mix(c,vec3(.13,.10,.08),smoothstep(.0085,.0065,length(f-vec2(.034,.0115)))*smoothstep(.0165,.014,e));c=mix(c,c*.35,smoothstep(.0025,.0008,abs(e-.0152))*step(.011,f.y));
   float br=max(abs(f.x-.035)-.018,abs(f.y-.0345-f.x*.10+smoothstep(.036,.055,f.x)*.004)-.0034);c=mix(c,c*.32,smoothstep(.002,.0,br));c=mix(c,c*vec3(.74,.50,.47),smoothstep(.002,-.001,max(abs(f.x)-.023,abs(f.y+.057-f.x*f.x*9.)-.0042)));c*=1.-.14*smoothstep(.03,.0,length((f-vec2(.034,.020))*vec2(1.,1.5)));}
 float hg=vK.y>1.5?-98.-vK.y:vK.y>.5?-20.:1.;vec3 col=lit(lin(c),n,vP,hg,1.);vec3 V=normalize(cameraPosition-vP);col+=lin(c)*uSkyA*.35*pow(1.-max(dot(n,V),0.),3.)*(vK.y>.5?.12:1.);o=fin(col,vP);}`;
const A=new Float32Array(NB*12);   // scratch matrices, row major 3x4
function bone(k,rz,rx,ry,tx,ty,tz){const p=PV[k],cz=Math.cos(rz),sz=Math.sin(rz),cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry);
  // R = Ry * Rz * Rx
  const r00=cy*cz,r01=-cy*sz*cx+sy*sx,r02=cy*sz*sx+sy*cx,r10=sz,r11=cz*cx,r12=-cz*sx,r20=-sy*cz,r21=sy*sz*cx+cy*sx,r22=-sy*sz*sx+cy*cx;
  const x=p[0]+tx-(r00*p[0]+r01*p[1]+r02*p[2]),y=p[1]+ty-(r10*p[0]+r11*p[1]+r12*p[2]),z=p[2]+tz-(r20*p[0]+r21*p[1]+r22*p[2]);const o=k*12;const a=PA[k];
  if(a<0){A[o]=r00;A[o+1]=r01;A[o+2]=r02;A[o+3]=x;A[o+4]=r10;A[o+5]=r11;A[o+6]=r12;A[o+7]=y;A[o+8]=r20;A[o+9]=r21;A[o+10]=r22;A[o+11]=z;return;}
  const q=a*12;for(let i=0;i<3;i++){const m0=A[q+i*4],m1=A[q+i*4+1],m2=A[q+i*4+2],m3=A[q+i*4+3];A[o+i*4]=m0*r00+m1*r10+m2*r20;A[o+i*4+1]=m0*r01+m1*r11+m2*r21;A[o+i*4+2]=m0*r02+m1*r12+m2*r22;A[o+i*4+3]=m0*x+m1*y+m2*z+m3;}}
// joint channels
export const J={py:0,pp:1,pyaw:2,pr:3,cp:4,cy:5,cr:6,hp:7,hy:8,lsp:9,lsa:10,le:11,rsp:12,rsa:13,re:14,lhp:15,lha:16,lk:17,la:18,rhp:19,rha:20,rk:21,ra:22,px:23};
export const NJ=26;                        // 24, 25: inward twist of the left and right forearm
function solve(a){bone(0,a[1],a[3],a[2],a[23],a[0],0);bone(1,-a[4],a[6],a[5],0,0,0);bone(2,-a[7],0,a[8],0,0,0);bone(3,a[9],a[10],0,0,0,0);bone(4,a[11],0,-a[24],0,0,0);bone(5,a[12],-a[13],0,0,0,0);bone(6,a[14],0,a[25],0,0,0);bone(7,a[15],a[16],0,0,0,0);bone(8,-a[17],0,0,0,0,0);bone(9,a[18],0,0,0,0,0);bone(10,a[19],-a[20],0,0,0,0);bone(11,-a[21],0,0,0,0,0);bone(12,a[22],0,0,0,0,0);}
const Q=new Float32Array(NJ);
/** phone at the ear (text = 0) or held in front with both hands (1) */
export function holdPhone(a,text){if(text){a[9]=a[12]=.19;a[10]=a[13]=.10;a[11]=a[14]=1.62;a[24]=a[25]=.63;}else{a[12]=1.26;a[13]=0;a[14]=2.52;a[25]=.52;}}
/** things people do on a chair: added to the sitting legs. t = seconds, d = different for everybody */
const SITS={
  write(a,t,d,s){a[4]=.26;a[7]=.40+.05*s(t*.7+d);a[8]=.12*s(t*.31+d);a[9]=.62;a[12]=.70;a[11]=1.02;a[14]=1.02+.05*s(t*6+d);a[24]=.55;a[25]=.42+.05*s(t*5.3);},
  laptop(a,t,d,s){a[4]=.12;a[7]=.16+.03*s(t*.5+d);a[8]=.06*s(t*.4+d);a[9]=.66;a[12]=.66;a[11]=.98+.02*s(t*11+d);a[14]=.98+.02*s(t*13+d);a[24]=a[25]=.30;},
  listen(a,t,d,s){a[4]=-.10;a[9]=a[12]=.30;a[11]=a[14]=1.12;a[24]=a[25]=.55;a[7]=.02+.04*s(t*.45+d);a[8]=.10*s(t*.23+d);},
  chat(a,t,d,s){a[4]=.02+.03*s(t*.8+d);a[9]=.45+.16*s(t*1.7+d);a[11]=1.15+.40*s(t*2.3+d);a[12]=.45+.14*s(t*2.1+d+1);a[14]=1.15+.38*s(t*1.9+d+2);a[8]=.55*s(t*.43+d);a[7]=.06*s(t*2.6);},
  eat(a,t,d,s,mx){const k=mx(0,s(t*1.25+d))**2;a[4]=.20;a[7]=.30-.12*k;a[9]=.60;a[11]=1.0;a[24]=.4;a[12]=.62+.42*k;a[14]=1.0+1.22*k;a[25]=.42;a[8]=.18*s(t*.3+d);},
  drink(a,t,d,s,mx){const k=mx(0,s(t*.45+d)*1.8-.8);a[4]=.06-.06*k;a[7]=.08-.22*k;a[9]=.55;a[11]=1.05;a[24]=.35;a[12]=.62+.55*k;a[14]=.95+1.20*k;a[25]=.36;a[8]=.35*s(t*.37+d)*(1-k);},
  sitphone(a,t,d,s){holdPhone(a,1);a[4]=.10;a[7]=.50;a[8]=.05*s(t*.3+d);},
  play(a,t,d,s){a[4]=.12+.04*s(t*1.1);a[7]=.22;a[9]=.72+.05*s(t*7);a[12]=.72+.05*s(t*7+1.7);a[11]=.80+.12*s(t*7+.6);a[14]=.80+.12*s(t*7+2.4);a[10]=.10+.12*s(t*1.3);a[13]=.10+.12*s(t*1.7+1);a[8]=.2*s(t*.5);},
  sitcheer(a,t,d,s){a[4]=-.04;a[9]=a[12]=.3;a[10]=a[13]=2.5+.2*s(t*8+d);a[11]=a[14]=.4;a[8]=.2*s(t*2+d);},
  clap(a,t,d,s){const k=s(t*11+d);a[4]=-.02;a[9]=a[12]=.62;a[11]=a[14]=1.45;a[24]=a[25]=.50+.18*k;a[8]=.1*s(t+d);}};
/** target joint angles for a way of moving. t = seconds, ph = step phase */
export function pose(mode,o,out=Q){const a=out;a.fill(0);const t=o.t||0,ph=o.ph||0,v=o.v||0,s=Math.sin,c=Math.cos,mx=Math.max;a[10]=.07;a[13]=.07;a[16]=a[20]=.015;
  if(SITS[mode]){const d=o.sd||0;a[0]=-.47;a[15]=a[19]=1.52;a[17]=a[21]=1.48;a[16]=a[20]=.10+.05*s(d*3);SITS[mode](a,t,d,s,mx);return a;}
  switch(mode){
    case'walk':case'run':{const r=Math.min(1,mx(0,(v-2.2)/2.6)),k=Math.min(1,v/1.1),A_=(.44+.42*r)*k,K=(.95+.75*r)*k,sn=s(ph),cn=c(ph);a[15]=A_*sn+.10*r;a[19]=-A_*sn+.10*r;const f=x=>Math.pow(mx(0,x),1.15);a[17]=.07+.10*r+K*f(c(ph-.25));a[21]=.07+.10*r+K*f(-c(ph-.25));a[18]=-.25*A_*s(ph+.6)+.05;a[22]=.25*A_*s(ph+.6)+.05;a[9]=-(.62+.35*r)*A_*sn;a[12]=(.62+.35*r)*A_*sn;a[11]=.18+1.25*r+.18*mx(0,-sn)*k;a[14]=.18+1.25*r+.18*mx(0,sn)*k;a[0]=-.018*k-.03*r+(.016+.03*r)*c(ph*2)*k*-1;a[2]=-.09*sn*k;a[5]=.16*sn*k;a[4]=.03+.17*r;a[7]=-.02-.12*r;a[3]=.03*cn*k;a[10]=a[13]=.08+.10*r;break;}
    case'idle':a[4]=.015*s(t*1.6);a[0]=-.004+.003*s(t*1.6);a[9]=.04+.02*s(t*1.1);a[12]=.03;a[11]=.16;a[14]=.18;a[8]=.35*s(t*.37+(o.sd||0))*s(t*.21);a[3]=.02*s(t*.3);a[16]=.06;a[20]=.06;a[17]=.03;a[21]=.03;break;
    case'talk':a[11]=.9+.5*s(t*2.7);a[9]=.25+.18*s(t*1.9);a[14]=1.0+.45*s(t*2.1+2);a[12]=.22+.2*s(t*2.4+1);a[8]=.15*s(t*1.3);a[7]=.07*s(t*2.9);a[16]=a[20]=.05;break;
    case'phone':holdPhone(a,0);a[7]=.06;a[8]=-.10+.12*s(t*.5);a[11]=.2;a[16]=a[20]=.05;a[5]=.06*s(t*.8);break;
    case'text':holdPhone(a,1);a[7]=.55;a[16]=a[20]=.05;break;
    case'sit':a[0]=-.47;a[15]=a[19]=1.52;a[17]=a[21]=1.48;a[16]=a[20]=.12;a[9]=a[12]=.45;a[11]=a[14]=.95+.1*s(t);a[8]=.4*s(t*.5+(o.sd||0));a[4]=-.05;break;
    case'drive':a[0]=-.47;a[15]=a[19]=1.42;a[17]=a[21]=1.2;a[9]=1.05+(o.st||0)*.3;a[12]=1.05-(o.st||0)*.3;a[11]=a[14]=.55;a[4]=-.06;break;
    case'scoot':a[0]=-.17;a[15]=a[19]=1.25;a[17]=a[21]=1.3;a[16]=a[20]=.10;a[9]=.95+(o.st||0)*.25;a[12]=.95-(o.st||0)*.25;a[11]=a[14]=.35;a[4]=.06;break;
    case'bike':{const p=ph;a[0]=.02;a[4]=.32;a[7]=-.25;a[15]=.92+.42*s(p);a[19]=.92-.42*s(p);a[17]=1.12-.52*s(p+.9);a[21]=1.12+.52*s(p+.9);a[18]=-.1;a[22]=-.1;a[9]=1.20;a[12]=1.20;a[11]=a[14]=.22;a[10]=a[13]=.06;break;}
    case'swim':a[1]=-1.32;a[0]=-.80;a[9]=1.6+1.5*s(t*4);a[12]=1.6-1.5*s(t*4);a[10]=a[13]=.25;a[11]=a[14]=.35;a[15]=.28*s(t*9);a[19]=-.28*s(t*9);a[17]=a[21]=.2;a[7]=-.75;break;
    case'float':a[0]=-.55;a[1]=-.25;a[9]=.8+.4*s(t*2.4);a[12]=.8-.4*s(t*2.4);a[10]=a[13]=.9;a[15]=.5+.35*s(t*3);a[19]=.5-.35*s(t*3);a[17]=a[21]=.6;break;
    case'air':a[9]=-.3;a[12]=.5;a[10]=a[13]=.75;a[11]=a[14]=.6;a[15]=.75;a[17]=.95;a[19]=.15;a[21]=.55;a[4]=.1;break;
    case'fall':a[1]=1.45;a[0]=-.80;a[9]=.6;a[12]=-.2;a[10]=1.2;a[13]=1.3;a[11]=.5;a[14]=.7;a[15]=.35;a[17]=.6;a[19]=.05;a[21]=.2;a[7]=.2;break;
    case'fallf':a[1]=-1.45;a[0]=-.82;a[9]=1.4;a[12]=1.0;a[10]=.7;a[13]=1.0;a[11]=1.0;a[14]=.9;a[15]=-.1;a[17]=.5;a[21]=.1;break;
    case'hands':a[9]=a[12]=.2;a[10]=a[13]=2.35;a[11]=a[14]=.65;a[16]=a[20]=.06;a[4]=-.05;break;
    case'clasp':a[9]=.50+.02*s(t*1.4);a[12]=.54+.02*s(t*1.4);a[10]=a[13]=-.30;a[11]=.92;a[14]=.98;a[16]=a[20]=.05;a[8]=.18*s(t*.5+(o.sd||0));a[4]=-.03;break;
    case'hips':a[9]=-.55;a[12]=-.55;a[10]=a[13]=.50;a[11]=a[14]=1.25;a[16]=a[20]=.09;a[4]=-.05;a[8]=.2*s(t*.6+(o.sd||0));break;
    case'wave':a[12]=.2;a[13]=2.5+.2*s(t*9);a[14]=.5+.35*s(t*9);a[11]=.2;a[8]=.1;break;
    case'cheer':a[9]=a[12]=.2;a[10]=a[13]=2.6+.2*s(t*8);a[11]=a[14]=.35;a[0]=.05*Math.abs(s(t*8));a[17]=a[21]=.25*Math.abs(c(t*8));a[15]=a[19]=.12*Math.abs(c(t*8));break;
    case'dance':a[9]=.6+.7*s(t*6);a[12]=.6-.7*s(t*6);a[10]=.5;a[13]=.5;a[11]=a[14]=1.3;a[2]=.35*s(t*3);a[5]=-.3*s(t*3);a[0]=-.05+.045*Math.abs(s(t*6));a[15]=.25+.25*s(t*6);a[17]=.4+.35*s(t*6);a[19]=.25-.25*s(t*6);a[21]=.4-.35*s(t*6);a[6]=.12*s(t*3);break;
    case'cower':a[0]=-.42;a[15]=a[19]=1.5;a[17]=a[21]=2.1;a[4]=.75;a[9]=a[12]=1.7;a[10]=a[13]=.4;a[11]=a[14]=2.0;a[7]=.4;break;
    case'aim':a[12]=1.5;a[14]=.05;a[13]=.05;a[5]=-.35;a[8]=.3;a[11]=.6;a[9]=.4;a[16]=a[20]=.08;break;
    case'lift':a[9]=a[12]=1.05;a[11]=a[14]=.65;a[10]=a[13]=.02;break;
    case'sweep':a[9]=.7+.2*s(t*2);a[12]=.55+.2*s(t*2);a[11]=.8;a[14]=.5;a[5]=.35*s(t*2);a[4]=.18;break;
  }
  return a;}
/** a blow, a throw or a shove laid over the current pose; k runs 0..1 */
export function overlay(kind,k,a){const w=k<.3?k/.3:k<.5?1:1-(k-.5)/.5,m=(i,v)=>{a[i]=a[i]*(1-w)+v*w;};
  if(kind==='punch'){const e=k<.22?0:k<.45?(k-.22)/.23:1;m(12,.4+1.15*e);m(14,2.0*(1-e)+.02);m(13,.1);m(5,-.55*e+.3*(1-e));m(9,.5);m(11,1.7);m(4,.12);}
  else if(kind==='punchL'){const e=k<.22?0:k<.45?(k-.22)/.23:1;m(9,.4+1.15*e);m(11,2.0*(1-e)+.02);m(10,.1);m(5,.55*e-.3*(1-e));m(12,.5);m(14,1.7);m(4,.12);}
  else if(kind==='throw'){const e=k<.35?0:Math.min(1,(k-.35)/.2);m(12,2.9-1.9*e);m(14,1.3*(1-e)+.1);m(5,.45-.95*e);m(4,-.12+.3*e);}
  else if(kind==='kick'){const e=Math.sin(Math.min(1,k*1.5)*Math.PI);m(19,1.35*e);m(21,.9*(1-e));m(4,-.2*e);}
  else if(kind==='hit'){m(4,-.38);m(7,-.3);m(9,.5);m(12,.5);m(0,-.03);}
  else if(kind==='pick'){m(4,.9);m(15,.6);m(19,.6);m(17,.8);m(21,.8);m(0,-.22);m(12,.9);m(14,.2);}
  return a;}
const pk=c=>{const l=c[0]*.3+c[1]*.55+c[2]*.15,f=v=>Math.max(0,Math.min(255,Math.round((l+(v-l)*.74)*.90*255)));return f(c[0])*65536+f(c[1])*256+f(c[2]);};
export class Crowd{constructor(max,lo){this.max=max;this.n=0;const g=this.g=build(lo);this.verts=g.attributes.position.count;const W=NB*3;this.bd=new Float32Array(W*max*4);this.bt=new T.DataTexture(this.bd,W,max,T.RGBAFormat,T.FloatType);this.bt.minFilter=this.bt.magFilter=T.NearestFilter;this.bt.needsUpdate=true;
    const mk=()=>{const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4);a.setUsage(T.DynamicDrawUsage);return a;};this.a=[mk(),mk(),mk(),mk()];['iA','iB','iC','iD'].forEach((k,i)=>g.setAttribute(k,this.a[i]));g.instanceCount=0;const u={uB:{value:this.bt}};
    this.m=new T.Mesh(g,mat(VS,FS,{...u},{side:T.DoubleSide}));this.m.frustumCulled=false;this.m.matrixAutoUpdate=false;this.m.matrixWorldAutoUpdate=false;cast(this.m,mat(SK+`void main(){if(!on(aT.y)){gl_Position=vec4(2.,2.,2.,1.);return;}mat4x3 m;vec3 p=skin(m);gl_Position=projectionMatrix*viewMatrix*vec4(place(p),1.);}`,DEPTH_FS,{...u},{plain:1,noShadow:1,side:T.DoubleSide}),true,false);G.scene.add(this.m);}
  begin(){this.n=0;}
  /** p: x,y,z,a, look{h,w,f,skin,hair,top,bot,shoe,acc,shirt}, j joint angles */
  add(p){if(this.n>=this.max)return;const i=this.n++,k=i*4,L=p.look;solve(p.j);this.bd.set(A,i*NB*12);const[a,b,c,d]=this.a.map(q=>q.array);if(!L.pk)L.pk=[pk(L.skin),pk(L.hair),pk(L.top),pk(L.bot),pk(L.shoe),pk(L.acc),pk(L.shirt||[.9,.9,.88])];const q=L.pk;a[k]=p.x;a[k+1]=p.y;a[k+2]=p.z;a[k+3]=p.a;b[k]=L.h;b[k+1]=L.w;b[k+2]=L.f+(p.tel?524288:0);b[k+3]=i;c[k]=q[0];c[k+1]=q[1];c[k+2]=q[2];c[k+3]=q[3];d[k]=q[4];d[k+1]=q[5];d[k+2]=q[6];d[k+3]=p.lit||0;}
  end(){this.g.instanceCount=this.n;const v=this.n>0;this.m.visible=v;for(const t of this.m.userData.tw)t.visible=v;for(const a of this.a){a.clearUpdateRanges();a.addUpdateRange(0,this.n*4);a.needsUpdate=true;}this.bt.needsUpdate=true;}
}
const SKN=[[.93,.76,.64],[.90,.72,.59],[.86,.66,.52],[.95,.80,.69],[.74,.54,.40],[.56,.39,.28],[.40,.27,.19],[.88,.69,.56]],HAI=[[.16,.11,.08],[.28,.18,.11],[.46,.32,.18],[.72,.56,.32],[.08,.07,.07],[.62,.62,.60],[.42,.20,.12],[.82,.80,.76]],
 TOP=[[.17,.21,.29],[.62,.60,.55],[.30,.34,.28],[.52,.16,.14],[.14,.14,.15],[.76,.72,.62],[.24,.38,.48],[.58,.42,.24],[.42,.46,.48],[.64,.30,.20],[.82,.80,.76],[.34,.22,.30],[.22,.42,.38]],BOT=[[.17,.20,.28],[.24,.29,.40],[.12,.12,.13],[.42,.38,.32],[.30,.30,.32],[.54,.48,.38],[.20,.24,.22]],SHO=[[.10,.09,.09],[.32,.21,.14],[.84,.83,.80],[.24,.24,.26],[.46,.18,.15]];
/** a random citizen; season 0 mild, 1 winter */
export function citizen(r,winter){const pick=a=>a[r()*a.length|0],fem=r()<.5,old=r()<.18;let f=0;const add=k=>f+=2**k;const hr=r();if(fem)hr<.55?add(F.LONG):hr<.8?add(F.BUN):add(F.HAIR);else if(hr<.88||winter)add(F.HAIR);if(!fem&&r()<.28)add(F.BEARD);const cold=winter?.9:.22;if(r()<cold*.7){const has=f;add(F.BEANIE);}else if(r()<.07)add(F.CAP);if(r()<cold)add(F.SCARF);if(r()<(winter?.7:.28))add(F.COAT);else if(!winter&&r()<.45)add(F.TEE);if(fem&&r()<.30)add(F.SKIRT);else if(!winter&&r()<.16)add(F.SHORTS);if(r()<.2)add(F.PACK);else if(r()<.3)add(F.BAG);if(r()<.12)add(F.HOOD);
  const hair=old?pick([HAI[5],HAI[7]]):pick(HAI.slice(0,5).concat([HAI[6]]));return{fem,old,h:(fem?.955:1.02)+(r()-.5)*.10,w:(fem?.88:1.04)+(r()-.5)*.14,f,skin:pick(SKN),hair,top:pick(TOP),bot:pick(BOT),shoe:pick(SHO),acc:pick(TOP),shirt:[.88,.87,.84]};}
export class Rng{constructor(s){this.s=s>>>0;}f=()=>{let t=this.s+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;}}
