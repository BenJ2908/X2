# download terrain tiles for the wider area, cache as npy in RD grid at 4 m; also dump a hillshade
import requests,io,math,sys,os,time,concurrent.futures as cf,numpy as np
from pmtiles.reader import Reader
from PIL import Image
from pyproj import Transformer
from terr import R  # opens archive
Z=int(sys.argv[1]);STEP=float(sys.argv[2]);X0,Y0,X1,Y1=map(float,sys.argv[3:7]);OUT=sys.argv[7]
T=Transformer.from_crs(28992,4326,always_xy=True)
xs=np.arange(X0,X1+.01,STEP);ys=np.arange(Y0,Y1+.01,STEP)
gx,gy=np.meshgrid(xs,ys);lon,lat=T.transform(gx.ravel(),gy.ravel())
n=2**Z;tx=(lon+180)/360*n;ty=(1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*n
need=sorted(set(zip(tx.astype(int),ty.astype(int))));print('tiles',len(need),flush=True)
def get(k):
    for a in range(4):
        try:
            d=R.get(Z,k[0],k[1]);break
        except Exception as e:time.sleep(1+a);d=None
    if not d:return k,None
    a=np.asarray(Image.open(io.BytesIO(d)).convert('RGB')).astype(np.float32);return k,a[...,0]*256+a[...,1]+a[...,2]/256-32768
T0=time.time()
with cf.ThreadPoolExecutor(8) as ex:tiles=dict(ex.map(get,need))
print('got',sum(v is not None for v in tiles.values()),round(time.time()-T0,1),'s')
h=np.full(lon.shape,np.nan,np.float32)
for k,a in tiles.items():
    if a is None:continue
    m=(tx.astype(int)==k[0])&(ty.astype(int)==k[1]);s=a.shape[0]
    fx=(tx[m]-k[0])*s-.5;fy=(ty[m]-k[1])*s-.5
    ix=np.clip(np.floor(fx).astype(int),0,s-2);iy=np.clip(np.floor(fy).astype(int),0,s-2);u=np.clip(fx-ix,0,1);v=np.clip(fy-iy,0,1)
    h[m]=(a[iy,ix]*(1-u)*(1-v)+a[iy,ix+1]*u*(1-v)+a[iy+1,ix]*(1-u)*v+a[iy+1,ix+1]*u*v)
h=h.reshape(gx.shape);np.save(OUT,h);print(h.shape,np.nanmin(h),np.nanmax(h),'nan',np.isnan(h).sum())
gy_,gx_=np.gradient(h,STEP);sh=np.clip(.55+.45*(-gx_*.7+-gy_*.7)/np.sqrt(1+gx_**2+gy_**2)*2.2,0,1)
Image.fromarray((np.nan_to_num(sh)[::-1]*255).astype(np.uint8)).save(OUT.replace('.npy','.png'))
