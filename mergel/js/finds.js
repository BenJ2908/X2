// Forty marl blocks with something true on each, and a dozen postcards to take yourself.
import {D,terrain} from './data.js';
import {W,emit,cl} from './bus.js';
import {S,pay,save} from './game.js';
import {me} from './player.js';
import {floorAt,waterAt,surfAt} from './ground.js';
import {contacts,HIT,insideBuilding} from './phys.js';
import {blocks} from './mark.js';
import {hud,card,toast} from './hud.js';
const B=(x,z,n,t,o={})=>({x,z,n,t,...o});
export const BLOCKS=[
 B(-118,-425,'Helpoort','Built around 1229, when the town was first allowed a wall. No city gate in the Netherlands that still stands is older.'),
 B(2,-877,'Sint Servaasbrug','Built between 1280 and 1298. The bridge before it had collapsed in 1275.',{up:1}),
 B(-92,-912,'The Roman bridge','The Romans had a bridge near here in the first century. In 1963 dredgers brought up wood from it, and pieces of Roman sculpture.'),
 B(69,-518,'Hoge Brug','Open since 2003, 261 metres long, and not a single pier in the water. The barges like that.',{up:1}),
 B(-322,-1066,'Town hall','Designed by Pieter Post and built between 1659 and 1664. The council moved in before the tower was finished.'),
 B(-556,-838,'Two lords','For centuries this town obeyed two lords at once: the duke of Brabant and the prince-bishop of Liège.'),
 B(-408,-1104,'Minckelers','Jan Pieter Minckelers from Maastricht made light from coal gas in the 18th century. That is why the statue holds a flame.'),
 B(-392.5,-939.5,'Dominican church','Consecrated in 1294. Later French cavalry stabled horses in it. It has been a concert hall, a bicycle shed and, since about 2006, a bookshop.'),
 B(-243,-541,'Bisschopsmolen','A mill stood here in the 11th century. It belonged to Godfrey of Bouillon, who pawned it to the bishop of Liège. The wheel still turns, for spelt.'),
 B(-903.5,-257,'D’Artagnan','The real one. A musket ball killed him near the Tongerse Poort on 25 June 1673, in front of the walls he had come to take. In 2026 a skeleton was found that may be his. Nobody dares to say so for certain.'),
 B(-770,618,'Fort Sint Pieter','A five-sided fort from around 1701 to keep attackers off this hill. The army gave it up in 1867.'),
 B(-655,-478,'The great animal','Around 1780 quarrymen found the skull of a sea monster in the Sint-Pietersberg. French troops took it to Paris in 1795. It is still there.'),
 B(-196,1915,'Maastrichtian','The last age of the dinosaurs is named after this town. The Belgian geologist André Dumont came up with it in 1849, on this hill.'),
 B(-365,1630,'The caves','They are not caves but quarries, sawn out by hand since the 13th century. There were about 20,000 passages. Some 8,000 are left.'),
 B(-712,800,'The Night Watch','During the war Rembrandt’s Night Watch lay rolled up in a vault inside this hill, with some 800 other works of art.'),
 B(1038,-858,'Free first','Maastricht was the first Dutch city to be liberated, on 13 and 14 September 1944, by the American division called Old Hickory.'),
 B(470,352,'The Treaty','On 7 February 1992 twelve countries signed the Treaty on European Union in this building. Most of Europe learned to spell Maastricht that week.'),
 B(-691,-595,'University','Queen Juliana signed the founding charter on 9 January 1976. The first faculty was medicine.'),
 B(-178.5,-1132,'White star','The town flag is red with a white star. From 1938 to 1994 it was plain white and red, and looked just like the Polish one.'),
 B(618,-868,'The station','A brick building by George Willem van Heukelom, finished during the First World War, with room for customs: the trains came from abroad.'),
 B(738,-600,'First train','The railway arrived on 23 October 1853 and went to Aachen. Three years later you could also go to Hasselt.'),
 B(318,-128,'Bonnefanten','Museum by the Italian architect Aldo Rossi, opened in March 1995. Its 28 metre tower looks like a rocket that changed its mind.'),
 B(-446,-1660,'De Sphinx','Petrus Regout started an earthenware factory here in the 1830s. It carried the name De Sphinx from 1899 and stopped in 2006.'),
 B(-424,-1560,'Eiffel building','The big white factory, eight floors high, was built between 1927 and 1941. Everybody calls it the Eiffel building.'),
 B(-433,-1700,'Thirty thousand tiles','The passage near here is 120 metres long and tells the story of the potteries on about 30,000 tiles.'),
 B(-370,-1600,'’t Bassin','Harbour of the Zuid-Willemsvaart, the canal to ’s-Hertogenbosch, dug between 1822 and 1826 as a shortcut for the winding Maas.'),
 B(-604,-742,'Sint-Jan','The first tower blew down in a storm in 1366. This one is red, and between 70 and 79 metres high, depending on whom you ask.'),
 B(-646,-901,'Sint Servaas','The oldest church still standing in the Netherlands, built over the grave of Saint Servatius.'),
 B(-226,-640,'Second-hand stones','Look low in the west wall of the Onze-Lieve-Vrouwebasiliek. The biggest blocks were cut by Romans, for their fort.'),
 B(-194.5,-708.5,'Under the hotel','In a hotel cellar on this square lie a Roman road and pieces of a column for Jupiter.'),
 B(-131,-742,'The fort','Behind these shops stood a Roman fort with ten towers. The tree rings in its oak piles say 333. The town grew out of it.'),
 B(-883.5,-799,'Kruisheren','Crosier monks came to live here in 1438. Since 2005 it is a hotel with sixty rooms and very good acoustics.'),
 B(-1030,-172,'Casemates','Under this park run mine galleries, dug between 1575 and 1825 to blow up besiegers from below. All together about 14 kilometres.'),
 B(-1262,-1352,'Hoge Fronten','Earthworks from the 1770s. Wall lizards sunbathe on the bricks and have no idea that this was a front line.'),
 B(-140,2090,'Eagle owls','In 1997 a pair of eagle owls raised young in this quarry. It was the first time in the Netherlands.'),
 B(-60,1500,'Cement','For almost a century the hill was turned into cement. The digging ended on 1 July 2018.'),
 B(-142,-716,'Limburgse vlaai','A protected name in the European Union since January 2024. Only bakers in Dutch and Belgian Limburg may use it.'),
 B(-352,-1160,'Mooswief','The market woman. On carnival Sunday a giant doll of her goes up a pole on the Vrijthof, after eleven cannon shots.'),
 B(1161.5,-741,'Two decks','Under this green avenue the motorway runs through two tunnels on top of each other, 2.3 kilometres long, since December 2016. A first for the country.'),
 B(-262,-330,'Stadspark','In 1867 the town stopped being a fortress and could finally have a park. The park even had bears.')];
