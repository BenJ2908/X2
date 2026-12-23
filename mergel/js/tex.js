// All surface textures are drawn by the GPU at start-up: no image downloads, crisp on every screen.
import * as T from '../vendor/three.module.min.js';
const VS=`precision highp float;in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const NOISE=`precision highp float;in vec2 vUv;out vec4 o;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,per),b=mod(i+1.,per);
 return mix(mix(h2(a),h2(vec2(b.x,a.y)),f.x),mix(h2(vec2(a.x,b.y)),h2(b),f.x),f.y);}
float fb(vec2 p,float per){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p,per);p=p*2.+17.;per*=2.;a*=.5;}return s;}
vec4 vor(vec2 p,float per,float jit){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,per),q=g+.5+(h22(c+7.)-.5)*jit-f;float d=dot(q,q);if(d<a){b=a;a=d;id=c;}else if(d<b)b=d;}
 return vec4(sqrt(a),sqrt(b),id);}
float bx(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return max(d.x,d.y);}
float rbx(vec2 p,vec2 h,float r){vec2 d=abs(p)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
`;
/* running bond: returns joint distance (metres), brick id, cell-local uv. sz = brick size incl joint */
const BRICK=`
struct Bk{float d;vec2 id;vec2 l;};
Bk bond(vec2 m,vec2 sz,vec2 per,float shift){float r=floor(m.y/sz.y);float x=m.x+shift*sz.x*mod(r,2.);vec2 id=vec2(mod(floor(x/sz.x),per.x),mod(r,per.y));vec2 l=vec2(fract(x/sz.x),fract(m.y/sz.y));vec2 e=min(l,1.-l)*sz;return Bk(min(e.x,e.y),id,l);}
Bk flemish(vec2 m,float w,float h,vec2 per){float r=floor(m.y/h);float x=m.x+w*.75*mod(r,2.);float u=x/(w*1.5);float i=floor(u),f=fract(u)*1.5;float s=step(1.,f);float ww=s>.5?.5:1.;float fx=s>.5?(f-1.)/.5:f;vec2 l=vec2(fx,fract(m.y/h));vec2 e=min(l,1.-l)*vec2(ww*w,h);return Bk(min(e.x,e.y),vec2(mod(i,per.x)*2.+s,mod(r,per.y)),l);}
Bk herring(vec2 m,float c,float n){vec2 g=floor(m/c),f=fract(m/c);float k=mod(g.x-g.y,4.);vec2 o=g,l;vec2 sz;
 if(k<.5){l=vec2(f.x*.5,f.y);sz=vec2(2.,1.);}else if(k<1.5){o.x-=1.;l=vec2(f.x*.5+.5,f.y);sz=vec2(2.,1.);}else if(k<2.5){o.y-=1.;l=vec2(f.x,f.y*.5+.5);sz=vec2(1.,2.);}else{l=vec2(f.x,f.y*.5);sz=vec2(1.,2.);}
 vec2 e=min(l,1.-l)*sz*c;return Bk(min(e.x,e.y),mod(o,n)+vec2(k<1.5?0.:100.,0.),l);}
`;
// ---- tiling surfaces: rgb in display space, a = height. Order matters: index = layer.
export const SURF=['asph','cyc','klin','cob','tile','slab','grass','gard','grav','field','woods','pitch','ball','rock','court','yard','play','parkg','brick','brick2','stucco','marl','ashlar','conc','metal','wood','pant','slate','zinc','flat','soil','plain','form','carpet','lino','ctile','parq','weave'];
export const S={};SURF.forEach((n,i)=>S[n]=i);
export const SCALE=[4,4,3.2,2.4,2.4,3.2,4,7,3,8,5,8,2.4,9,2.2,5,4,2.2,1.98,1.98,5,3.6,3.2,5,2,2,1.92,2.4,4,6,3,4,4.8,1.6,2.4,2.4,1.6,1];   // metres per tile
const SF=`${NOISE}${BRICK}uniform int uL;uniform float uM;
void main(){vec2 u=vUv,m=u*uM;vec3 c=vec3(.5);float h=.5;float n1=fb(u*4.,4.),n2=fb(u*16.+3.,16.),n3=vn(u*160.,160.),n4=vn(u*70.+5.,70.);
if(uL==0||uL==1){vec4 v=vor(u*74.,74.,.9);float sp=smoothstep(.55,.1,v.x);c=mix(vec3(.235,.24,.25),vec3(.33,.33,.335),n1*.9);c+=(h2(v.zw)-.5)*.13*sp+(n3-.5)*.05;float cr=smoothstep(.035,.0,abs(fb(u*3.+9.,3.)-.5))*smoothstep(.5,.62,n1);c-=cr*.05;h=.45+sp*.35;if(uL==1){c=c*vec3(1.75,.78,.66)+vec3(.05,.0,.0);}}
else if(uL==2){Bk b=herring(m,.1,32.);float j=smoothstep(.002,.011,b.d),r=h2(b.id+3.),r2=h2(b.id+51.);c=mix(vec3(.50,.32,.265),vec3(.42,.27,.25),r);c=mix(c,vec3(.36,.27,.28),step(.8,r2));c=mix(c,vec3(.58,.40,.31),step(.86,r)*.7);c*=.86+.22*n2+(n3-.5)*.12;c=mix(vec3(.31,.28,.245),c,j);h=mix(.1,.62+r2*.22,smoothstep(.0,.02,b.d));}
else if(uL==3){vec2 q=u*vec2(18.,20.);q.x+=.5*mod(floor(q.y),2.);vec2 id=vec2(mod(floor(q.x),18.),floor(q.y)),l=fract(q)-.5;l+=(h22(id)-.5)*.10;vec2 hs=vec2(.468,.455)-h22(id+9.)*.075;float d=rbx(l,hs,.17);float r=h2(id),r2=h2(id+31.);c=mix(vec3(.40,.395,.40),vec3(.52,.49,.45),r);c=mix(c,vec3(.36,.36,.41),step(.72,r2));c=mix(c,vec3(.52,.42,.36),step(.93,r2));float dome=smoothstep(.0,-.24,d);c*=.70+.40*dome+(n3-.5)*.12+(n2-.5)*.2;float j=smoothstep(.02,-.035,d);c=mix(vec3(.32,.30,.26)*(.8+.4*n4),c,j);h=mix(.08,.35+.6*sqrt(max(dome,0.)),j);}
else if(uL==4){Bk b=bond(m,vec2(.3),vec2(8.),.5);float r=h2(b.id),j=smoothstep(.0015,.006,b.d);c=vec3(.56,.555,.54)+(r-.5)*.075;c*=.86+.26*n1+(n3-.5)*.10+(n4-.5)*.06;c=mix(c,c*vec3(.86,.84,.80),smoothstep(.55,.8,n2));c=mix(vec3(.30,.29,.27),c,j);h=mix(.2,.62+r*.12,j);}
else if(uL==5){float r=floor(m.y/.4);float o=h1(r+2.)*.8;float x=(m.x+o)/.8;float i=floor(x),f=fract(x);float cut=.35+.3*h1(r*7.+mod(i,4.));vec2 id=vec2(mod(i,4.)*2.+step(cut,f),r);float dx=min(abs(f-cut),min(f,1.-f))*.8,dy=min(fract(m.y/.4),1.-fract(m.y/.4))*.4;float d=min(dx,dy),k=h2(id),k2=h2(id+13.);c=mix(vec3(.535,.525,.505),vec3(.62,.60,.555),k);c=mix(c,vec3(.45,.465,.48),step(.68,k2)*.8);c*=.87+.24*n1+(n3-.5)*.07;c+=smoothstep(.62,.7,fb(u*9.+k*9.,9.))*.04;float j=smoothstep(.002,.009,d);c=mix(vec3(.33,.315,.28),c,j);h=mix(.2,.62+k*.12,j);}
else if(uL==6){float b=vn(vec2(u.x*190.,u.y*64.),1e4),b2=vn(vec2(u.x*70.+n1*6.,u.y*180.),1e4);b=vn(u*vec2(256.,96.),256.);b2=vn(u*vec2(90.,256.)+3.,256.);c=mix(vec3(.225,.300,.130),vec3(.365,.425,.205),n1*.7+n2*.3);c*=.72+.33*b+.27*b2;c=mix(c,vec3(.52,.50,.27),smoothstep(.62,.85,fb(u*6.+31.,6.))*.4);h=.3+.35*b+.3*b2;}
else if(uL==7){float b=vn(u*vec2(256.,120.),256.),q=fb(u*5.+3.,5.);c=mix(vec3(.235,.315,.140),vec3(.36,.42,.21),n1)*(.74+.5*b);float bush=smoothstep(.52,.60,q);vec4 v=vor(u*44.,44.,1.);c=mix(c,mix(vec3(.13,.23,.09),vec3(.27,.38,.15),1.-v.x)*(.7+.6*n3),bush);float soil=smoothstep(.47,.5,q)*(1.-bush);c=mix(c,vec3(.31,.235,.165)*(.7+.6*n3),soil*.8);c=mix(c,mix(vec3(.75,.35,.42),vec3(.85,.72,.32),h2(v.zw)),bush*step(.955,h2(v.zw+4.))*smoothstep(.4,.1,v.x));h=.35+.3*b+bush*.35;}
else if(uL==8){vec4 v=vor(u*66.,66.,1.),w=vor(u*30.+3.,30.,1.);float r=h2(v.zw);c=mix(vec3(.60,.53,.40),vec3(.70,.64,.52),r)*(.72+.42*smoothstep(.65,.0,v.x));c=mix(c,c*.86,n1);c=mix(c,vec3(.52,.50,.46),step(.9,h2(w.zw))*smoothstep(.5,.3,w.x));h=.3+.5*smoothstep(.7,0.,v.x);}
else if(uL==9){float f=sin(u.x*6.2832*16.+(n1-.5)*2.);c=mix(vec3(.36,.29,.19),vec3(.47,.50,.22),smoothstep(-.4,.6,f+(n2-.5)*2.));c*=.75+.5*vn(u*vec2(250.,120.),250.);h=.4+.3*f*.5;}
else if(uL==10){vec4 v=vor(u*52.,52.,1.);float r=h2(v.zw);c=mix(vec3(.20,.165,.10),vec3(.36,.265,.145),r)*(.65+.5*smoothstep(.7,.1,v.x));c=mix(c,vec3(.20,.29,.11)*(.7+.6*n3),smoothstep(.46,.62,n1));h=.3+.4*smoothstep(.7,.1,v.x);}
else if(uL==11){float s=step(.5,u.x);float b=vn(u*vec2(256.,150.),256.);c=mix(vec3(.225,.415,.155),vec3(.28,.475,.185),s)*(.78+.36*b)*(.93+.14*n1);h=.4+.3*b;}
else if(uL==12){vec4 v=vor(u*40.,40.,1.);float r=h2(v.zw);c=mix(vec3(.34,.31,.285),vec3(.52,.48,.44),r)*(.48+.62*smoothstep(.72,.05,v.x));h=smoothstep(.75,.05,v.x);}
else if(uL==13){float s=fb(vec2(u.x*3.,u.y*22.),3.);s=fb(u*vec2(4.,20.)+vec2(n1*.8,0.),4.);float cr=smoothstep(.05,.0,abs(fb(u*5.+3.,5.)-.5));c=mix(vec3(.66,.55,.355),vec3(.80,.70,.49),s)*(.82+.3*n2+(n3-.5)*.12);c-=cr*.13;h=.35+.4*s-cr*.3;}
else if(uL==14){Bk b=bond(m,vec2(.22,.11),vec2(10.,20.),.5);float r=h2(b.id),j=smoothstep(.002,.010,b.d);c=mix(vec3(.49,.44,.41),vec3(.42,.375,.36),r);c=mix(c,vec3(.52,.40,.34),step(.8,r));c*=.84+.26*n1+(n3-.5)*.12;c=mix(vec3(.28,.265,.235),c,j);h=mix(.15,.62+r*.15,j);}
else if(uL==15){Bk b=bond(m,vec2(2.5),vec2(2.),0.);float j=smoothstep(.006,.02,b.d);c=vec3(.51,.505,.49)*(.84+.3*n1)+(n3-.5)*.055+(h2(b.id)-.5)*.05;c=mix(c,c*.8,smoothstep(.58,.75,fb(u*7.+2.,7.)));c=mix(vec3(.25),c,j);h=mix(.2,.6,j);}
else if(uL==16){Bk b=bond(m,vec2(.5),vec2(8.),0.);float j=smoothstep(.002,.009,b.d);c=mix(vec3(.62,.28,.20),vec3(.30,.44,.33),step(.5,vn(floor(m/.5)*.25,2.)))*(.86+.2*n4+(n3-.5)*.12);c=mix(c*.5,c,j);h=mix(.2,.6,j);}
else if(uL==17){Bk b=bond(m,vec2(.22,.11),vec2(10.,20.),.5);float r=h2(b.id),j=smoothstep(.002,.009,b.d);c=mix(vec3(.335,.325,.33),vec3(.42,.395,.385),r);c*=.84+.28*n1+(n3-.5)*.1;c=mix(vec3(.225,.215,.2),c,j);h=mix(.15,.62+r*.12,j);}
else if(uL==18||uL==19){Bk b=flemish(m,.22,.061875,vec2(6.,32.));float r=h2(b.id),r2=h2(b.id+77.),j=smoothstep(.0025,.0065,b.d);float v=.5+(r-.5)*(uL==18?.13:.15);c=vec3(v)*(.90+.2*n2+(n3-.5)*.14);if(uL==19){c*=mix(vec3(1.),vec3(.86,.79,.77),step(.7,r2));c*=mix(vec3(1.),vec3(1.08,1.06,1.0),step(.86,r));}else c*=mix(vec3(1.),vec3(.84,.82,.86),step(.82,r2));c=mix((uL==18?vec3(.60,.575,.535):vec3(.63,.59,.52))*(.86+.24*n1),c,j);h=mix(.12,.6+r*.12,j);c*=.94+.1*n1;}
else if(uL==20){float st=fb(vec2(u.x*14.,u.y*3.),14.);c=vec3(.5)*(.93+.11*n1+(n3-.5)*.035-.07*smoothstep(.55,.8,st));h=.6+(n3-.5)*.12;}
else if(uL==21){float rr=m.y/.36;float r=floor(rr);float x=(m.x+.33*h1(mod(r,10.)+3.))/.6;float d=min(min(fract(x),1.-fract(x))*.6,min(fract(rr),1.-fract(rr))*.36);vec2 id=vec2(mod(floor(x),6.),mod(r,10.));float k=h2(id);float er=fb(u*12.+k*5.,12.);c=vec3(.5)*(.86+.2*k+.22*(er-.5)+(n3-.5)*.09);c*=mix(vec3(1.),vec3(.8,.77,.72),smoothstep(.6,.78,n1)*.7);float j=smoothstep(.0,.014,d-.004*er);c=mix(c*.70,c,j);h=mix(.2,.45+er*.3,j);}
else if(uL==22){float rr=m.y/.4;float r=floor(rr);float x=(m.x+.4*mod(r,2.))/.8;float d=min(min(fract(x),1.-fract(x))*.8,min(fract(rr),1.-fract(rr))*.4);vec2 id=vec2(mod(floor(x),4.),mod(r,8.));float k=h2(id);c=vec3(.5)*(.88+.2*k+.16*(n2-.5)+(n3-.5)*.06);c*=mix(vec3(1.),vec3(.9,.93,1.),step(.6,h2(id+4.)));float j=smoothstep(.002,.012,d);c=mix(vec3(.33,.32,.30),c,j);h=mix(.2,.65,j);}
else if(uL==23){Bk b=bond(m,vec2(2.5,1.25),vec2(2.,4.),0.);float j=smoothstep(.004,.016,b.d);c=vec3(.5)*(.90+.16*n1+(n3-.5)*.06+(h2(b.id)-.5)*.05-.12*smoothstep(.5,.85,fb(vec2(u.x*18.,u.y*3.),18.)));c=mix(c*.62,c,j);h=mix(.2,.6,j);}
else if(uL==24){float s=sin(u.x*6.2832*10.);c=vec3(.5)*(.84+.20*s+.05*n1);h=.5+.35*s;}
else if(uL==25){float x=m.x/.143;float i=mod(floor(x),14.);float d=min(fract(x),1.-fract(x));float g=vn(vec2(u.x*150.,u.y*7.+i*3.),1e3);c=vec3(.5)*(.82+.28*h1(i)+.2*(g-.5));c*=smoothstep(.0,.05,d)*.5+.5;h=smoothstep(0.,.07,d)*.5+.2;}
else if(uL==26){float x=u.x*8.,y=u.y*6.;float i=floor(x),r=floor(y),fx=fract(x),fy=fract(y);float prof=fx<.68?sin(fx/.68*3.1416)*-.55+.45:.45+sin((fx-.68)/.32*3.1416)*.55;float k=h2(vec2(i,r)),k2=h2(vec2(i,r)+40.);c=vec3(.5)*(.86+.16*k)*(.88+.20*prof);c*=mix(vec3(1.),vec3(.86,.82,.80),step(.82,k2));c*=mix(vec3(1.),vec3(1.08,1.04,.98),step(.9,k));c*=.90+.18*n2;float lip=smoothstep(.0,.085,fy);c*=.62+.38*lip;c*=1.+.15*smoothstep(.8,1.,fy);c=mix(c,vec3(.36,.38,.25),smoothstep(.62,.8,n1)*.22);h=prof*.7+.2*(1.-fy);}
else if(uL==27){float r=floor(u.y*16.);float x=u.x*10.+.5*mod(r,2.);vec2 id=vec2(mod(floor(x),10.),r);float fy=fract(u.y*16.),fx=fract(x);float k=h2(id);c=vec3(.5)*(.80+.3*k+(n3-.5)*.1);float e=min(min(fx,1.-fx)*2.4,1.);c*=.62+.38*smoothstep(0.,.16,fy)*smoothstep(0.,.09,e);h=.3+.4*k*(1.-fy);}
else if(uL==28){float x=m.x/.5;float d=min(fract(x),1.-fract(x))*.5;c=vec3(.5)*(.92+.12*n1+(h1(mod(floor(x),8.))-.5)*.05-.08*smoothstep(.5,.8,fb(vec2(u.x*20.,u.y*2.),20.)));c*=1.+.3*smoothstep(.022,.008,d)-.28*smoothstep(.05,.026,d)*step(.02,d);h=.4+.5*smoothstep(.03,.01,d);}
else if(uL==29){float x=m.x/1.;float d=min(fract(x),1.-fract(x));float g=vor(u*96.,96.,1.).x;c=vec3(.5)*(.86+.26*n1-.16*smoothstep(.5,.72,fb(u*5.+8.,5.)))*(.9+.2*(1.-g));c=mix(c*.8,c,smoothstep(.0,.02,d));h=.5;}
else if(uL==30){c=vec3(.34,.27,.20)*(.7+.5*n2+(n3-.5)*.3);h=n2;}
else if(uL==32){vec2 pn=vec2(1.2,2.4),g=m/pn,id=floor(g);vec2 l=fract(g)*pn,e=min(l,pn-l);float j=smoothstep(.002,.012,min(e.x,e.y));float r=h2(mod(id,vec2(4.,2.))+5.);c=vec3(.5)*(.90+.13*n1+(r-.5)*.09+(n3-.5)*.05+(n4-.5)*.05);   // poured concrete: joints of the boards, holes of the ties
 c*=1.-.10*smoothstep(.50,.72,fb(vec2(u.x*7.,u.y*2.)+r,7.));c*=1.-.22*(1.-j);vec2 t=vec2(abs(l.x-.6)-.3,mod(l.y,.8)-.4);float d=length(t);c*=1.-.62*smoothstep(.030,.018,d)-.10*smoothstep(.075,.03,d);h=.62+(n3-.5)*.08-.25*(1.-j)-.5*smoothstep(.032,.02,d);}
else if(uL==33){float a=vn(u*vec2(128.,128.),128.),b=vn(u*vec2(200.,200.)+9.,200.);c=vec3(.5)*(.74+.34*a+.22*b);h=.3+.5*a;}   // carpet
else if(uL==34){vec4 v=vor(u*88.,88.,1.);float r=h2(v.zw);float sp=smoothstep(.34,.20,v.x)*step(.55,r);c=vec3(.5)*(.97+.05*n1);c=mix(c,c*mix(.72,1.24,h2(v.zw+4.)),sp*.75);h=.5;}   // speckled floor
else if(uL==35){vec2 g=m/.6,l=fract(g);float e=min(min(l.x,1.-l.x),min(l.y,1.-l.y))*.6;float bar=smoothstep(.014,.010,e);float hol=smoothstep(.55,.35,vor(u*120.,120.,1.).x)*step(.6,h2(floor(u*120.)));c=vec3(.5)*(.98-.045*hol*(1.-bar));c=mix(c,vec3(.5)*1.02,bar);c*=1.-.30*smoothstep(.004,.0,abs(e-.014));h=.5+.2*bar;}   // ceiling tiles
else if(uL==36){Bk b=herring(m,.1,16.);float j=smoothstep(.0008,.004,b.d);float r=h2(b.id+3.);float g=vn(b.l*vec2(6.,60.)+r*40.,1e3);c=vec3(.5)*(.80+.34*r+.14*g)*mix(.55,1.,j);h=j*.6+g*.1;}   // oak in a herringbone
else if(uL==37){float a=step(.5,fract(u.x*24.)),b=step(.5,fract(u.y*24.));c=vec3(.5)*(.86+.18*abs(a-b)+.08*n4);h=.4+.3*abs(a-b);}   // seat cloth
else{c=vec3(.5)*(.97+.06*n1);h=.5;}
o=vec4(clamp(c,0.,1.),clamp(h,0.,1.));}`;
// ---- facade cells: rgb + a: 1 wall shows through, .5 solid trim, 0 glass
const FC=`${NOISE}
uniform vec4 uR;      // window rect x0,x1,y0,y1 (cell fractions)
uniform vec4 uA;      // arch type, arch height, surround width, sill height
uniform vec4 uG;      // muntins x, y, frame width, transom position (0 none)
uniform vec4 uK;      // kind, shutter width, glass split (casement gap), extra
uniform vec3 uC0,uC1,uC2; // surround stone, frame paint, extra colour
uniform vec2 uCell;   // cell size in metres
float shape(vec2 p,vec4 r,float grow){vec2 c=vec2((r.x+r.y)*.5,(r.z+r.w)*.5)*uCell,h=vec2(r.y-r.x,r.w-r.z)*.5*uCell+grow;vec2 q=p*uCell-c;float d=max(abs(q.x)-h.x,abs(q.y)-h.y);
 if(uA.x>3.5)return length(q)-h.x;
 if(uA.x>.5){float w=h.x,top=h.y;if(uA.x<1.5){float s=uA.y;float R=(w*w+s*s)/(2.*s);float cy=top-R;float da=length(vec2(q.x,q.y-cy))-R;d=max(max(abs(q.x)-w,-q.y-h.y),q.y>cy?da:-9.);}
  else if(uA.x<2.5){float cy=top-w;d=q.y>cy?length(vec2(q.x,q.y-cy))-w:max(abs(q.x)-w,-q.y-h.y);}
  else{float cy=top-w*1.55;float R=w*1.72;d=q.y>cy?max(length(vec2(q.x+R-w,q.y-cy)),length(vec2(q.x-R+w,q.y-cy)))-R:max(abs(q.x)-w,-q.y-h.y);}}
 return d;}
void main(){vec2 p=vUv;vec3 st=uC0;float n=fb(p*vec2(20.,24.),64.),n3=vn(p*200.,200.);vec4 r=vec4(st*(.92+.16*n),1.);
float kind=uK.x;
float d=shape(p,uR,0.);vec2 px=uCell/256.;float aa=max(px.x,px.y)*1.1;
vec2 q=(p-vec2(uR.x,uR.z))/vec2(uR.y-uR.x,uR.w-uR.z);vec2 sz=vec2(uR.y-uR.x,uR.w-uR.z)*uCell;vec2 mm=q*sz;
if(kind<.5){o=r;return;}
// stone surround
if(uA.z>0.){float s=shape(p,uR,uA.z);float t=smoothstep(aa,-aa,s);vec3 c=st*(.86+.2*n+(n3-.5)*.08);float jy=abs(fract(p.y*uCell.y/.34)-.5);c*=1.-.18*smoothstep(.47,.5,jy);c*=1.+.10*smoothstep(-.012,.0,s);r=mix(r,vec4(c,.5),t);}
// lintel / hood
if(uK.w>.5&&uK.w<1.5){vec2 a=vec2((uR.x+uR.y)*.5,uR.w)*uCell+vec2(0.,uA.z+.09);vec2 z=abs(p*uCell-a)-vec2(sz.x*.5+uA.z+.10,.07);float t=smoothstep(aa,-aa,max(z.x,z.y));r=mix(r,vec4(st*(1.02+.1*step(0.,(p*uCell-a).y)),.5),t);float sh=smoothstep(.12,0.,(a.y-.07)-p.y*uCell.y)*step(p.y*uCell.y,a.y-.07)*step(z.x,0.);r.rgb*=1.-.35*sh*(1.-t);}
// keystone above an arch
if(uK.w>2.5&&uK.w<3.5){vec2 a=vec2((uR.x+uR.y)*.5,uR.w)*uCell+vec2(0.,.20);vec2 z=abs(p*uCell-a)-vec2(.085+.03*(p.y*uCell.y-a.y),.36);float t=smoothstep(aa,-aa,max(z.x,z.y));r=mix(r,vec4(st*(1.0+.10*step(0.,p.x*uCell.x-a.x)),.5),t);}
// sill
if(uA.w>0.){vec2 a=vec2((uR.x+uR.y)*.5,uR.z)*uCell-vec2(0.,uA.w*.5);vec2 z=abs(p*uCell-a)-vec2(sz.x*.5+max(uA.z,.05)+.04,uA.w*.5);float t=smoothstep(aa,-aa,max(z.x,z.y));r=mix(r,vec4(st*(1.0+.12*step(.0,(p*uCell-a).y)),.5),t);}
// shutters
if(uK.y>0.){float w=uK.y;for(int s=0;s<2;s++){float cx=s==0?uR.x*uCell.x-w*.5-uA.z-.02:uR.y*uCell.x+w*.5+uA.z+.02;vec2 z=abs(vec2(p.x*uCell.x-cx,(p.y-(uR.z+uR.w)*.5)*uCell.y))-vec2(w*.5,sz.y*.5);float t=smoothstep(aa,-aa,max(z.x,z.y));float sl=.8+.25*abs(fract(p.y*uCell.y/.07)-.5)*2.;float ed=smoothstep(-.05,-.04,max(z.x,z.y));r=mix(r,vec4(uC2*mix(sl,1.05,ed),.5),t);}}
float in_=smoothstep(aa,-aa,d);
if(in_>0.){vec4 g=vec4(0.);float fw=uG.z;vec3 fc=uC1*(.95+.08*n);
 if(kind<1.5){ // window
  float e=-d;float fr=smoothstep(fw+aa,fw-aa,e);
  vec2 cells=max(vec2(1.),uG.xy);float ty=uG.w;float yy=mm.y;float upper=0.;float H=sz.y;
  if(ty>0.){float tyM=ty*H;fr=max(fr,smoothstep(fw*.7+aa,fw*.7-aa,abs(mm.y-tyM)));if(mm.y>tyM){upper=1.;yy=(mm.y-tyM);H-=tyM;}else H=tyM;}
  if(uK.z>.5){fr=max(fr,smoothstep(fw*.62+aa,fw*.62-aa,abs(mm.x-sz.x*.5)));}
  vec2 cs=vec2(sz.x/cells.x,H/(upper>.5?max(1.,floor(cells.y*.34)):cells.y));vec2 w=vec2(mm.x,yy)/cs;vec2 b=min(fract(w),1.-fract(w))*cs;float mu=.017;float bars=1.;
  if(cells.x>1.5)fr=max(fr,smoothstep(mu+aa*.7,mu-aa*.7,b.x)*bars);if(cells.y>1.5)fr=max(fr,smoothstep(mu+aa*.7,mu-aa*.7,b.y)*bars);
  vec3 gl=vec3(.10,.115,.13);
  if(uK.w>1.5&&uK.w<2.5&&upper>.5){vec2 k=floor(w*vec2(2.,2.));float hh=h2(k+3.);gl=mix(vec3(.62,.45,.16),vec3(.20,.38,.32),step(.5,hh));gl=mix(gl,vec3(.55,.16,.12),step(.85,hh));fr=max(fr,smoothstep(.012+aa*.6,.0,min(abs(fract(w.x*2.)-.5),abs(fract(w.y*2.)-.5))*0.+min(min(fract(w.x*2.),1.-fract(w.x*2.))*cs.x*.5,min(fract(w.y*2.),1.-fract(w.y*2.))*cs.y*.5)));}
  float sh=smoothstep(.17,.02,sz.y-mm.y)*.5+smoothstep(.12,.0,mm.x)*.32;
  g=mix(vec4(gl*(1.-sh),.0),vec4(fc*(1.-sh*.45)*(.9+.1*smoothstep(0.,.02,e)),.5),fr);
 }else if(kind<2.5){ // door with fanlight; uG.w = fanlight position
  float e=-d;float fr=smoothstep(fw+aa,fw-aa,e);float fan=step(uG.w*sz.y,mm.y);fr=max(fr,smoothstep(fw*.6+aa,fw*.6-aa,abs(mm.y-uG.w*sz.y)));
  if(fan>.5){g=mix(vec4(.10,.115,.13,0.),vec4(fc,.5),fr);}
  else{vec2 dd=vec2(mm.x,mm.y);float lf=uG.x>1.5?sz.x*.5:sz.x;float lx=mod(dd.x,lf);vec3 c=uC2*(.92+.12*n);float gap=smoothstep(.012,.0,min(lx,lf-lx));vec2 pn=vec2(lx/lf,dd.y/(uG.w*sz.y));float pa=1.;vec2 a=abs(vec2(pn.x-.5,fract(pn.y*uG.y)-.5));float in2=max((a.x-.34)*lf,(a.y-.38)*uG.w*sz.y/uG.y);float glassy=uK.z>.5&&pn.y*uG.y>uG.y-1.-uK.w?1.:0.;c*=1.-.32*smoothstep(.018,.0,abs(in2))+.12*smoothstep(-.01,-.05,in2);c*=1.-gap*.5;if(glassy>.5&&in2<0.)g=vec4(.10,.115,.13,0.);else g=vec4(c,.5);vec2 kn=dd-vec2(lf*(uG.x>1.5?1.:.88),uG.w*sz.y*.46);g=mix(g,vec4(.78,.66,.34,.5),smoothstep(.03+aa,.03-aa,length(vec2(kn.x-(uG.x>1.5?-.07:0.),kn.y))));g=mix(g,vec4(fc,.5),fr);}
  g.rgb*=1.-.4*smoothstep(.16,.0,sz.y-mm.y)-.25*smoothstep(.10,.0,mm.x);
 }else if(kind<3.5){ // shop window: plinth, glass, transom lights. uG.w transom
  float e=-d;float fr=smoothstep(fw+aa,fw-aa,e);float pl=uK.y>0.?0.:uK.z;fr=max(fr,smoothstep(fw*.7+aa,fw*.7-aa,abs(mm.y-uG.w*sz.y)));
  if(uG.x>1.5){float cx=sz.x/uG.x;float b=min(mod(mm.x,cx),cx-mod(mm.x,cx));fr=max(fr,smoothstep(fw*.5+aa,fw*.5-aa,b));}
  g=mix(vec4(.085,.095,.105,0.),vec4(uC1,.5),fr);if(mm.y<uK.z)g=vec4(uC2*(.9+.15*n)*(1.-.3*smoothstep(.0,.03,abs(mm.y-uK.z+.05)*0.)),.5);
  g.rgb*=1.-.35*smoothstep(.2,.0,sz.y-mm.y);
 }else if(kind<4.5){ // garage / roller door
  float s=fract(mm.y/uG.y);vec3 c=uC2*(.86+.16*smoothstep(.0,.12,s)-.24*smoothstep(.12,.0,s))*(.95+.1*n);g=vec4(c,.5);g.rgb*=1.-.45*smoothstep(.2,.0,sz.y-mm.y);
 }
 r=mix(r,g,in_);}
else if(kind>.5){float so=shape(p-vec2(0.,-.0),uR,uA.z);} 
o=clamp(r,0.,1.);}`;
const W3=[.93,.92,.88],BL=[.455,.47,.485],CR=[.80,.755,.66],DK=[.13,.14,.15],GN=[.13,.24,.19],GR=[.42,.43,.44],CJ=[.72,.665,.57],NV=[.085,.15,.225],BR=[.36,.22,.15];
/** facade cell list: r=[x0,x1,y0,y1] a=[arch,archH,surround,sill] g=[mx,my,frame,transom] k=[kind,shutter,split,extra] */
export const CELLS=[
 ['blind',{k:[0,0,0,0]}],
 // old town
 ['sash',{r:[.27,.73,.17,.83],a:[1,.07,.13,.12],g:[2,3,.05,.58],k:[1,0,0,0],c:[BL,W3,W3],z:[1.9,3.1]}],
 ['cross',{r:[.22,.78,.15,.85],a:[0,0,.15,.13],g:[2,4,.05,.62],k:[1,0,1,0],c:[BL,W3,W3],z:[2.1,3.2]}],
 ['tall19',{r:[.27,.73,.13,.84],a:[0,0,.10,.11],g:[1,1,.06,.70],k:[1,0,1,1],c:[CR,W3,W3],z:[2.0,3.4]}],
 ['shut',{r:[.33,.67,.17,.83],a:[0,0,.07,.10],g:[2,3,.045,.0],k:[1,.33,1,0],c:[BL,W3,GN],z:[2.2,3.1]}],
 ['arch19',{r:[.27,.73,.14,.82],a:[1,.16,.09,.11],g:[1,1,.06,.66],k:[1,0,1,0],c:[CR,[.90,.89,.84],W3],z:[2.0,3.3]}],
 // 20th century housing
 ['glaslood',{r:[.13,.87,.27,.82],a:[0,0,0,.09],g:[3,1,.06,.70],k:[1,0,0,2],c:[[.52,.46,.42],W3,W3],z:[2.7,2.9]}],
 ['pair',{r:[.17,.83,.29,.83],a:[0,0,0,.08],g:[1,1,.06,0],k:[1,0,1,0],c:[[.55,.53,.5],W3,W3],z:[2.5,2.8]}],
 ['wide',{r:[.07,.93,.26,.86],a:[0,0,0,.07],g:[1,1,.055,.0],k:[1,0,1,0],c:[[.6,.59,.57],[.86,.86,.84],W3],z:[3.2,2.8]}],
 ['band',{r:[.02,.98,.32,.86],a:[0,0,0,.05],g:[2,1,.05,0],k:[1,0,0,0],c:[[.66,.65,.62],[.72,.73,.73],W3],z:[3.2,2.9]}],
 ['balc',{r:[.18,.82,.02,.86],a:[0,0,0,0],g:[1,1,.06,0],k:[1,0,1,0],c:[[.7,.69,.67],[.40,.41,.42],W3],z:[2.8,2.9]}],
 ['slit',{r:[.30,.70,.06,.90],a:[0,0,0,0],g:[1,1,.05,.28],k:[1,0,0,0],c:[[.6,.59,.57],DK,W3],z:[2.4,3.0]}],
 ['square',{r:[.24,.76,.28,.80],a:[0,0,0,.06],g:[1,1,.05,0],k:[1,0,0,0],c:[[.62,.6,.57],[.30,.31,.33],W3],z:[2.4,3.0]}],
 // offices, industry, special
 ['ribbon',{r:[0,1,.28,.86],a:[0,0,0,.05],g:[2,1,.05,0],k:[1,0,0,0],c:[[.6,.6,.6],[.34,.35,.37],W3],z:[3.0,3.3]}],
 ['curtain',{r:[0,1,.0,1],a:[0,0,0,0],g:[2,1,.035,.30],k:[1,0,0,0],c:[GR,[.46,.48,.50],W3],z:[2.8,3.5]}],
 ['steel',{r:[.10,.90,.16,.88],a:[1,.12,.0,.10],g:[5,5,.04,0],k:[1,0,0,0],c:[[.52,.5,.47],[.24,.28,.27],W3],z:[3.4,4.0]}],
 ['gothic',{r:[.31,.69,.12,.86],a:[3,0,.16,.12],g:[2,5,.05,0],k:[1,0,1,0],c:[CR,[.62,.58,.5],W3],z:[4.0,8.0]}],
 ['roman',{r:[.36,.64,.24,.72],a:[2,0,.17,.12],g:[2,4,.04,0],k:[1,0,0,0],c:[CR,[.35,.33,.3],W3],z:[4.0,6.0]}],
 ['small',{r:[.34,.66,.36,.72],a:[0,0,0,.07],g:[1,1,.05,0],k:[1,0,0,0],c:[[.6,.58,.55],W3,W3],z:[2.4,2.8]}],
 // ground floors
 ['door1',{r:[.26,.74,.0,.88],a:[1,.08,.13,0],g:[1,3,.06,.76],k:[2,0,0,0],c:[BL,W3,[.16,.29,.22]],z:[2.0,3.4]}],
 ['door2',{r:[.24,.76,.0,.87],a:[0,0,.12,0],g:[1,3,.06,.76],k:[2,0,0,0],c:[CR,W3,[.38,.12,.11]],z:[2.0,3.4]}],
 ['door3',{r:[.29,.71,.0,.80],a:[0,0,.0,0],g:[1,2,.06,.86],k:[2,0,1,0],c:[[.55,.53,.5],W3,[.15,.22,.33]],z:[2.4,2.8]}],
 ['doorp',{r:[.14,.86,.0,.90],a:[2,0,.20,0],g:[2,3,.07,.62],k:[2,0,0,0],c:[BL,W3,[.25,.15,.10]],z:[3.0,4.2]}],
 ['doorm',{r:[.12,.88,.0,.86],a:[0,0,.0,0],g:[2,1,.06,.80],k:[2,0,1,.9],c:[[.6,.6,.6],DK,[.22,.23,.25]],z:[2.8,3.2]}],
 ['shop1',{r:[.05,.95,.0,.80],a:[0,0,.05,0],g:[1,1,.07,.80],k:[3,0,.50,0],c:[BL,[.18,.27,.22],[.15,.23,.19]],z:[2.4,3.6]}],
 ['shop2',{r:[.02,.98,.0,.80],a:[0,0,0,0],g:[1,1,.05,.99],k:[3,0,.16,0],c:[[.6,.6,.6],DK,[.2,.2,.21]],z:[2.6,3.6]}],
 ['shop3',{r:[.06,.94,.0,.82],a:[1,.14,.12,0],g:[2,1,.06,.74],k:[3,0,.55,0],c:[BL,W3,BL],z:[2.6,3.7]}],
 ['shopd',{r:[.18,.82,.0,.80],a:[0,0,.05,0],g:[1,1,.07,.80],k:[2,0,1,.6],c:[BL,[.18,.27,.22],[.16,.24,.20]],z:[2.4,3.6]}],
 ['cafe',{r:[.05,.95,.0,.80],a:[0,0,.06,0],g:[3,1,.06,.72],k:[3,0,.42,0],c:[CR,[.33,.17,.10],[.30,.15,.09]],z:[2.6,3.6]}],
 ['garage',{r:[.06,.94,.0,.88],a:[0,0,0,0],g:[1,.22,.05,0],k:[4,0,0,0],c:[[.55,.54,.52],W3,[.74,.74,.72]],z:[2.8,2.7]}],
 ['roller',{r:[.08,.92,.0,.84],a:[0,0,0,0],g:[1,.11,.05,0],k:[4,0,0,0],c:[[.55,.54,.52],W3,[.50,.53,.56]],z:[4.0,4.4]}],
 // the Jesuits' college on the Tongersestraat, now the School of Business and Economics: sizes measured in a street photograph
 ['cjr',{r:[.27,.73,.225,.83],a:[0,0,.13,.13],g:[3,4,.05,0],k:[1,0,0,0],c:[CJ,NV,W3],z:[2.5,4.0]}],
 ['cjb',{r:[.15,.85,.225,.83],a:[0,0,.225,.22],g:[3,4,.05,0],k:[1,0,0,0],c:[CJ,NV,W3],z:[1.49,4.0]}],
 ['cja',{r:[.17,.83,.085,.79],a:[2,0,.15,.13],g:[3,5,.045,0],k:[1,0,0,3],c:[CJ,NV,W3],z:[1.46,4.1]}],
 ['cjt',{r:[.25,.75,.18,.84],a:[2,0,.17,.14],g:[3,4,.045,0],k:[1,0,0,0],c:[CJ,NV,W3],z:[2.3,3.1]}],
 ['cjn',{r:[.21,.79,.11,.94],a:[0,0,.08,.09],g:[2,5,.04,0],k:[1,0,0,0],c:[CJ,NV,W3],z:[.95,4.0]}],
 ['cjc',{r:[.33,.67,.36,.72],a:[0,0,0,0],g:[2,2,.035,0],k:[1,0,0,0],c:[CJ,NV,W3],z:[1.46,1.6]}],
 ['cjg',{r:[.25,.75,.25,.76],a:[0,0,.05,.10],g:[2,2,.075,0],k:[1,0,1,0],c:[CJ,[.80,.78,.72],W3],z:[2.35,3.65]}],
 ['cjo',{r:[.36,.64,.31,.69],a:[4,0,.09,0],g:[2,2,.05,0],k:[1,0,0,0],c:[[.40,.33,.29],[.52,.50,.47],W3],z:[3.0,2.2]}],
 ['cjd',{r:[.18,.82,.14,.84],a:[0,0,0,.05],g:[2,3,.05,0],k:[1,0,0,0],c:[W3,NV,W3],z:[1.3,1.6]}],
 ['cjv',{r:[.16,.84,.05,.95],a:[2,0,.22,.16],g:[4,9,.04,0],k:[1,0,0,3],c:[CJ,[.16,.17,.18],W3],z:[2.5,5.0]}],
 ['cjl',{r:[.10,.90,.16,.86],a:[0,0,0,.04],g:[1,1,.07,0],k:[1,0,1,0],c:[W3,[.86,.85,.81],W3],z:[1.6,1.7]}],
 ['cjs',{r:[.30,.70,.10,.90],a:[0,0,.04,.05],g:[1,4,.05,0],k:[1,0,0,0],c:[CJ,[.20,.21,.22],W3],z:[2.4,3.65]}],
 ['lobby',{r:[.0,1.0,.0,.90],a:[0,0,0,0],g:[2,1,.05,.72],k:[3,0,.05,0],c:[[.6,.6,.6],[.38,.40,.42],[.4,.4,.42]],z:[3.0,3.8]}],
];
export const C={};CELLS.forEach((c,i)=>C[c[0]]=i);
export const TEX={};
/** draw every texture layer on the GPU */
export function bakeTextures(renderer,size,fsize,aniso){
  const geo=new T.PlaneGeometry(2,2),cam=new T.Camera(),sc=new T.Scene(),mesh=new T.Mesh(geo);mesh.frustumCulled=false;sc.add(mesh);
  const mk=(w,n)=>{const rt=new T.WebGLArrayRenderTarget(w,w,n,{format:T.RGBAFormat,type:T.UnsignedByteType,depthBuffer:false,generateMipmaps:false});const t=rt.texture;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=aniso;t.colorSpace=T.NoColorSpace;return rt;};
  const run=(rt,n,m,set)=>{mesh.material=m;for(let i=0;i<n;i++){set(i);m.uniformsNeedUpdate=true;rt.texture.generateMipmaps=i===n-1;renderer.setRenderTarget(rt,i);renderer.render(sc,cam);}renderer.setRenderTarget(null);m.dispose();};
  const a=mk(size,SURF.length),m1=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:SF,uniforms:{uL:{value:0},uM:{value:1}},depthTest:false,depthWrite:false});
  run(a,SURF.length,m1,i=>{m1.uniforms.uL.value=i;m1.uniforms.uM.value=SCALE[i];});TEX.surf=a.texture;
  const b=mk(fsize,CELLS.length),V=(n)=>({value:new T['Vector'+n]()});
  const m2=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:FC,uniforms:{uR:V(4),uA:V(4),uG:V(4),uK:V(4),uC0:V(3),uC1:V(3),uC2:V(3),uCell:V(2)},depthTest:false,depthWrite:false});
  run(b,CELLS.length,m2,i=>{const c=CELLS[i][1],u=m2.uniforms;u.uR.value.fromArray(c.r||[0,1,0,1]);u.uA.value.fromArray(c.a||[0,0,0,0]);u.uG.value.fromArray(c.g||[1,1,.05,0]);u.uK.value.fromArray(c.k);const k=c.c||[BL,W3,W3];u.uC0.value.fromArray(k[0]);u.uC1.value.fromArray(k[1]);u.uC2.value.fromArray(k[2]);u.uCell.value.fromArray(c.z||[2.4,3]);});
  b.texture.wrapS=b.texture.wrapT=T.ClampToEdgeWrapping;TEX.fac=b.texture;
  // general purpose tiling noise
  const nrt=new T.WebGLRenderTarget(256,256,{depthBuffer:false,generateMipmaps:true});nrt.texture.wrapS=nrt.texture.wrapT=T.RepeatWrapping;nrt.texture.minFilter=T.LinearMipmapLinearFilter;
  mesh.material=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:NOISE+`void main(){vec2 u=vUv;o=vec4(fb(u*4.,4.),fb(u*8.+9.,8.),fb(u*16.+3.,16.),vn(u*64.,64.));}`,depthTest:false,depthWrite:false});
  renderer.setRenderTarget(nrt);renderer.render(sc,cam);renderer.setRenderTarget(null);TEX.noise=nrt.texture;mesh.material.dispose();geo.dispose();
}
