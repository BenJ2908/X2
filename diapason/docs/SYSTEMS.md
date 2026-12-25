# What each finished system offers

Written by the people who built them. Read the parts your level leans on; the header comment of each file says the rest.
Rooms and props are in `KIT-FRONT.md` and `KIT-WORKS.md`. The rules everybody shares are in `ARCHITECTURE.md`.

## The words

### The words (`src/story/`)

`docs/SCRIPT.md` says which list goes with which beat. Read your level's section of it, and the comments in your level's lines file, before you start.

**Lines.** `import T from '../story/lines/w2.js'` (`w1` to `w8`, `hub`, `sim`). An entry is one of two things:
- a list of `[who, text, { radio, hold, quick }]`, with the third item optional
- a choice, `{ prompt, options: [{ id, text }], replies: { id: [lines] } }`

These name endings, with or without `_dissent` or `_loyal` after them, mean a **list**, said one line at a time: `_idle _miss _wrong _good _bad _hit _hurt _close _near _air _walk _watch _fight _stop _wave _low _lost _seal _burst _inhale _again`. The `chatter_` and `shop_` entries in `hub`, and all of `sim` except `in`, `start` and `out`, are lists too. Everything else is a **scene**, said in order.

```js
await S.talk(T.lift_in);                     // a scene
const id = await S.ask(T.lift_mast_choice);  // a choice: asks, plays the reply, returns the id
S.nag(T.lift_idle);                          // an _idle list: start it once the goal is set
```

**`src/story/say.js`**

- `pick(T, who, n, path)` returns tonight's version of a scene in the Great: `T.pell_6_loyal`, or else `T.pell_6`, or else `undefined`.
  `await S.talk(pick(T, 'pell', n, G.save.data.path));`
- `teller(S, list, gap = 8, round = false)` returns `next()`. Call it each time the thing happens. It mutters the next line and returns true. It returns false and says nothing if somebody is talking, a choice is up, it spoke less than `gap` seconds ago, or the list is used up. `round` true starts the list again.
  `const wrong = teller(S, T.jam_wrong); ... wrong();`
- `recording(S, list, gap = 4, until = null)` returns a promise. It says the list by itself, `gap` seconds apart, and waits while anybody else is speaking. `until` is a function that returns true to stop early.
  `recording(S, T.tram_induction, 4);`

**Tone cards** (`tones.js`). Nothing to import: `placeCard(S, L, [x, y, z], { ry })` finds the card for its level and plays it. Where each one lies is in the comment above it.

**Pay slips** (`slips.js`). `S.end` finds the right one, for every path and ending. To add a row: `S.end({ next: 'hub', notes: [['Tip, from Pell', 2]] })`. An amount given in words is printed as it stands.

**Walls** (`notices.js`). `n` is Watches finished, `path` is `G.save.data.path`.

- `forWatch(list, n, path)` returns the newest entry not later than `n`, preferring one for the player's path, or null. Use it with:
  - `POSTERS`: `[{ text, art }]`
  - `PAPERS`: `['HEADING|body']`
  - `TANNOY` and `LOST`: `[text]`
  - `MENU`: `'TITLE|item .. price'`
  - `CROSSWORD`: `[clue, answer, pencilled]`
  - `DRAWINGS`: a caption
- `board(n, dark)` returns the departure board: `{ head: [2], rows: [[where, says]] }`.
- `SIX` is `{ call, verdict: { n: text } }`.
- `SHOPS` is `[{ sign, sub, closed, chalk }]`.
- `PLATES`, `DUTY`, `LIFT` and `DECKS` are looked up by name.

`forWatch(PAPERS, 4).forEach((text, i) => pin(text, i));` (`pin` is your own function)

**Tips** (`tips.js`). The default export and `VISITORS` are `[{ text, for, after }]`. The loading ticket picks one.

**Barks** (`barks.js`). `BARKS[team][event]`. They happen by themselves.

## Still being finished

Their builders are at work right now. Until their section appears here, read the header comment of the file.

- Bodies, poses and faces: `src/actors/body.js, src/actors/looks.js, src/ui/portraits.js`
- Crew, friends, Fipple and machine bodies: `src/actors/npc.js, src/actors/machines.js`
- Enemies: `src/actors/enemies.js`
- Weapons, ammunition, upgrades: `src/actors/weapons.js, src/actors/pickups.js`
- Head-up display, menus, touch: `src/ui/hud.js, src/ui/menus.js, src/ui/touch.js`
- Effects: `src/gfx/fx.js`
- Sound and voices: `src/audio/audio.js`
- Music: `src/audio/music.js`
- The view outside, ships, cockpit: `src/gfx/backdrop.js, src/gfx/ships.js`
- Mode: tuning: `src/modes/tuning.js`
- Modes: valves and crane: `src/modes/valves.js, src/modes/crane.js`
- Mode: turret: `src/modes/turret.js`
- Mode: flight: `src/modes/flight.js`
- Mode: command: `src/modes/command.js`
- Mode: strike: `src/modes/strike.js`
