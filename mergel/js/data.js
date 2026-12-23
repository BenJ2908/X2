// Loads and decodes the packed city. Game space: x east, y up, z south, metres; origin near the Maas in the centre.
export const D={};
export const OWN=new Map();             // buildings that carry a fixed shop name for the story
const TY={u1:Uint8Array,i1:Int8Array,u2:Uint16Array,i2:Int16Array,i4:Int32Array,f4:Float32Array};
function section(buf,base,[off,n,t,delta]){
  const src=new Uint8Array(buf,base+off),sz=+t[1],A=TY[t];
  if(t==='f4')return new Float32Array(buf.slice(base+off,base+off+n*4));
  const out=new A(n);
  if(sz===1){
    if(!delta){out.set(new A(buf,base+off,n));return out;}
    for(let i=0;i<n;i++)out[i]=src[i]+(i>=delta?out[i-delta]:0);
    return out;
  }
  if(sz===2)for(let i=0;i<n;i++)out[i]=src[i]|src[n+i]<<8;
  else for(let i=0;i<n;i++)out[i]=src[i]|src[n+i]<<8|src[2*n+i]<<16|src[3*n+i]<<24;
  if(delta)for(let i=delta;i<n;i++)out[i]+=out[i-delta];
  return out;
}
async function inflate(blob){
  if(typeof DecompressionStream==='function'){
    const s=blob.stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(s).arrayBuffer();
  }
  throw new Error('This browser is too old for the game: it cannot unpack the city file.');
}
/** fetch with real byte progress */
export async function fetchBytes(url,onBytes){
  const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);
  if(!r.body||!r.body.getReader){const b=await r.blob();onBytes&&onBytes(b.size);return b;}
  const rd=r.body.getReader(),parts=[];
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);onBytes&&onBytes(value.length);}
  return new Blob(parts);
}
export async function loadCity(onBytes){
  const blob=await fetchBytes('data/city.bin',onBytes);
  let buf=await blob.arrayBuffer();const h=new Uint8Array(buf,0,2);
  if(h[0]===0x1f&&h[1]===0x8b)buf=await inflate(blob);           // some hosts unpack it on the way already
  const hl=new DataView(buf).getUint32(0,true),hd=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),base=4+hl;
  for(const k in hd)if(k!=='sec')D[k]=hd[k];
  for(const k in hd.sec)D[k==='skirt'?'skirt_h':k]=section(buf,base,hd.sec[k]);
  // terrain: undo the 2-D prediction
  const[g,NX,NY]=D.grid,d2=D.terr,H=new Float32Array(NX*NY),row=new Int32Array(NX);
  for(let j=0,p=0;j<NY;j++){let a=0;for(let i=0;i<NX;i++,p++){a+=d2[p];row[i]+=a;H[p]=row[i]*.01;}}
  D.H=H;D.terr=null;
  D.x0=D.box[0];D.y0=D.box[1];                                   // south-west corner in "map" metres (x east, y north); z=-y
  const pre=(n)=>{const o=new Uint32Array(n.length+1);let s=0;for(let i=0;i<n.length;i++){o[i]=s;s+=n[i];}o[n.length]=s;return o;};
  D.b_ro=pre(D.b_nr);D.b_vo=pre(D.b_rl);D.g_po=pre(D.g_n);D.g_ro=pre(D.g_nr);D.g_vo=pre(D.g_rl);D.w_ro=pre(D.w_nr);D.w_vo=pre(D.w_rl);D.e_vo=pre(D.e_n);D.wl_vo=pre(D.wl_n);D.d_ro=pre(D.d_nr);D.d_vo=pre(D.d_rl);D.d_eo=pre(D.d_ne);
  // z index for bridge and tunnel edges
  D.e_zo=new Int32Array(D.e_n.length);{let s=0;for(let i=0;i<D.e_n.length;i++){if(D.e_lev[i]){D.e_zo[i]=s;s+=D.e_n[i];}else D.e_zo[i]=-1;}}
  return D;
}
/** bare terrain height (pavement level), x east / z south */
export function terrain(x,z){
  const[g,NX,NY]=D.grid;let u=(x-D.x0)/g,v=(-z-D.y0)/g;u=u<0?0:u>NX-1.001?NX-1.001:u;v=v<0?0:v>NY-1.001?NY-1.001:v;
  const i=u|0,j=v|0,a=u-i,b=v-j,p=j*NX+i,H=D.H;
  return (H[p]*(1-a)+H[p+1]*a)*(1-b)+(H[p+NX]*(1-a)+H[p+NX+1]*a)*b;
}
export function zoneAt(x,z){
  const[s,w,h]=D.zdim,i=((x-D.x0)/s)|0,j=((-z-D.y0)/s)|0;
  if(i<0||j<0||i>=w||j>=h)return'';const k=D.zone[j*w+i];return k?D.znames[k-1]:'';
}
