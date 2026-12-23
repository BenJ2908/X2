import sys,time,concurrent.futures as cf,pyarrow as pa,pyarrow.parquet as pq,pyarrow.compute as pc
from dbag import openpq,ov
from cfg import RAW
X0,Y0,X1,Y1=173300,313800,180300,321400
which=sys.argv[1]
if which=='pand':
    f,p=openpq('cholmes/portolan-nl/tudelft/3dbag/3dbag-pand.parquet');md=p.metadata
    ix={md.row_group(0).column(c).path_in_schema:c for c in range(md.num_columns)}
    hit=[]
    for g in range(md.num_row_groups):
        rg=md.row_group(g);s=lambda n:rg.column(ix[n]).statistics
        if s('bbox.xmin').min<=X1 and s('bbox.xmax').max>=X0 and s('bbox.ymin').min<=Y1 and s('bbox.ymax').max>=Y0:hit.append(g)
    print('pand rgs',hit,flush=True)
    cols=['identificatie','b3_bouwlagen','b3_dak_type','b3_h_maaiveld','b3_h_nok','b3_opp_grond','b3_opp_dak_plat','b3_opp_dak_schuin','b3_volume_lod22','oorspronkelijkbouwjaar','status','geom','bbox']
    out=[]
    def one(g):
        t=p2(g).read_row_group(g,columns=cols);b=t.column('bbox').combine_chunks()
        m=pc.and_(pc.and_(pc.less_equal(b.field('xmin'),X1),pc.greater_equal(b.field('xmax'),X0)),pc.and_(pc.less_equal(b.field('ymin'),Y1),pc.greater_equal(b.field('ymax'),Y0)))
        return t.filter(m)
    def p2(g):
        return openpq('cholmes/portolan-nl/tudelft/3dbag/3dbag-pand.parquet')[1]
    with cf.ThreadPoolExecutor(4) as ex:
        for g,t in zip(hit,ex.map(one,hit)):print(g,t.num_rows,flush=True);out.append(t)
    t=pa.concat_tables(out);pq.write_table(t,RAW+'pand.parquet');print('pand',t.num_rows)
else:
    f,p=openpq('cholmes/portolan-nl/tudelft/3dbag/3dbag-lod13.parquet');md=p.metadata
    ix={md.row_group(0).column(c).path_in_schema:c for c in range(md.num_columns)}
    st=[md.row_group(g).column(ix['identificatie']).statistics for g in range(md.num_row_groups)]
    print([(s.min[:8],s.max[:8]) if s and s.has_min_max else None for s in st][:12])
    # id column only first, to find the groups that hold municipality 0935 (Maastricht)
    def ids(g):
        q=openpq('cholmes/portolan-nl/tudelft/3dbag/3dbag-lod13.parquet',tail=2_000_000)[1]
        t=q.read_row_group(g,columns=['identificatie']).column(0).combine_chunks()
        return g,pc.sum(pc.or_(pc.starts_with(t,'0935'),pc.match_substring(t,'.0935'))).as_py() or 0
    cand=[g for g,s in enumerate(st) if not(s and s.has_min_max) or (s.min[-16:][:4]<='0935'<=s.max[-16:][:4])]
    print('candidates',len(cand),flush=True)
    hit=[]
    with cf.ThreadPoolExecutor(6) as ex:
        for g,n in ex.map(ids,cand):
            if n:hit.append(g);print('rg',g,'maastricht rows',n,flush=True)
    out=[]
    def one(g):
        q=openpq('cholmes/portolan-nl/tudelft/3dbag/3dbag-lod13.parquet',tail=2_000_000)[1]
        t=q.read_row_group(g);i=t.column('identificatie').combine_chunks()
        return t.filter(pc.match_substring(i,'0935'))
    with cf.ThreadPoolExecutor(4) as ex:
        for t in ex.map(one,hit):out.append(t)
    t=pa.concat_tables(out);pq.write_table(t,RAW+'lod13.parquet');print('lod13',t.num_rows)
