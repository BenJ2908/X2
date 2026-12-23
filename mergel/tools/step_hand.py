# lays the hand-made things of hand.py over the ground, tile by tile; step_pack.py adds the trees, cars and so on
from common import *; from cfg import *
import pickle,time,hand,step_ground as SG
t0=time.time()
if __name__=='__main__':
    print('paths moved',hand.shift(SG.E,SG.N['nodes']));SG.init();G=SG.G;n0=len(G['lay'])
    G['lay']+=[(p,m,shapely.make_valid(g),0) for p,m,g in hand.ground];G['T']=shapely.STRtree([l[2] for l in G['lay']])
    A=shapely.union_all([g for _,_,g in hand.ground]+[shapely.LineString(q).buffer(2) for m in hand.moves for q in m]);J=set()
    x0,y0,x1,y1=(0,0,0,0)
    for g in getattr(A,'geoms',[A]):
        x0,y0,x1,y1=g.bounds
        for i in range(int((x0-BOX[0])//100),int((x1-BOX[0])//100)+1):
            for j in range(int((y0-BOX[1])//100),int((y1-BOX[1])//100)+1):
                if g.intersects(shapely.box(BOX[0]+i*100,BOX[1]+j*100,BOX[0]+i*100+100,BOX[1]+j*100+100)):J.add((i,j))
    R=dict((ij,SG.tile(ij)[1]) for ij in sorted(J));L=pickle.load(open(OUT+'ground.pkl','rb'));L=[(ij,R.get(tuple(ij),p)) for ij,p in L]
    pickle.dump(L,open(OUT+'ground_h.pkl','wb'));print('tiles',len(R),'layers',len(G['lay'])-n0,round(time.time()-t0,1))
