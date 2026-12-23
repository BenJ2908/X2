// Finds the streets and paths that the map leads through a wall (arcades, walkways on an upper floor, small errors in the map)
// and the alleys where only people on foot fit, and writes them to ../js/shut.js. Traffic and people leave those out.
// Run it after every change of the map:  node tools/check_shut.js   (needs playwright with chromium)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),TYPE={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.json':'application/json','.woff2':'font/woff2'};
const server=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith(path.sep))f+='index.html';fs.readFile(f,(e,b)=>{if(e||!f.startsWith(ROOT)){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':TYPE[path.extname(f)]||'application/octet-stream'});r.end(b);});});

// runs in the page, with the city loaded
async function check(){
  const {D}=await import('/js/data.js'),P=await import('/js/phys.js'),G=await import('/js/ground.js'),E={},Q={};
  const out=p=>p.x<D.play[0]||p.x>D.play[2]||-p.z<D.play[1]||-p.z>D.play[3];
  // 1. more than 1.7 m of the centre line within 40 cm of a building
  const near={};for(let e=0;e<D.e_c.length;e++){if(D.e_c[e]>12||D.e_lev[e])continue;const hit={};for(let s=.7;s<D.e_len[e]-.3;s+=.8){G.edgeAt(e,s,E);if(out(E))continue;P.contacts(E.x,E.z,.4,E.y,1.2,.5,false);for(let i=0;i<P.HIT.n;i++){if(P.HIT.k[i])continue;const o=P.own[P.HIT.id[i]];if(o>=0)hit[o]=(hit[o]||0)+1;}}const n=Object.values(hit).reduce((a,b)=>a+b,0);if(n*.8>1.7)near[e]=1;}
  const shut=new Set(Object.keys(near).map(Number));
  // 2. the centre line crosses a wall
  const {sx,sz,ex,ez,y0,y1,own}=P,C=20,cell=new Map(),at=v=>Math.floor(v/C);
  for(let i=0;i<P.segCount();i++){if(own[i]<0)continue;for(let a=at(Math.min(sx[i],ex[i]));a<=at(Math.max(sx[i],ex[i]));a++)for(let b=at(Math.min(sz[i],ez[i]));b<=at(Math.max(sz[i],ez[i]));b++){const k=a+','+b;(cell.get(k)||cell.set(k,[]).get(k)).push(i);}}
  const crosses=(ax,y,az,bx,bz)=>{for(const k of new Set([at(ax)+','+at(az),at(bx)+','+at(bz)]))for(const i of cell.get(k)||[]){if(y<y0[i]||y>y1[i])continue;const dx=bx-ax,dz=bz-az,ux=ex[i]-sx[i],uz=ez[i]-sz[i],n=dx*uz-dz*ux;if(Math.abs(n)<1e-6)continue;const t=((sx[i]-ax)*uz-(sz[i]-az)*ux)/n,u=((sx[i]-ax)*dz-(sz[i]-az)*dx)/n;if(t>=0&&t<=1&&u>=0&&u<=1)return true;}return false;};
  for(let e=0;e<D.e_c.length;e++){if(D.e_c[e]>12||D.e_lev[e]||shut.has(e))continue;const N=Math.max(1,Math.ceil(D.e_len[e]));for(let k=0;k<N;k++){G.edgeAt(e,D.e_len[e]*k/N,E);G.edgeAt(e,D.e_len[e]*(k+1)/N,Q);if(!out(E)&&crosses(E.x,E.y+.9,E.z,Q.x,Q.z)){shut.add(e);break;}}}
  // 3. something solid within 92 cm of the middle of a path: too narrow for a cart or a scooter
  const thin=[];for(let e=0;e<D.e_c.length;e++){const c=D.e_c[e];if(c<9||c>12||shut.has(e))continue;for(let s=.5;s<D.e_len[e];s+=.7){G.edgeAt(e,s,E);if(out(E))continue;const y=D.e_lev[e]?G.floorAt(E.x,E.z,E.y+.7,.8).h:E.y;if(P.contacts(E.x,E.z,.92,y,1.3,.62,false)){thin.push(e);break;}}}
  return{shut:[...shut].sort((a,b)=>a-b),thin};}

(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{const p=await b.newPage({viewport:{width:640,height:400}});await p.goto(`http://127.0.0.1:${server.address().port}/?q=low`);await p.waitForFunction('window.mergelReady',null,{timeout:120000});const r=await p.evaluate(check);
    fs.writeFileSync(path.join(ROOT,'js/shut.js'),`// Streets and paths that run into a building in the map data (upper walkways, arcades): nobody walks or drives there on their own.
// Made with tools/check_shut.js after every change of the map.
export const SHUT=new Set([${r.shut}]);
// Alleys and paths where only people on foot fit through.
export const THIN=new Set([${r.thin}]);
`);console.log(r.shut.length,'closed,',r.thin.length,'narrow');}
  finally{await b.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
