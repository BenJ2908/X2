import requests,io,math,sys,concurrent.futures as cf
from pmtiles.reader import Reader
from PIL import Image
import numpy as np
U='https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/mapterhorn/mapterhorn/6-33-21.pmtiles'
S=requests.Session()
def rng(o,n):
    r=S.get(U,headers={'Range':f'bytes={o}-{o+n-1}'},timeout=60);r.raise_for_status();return r.content
R=Reader(rng);h=R.header();print({k:str(v) for k,v in h.items() if 'zoom' in k or 'type' in k or 'comp' in k})
def tile(lon,lat,z):
    n=2**z;return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
if __name__=="__main__":
  for z in (17,16,15,14,13):
      x,y=tile(5.6883,50.8489,z)
      d=R.get(z,int(x),int(y))
      print(z,int(x),int(y),d and len(d),d and d[:12])
      if d:
          im=Image.open(io.BytesIO(d));a=np.asarray(im.convert('RGB')).astype(float);e=a[...,0]*256+a[...,1]+a[...,2]/256-32768
          print(im.size,im.mode,'elev',e.min(),np.median(e),e.max());break
  