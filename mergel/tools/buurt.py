from dbag import openpq
from cfg import RAW
import pyarrow.compute as pc,pyarrow.parquet as pq,pyarrow as pa
f,p=openpq('cholmes/portolan-nl/cbs/wijken_en_buurten/buurten.parquet',tail=3_000_000)
n=p.schema_arrow.names;md=p.metadata;print(md.num_row_groups,md.num_rows,n[:14],[x for x in n if 'geom' in x or 'bbox' in x])
gc=[x for x in n if x.lower() in('gemeentenaam','gm_naam')][0];bc=[x for x in n if x.lower() in('buurtnaam','bu_naam')][0];geo=[x for x in n if x in('geom','geometry')][0]
out=[]
for g in range(md.num_row_groups):
    c=p.read_row_group(g,columns=[gc]).column(0);
    if pc.sum(pc.equal(c,'Maastricht')).as_py():
        t=p.read_row_group(g,columns=[gc,bc,geo]);out.append(t.filter(pc.equal(t.column(gc),'Maastricht')))
t=pa.concat_tables(out).rename_columns(['gem','buurt','geom']);pq.write_table(t,RAW+'buurt.parquet');print(t.num_rows,t.column('buurt').to_pylist())
import json
print((p.schema_arrow.metadata or {}).get(b'geo',b'')[:200])
