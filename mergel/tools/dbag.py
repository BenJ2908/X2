import sys,io,re,time,requests,concurrent.futures as cf,pyarrow as pa,pyarrow.parquet as pq,pyarrow.compute as pc
sys.path.insert(0,'.')
import ov
from pyproj import Transformer
B='https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/'
class RF(ov.RF):
    def __init__(s,key):
        s.u=B+key;r=ov.S.head(s.u,timeout=60);r.raise_for_status();s.n=int(r.headers['Content-Length']);s.p=0;s.cache=[]
def openpq(key,tail=8_000_000):
    f=RF(key);a=max(0,f.n-tail);r=ov.S.get(f.u,headers={'Range':f'bytes={a}-{f.n-1}'},timeout=120);f.cache.append((a,f.n,r.content));return f,pq.ParquetFile(f)
if __name__=='__main__':
    for k in ('3dbag-lod13','3dbag-pand'):
        t=time.time();f,p=openpq(f'cholmes/portolan-nl/tudelft/3dbag/{k}.parquet')
        md=p.metadata;print(k,'rows',md.num_rows,'rgs',md.num_row_groups,'t',round(time.time()-t,1));print(p.schema_arrow.names)
        rg=md.row_group(0);print([rg.column(c).path_in_schema for c in range(rg.num_columns)][-8:]);
        for c in range(rg.num_columns):
            s=rg.column(c).statistics
            if 'bbox' in rg.column(c).path_in_schema:print('  ',rg.column(c).path_in_schema,s and s.has_min_max and (s.min,s.max))
        print((p.schema_arrow.metadata or {}).get(b'geo',b'')[:600])
