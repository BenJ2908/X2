// Fixed addresses for the story: real corners of the city, made-up tenants.
import {D,OWN,terrain} from './data.js';
export const POI={};
const cen=i=>{const a=D.b_vo[D.b_ro[i]],n=D.b_vo[D.b_ro[i]+1]-a;let x=0,z=0;for(let k=a;k<a+n;k++){x+=D.x0+D.b_x[k]*.02;z-=D.y0+D.b_y[k]*.02;}return[x/n,z/n];};
/** longest street front of a building: a point before it, looking out */
export function frontOf(i,out=1.5){let L0=0,o=null;for(let r=D.b_ro[i];r<D.b_ro[i+1];r++){const a=D.b_vo[r],b=D.b_vo[r+1];for(let e=a;e<b;e++){if(D.b_et[e]!==2)continue;const f=e+1<b?e+1:a,ax=D.x0+D.b_x[e]*.02,ay=D.y0+D.b_y[e]*.02,bx=D.x0+D.b_x[f]*.02,by=D.y0+D.b_y[f]*.02,L=Math.hypot(bx-ax,by-ay);if(L>L0){L0=L;const nx=(by-ay)/L,ny=-(bx-ax)/L;o={x:(ax+bx)/2+nx*out,z:-((ay+by)/2+ny*out),a:Math.atan2(ny,nx),L,b:i};}}}return o;}
/** give the nearest fitting house at a spot a shop and a name */
function claim(id,x,z,name,cat,o={}){let b=-1,bd=o.r||70;for(let i=0;i<D.b_he.length;i++){if(OWN.has(i)||D.b_lm[i]||D.b_base[i])continue;const v=D.b_vo[D.b_ro[i]],qx=D.x0+D.b_x[v]*.02-x,qz=-(D.y0+D.b_y[v]*.02)-z;if(qx*qx+qz*qz>bd*bd+900)continue;const h=D.b_he[i]*.05;if(h<(o.h||5)||h>(o.hx||16))continue;const f=frontOf(i);if(!f||f.L<(o.L||4.2)||f.L>(o.Lx||16))continue;const c=cen(i),d=Math.hypot(c[0]-x,c[1]-z);if(d<bd){bd=d;b=i;}}
  if(b<0)return POI[id]={id,x,z,y:terrain(x,z),a:0,name};OWN.set(b,name);if(cat){D.b_cat[b]=cat;D.b_os[b]=3;}const f=frontOf(b);return POI[id]={id,x:f.x,z:f.z,y:terrain(f.x,f.z),a:f.a,name,b};}
const at=(id,x,z,name,a=0)=>POI[id]={id,x,z,y:terrain(x,z),a,name};
export function initPlaces(){
  claim('fien',-131,-735,'Bakkerij Fien',7,{r:60});claim('vlaai2',430,-880,'Vlaai & Zo',7);claim('vlaai3',-405,-1185,'Vlaai & Zo',7);
  claim('party',-415,-1285,'Feestwinkel De Toeter',17);claim('kleding',-330,-925,'Atelier Zwaan',1);claim('kleding2',285,-880,'De Naad',1);claim('cafe',-262,-675,'Café De Ster',5,{r:60});claim('cafe2',-600,-770,'Café De Klok',5,{r:90});
  claim('museum',-640,-470,'Museum Mosa',11,{r:90,L:6,Lx:30});claim('koerier',560,-870,'Bibi Koerier',14,{r:80});claim('moor',851,-640,'Garage De Moor',22,{h:3,Lx:60,r:120});claim('moor2',-840,-1400,'Garage De Moor',22,{h:3,Lx:60,r:120});claim('moor3',1230,-311,'Garage De Moor',22,{h:3,Lx:60,r:140});claim('moor4',-880,-2040,'Garage De Moor',22,{h:3,Lx:60,r:140});claim('moor5',1240,1440,'Garage De Moor',22,{h:3,Lx:60,r:160});
  claim('politie',-650,-10,'Politie',4,{r:160,h:4,L:8,Lx:80,hx:40});
  at('station',628,-893,'Station');at('vrijthof',-535,-835,'Vrijthof');at('markt',-352,-1092,'Markt');at('olv',-228,-650,'Onze-Lieve-Vrouweplein');at('bassin',-345,-1590,"'t Bassin");at('helpoort',-118,-425,'Helpoort');at('bonne',330,-130,'Bonnefanten');at('fort',-790,640,'Fort Sint Pieter');at('mecc',1200,420,'Forum');at('zorg',1190,950,'Ziekenhuis');at('stadion',1427,-1743,'Stadion');at('plein',303,-526,'Plein 1992');at('gouv',470,360,'Gouvernement');at('groeve',-150,1600,'Zonneberg');}
