"""Things the open map does not have, set by hand after the aerial photograph (Beeldmateriaal / PDOK, CC BY 4.0) and the height model.
Everything is written in a frame along the building it belongs to: u along the front, v to its left, in metres."""
import numpy as np,shapely,math
from cfg import OX,OY
ASPH,CYC,KLIN,COB,TILE,SLAB,GRASS,GARD,GRAV,FIELD,WOODS,PITCH,BALL,ROCK,COURT,YARD,PLAY,PARKG=range(18)
BENCH,BIN,RACK,BOLLARD,BOARD,TABLE,PARASOL=10,11,12,14,19,22,23
PLANE,LIME,POPLAR,CONIFER,SMALL,BUSH=range(6)
BRICK,STONE,FENCE,HEDGE=1,2,3,4
ground=[];trees=[];cars=[];lamps=[];furn=[];walls=[];moves=[]
class Frame:
    def __init__(s,x,z,deg):s.x,s.z,s.a=x,z,math.radians(deg);s.c,s.s=math.cos(s.a),math.sin(s.a)
    def p(s,u,v):return (OX+s.x+u*s.c-v*s.s,OY-s.z+u*s.s+v*s.c)
    def pts(s,l):return [s.p(*q) for q in l]
    def area(s,m,l,pr=3):ground.append((pr,m,shapely.Polygon(s.pts(l)).buffer(0)))
    def way(s,m,l,w,pr=2):ground.append((pr,m,shapely.LineString(s.pts(l)).buffer(w/2,quad_segs=3,cap_style='flat')))
    def tree(s,k,*l):
        for u,v,q in l:trees.append((*s.p(u,v),k,q))
    def car(s,*l):
        for u,v,a in l:cars.append((*s.p(u,v),s.a+math.radians(a)))
    def lamp(s,k,a,*l):
        for u,v in l:lamps.append((*s.p(u,v),s.a+math.radians(a),k))
    def put(s,k,*l):
        for q in l:furn.append((k,*s.p(*q[:2]),s.a+math.radians(q[2] if len(q)>2 else 0),q[3] if len(q)>3 else 0))
    def racks(s,v,u0,u1):
        """bikes side by side along u, 3.3 m for eight of them"""
        n=max(1,round((u1-u0)/3.3))
        for i in range(n):s.put(RACK,(u0+(u1-u0)*(i+.5)/n,v,0,4))
    def wall(s,k,h,*l):walls.append((k,h,s.pts(l),0))
    def hedge(s,u0,u1,v0,v1,h=1.1):
        """a clipped block: rows of hedge close together along the longer side"""
        w,l=u1-u0,v1-v0;al=l>=w;a=w if al else l;n=1+max(0,math.ceil((a-.68)/.6))
        for i in range(n):
            o=.34+(a-.68)*(i/(n-1) if n>1 else .5);s.wall(HEDGE,h,*([(u0+o,v0),(u0+o,v1)] if al else [(u0,v0+o),(u1,v0+o)]))
    def move(s,old,new):
        """a path of the map that runs elsewhere: its points as they are, and as they should be"""
        moves.append((s.pts(old),s.pts(new)))
def shift(E,nodes):
    """moves the paths that run elsewhere in reality, with their junctions"""
    n=0
    for old,new in moves:
        i=[k for k,e in enumerate(E) if e['lev']==0 and len(e['l'].coords)==len(old) and np.abs(np.array(e['l'].coords)-np.array(old)).max()<.35]
        if len(i)!=1:raise SystemExit(f'path not found: {old[0]}')
        e=E[i[0]]
        for q,k in((e['a'],0),(e['b'],-1)):
            for f in E:
                if f['lev']==0 and q in(f['a'],f['b']):
                    c=[tuple(p) for p in f['l'].coords]
                    if f['a']==q:c[0]=new[k]
                    if f['b']==q:c[-1]=new[k]
                    f['l']=shapely.LineString(c)
            nodes[q]=(*new[k],*nodes[q][2:])
        e['l']=shapely.LineString(new);n+=1
    return n
