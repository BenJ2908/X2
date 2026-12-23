// Everything you only see up close: cornices, gutters, chimneys, dormers, balconies, awnings and shop signs.
import {D,terrain,OWN} from './data.js';
import {T,G,U,mat,still,cast,drop,lights,glows} from './gfx.js';
import {MB} from './mesh.js';
import {S,C} from './tex.js';
import {Grid} from './kit.js';
import {style,storeys,prepRoof,roofH} from './city.js';
import {hash} from './props.js';
// fictional names only; index = shop category of the map data
export const NAMES={1:['Atelier Zwaan','Maison Mergel','De Naad','Knoop & Co','Linnengoed','Stof 43'],2:['De Gouden Karper',"'t Veerhoes",'Tafel Negen','La Petite Meuse','Zuurvlees & Zo'],3:['De Lepel','Soepbaas','Broodje Bassin'],4:['Friture De Toren','Frites Royaal','Frietkot 43'],5:['Café De Klok','De Natte Duif',"'t Kelderke",'In de Zevende Hemel'],6:['Kopje Onder','Bonen & Blad','Lunchcafé Lies'],7:['Bakkerij Fien','De Kaaskelder','Slagerij Bams','Vlaai & Zo'],8:['Hotel Maaszicht','Hotel De Poort'],9:['Kapsalon Krul','Knip & Kam'],10:['Boekhandel Bladzij','Papier & Inkt'],11:['Galerie Wit','Antiek Quint'],12:['Apotheek De Vijzel'],13:['Stroom','Radio Maas'],14:['Fietshuis Trap','Sport Noord'],15:['Bloem','Kado & Kaart'],16:['IJzerhandel Knook','Wonen in Wijk'],17:['Speelgoed Tol'],18:['Avondwinkel Ster','Buurtsuper Bèr'],19:['Maasbank'],20:['Boreas Vastgoed'],21:['Optiek Helder'],22:['Garage De Moor'],23:['Tank Ster'],0:['Te huur','De Oude Smidse','Atelier','Winkel van Nul'],99:['Feestwinkel De Toeter','Café De Ster','Museum Mosa','Politie','Rederij Nöl','Bibi Koerier','Station Maastricht']};
/** one-off name plates on landmarks: {name, x,y,z (middle), a (heading it faces), w (width), col} */
export const plates=[];
const ICON={1:0,2:1,3:1,4:2,5:3,6:4,7:5,8:6,9:7,10:8,11:9,12:10,13:11,14:12,15:13,16:14,17:9,18:5,19:15,20:6,21:15,22:12,23:12,0:9};
const AW=1024,AH=2304,cellOf=new Map();let tex=null,sm=null;
function atlas(){const c=document.createElement('canvas');c.width=AW;c.height=AH;const x=c.getContext('2d');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';const F=['700 40px Georgia,serif','600 38px "Helvetica Neue",Arial,sans-serif','italic 700 42px Georgia,serif','800 36px "Arial Narrow",Arial,sans-serif','400 42px "Times New Roman",serif','700 36px "Trebuchet MS",Verdana,sans-serif'];let i=0;
  for(const k in NAMES)for(const n of NAMES[k]){const cx=(i%2)*512,cy=(i>>1)*64;x.font=F[(i*5+ +k)%F.length];const up=i%4===1;const t=up?n.toUpperCase():n;if('letterSpacing'in x)x.letterSpacing=up?'3px':'0px';const w=x.measureText(t).width;x.save();x.translate(cx+256,cy+33);if(w>490)x.scale(490/w,1);x.fillText(t,0,0);x.restore();cellOf.set(n,i);i++;}
  // pictograms for the hanging signs
  const P=[g=>{g.moveTo(40,34);g.lineTo(56,28);g.quadraticCurveTo(64,40,72,28);g.lineTo(88,34);g.lineTo(98,52);g.lineTo(84,58);g.lineTo(84,100);g.lineTo(44,100);g.lineTo(44,58);g.lineTo(30,52);g.fill();},
   g=>{g.lineWidth=6;g.moveTo(46,26);g.lineTo(46,102);g.moveTo(37,26);g.lineTo(37,46);g.quadraticCurveTo(46,58,55,46);g.lineTo(55,26);g.moveTo(82,102);g.lineTo(82,26);g.quadraticCurveTo(98,44,82,64);g.stroke();},
   g=>{g.moveTo(42,52);g.lineTo(86,52);g.lineTo(76,104);g.lineTo(52,104);g.fill();for(let k=0;k<5;k++)g.fillRect(43+k*9,24+(k%2)*8,6,30);},
   g=>{g.lineWidth=6;g.rect(42,42,34,58);g.moveTo(76,54);g.quadraticCurveTo(98,54,96,72);g.quadraticCurveTo(94,86,76,86);g.stroke();g.fillRect(40,30,38,14);},
   g=>{g.moveTo(34,50);g.lineTo(84,50);g.quadraticCurveTo(82,92,59,92);g.quadraticCurveTo(36,92,34,50);g.fill();g.lineWidth=6;g.beginPath();g.arc(86,64,11,-1.4,1.7);g.stroke();g.fillRect(30,98,60,6);},
   g=>{g.ellipse(64,66,36,22,-.35,0,7);g.fill();g.globalCompositeOperation='destination-out';g.lineWidth=5;for(let k=0;k<3;k++){g.beginPath();g.moveTo(46+k*14,58-k*5);g.lineTo(54+k*14,76-k*5);g.stroke();}},
   g=>{g.moveTo(28,64);g.lineTo(64,30);g.lineTo(100,64);g.lineTo(90,64);g.lineTo(90,100);g.lineTo(38,100);g.lineTo(38,64);g.fill();},
   g=>{g.lineWidth=6;g.arc(46,92,10,0,7);g.moveTo(92,92);g.arc(82,92,10,0,7);g.moveTo(52,84);g.lineTo(82,28);g.moveTo(76,84);g.lineTo(46,28);g.stroke();},
   g=>{g.moveTo(64,40);g.quadraticCurveTo(46,28,26,34);g.lineTo(26,92);g.quadraticCurveTo(46,86,64,98);g.quadraticCurveTo(82,86,102,92);g.lineTo(102,34);g.quadraticCurveTo(82,28,64,40);g.fill();},
   g=>{g.lineWidth=7;g.rect(32,32,64,64);g.stroke();g.beginPath();g.moveTo(40,88);g.lineTo(58,60);g.lineTo(70,76);g.lineTo(78,66);g.lineTo(88,88);g.fill();},
   g=>{g.fillRect(54,28,20,72);g.fillRect(28,54,72,20);},
   g=>{g.moveTo(72,24);g.lineTo(38,70);g.lineTo(62,70);g.lineTo(54,104);g.lineTo(92,56);g.lineTo(68,56);g.fill();},
   g=>{g.lineWidth=5;g.arc(42,78,18,0,7);g.moveTo(104,78);g.arc(86,78,18,0,7);g.moveTo(42,78);g.lineTo(56,48);g.lineTo(80,48);g.lineTo(64,78);g.lineTo(42,78);g.moveTo(80,48);g.lineTo(86,78);g.moveTo(76,38);g.lineTo(88,38);g.stroke();},
   g=>{for(let k=0;k<6;k++){g.beginPath();g.ellipse(64+Math.cos(k*1.047)*17,50+Math.sin(k*1.047)*17,12,9,k*1.047,0,7);g.fill();}g.fillRect(61,66,6,40);},
   g=>{g.fillRect(34,34,60,20);g.fillRect(58,54,12,50);},
   g=>{g.lineWidth=6;g.arc(44,64,17,0,7);g.moveTo(101,64);g.arc(84,64,17,0,7);g.moveTo(61,60);g.quadraticCurveTo(64,56,67,60);g.stroke();}];
  P.forEach((f,k)=>{const cx=(k%8)*128,cy=AH-256+(k>>3)*128;x.save();x.beginPath();x.rect(cx,cy,128,128);x.clip();x.translate(cx,cy);x.strokeStyle='#fff';x.fillStyle='#fff';x.lineCap='round';x.lineJoin='round';x.beginPath();f(x);x.restore();});
  tex=new T.CanvasTexture(c);tex.colorSpace=T.NoColorSpace;tex.anisotropy=4;tex.flipY=false;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;
  sm=mat(`in vec3 position;in vec3 aN;in vec2 uv;in vec4 aC;out vec3 vP,vN;out vec2 vU;out vec4 vC;void main(){vP=position;vN=aN;vU=uv;vC=aC;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`in vec3 vP,vN;in vec2 vU;in vec4 vC;uniform sampler2D uT;void main(){float a=vU.x<0.?1.:texture(uT,vU).a;if(a<.02)discard;vec3 c=lin(vC.rgb);vec3 col=lit(c,normalize(vN),vP,3.,1.)+c*uEnv.w*1.5*vC.a;vec4 q=fin(col,vP);o=vec4(q.rgb*a,a);}`,{uT:{value:tex}},{blend:'pre'});}
class SB{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];}
  quad(a,b,c,d,n,u0,v0,u1,v1,col){const o=this.p.length/3;for(const q of[a,b,c,d]){this.p.push(...q);this.n.push(...n);this.c.push(...col);}this.u.push(u0,v1,u1,v1,u1,v0,u0,v0);this.i.push(o,o+1,o+2,o,o+2,o+3);}
  mesh(){if(!this.i.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('aN',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('aC',new T.Float32BufferAttribute(this.c,4));g.setIndex(this.i);g.computeBoundingSphere();const m=new T.Mesh(g,sm);m.renderOrder=16;still(m);G.scene.add(m);return m;}}
const LIGHTB=new Set([4,5,9,11]);
const AWN=[[.60,.14,.12],[.16,.30,.24],[.80,.76,.66],[.18,.24,.38],[.72,.46,.16],[.34,.34,.36]];
export function nameOf(i){if(OWN.has(i))return OWN.get(i);const l=NAMES[D.b_cat[i]]||NAMES[0];return l[hash(i,11)*l.length|0];}
function detail(m,sb,i,lamps){
  const r0=D.b_ro[i],r1=D.b_ro[i+1],gl=D.b_gl[i]*.01,he=D.b_he[i]*.05,k=D.b_k[i];if(D.b_lm[i]||he<2.2)return;const s={...style(i)},R=prepRoof(i),hr=R.hr,{gH,fh,nf}=storeys(s,he);const os=D.b_os[i],yr=D.b_yr[i],sd=D.b_seed[i],base=D.b_base[i]*.1;const X=D.x0,Y=D.y0;const old=yr<1925,pitched=k>=1&&k<=4;const church=os===7;
  let longest=-1,le=-1;for(let r=r0;r<r1;r++){const a=D.b_vo[r],b=D.b_vo[r+1];for(let e=a;e<b;e++)if(D.b_et[e]===2){const f=e+1<b?e+1:a,L=Math.hypot(D.b_x[f]-D.b_x[e],D.b_y[f]-D.b_y[e]);if(L>longest){longest=L;le=e;}}}
  for(let r=r0;r<r1;r++){const a=D.b_vo[r],b=D.b_vo[r+1];for(let e=a;e<b;e++){const t=D.b_et[e],f=e+1<b?e+1:a,ax=D.b_x[e]*.02+X,ay=D.b_y[e]*.02+Y,bx=D.b_x[f]*.02+X,by=D.b_y[f]*.02+Y,L=Math.hypot(bx-ax,by-ay);if(L<.35)continue;const dx=(bx-ax)/L,dy=(by-ay)/L,nx=dy,ny=-dx;   // outward in map frame
    const h0=roofH(i,ax,ay),h1=roofH(i,bx,by),lvl=Math.abs(h0-h1)<.12&&Math.abs(h0-gl-he)<.4;const P=(u,o,y)=>[ax+dx*u+nx*o,y,-(ay+dy*u+ny*o)];
    const bar=(u0,u1,o0,o1,y0,y1)=>{m.quad(P(u0,o1,y0),P(u1,o1,y0),P(u1,o1,y1),P(u0,o1,y1));m.quad(P(u0,o1,y1),P(u1,o1,y1),P(u1,o0,y1),P(u0,o0,y1));m.quad(P(u0,o0,y0),P(u1,o0,y0),P(u1,o1,y0),P(u0,o1,y0));m.quad(P(u0,o0,y0),P(u0,o1,y0),P(u0,o1,y1),P(u0,o0,y1));m.quad(P(u1,o1,y0),P(u1,o0,y0),P(u1,o0,y1),P(u1,o1,y1));};
    m.gy=gl;
    if(lvl&&t&&t!==3&&k!==5&&k!==7){const y=gl+he;
      if(k===0){m.mat(S.metal,.40,.41,.42);if(old&&t===2){m.mat(S.plain,.86,.84,.78);bar(-.02,L+.02,-.05,.30,y-.12,y+.16);bar(0,L,0,.16,y-.46,y-.12);}else bar(-.01,L+.01,-.12,.07,y-.16,y+.14);}
      else if(old&&t===2&&s.cor){const c=[[.88,.86,.80],[.30,.36,.32],[.82,.76,.64],[.45,.44,.42]][sd&3];m.mat(S.plain,...c);bar(-.02,L+.02,-.05,.36,y-.10,y+.10);bar(0,L,0,.20,y-.40,y-.10);if(L>2.5&&(sd&7)<5)for(let u=.45;u<L-.2;u+=.9)bar(u-.06,u+.06,.18,.32,y-.28,y-.10);}
      else{m.mat(S.metal,.50,.52,.53);bar(-.02,L+.02,-.02,.17,y-.10,y+.05);}
    }
    if(!t||t===3||church)continue;
    // rain pipe at the seam between two houses
    if(t===2&&pitched&&lvl&&(sd&3)&&!base){m.mat(S.metal,.46,.48,.49);const u=.10;m.quad(P(u-.045,.10,gl+.1),P(u+.045,.10,gl+.1),P(u+.045,.10,gl+he-.1),P(u-.045,.10,gl+he-.1));m.quad(P(u+.045,.10,gl+.1),P(u+.045,0,gl+.1),P(u+.045,0,gl+he-.1),P(u+.045,.10,gl+he-.1));m.quad(P(u-.045,0,gl+.1),P(u-.045,.10,gl+.1),P(u-.045,.10,gl+he-.1),P(u-.045,0,gl+he-.1));}
    let nb=Math.max(1,Math.round(L/s.bw));if(L/nb>5.1)nb=Math.ceil(L/5);const bw=L/nb;
    if(t===2&&e===le&&gH>2&&!base){const di=nb<3?(sd&1)*(nb-1):Math.min(14,(sd&255)%nb);
      if(L>1.2){m.mat(S.slab,.42,.43,.45);bar(di*bw+.18,(di+1)*bw-.18,-.02,.34,gl-.35,gl+(s.shop?.045:.13));}
      if(old&&!s.shop&&L>3){const u=di*bw-.05>0?di*bw-.02:(di+1)*bw+.02,y=gl+2.35;m.mat(S.metal,.16,.17,.17);bar(u-.02,u+.02,0,.22,y+.36,y+.40);m.mat(S.plain,1,.72,.38);m.win=251;m.fl=0;bar(u-.075,u+.075,.13,.27,y+.08,y+.32);m.win=0;lamps.push(ax+dx*u+nx*.4,y+.2,-(ay+dy*u+ny*.4));}
      if(s.shop&&L>2.2){const n=nameOf(i),ci=cellOf.get(n),W=Math.min(L*.86,4.4),H=W/8,yy=gl+gH*.9125,cu=L/2,light=LIGHTB.has(((sd&255)/255*11.99)|0);const col=light?[.13,.12,.12,.1]:[.96,.91,.80,.55];const u0=(ci%2)*.5,v0=(ci>>1)*64/AH;
        sb.quad(P(cu-W/2,.05,yy-H/2),P(cu+W/2,.05,yy-H/2),P(cu+W/2,.05,yy+H/2),P(cu-W/2,.05,yy+H/2),[nx,0,-ny],u0+.004,v0+.0006,u0+.496,v0+62/AH,col);
        const h=hash(i,21);if(h<.42&&L>3&&!(D.b_cat[i]>18)){ // awning; not on banks, agents, opticians or garages
          const c=AWN[hash(i,22)*AWN.length|0],y1=gl+gH*.835,dp=1.15,y0=y1-.42,st=c===AWN[2]?null:(hash(i,23)<.5?[.88,.86,.80]:null),n=Math.max(2,Math.round((L-.5)/.32)),w=(L-.5)/n;for(let q=0;q<n;q++){const cc=st&&q%2?st:c;m.mat(S.plain,cc[0],cc[1],cc[2]);const a=.25+q*w,b_=a+w;m.quad(P(a,dp,y0),P(b_,dp,y0),P(b_,.02,y1),P(a,.02,y1));m.quad(P(a,dp,y0-.20),P(b_,dp,y0-.20),P(b_,dp,y0),P(a,dp,y0));m.mat(S.plain,cc[0]*.55,cc[1]*.55,cc[2]*.55);m.quad(P(b_,dp,y0),P(a,dp,y0),P(a,.02,y1),P(b_,.02,y1));}}
        if(h>.25&&h<.80&&old){ // hanging sign
          const u=(sd&1)?.35:L-.35,y=gl+gH+.25,c=[[.10,.17,.14],[.34,.10,.10],[.10,.14,.24],[.14,.13,.13]][sd>>2&3],ic=ICON[D.b_cat[i]]||0;m.mat(S.metal,.13,.13,.13);bar(u-.015,u+.015,0,.95,y+.72,y+.75);m.mat(S.plain,...c);bar(u-.025,u+.025,.22,.90,y,y+.66);const iu=(ic%8)/8,iv=(AH-256+(ic>>3)*128)/AH,cl=[.93,.80,.50,.4];const q=(o,sg)=>{const p0=P(u+o,sg>0?.24:.88,y+.01),p1=P(u+o,sg>0?.88:.24,y+.01);sb.quad(p0,p1,[p1[0],y+.65,p1[2]],[p0[0],y+.65,p0[2]],[dx*sg,0,-dy*sg],iu+.004,iv+.002,iu+.121,iv+.0605,cl);};q(.032,-1);q(-.032,1);}
      }
    }
    // balconies on newer flats
    if(os===2&&yr>1955&&L>5&&nf>2&&s.win!==C.curtain&&s.win!==C.ribbon){const c=[[.80,.80,.78],[.30,.32,.34],[.62,.60,.55]][sd%3];for(let q=(sd>>1)&1;q<nb;q+=2)for(let l=1;l<nf;l++){const u0=q*bw+.15,u1=(q+1)*bw-.15,y=gl+gH+(l-1)*fh;m.mat(S.conc,.62,.61,.59);bar(u0,u1,0,1.25,y-.14,y+.02);m.mat(S.metal,...c);const y1=y+1.02;m.quad(P(u0,1.24,y+.08),P(u1,1.24,y+.08),P(u1,1.24,y1),P(u0,1.24,y1));m.quad(P(u1,1.20,y+.08),P(u0,1.20,y+.08),P(u0,1.20,y1),P(u1,1.20,y1));for(const[uu,g]of[[u0,1],[u1,-1]]){m.quad(P(uu,g>0?0:1.24,y+.08),P(uu,g>0?1.24:0,y+.08),P(uu,g>0?1.24:0,y1),P(uu,g>0?0:1.24,y1));m.quad(P(uu+.03*g,g>0?1.24:0,y+.08),P(uu+.03*g,g>0?0:1.24,y+.08),P(uu+.03*g,g>0?0:1.24,y1),P(uu+.03*g,g>0?1.24:0,y1));}}}
    // dormers sit on the slope behind a level eave
    if(pitched&&lvl&&k!==2&&yr<1950&&t===2&&L>3.4&&hr-he>2.6&&hash(i,31)<.72){const n=Math.max(1,Math.min(5,Math.round(L/3.6)));for(let q=0;q<n;q++){const u=(q+.5)*L/n,dd=.95,w=.62;const yb=roofH(i,ax+dx*u-nx*dd,ay+dy*u-ny*dd);let e1=dd;const top=yb+1.55;while(e1<6&&roofH(i,ax+dx*u-nx*e1,ay+dy*u-ny*e1)<top-.05)e1+=.25;if(e1>=6||top>gl+hr+.1)continue;const A=(o,v,y)=>P(u+o,-v,y);
        m.mat(S.plain,.84,.82,.76);m.quad(A(-w,dd,yb-.15),A(w,dd,yb-.15),A(w,dd,top),A(-w,dd,top));m.mat(S.plain,.20,.23,.27);m.quad(A(-w+.16,dd-.012,yb+.18),A(-.04,dd-.012,yb+.18),A(-.04,dd-.012,top-.18),A(-w+.16,dd-.012,top-.18));m.quad(A(.04,dd-.012,yb+.18),A(w-.16,dd-.012,yb+.18),A(w-.16,dd-.012,top-.18),A(.04,dd-.012,top-.18));
        m.mat(S.slate,.32,.32,.34);m.quad(A(w,dd,yb-.15),A(w,e1,top-.05),A(w,e1,top),A(w,dd,top));m.quad(A(-w,e1,top-.05),A(-w,dd,yb-.15),A(-w,dd,top),A(-w,e1,top));m.mat(S.zinc,.46,.48,.50);m.quad(A(-w-.12,dd-.16,top),A(w+.12,dd-.16,top),A(w+.12,e1+.1,top+.10),A(-w-.12,e1+.1,top+.10));m.quad(A(-w-.12,dd-.16,top-.12),A(w+.12,dd-.16,top-.12),A(w+.12,dd-.16,top),A(-w-.12,dd-.16,top));}}
  }}
  // chimneys on the ridge
  if(pitched&&!church&&he>4&&os!==5&&hash(i,41)<(yr<1960?.9:.4)){const a=D.b_vo[r0],n=D.b_vo[r0+1]-a;const tx=R.tx,ty=R.ty;let c0=1e9,c1=-1e9;for(let v=a;v<a+n;v++){const w=(D.b_x[v]*.02+X)*tx+(D.b_y[v]*.02+Y)*ty;c0=Math.min(c0,w);c1=Math.max(c1,w);}const nc=yr<1930&&c1-c0>7?2:1;for(let q=0;q<nc;q++){const w=q?c1-.55:c0+.55,o=(hash(i,42+q)-.5)*1.2,x=tx*w+R.nx*(R.m+o),y=ty*w+R.ny*(R.m+o);if(!inside(i,x,y))continue;const yb=roofH(i,x,y);m.mat(S.brick,...s.base===S.brick||s.base===S.brick2?s.tint:[.50,.33,.27]);m.gy=yb-3;const an=Math.atan2(-ty,tx);m.box(x,yb-.8,yb+.95+.5*hash(i,44),-y,.28,.42,an);m.mat(S.conc,.6,.58,.54);const yt=yb+.95+.5*hash(i,44);m.box(x,yt,yt+.08,-y,.34,.48,an);m.mat(S.plain,.62,.34,.24);for(const g of[-.18,.18])m.box(x+Math.cos(an+Math.PI/2)*g,yt+.08,yt+.38,-y+Math.sin(an+Math.PI/2)*g,.10,.10,an,{taper:.8});}}
  // plant on big flat roofs
  if(k===0&&he>7){const a=D.b_vo[r0],n=D.b_vo[r0+1]-a;let x=0,y=0,ar=0;for(let v=a,p=a+n-1;v<a+n;p=v++){const x0=D.b_x[p]*.02,y0=D.b_y[p]*.02,x1=D.b_x[v]*.02,y1=D.b_y[v]*.02,z=x0*y1-x1*y0;ar+=z;x+=(x0+x1)*z;y+=(y0+y1)*z;}x=x/(3*ar)+X;y=y/(3*ar)+Y;if(ar/2>160&&inside(i,x,y)){m.mat(S.metal,.60,.61,.62);m.gy=gl+he-3;const an=hash(i,51)*.4;m.box(x,gl+he,gl+he+2.4,-y,2.4,1.7,an);m.mat(S.metal,.44,.45,.46);m.box(x+4.2,gl+he,gl+he+1.1,-y+.6,.9,.9,an);}}
}
function inside(i,x,y){let c=false;const r=D.b_ro[i],a=D.b_vo[r],b=D.b_vo[r+1];for(let v=a,p=b-1;v<b;p=v++){const x0=D.b_x[v]*.02+D.x0,y0=D.b_y[v]*.02+D.y0,x1=D.b_x[p]*.02+D.x0,y1=D.b_y[p]*.02+D.y0;if((y0>y)!==(y1>y)&&x<(x1-x0)*(y-y0)/(y1-y0)+x0)c=!c;}return c;}
// ---- streaming in 60 m cells
const CS=60,cells=new Map();let idx=null,W=0;
function hang(){const sb=new SB();for(const p of plates){const ci=cellOf.get(p.name),n=[Math.cos(p.a),0,-Math.sin(p.a)],r=[-n[2],0,n[0]],h=p.w/16,at=(k,y)=>[p.x-r[0]*k*p.w/2,p.y+y*h,p.z-r[2]*k*p.w/2],u0=(ci%2)*.5,v0=(ci>>1)*64/AH;sb.quad(at(-1,-1),at(1,-1),at(1,1),at(-1,1),n,u0,v0,u0+.5,v0+64/AH,p.col||[.96,.93,.84,.6]);}sb.mesh();}
export function initDetail(){atlas();hang();W=Math.ceil((D.box[2]-D.x0)/CS)+1;idx=new Map();for(let i=0;i<D.b_he.length;i++){const v=D.b_vo[D.b_ro[i]],k=((D.b_y[v]*.02/CS)|0)*W+((D.b_x[v]*.02/CS)|0);let l=idx.get(k);if(!l)idx.set(k,l=[]);l.push(i);}}
export function detailUpdate(x,z,R,budget){const ci=Math.floor((x-D.x0)/CS),cj=Math.floor((-z-D.y0)/CS),n=Math.ceil(R/CS),t0=performance.now();let best=null,left=0;const todo=[];
  for(let j=cj-n;j<=cj+n;j++)for(let i=ci-n;i<=ci+n;i++){const k=j*W+i;if(i<0||j<0||i>=W||cells.has(k)||!idx.has(k))continue;const d=Math.hypot(D.x0+(i+.5)*CS-x,-(D.y0+(j+.5)*CS)-z);if(d<R)todo.push([d,k,i,j]);}
  if(todo.length){todo.sort((a,b)=>a[0]-b[0]);for(const[d,k,i,j]of todo){const m=new MB(D.x0+(i+.5)*CS,-(D.y0+(j+.5)*CS),4096),sb=new SB(),lm=[];for(const b of idx.get(k))detail(m,sb,b,lm);cells.set(k,{m:m.build(G.scene,{near:true}),s:sb.mesh(),l:lm,x:D.x0+(i+.5)*CS,z:-(D.y0+(j+.5)*CS)});left++;if(performance.now()-t0>budget)break;}}
  for(const[k,c]of cells)if(Math.hypot(c.x-x,c.z-z)>R+90){if(c.m)drop(c.m);if(c.s){G.scene.remove(c.s);c.s.geometry.dispose();}cells.delete(k);break;}
  return todo.length-left;}
/** lanterns beside old front doors */
export function detailLights(x,z){const on=U.uEnv.value.w;if(on<.02)return;for(const c of cells.values()){if(Math.hypot(c.x-x,c.z-z)>150)continue;for(let k=0;k<c.l.length;k+=3){const d=(c.l[k]-x)**2+(c.l[k+2]-z)**2;if(d<6400)lights.add(c.l[k],c.l[k+2],4.2,.30*on,.17*on,.07*on);glows.add(c.l[k],c.l[k+1],c.l[k+2],.4,.8*on,.46*on,.2*on);}}}
