// Tiny event bus: the simulation tells, sound, missions and police listen.
const H={};
export const on=(n,f)=>{(H[n]||(H[n]=[])).push(f);return()=>{const l=H[n],i=l.indexOf(f);if(i>=0)l.splice(i,1);};};
export const emit=(n,...a)=>{const l=H[n];if(l)for(const f of l.slice())f(...a);};
export const cl=(x,a,b)=>x<a?a:x>b?b:x;
export const wrap=a=>{a%=Math.PI*2;return a>Math.PI?a-Math.PI*2:a<-Math.PI?a+Math.PI*2:a;};
export const mixA=(a,b,t)=>a+wrap(b-a)*t;
/** shared, changing facts about the moment */
export const W={t:0,dt:0,hour:10,winter:false,wet:0,snow:0,night:0,ease:1,px:0,py:0,pz:0,cx:0,cy:0,cz:0,cdx:1,cdz:0,grip:1,q:null,low:false};
/** is a spot in front of the camera? */
export const inView=(x,z,pad=4)=>{const dx=x-W.cx,dz=z-W.cz;const f=dx*W.cdx+dz*W.cdz;return f>-pad&&Math.abs(dx*W.cdz-dz*W.cdx)<f*W.fovk+pad;};