// x,z = where you stand, t = what you aim at, w = how many degrees of the view belong in the picture
export const CARDS=[
 {id:'vrijthof',n:'Vrijthof',x:-512,z:-846,t:[-622,24,-790],w:33},{id:'brug',n:'Sint Servaasbrug',x:100,z:-962,t:[0,4,-878],w:32},{id:'helpoort',n:'Helpoort',x:-122,z:-430,t:[-107,9,-447],w:52},{id:'olv',n:'Onze-Lieve-Vrouweplein',x:-224,z:-620,t:[-201,18.5,-646],w:60},{id:'markt',n:'Markt',x:-273,z:-1050,t:[-328,15,-1089],w:50},{id:'bonne',n:'Bonnefanten',x:170,z:-120,t:[366,12,-103],w:25},
 {id:'fort',n:'Fort Sint Pieter',x:-876,z:679,t:[-841,46,618],w:50},{id:'hogebrug',n:'Hoge Brug',x:82,z:-381,t:[70,10,-518],w:52},{id:'bassin',n:'’t Bassin',x:-321,z:-1540,t:[-330,6,-1640],w:46},{id:'uitzicht',n:'The town from the hill',x:-791,z:611,t:[-590,27,-770],w:16},{id:'station',n:'Station',x:571,z:-905,t:[650,13,-912],w:44},{id:'groeve',n:'The quarry',x:-587,z:1883,t:[-420,14,2050],w:50}];
const PK=id=>'mergel.pic.'+id;export const cardPic=id=>{try{return localStorage.getItem(PK(id));}catch{return null;}};export const keepPic=(id,s)=>{try{localStorage.setItem(PK(id),s);}catch{}};
/** a dry spot to stand on, as close as possible to where it was meant to be */
export function free(x,z,o={}){let y0=o.up?1e3:undefined;for(let r=0;r<26;r+=r<4?.5:1.2)for(let k=0,n=r?Math.ceil(r*4+6):1;k<n;k++){const a=k/n*6.283,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;const f=floorAt(X,Z,o.y??(y0??terrain(X,Z)+1.4),.6);if(f.water||insideBuilding(X,Z)||!o.up&&surfAt(X,Z)<0&&waterAt(X,Z)!==null)continue;let bad=false;const c=contacts(X,Z,o.r||.5,f.h,1.7,.4);for(let i=0;i<c;i++)if(HIT.d[i]>.02)bad=true;if(bad)continue;return{x:X,z:Z,y:f.h,r};}return null;}
export function initFinds(){for(const b of BLOCKS){const f=free(b.x,b.z,{up:b.up,r:.7});if(f){b.x=f.x;b.z=f.z;b.y=f.y;b.mv=f.r;}else b.lost=true;}for(const c of CARDS){const f=free(c.x,c.z,{r:.6});if(f){c.x=f.x;c.z=f.z;c.y=f.y;c.mv=f.r;}}}
let near=null;const GIFT={10:['Ten blocks. Your legs feel stronger.','You run longer.'],20:['Twenty blocks. A stranger gives you a jacket.','New outfit: Quarryman.'],30:['Thirty blocks. The pockets of your coat grow.','You can carry twice as much vlaai.'],40:['All forty blocks!','Something red with a star on it is parked at the bakery.']};
export const nearBlock=()=>{let b=null,bd=1e9;BLOCKS.forEach((q,i)=>{if(S.blocks.includes(i)||q.lost)return;const d=Math.hypot(q.x-me.x,q.z-me.z);if(d<bd){bd=d;b=q;}});return b;};
export function findsUpdate(){BLOCKS.forEach((b,i)=>{if(b.lost||S.blocks.includes(i))return;const dx=b.x-me.x,dz=b.z-me.z,d2=dx*dx+dz*dz;if(d2<1.9&&Math.abs(b.y-me.y)<2.4&&!me.ko&&!me.freeze){S.blocks.push(i);const n=S.blocks.length;emit('found');pay(10);toast(`<b>${b.n}</b> ${b.t}`,9+b.t.length*.03);toast(`Marl block <b>${n} of ${BLOCKS.length}</b>`,4);const g=GIFT[n];if(g){card(g[0],g[1],{t:5});if(n===20&&!S.fits.includes('groeve'))S.fits.push('groeve');}save(true);}});}
export function drawFinds(){BLOCKS.forEach((b,i)=>{if(b.lost||S.blocks.includes(i))return;const d=Math.hypot(b.x-W.cx,b.z-W.cz);if(d<140)blocks.push([b.x,b.y+.95,b.z,1]);});}
