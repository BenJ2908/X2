# shared frame: game x = RDx-OX (east), game z = -(RDy-OY) (south), y = NAP-Y0
OX,OY,Y0=176750.0,316900.0,46.45
PLAY=(174900,314200,178600,319600)
BOX=(174600,313900,178900,319900)      # play area + 300 m scenery margin
GRID=5.0                                # terrain spacing (m)
NX=int((BOX[2]-BOX[0])/GRID)+1; NY=int((BOX[3]-BOX[1])/GRID)+1
import os.path as _p
HERE=_p.dirname(_p.abspath(__file__))+'/'
RAW=HERE+'raw/'                          # downloads
OUT=HERE+'build/'
import os;os.makedirs(OUT,exist_ok=True)
