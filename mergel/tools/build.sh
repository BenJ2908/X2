#!/bin/bash
# Makes ../data/city.json and ../data/sky.webp out of open data, then ../js/shut.js.
# Needs python 3 with the packages in requirements.txt, and node with playwright for the last step.
# The first run downloads about 60 MB into raw/; later runs only do the building (about two minutes).
set -e
cd "$(dirname "$0")"; PY=${PYTHON:-python3}; mkdir -p raw build ../data

echo "downloads"
need(){ [ -f "raw/$1" ] || { echo "  $1"; shift; "$@" > build/download.log 2>&1 || { tail -5 build/download.log; exit 1; }; }; }
need building.parquet       $PY ov.py buildings/building
need segment.parquet        $PY ov.py transportation/segment
need water.parquet          $PY ov.py base/water
need land.parquet           $PY ov.py base/land
need land_use.parquet       $PY ov.py base/land_use
need infrastructure.parquet $PY ov.py base/infrastructure
need place.parquet          $PY ov.py places/place
need pand.parquet           $PY dbag2.py pand
need lod13.parquet          $PY dbag2.py lod13
need buurt.parquet          $PY buurt.py
need t2.npy                 $PY terr2.py 16 2 174500 313800 179000 320000 raw/t2.npy
need t_wide.npy             $PY terr2.py 15 4 173300 313600 180000 320600 raw/t_wide.npy

for s in water net bld bld2 park ground props sky decks hand pack; do
  echo "$s"; $PY step_$s.py > build/$s.log 2>&1 || { tail -8 build/$s.log; exit 1; }
done
cp build/sky.webp ../data/sky.webp

# the loading bar counts bytes, so it has to know how many will come
size(){ wc -c < "$1" | tr -d ' '; }
sed -i.bak -E "s/BYTES=[0-9]+\+[0-9]+/BYTES=$(size ../data/city.json)+$(size ../data/sky.webp)/" ../js/world.js && rm ../js/world.js.bak
node check_shut.js
