#!/bin/bash
# A public copy, made from a frozen copy of the source, so that work can go on meanwhile.
#   tools/release.sh snap <name>             freeze the source in $COPIES/<name>-src and see that all of it loads
#   tools/release.sh dry <name>              play everything in it without a browser: every shift (with wounds and
#                                            knock-outs), both roads, all three endings, a visit to every deck
#   tools/release.sh pack <name>             work out the light of its decks and pack it into $COPIES/<name>
#   tools/release.sh check <name> [quick]    the browser checks on the packed copy
# COPIES=<folder>   where the copies go (default /tmp/diapason-copies)
# ROLLUP=<folder>   where "npm install rollup" was done, if not in or above this folder
# PAR=2             how many tests run side by side (default 3)
ROOT=$(cd "$(dirname "$0")/.." && pwd)
COPIES=${COPIES:-/tmp/diapason-copies}
[ -z "$2" ] && { sed -n 2,11p "$0"; exit 1; }
N=$2
SRC=$COPIES/$N-src
C=$COPIES/$N
O=$COPIES/$N-out
mkdir -p "$O" || exit 1

run() { # run <jobs file> <seconds> <what to show of the answers> [how many lines]: one job a line, "name|command"
  export LIMIT=$2 SHOW=$3 MOST=${4:-4} O
  one() {
    IFS='|' read -r n c <<< "$1"
    timeout "$LIMIT" $c > "$O/$n.log" 2>&1
    printf '%-14s ended with %s\n%s\n' "$n" "$?" "$(grep -aE "$SHOW" "$O/$n.log" | grep -v 'GPU stall' | cut -c1-260 | tail -"$MOST" | sed 's/^/               /')"
  }
  export -f one
  xargs -P "${PAR:-3}" -d '\n' -I{} bash -c 'one "$1"' _ {} < "$1"
}

case $1 in
snap)
  [ -e "$SRC" ] && { echo "there is a $SRC already: take another name"; exit 1; }
  mkdir -p "$SRC"
  tar -C "$ROOT" --exclude=./dist -cf - . | tar -C "$SRC" -xf -
  cd "$SRC" && node tools/loads.mjs | tail -2
  ;;
dry)
  cd "$SRC" || exit 1
  D="node --no-warnings tools/dry.mjs"
  J=$O/dry.txt; : > "$J"
  for w in w1 w2 w3 w4 w5; do
    echo "$w|$D --level $w --mortal --sec 1200" >> "$J"
    echo "$w-die|$D --level $w --mortal --die 2 --sec 2500" >> "$J"
  done
  for w in w6 w7; do for r in dissent loyal; do echo "$w-$r|$D --level $w --path $r --mortal --die 1 --sec 1500" >> "$J"; done; done
  echo "w8-mute|$D --level w8 --path dissent --pick mute --mortal --sec 1500" >> "$J"
  echo "w8-strike|$D --level w8 --path dissent --pick strike --mortal --sec 1500" >> "$J"
  echo "w8-turn|$D --level w8 --path loyal --pick turn --mortal --sec 1500" >> "$J"
  echo "story-dissent|$D --campaign --road dissent --ending mute --mortal" >> "$J"
  echo "story-loyal|$D --campaign --road loyal --ending turn --cards 8 --mortal" >> "$J" # that ending needs the tone cards
  for w in hub w1 w2 w3 w4 w5 w6 w7 w8 sim; do echo "visit-$w|$D --level $w --tour --roam --mortal --sec 120 --quiet" >> "$J"; done # visitors can be hurt too
  run "$J" 900 'ERROR|FINISHED|THE END|STUCK|SOUNDS|WARNING|LEAKS|EVERY CELL|without getting on'
  ;;
pack)
  cd "$SRC" || exit 1
  [ -e "$C" ] && { echo "there is a $C already: take another name"; exit 1; }
  FIRST=1 node tools/light.mjs 2>&1 | grep -v "Waiting\|My turn" | tail -40 | cut -c1-160
  node tools/pack.mjs ${ROLLUP:+--rollup "$ROLLUP"} || exit 1
  cp -r dist "$C" && echo "copy in $C: $(find "$C" -type f | wc -l) files, $(du -sh "$C" | cut -f1)"
  echo "bring the new light home with: cp $SRC/light/* $ROOT/light/ && cp $SRC/src/gfx/light-list.js $ROOT/src/gfx/ && cp $SRC/src/ui/faces* $ROOT/src/ui/"
  ;;
check)
  cd "$SRC" || exit 1
  export SITE=$C FIRST=1
  J=$O/jobs.txt; : > "$J"
  for f in mouse phone tall pad; do echo "first-$f|node tools/firstminute.mjs $f" >> "$J"; done
  echo "saves|node tools/saves.mjs load" >> "$J"
  echo "story|node tools/campaign.mjs --road dissent --ending mute --each 1200" >> "$J"
  if [ "$3" != quick ]; then
    echo "story-turn|node tools/campaign.mjs --road loyal --ending turn --cards 8 --from w6 --each 1200" >> "$J"
    echo "soak|node tools/soak.mjs w1 w2 w3 w4 w5 w6 w7 w8 hub sim --rounds 2 --sec 3" >> "$J"
  fi
  run "$J" 2400 'FINISHED|THE END|STUCK|CLEAN|GROWS|FAIL|ERROR|MISSING|errors|gave up|PAGE|plays ' 9
  echo '("MISSING 404 /src/gfx/bake-core.js" comes from the test robot, which asks for a file that a packed copy keeps elsewhere.)'
  ;;
*) sed -n 2,11p "$0" ;;
esac
