// A painted sky for the test bridge: peach dust, ringed Ottava, Tacet with its lights on, and the two tines running out to it.
// The game has its own backdrop; this one only stands in for it so the room can be judged on its own.
import * as THREE from 'three';

const FRAG = `precision highp float; varying vec3 vD;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return s; }
const vec3 SUN = vec3(.80,.17,-.57);
vec3 sky(vec3 d, vec2 p){
  float y=d.y; float dust=fbm(vec2(p.x*.9+p.y*.5,p.y*2.6)+3.); float fine=fbm(vec2(p.x*3.+dust*2.,p.y*7.));
  vec3 c=mix(vec3(.62,.27,.145),vec3(.075,.115,.135),smoothstep(-.05,.62,y+dust*.32-.12)); c=mix(c,vec3(.80,.40,.23),smoothstep(.48,.80,dust*.75+fine*.3)*smoothstep(.6,.0,y));
  float s=max(0.,dot(d,normalize(SUN))); c+=vec3(1.,.55,.28)*(pow(s,9.)*.55+pow(s,60.)*.9); c+=vec3(.75,.85,.85)*step(.9975,h(floor(p*150.)))*smoothstep(.12,.5,y)*.5; return c; }
void main(){
  vec3 d=normalize(vD); vec2 p=d.xy/max(.05,-d.z); vec3 c=sky(d,p);
  // Ottava, cream and rose, fills everything below; her rings cross behind the tines
  vec2 pc=p-vec2(-.7,-4.62); float r=length(pc); float limb=4.42;
  { vec2 rg=mat2(.985,-.174,.174,.985)*(p-vec2(-.2,.30)); float e=rg.y*11.+rg.x*rg.x*.9; float w=smoothstep(-.52,-.44,e)*smoothstep(.52,.44,e); float g=.5+.5*sin(e*17.+sin(e*7.)*2.); w*=mix(.72,1.,g)*smoothstep(.02,.05,abs(e-.13)); c=mix(c,vec3(1.0,.74,.54)*.80,w*.36*smoothstep(1.8,.2,abs(p.x+.4))); }
  if(r<limb){ float k=(limb-r); float lat=atan(pc.x,pc.y)*6.; float w=fbm(vec2(lat*.7,k*9.))*.30+fbm(vec2(lat*2.5+4.,k*26.))*.10; float b=.5+.5*sin((k*7.5+w)*6.28);
    vec3 g=mix(vec3(.62,.31,.24),vec3(.95,.76,.56),b); g=mix(g,vec3(.98,.87,.72),smoothstep(.62,.9,fbm(vec2(lat*1.3,k*15.)+9.))*.7); c=mix(c,g*(.34+.72*smoothstep(-2.4,1.6,p.x)),smoothstep(0.,.012,k)); }
  c+=vec3(1.,.62,.40)*exp(-abs(r-limb)*22.)*.34;
  // Tacet: small, whole, and with its lights on
  vec2 mm=p-vec2(.0,.115); float mr=length(mm), R=.082; float body=smoothstep(R,R-.0016,mr);
  vec3 N=vec3(mm/R,sqrt(max(0.,1.-mr*mr/R/R))); float l=max(0.,dot(N,normalize(vec3(.78,.20,.36)))); float cr=fbm(mm*70.)*.55+fbm(mm*24.)*.45; float cr2=fbm((mm+vec2(-.004,-.002))*70.)*.55+fbm((mm+vec2(-.004,-.002))*24.)*.45;
  float sea=smoothstep(.50,.62,fbm(mm*15.+4.)); vec3 mc=mix(vec3(.78,.88,.84),vec3(.40,.58,.58),sea)*(.05+1.2*l)*(.72+.45*cr+(cr-cr2)*4.); float town=step(.90,h(floor(mm*420.)))*smoothstep(.45,.70,fbm(mm*30.+2.))*smoothstep(.22,.02,l); mc+=vec3(1.3,.85,.42)*town*.8;
  c=mix(c,mc,body); c+=vec3(.55,.78,.74)*exp(-max(0.,mr-R)*120.)*step(R,mr)*.16;
  // the two tines, running away on either hand
  float best=1e9; vec3 bn=vec3(0.); vec3 bp=vec3(0.);
  for(int i=0;i<2;i++){ float s=i==0?-1.:1.; vec3 bc=vec3(s*.80,-.17,-6.6), bh=vec3(.26,.235,6.3); vec3 inv=1./d; vec3 t0=(bc-bh)*inv,t1=(bc+bh)*inv; vec3 mn=min(t0,t1),mx=max(t0,t1); float tn=max(mn.x,max(mn.y,mn.z)),tf=min(mx.x,min(mx.y,mx.z));
    if(tn>0.&&tn<tf&&tn<best){ best=tn; bp=d*tn; bn=mn.x>mn.y&&mn.x>mn.z?vec3(-sign(d.x),0,0):mn.y>mn.z?vec3(0,-sign(d.y),0):vec3(0,0,1); } }
  if(best<1e8){ vec2 u=abs(bn.x)>.5?vec2(-bp.z,bp.y):abs(bn.y)>.5?vec2(-bp.z,bp.x):bp.xy; float lit=max(0.,dot(bn,normalize(SUN))); float far=smoothstep(.0,12.8,-bp.z);
    vec2 g1=abs(fract(u*vec2(2.5,8.))-.5), g2=abs(fract(u*vec2(15.,40.))-.5); float fw=.02+far*.3; float ln=smoothstep(.5-fw*.25,.5,max(g1.x,g1.y))*.55+smoothstep(.46,.5,max(g2.x,g2.y))*.28*(1.-far);
    float hid=h(floor(u*vec2(15.,40.))); float tier=step(.55,h(vec2(floor(u.y*13.),3.))); vec3 al=mix(vec3(.60,.53,.44),vec3(.44,.40,.35),hid*.6); al=mix(al,vec3(.40,.17,.11),step(.90,h(floor(u*vec2(2.5,8.))+5.)));
    vec3 tc=al*(lit*vec3(1.15,.74,.48)+vec3(.13,.12,.125)+vec3(.20,.10,.055)*max(0.,.3-bp.y*2.)); tc*=1.-ln*.6;
    float lamp=step(.70,h(floor(u*vec2(46.,90.))+7.))*tier*step(.34,1.-abs(fract(u.x*46.)*2.-1.))*step(.4,1.-abs(fract(u.y*90.)*2.-1.)); tc+=vec3(1.5,.86,.36)*lamp*(1.-far)*.85*step(abs(bn.y),.5);
    float strip=exp(-abs(u.y+.05)*170.)*step(.5,abs(bn.x)); tc+=vec3(1.4,.75,.3)*strip*.9;
    c=mix(tc,vec3(.66,.33,.19)+vec3(.12,.05,.0)*step(0.,d.x),pow(far,1.3)*.72); }
  gl_FragColor=vec4(c,1.); }`;

export function skyCard() {
  const scene = new THREE.Scene();
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(50, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: FRAG,
    }),
  );
  scene.add(mesh);
  return { scene, camera: new THREE.PerspectiveCamera(74, 1, 0.1, 200), scale: 0.001, origin: new THREE.Vector3(), visible: true, update() {}, dispose() {} };
}