# ---- School of Business and Economics, Tongersestraat 53 (js/sbe.js has the same frame)
B=Frame(-812.66,-355.22,24.2)
# forecourt: bays in front of the wing, a row of trees with cars below them, lamps, the crossing to the bicycles
B.car((73.4,-.9,0),(73.2,-3.4,0),(73.5,-5.9,0),(72.8,-10.9,0),(72.4,-15.9,0),(72.3,-18.4,0),(72.2,-20.9,0),(74.2,-26.4,90))
B.car((88.2,27.4,0),(87.2,19.2,0),(87.7,16.4,0),(87.3,13.7,0),(85.3,.1,0),(84.8,-2.8,0),(88.3,-10.2,90),(87.9,-17.6,88),(82.6,-26.4,90))
B.tree(LIME,(86.8,32.4,.86),(86,23,.80),(84.3,16.6,.74),(83.4,11.6,.82),(83.7,4.6,.84),(82.1,-6.3,.70),(82.6,-12.4,.68))
B.lamp(1,0,(74.6,30),(74,23.8),(73.5,19),(72.8,11.7),(72.1,5.6),(71.0,-1.0),(69.9,-14.6),(68.5,-28.2))
B.wall(STONE,.45,(90.6,25.3),(90,15),(89,7.7));B.wall(STONE,.45,(88.6,5),(87.9,0),(86.8,-7.4))
# the bicycles between hedges
B.area(GRAV,[(93.9,25.2),(97.2,25.4),(97.3,29.6),(109.6,30),(110.6,16.5),(110,9),(109.2,-6.5),(96,-8.5),(90.4,-7.5),(91.4,5),(93.4,10)],4)
B.way(COURT,[(104,34),(103.7,29),(102.6,21),(101.9,14),(100.8,5),(99.2,-8)],2.0);B.way(COURT,[(82.4,7),(90,6.3),(101,5.6),(109,5.1)],1.7)
B.area(GRASS,[(97.4,26.8),(102.7,26.9),(102.9,29.7),(97.4,29.6)])
for q in((100.4,101.6,21.8,25.2),(99.9,101.1,16.1,19.9),(99.3,100.6,10.9,14.6),(103.9,105.1,20.7,24.7),(103.5,104.6,15.7,19.3),(102.9,104,10.9,13.9),(107.0,109.1,26.1,29.5),(107.8,109.6,20.2,24.6),(107.9,109.5,14.9,19.2),(108.2,109.8,9.4,13.9),(107,108.6,.4,4.2)):B.hedge(*q)
for v,a,b in((23.3,93.9,100.1),(17.9,93.6,99.6),(12.6,93.4,99.2),(8.6,92.6,99.2),(2.9,91.9,98.6),(-1.6,91.4,98.2),(-5.4,91.2,97.8),(27.9,104.6,106.9),(23,105.3,107.7),(17.3,104.8,107.7),(12.4,104.2,108),(8.0,102.4,108.2),(2.1,102.3,106.6),(-1.6,101.8,107.8)):B.racks(v,a,b)
B.wall(BRICK,2.4,(98.2,29.9),(102.8,30.1));B.wall(BRICK,2.4,(105.2,30.2),(109.8,30.6))
B.put(BIN,(91.6,8.2),(104.4,9.4));B.put(BOARD,(81.8,8.8,200))
# the car park on sand between the big trees, and its wall towards the powder store
B.area(GRAV,[(84.8,-14.8),(92,-13.2),(118,-14.8),(128,-16),(128,-33),(110,-31.9),(89.4,-30.2),(84,-27.6)])
B.area(GRAV,[(89.4,-30.2),(110,-31.9),(128,-33),(128,-38),(113.4,-37.5),(104.5,-36.8),(97,-36.8),(92.4,-37.4),(88.6,-33.2)])
B.car((97.6,-16.4,96),(109.9,-18.5,83),(114.8,-18.8,92),(94.1,-28,90),(96.8,-28.2,85),(107.4,-28.1,80),(119.8,-29.2,79))
B.tree(PLANE,(92.6,-11.2,.92),(99.6,-11.6,.98),(105.6,-12.6,.86),(91.2,-20.6,.96),(88.6,-24.4,.84),(101.4,-23.4,.90),(102.2,-29.9,.74),(121.9,-17.6,.80));B.tree(LIME,(111.6,-29.8,.86),(86.2,-29.6,.8))
B.wall(BRICK,1.0,(89.6,-30.4),(110,-32.1),(128,-33.2))
# between the lecture hall and the powder store
B.car((88.3,-40.5,-53),(88,-43.9,-53),(87.4,-51.3,-50),(86,-60.3,-50),(122.9,-40.4,90),(125.6,-41,90))
B.wall(STONE,.8,(92.2,-37.8),(91.2,-42),(90.5,-46.5),(90,-50),(88.7,-57),(87.7,-62.5))
B.area(GARD,[(92.3,-37.8),(94.2,-37.9),(92.9,-46),(91.2,-57.8),(88.9,-57.3),(90.2,-50),(91.3,-42)])
B.tree(BUSH,(92.3,-42.2,1.0),(91.8,-48.4,1.0),(91.2,-54.4,1.0));B.tree(SMALL,(117.6,-46.1,1.6))
B.area(GRASS,[(114,-37.6),(119.4,-37.8),(119.8,-43.6),(131,-44.6),(131,-66),(110.6,-66),(112.4,-56),(113.6,-46)])
# garden: lawn between the wings, the sand path past the old bastion, a brick path to the terrace
B.area(GRASS,[(-23,19.3),(-6.4,19.3),(-5,14.4),(.4,14.4),(.4,-.95),(40.4,-.95),(40.4,-7.6),(50.62,-7.6),(51.4,-20),(52.7,-36.2),(49,-40.6),(46,-40.6),(46,-55),(16.5,-55),(16.5,-26),(-14.4,-26),(-14.4,-13)],4)
B.area(SLAB,[(40.4,-.95),(50.6,-.95),(50.62,-7.6),(40.4,-7.6)])
B.way(GRAV,[(20,-64.5),(20.3,-58),(20.6,-48),(21.4,-36),(21.6,-28.5),(20.6,-24.4),(18,-21),(14.5,-19),(9,-17.8),(3.5,-15.6)],2.6)
B.area(GRAV,[(8,-16.6),(13,-16),(16.5,-17.6),(20.8,-22.5),(20.6,-26),(18.3,-23.6),(14.5,-20.8),(7.5,-20.6)],2)
B.way(GRAV,[(11.5,-.95),(12.9,-4.5),(14.6,-8.4),(13.7,-11.5),(13.4,-14),(14.5,-18)],2.7);B.area(GRAV,[(8.6,-.95),(15.4,-.95),(15.6,-5),(15.2,-9),(12.6,-6.1),(10.5,-3.2)],2)
B.area(GRAV,[(6,-13.1),(-12.7,-13.1),(-14.4,-17.4),(6,-17.4)],2)
B.way(COURT,[(44.6,-7.5),(43.2,-11.5),(40.5,-18),(38,-25.5),(35.3,-33),(33.2,-39),(30.2,-47),(27.5,-53.5),(23.4,-62)],1.15)
B.move([(18.9,-65.6),(20,-55),(20.6,-23.8),(11.3,-18.2),(-7.1,-16.5),(-12,-16.4),(-15.8,-5.3),(-19.8,11.2)],[(18.9,-65.6),(20.4,-55),(21.4,-28),(18,-21),(4,-15.5),(-12.6,-15.3),(-17.4,-6),(-21.5,11.2)])
B.tree(LIME,(3.4,-34,.86),(42.6,-57.6,.8),(49,-59.4,.74));B.tree(SMALL,(38.6,-47.6,1.15),(2.2,-45.2,1.1),(8.6,-52.6,1.2),(35,-58.6,1.2));B.tree(BUSH,(8.9,-57.4,1.1),(37.2,-59,1.2),(45.4,-60,1.1))
B.put(BENCH,(18.7,-28.6,0),(23.9,-37,180),(12.6,-21.6,90));B.put(BIN,(16.4,-15.6),(23.6,-26.4))
B.put(TABLE,(46.9,-2.6,20),(48.6,-5.4,70),(45.9,-6,130),(41.6,-5.9,0))
# courtyard between the wings, and the garden the fathers kept
B.area(GRASS,[(19.6,19.6),(36.8,19.6),(36.8,32),(19.6,32)]);B.tree(LIME,(28.6,28.2,.78));B.put(BENCH,(18.7,22.4,0),(18.7,29,0))
B.area(GRASS,[(-39,20.6),(-6.6,20.6),(-6.6,33),(-35.5,33),(-37.5,27)]);B.wall(HEDGE,1.5,(-5.4,20.6),(-5.4,30.4));B.wall(HEDGE,1.5,(-4.6,31),(3,31))
