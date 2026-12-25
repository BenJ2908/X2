# Where it stands

Written on 25 December 2026, after the third public copy. `tools/live.json` says which files that copy consists of.

## What there is

All eight Watches with both roads and all three endings, the Great with its mornings, the Simulator, and a visitor's pass that
opens every deck. It plays with mouse and keys, a gamepad or fingers.

Before the third copy went out, the test robot played every Watch with wounds, was knocked out on purpose in every beat of the
first seven, played both roads to an ending, and walked every deck as a visitor. The same copy went through the first minute with a mouse, on a phone held
both ways and on a gamepad, and through the whole story in a browser. Games saved with earlier copies still open in it.

## What has never been tried

Everything ran in Chromium without a graphics card, and in small parts in WebKitGTK. So nobody knows yet:

- **How it sounds.** No person has listened to the sound effects, the voices or the music. They were measured (loudness, pitch,
  clicks), not heard.
- **How it runs on real machines:** a real graphics card, a real phone (heat, memory), Safari, Firefox, Windows.
- **How it feels in the hand.** The robot plays well and fairly; it does not get bored, lost or annoyed. A real gamepad and a real
  person with a locked mouse pointer are missing too.

## Making a public copy

```
tools/release.sh snap  fourth      freeze the source, so that work can go on meanwhile
tools/release.sh dry   fourth      play everything without a browser (about four minutes)
tools/release.sh pack  fourth      light, portraits, and one folder ready for a web host
tools/release.sh check fourth      the browser checks (about six minutes)
node tools/changed.mjs /tmp/diapason-copies/fourth                     what has to be sent
node tools/changed.mjs /tmp/diapason-copies/fourth --live "fourth copy"  once it is up
```

`light/` and `src/gfx/light-list.js` belong together. Change a lamp or a wall and that deck's files no longer fit; the game notices
and does the sums itself while loading, so nothing breaks, it only takes longer. `pack` makes them again.

Three smaller checks that are worth running after changes in their corner: `tools/ui.mjs --check` (does anything on the screen cover
anything else, at any window size), `tools/fingers.mjs` (does everything that can be pressed answer to a finger) and
`tools/brink.mjs` (does a phone whose page died come back with a plainer picture).

## Known weak points

**The picture**
- The game tries the graphics card for about a tenth of a second and picks the quality from that (`src/core/card.js`). The values it
  expects of known cards come from memory. To correct them, play on a real machine from `localhost` and compare the line "Graphics
  card: N after M ms" in the console with the list in that file. `const ASK = false` in `src/core/engine.js` switches the trial off.
- Wide views are heavier than planned (220,000 triangles, 130 draw calls) on the two better finishes: Watch 2 up to 497,000 and
  196, Watch 3 up to 492,000 and 242, Watch 5 up to 425,000 and 147, Watch 6 up to 261,000 and 246, Watch 8 up to 326,000 and 119.
- Where a browser holds the picture rate at 30, edge smoothing goes off for the rest of the visit although that buys nothing.
- Watch 4 makes 38 shaders on entry; nobody has looked into why.
- `engine.keep` leans on private parts of three.js r170. Check it if three.js is ever updated.

**Memory**
- About 1.3 MB more after every restart from a checkpoint; the cause is not known. `src/levels/w1/whip.js` makes about 2.6 MB of
  garbage a second while a string is loose.

**Single places**
- Watch 2, holding the hangar: easy now, perhaps too easy. The number to raise is `most` in `src/levels/w2/siege.js`.
- Watch 4, on the mast: somebody who stands still in the open for a minute and a half is knocked out three times. `[FIRST, EACH]`
  at the top of `mast.js` eases it.
- Watch 5: the battle is the same every time. Nobody has looked at how a lost one plays.
- Watch 6: the pair with lamps on the way out cannot be passed unseen, or nobody has found out how. The dial on the gun glows white
  in Ring C.
- Watch 8: the Grand is hard to make out against the walnut from the window side.
- The knock-out card in the Simulator cannot be skipped with a finger.

**Small windows and phones**
- On a phone held upright the longest lines are set at four fifths of their size, and next to a boss, a clock and two gauges there is
  no room for the duty ticket.
- iPhones have no full screen for web pages.

**Saving**
- With the game open in two tabs, the one that saves last wins.

## Ideas for the next round

Four parts had only one round of work and would gain most from a second: flying in Watch 7, the Great's seven mornings, the
Simulator, and the balance of the sound, which needs a pair of ears.
