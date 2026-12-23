"""Pull one Overture type for a bbox with HTTP range reads (no S3 client needed)."""
import sys, io, os, re, json, threading, concurrent.futures as cf
import requests, pyarrow as pa, pyarrow.parquet as pq
from cfg import RAW
BASE='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
REL='2026-12-16.0'
S=requests.Session()
ad=requests.adapters.HTTPAdapter(pool_connections=8,pool_maxsize=8,max_retries=5)
S.mount('https://',ad)
def ls(prefix):
    out=[];tok=None
    while True:
        p={'list-type':'2','prefix':prefix}
        if tok:p['continuation-token']=tok
        r=S.get(BASE,params=p,timeout=60);r.raise_for_status();t=r.text
        for m in re.finditer(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>',t,re.S):out.append((m[1],int(m[2])))
        m=re.search(r'<NextContinuationToken>([^<]+)<',t)
        if not m:return out
        tok=m[1]
class RF(io.RawIOBase):
    def __init__(s,key,size):s.u=BASE+key;s.n=size;s.p=0;s.cache=[]
    def seekable(s):return True
    def readable(s):return True
    def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def tell(s):return s.p
    def size(s):return s.n
    def read(s,n=-1):
        if n<0:n=s.n-s.p
        if n==0:return b''
        a=s.p;b=min(s.n,a+n)
        for (ca,cb,d) in s.cache:
            if ca<=a and b<=cb:s.p=b;return d[a-ca:b-ca]
        r=S.get(s.u,headers={'Range':f'bytes={a}-{b-1}'},timeout=120);r.raise_for_status();s.p=b;return r.content
    def readinto(s,buf):
        d=s.read(len(buf));buf[:len(d)]=d;return len(d)
def foot(ks):
    k,n=ks;f=RF(k,n)
    a=max(0,n-600000);r=S.get(f.u,headers={'Range':f'bytes={a}-{n-1}'},timeout=120);r.raise_for_status();f.cache.append((a,n,r.content))
    return k,n,pq.ParquetFile(f),f
def pull(theme,typ,bbox,out):
    files=ls(f'release/{REL}/theme={theme}/type={typ}/')
    print(typ,'files',len(files),'GB',round(sum(n for _,n in files)/1e9,1),flush=True)
    W,So,E,N=bbox;tabs=[]
    def one(ks):
        k,n,pf,f=foot(ks);md=pf.metadata;hits=[]
        ix={}
        rg0=md.row_group(0)
        for c in range(rg0.num_columns):ix[rg0.column(c).path_in_schema]=c
        for g in range(md.num_row_groups):
            rg=md.row_group(g)
            def st(c):return rg.column(ix[c]).statistics
            x0,x1,y0,y1=st('bbox.xmin'),st('bbox.xmax'),st('bbox.ymin'),st('bbox.ymax')
            if x0 is None or not x0.has_min_max:hits.append(g);continue
            if x0.min<=E and x1.max>=W and y0.min<=N and y1.max>=So:hits.append(g)
        res=[]
        for g in hits:
            t=pf.read_row_group(g)
            b=t.column('bbox').combine_chunks()
            import pyarrow.compute as pc
            m=pc.and_(pc.and_(pc.less_equal(b.field('xmin'),E),pc.greater_equal(b.field('xmax'),W)),pc.and_(pc.less_equal(b.field('ymin'),N),pc.greater_equal(b.field('ymax'),So)))
            t=t.filter(m)
            if t.num_rows:res.append(t)
        return k,len(hits),res
    with cf.ThreadPoolExecutor(6) as ex:
        for k,h,res in ex.map(one,files):
            if h:print('  ',k.split('/')[-1][:12],'rowgroups',h,'rows',sum(t.num_rows for t in res),flush=True)
            tabs+=res
    if not tabs:print('  none');return
    t=pa.concat_tables(tabs,promote_options='default')
    pq.write_table(t,out);print(typ,'->',t.num_rows,'rows',os.path.getsize(out)//1024,'KB',flush=True)
if __name__=='__main__':
    # generous Maastricht box: Smeermaas border to the ENCI quarry, Wolder to Amby
    bbox=(5.640,50.815,5.745,50.880)
    for a in sys.argv[1:]:
        th,ty=a.split('/')
        o=RAW+f'{ty}.parquet'
        os.makedirs(RAW,exist_ok=True)
        if os.path.exists(o):print('have',o);continue
        pull(th,ty,bbox,o)
