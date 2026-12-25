# What each finished system offers

Written by the people who built them. Read the parts your level leans on; the header comment of each file says the rest.
Rooms and props are in `KIT-FRONT.md` and `KIT-WORKS.md`. The rules everybody shares are in `ARCHITECTURE.md`.

## Weapons, ammunition, upgrades

SUMMARY

Weapons and pickups are finished and work in the real game. All 71 rule checks passed on both a desktop and an earlier phone-sized run. Nothing had to be redone after the restart. `tools/range.js` was the one file that had never been written; it now exists, with a runner, `tools/range.mjs`. Still missing: a test on a real phone, graphics card or gamepad.

`weapons.restore(null)` leaves the pitch key and nothing else. (The Ring counts as part of the key, so it stays.)

Problems found and fixed this session:
- **Stuck hands.** Changing from the shutter gun just after a shot could leave the next gun unable to fire for ten seconds or more. The test pilot found it. I fixed the cause and added a guard that frees the hands when nothing is playing.
- **The key missed low targets**, such as slumped sleepers. It now reaches down.
- **One blow from behind did not fell an officer** (108 damage against 115). It is now 117.
- **Bell direct hits** were not reaching the HUD or the tally. One bell now counts as one shot and at most one hit.
- **The key and the bell-caster covered the crosshair** at rest. Both have moved down and right.
- **The long reed from the hip** sometimes missed at 10 m when pointed straight at someone. I tightened it, and it then hit 40 times out of 40.
- **Early drops.** Enemies no longer leave clappers before the player has the pouch, or rounds before there is a gun to use them. They leave something useful instead.
- **Triangles.** I cut the roundness of the gun models by about 14 per cent.

Contact sheets, all in `/tmp/claude-0/s/892152415682/scratchpad/weapons/run/`:
- `bright.png`: 28 pictures at 960x540
- `phone.png`: 28 pictures at 844x390 with touch
- `dark.png`: 24 pictures at 960x540 in a dark room

Files are `src/actors/weapons.js`, `src/actors/weapons/*.js`, `src/actors/pickups.js`, `src/actors/viewmodel.js`, `src/actors/view/**`, `src/gfx/guns.js`, `src/gfx/guns/*.js`, `src/gfx/hands.js`, `tools/range.js` and `tools/range.mjs`, all under `/home/user/X2/diapason`.


API

### Weapons (`G.weapons`)

Names: `key`, `carbine`, `shutter`, `bell`, `reed`, `chorus`, plus `clapper` and `ring`. `clappers`, `grenade`, `bellcaster` and `longreed` are understood too.

**Which Watch introduces what**

| Watch | New | Where |
|---|---|---|
| 1 | pitch key (from the start), the Ring, pressure carbine | Ring taught at `punch`, carbine from the crib rack at `breach` |
| 2 | shutter gun, clappers | quartermaster, `curtain` |
| 3 | bell-caster | locker, `jam` |
| 4 | long reed | rack, `mast` |
| 8 | chorus | case, `choir` |

`issue` in `src/levels/index.js` hands over any earlier gun a player lacks on arrival. It does not list clappers. Add `'clapper'` to `issue` from w3 on if someone starting there from the menu should have one.

**Handing things over**

- `give(name, n)` returns how much was taken, 0 if there was no room.
  - New gun: a full magazine and `n` spare rounds (default in the table below). It comes up and is turned over in the hands.
  - Gun already carried: `n` more spare rounds, default one pickup's worth, up to the most it holds.
  - `'clapper'`: `n` more (default 1), and the pouch to put them in.
  - `'ammo'`: rounds for whichever gun is shortest.
  - `'ring'`: the Ring, if you took it away.
  - An unknown name warns and returns 0.
- `has(name)` is true or false. `key` is always true. `clapper` means the pouch, even an empty one.
- `take(name)` removes a gun. `take('all')` leaves only the key; the Ring and the empty pouch stay.
- In a script use `S.give(name, n)`. In `skip` use `S.issue(name, n)`, which does nothing if they already have it.

**Hands**

- `select(name, { show })` changes gun. `show: true` turns it over first.
- `holster(true)` puts the hands down and `holster(false)` brings them up. Scenes, modes and knock-outs already do this.
- `stow(true)` keeps them down whatever scenes do, until `stow(false)` or the next start. Use it where there is no fighting.
- `canRing = false` makes F a dull thud and emits `'ring-dull'`. It is true again at every start.
- `hasRing = false` takes the Ring away altogether until `give('ring')`. Set it in the first beat, not in `setup`, or a restart will take it away again.

**Reading**

- `cur`, `list`, `ammo[name]` as `{ mag, spare }`, `grenades`, `heat` (0 to 1)
- `ringReady` (0 to 1), `reloading`, `visible`, `scoped`, `zoomFov`
- `quiet` (true with the key in hand)
- `def(name)`: the numbers with upgrades fitted

**Saving**

- `snapshot()` returns plain data.
- `restore(data)` puts it back with guns filled and at least one magazine each (two for the carbine).
- `restore(null)` gives the key and the Ring.

**The guns**

| Gun | Magazine | Spare when new | Most spare | One pickup | What it does |
|---|---|---|---|---|---|
| key | | | | | 45, or 117 from behind |
| carbine | 28 | 112 | 196 | 28 | 17 a shot, 8.5 a second, full strength to 20 m |
| shutter | 6 | 18 | 36 | 6 | 10 pellets of 11, full strength to 6 m |
| bell | 4 | 8 | 16 | 4 | 95 within 4.2 m, and 30 more for a direct hit |
| reed | 5 | 15 | 30 | 5 | 140, x2.5 to the head, goes through two people, 0.7 s to wind up |
| chorus | | | | | 60 rising to 210 a second, to 38 m, boils over after about 5 s |
| clapper | | | 3 | 1 | 120 within 5 m, 2.6 s fuse, bounces |
| Ring | | | | | 9 m, every 12 s, 8 to 14 damage, staggers, shows people within 27 m for 5 s |

**Body shots needed, close to**

| Enemy (health) | carbine | shutter | bell, direct | reed |
|---|---|---|---|---|
| tick (18) | 2 | 1 | 1 | 1 |
| stopper (55), hush (60) | 4 | 1 | 1 | 1 |
| verger (90) | 6 | 1 | 1 | 1 |
| officer (115) | 7 | 2 | 1 | 1 |
| damper (150) | 9 | 2 | 2 | 2 |
| metronome (210) | 13 | 2 | 2 | 2 |
| muffler (230, behind a 260 shield) | 14 | 3 | 2 | 2 |
| timpanist (270) | 16 | 3 | 3 | 2 |

Muffler figures are after the shield is gone. Three Rings break the shield, or two bells. These counts are worked out from the numbers, not played.

One blow from behind with the key, or with V, fells a hush, verger, officer or stopper at every difficulty.

**How much ammunition to put down**

- Carbine: none is needed. It refills itself to one spare magazine in about 5 s. One cylinder before a long fight is a kindness.
- Shutter: one pickup for every 4 or 5 people met close to.
- Bell: one for each muffler, damper or timpanist, or for a group of five or more.
- Reed: one for every 4 targets at long range.
- Clappers: one for a fight, two before a hard one.
- Tea: one before a big fight and one about half way. Health does not come back by itself; the vest does, after 4.5 s.
- Fallen enemies already leave things, mostly what the player is short of. Place about half of what you think is needed, then play it.

**Answering the Ring**

Anything in `L.targets`, `L.uses` or `L.things` with `onRing(player)` and a place (`pos`, `follow()` or `root`) is called once as the wave reaches it.

    L.addTarget({ pos: { x: 2, y: 1.6, z: -8 }, r: 0.4, onRing: () => S.G.weapons.give('clapper') });

**Events**

- `ring { by, pos, r }`
- `ring-dull { by }`
- `clapper { what: 'lit' | 'thrown' }`
- `pickup { kind, n }`

**Example**

    // first beat of Watch 1
    async run(S, L) {
      S.G.weapons.hasRing = false;
    },
    // punch
    skip: (S) => S.issue('ring'),
    async run(S, L) {
      S.give('ring');
    },
    // breach
    skip: (S) => S.issue('carbine'),

### Pickups (`src/actors/pickups.js`)

Kinds: `carbine`, `shutter`, `bell`, `reed`, `clapper`, `tea` (35 health), and `ammo`. Also understood: `wind`, `cylinder`, `shells`, `bells`, `drum`, `reeds`, `clappers`, `grenade`, `health`, `any`. They come to the player within 2.5 m, and only if there is room. Up to 48 on a deck, in one draw call. A level restart clears them, so put them out in `setup`.

- `spawnPickup(G, at, kind, { n, every, onTake(n) })` puts one down on purpose. `at` is a mark's name, `{ x, y, z }` or `[x, y, z]`. `every` brings it back after that many seconds.
- `dropPickup(G, pos, kind, { n })` lets one fall and hop. A clapper dropped before there is a pouch turns into rounds, or tea if there is no gun to feed.
- `ammo` is settled when it is put down, not when it is taken. Name the gun for anything placed in `setup`.
- `layGun(G, kind, at, { label, n, onTake, scale, give })` hangs or lays out a real gun to be taken with Use. `at` is `{ x, y, z, yaw, pitch, roll }` for the middle of the grip, barrel along -z, or a mark's name. `give: false` leaves the handing over to `onTake`. Returns `{ root, use, remove() }`.

Example:

    import { layGun, spawnPickup } from '../actors/pickups.js';
    setup(S, L) {
      spawnPickup(S.G, 'crib', 'tea');
      spawnPickup(S.G, 'gallery', 'shells', { n: 12 });
      if (!S.G.weapons.has('bell')) layGun(S.G, 'bell', { x: 4.1, y: 1.2, z: -7, yaw: Math.PI / 2 }, { n: 8 });
    }

### Upgrades

`import { UPGRADES } from '../actors/weapons.js'`. Each entry is `{ name, tiers: [{ name, line, price, fx }] }`. Buying one means raising `save.data.up[id]` by 1 and saving; it takes effect at once.

| id | Tier 1 | Tier 2 | Tier 3 |
|---|---|---|---|
| carbine | Long cylinder, 11: 36 to the cylinder | Oiled valves, 20: a fifth quicker, a third less kick | Octave coupler, 34: every fourth shot counts twice |
| shutter | Waxed slide, 11: pumps and loads a third faster | Narrow louvres, 20: tighter pattern | Full stop, 34: 14 pellets |
| bell | Deep casting, 13: 5 m burst | Quick drum, 22: faster change, room for four more | Echo, 36: goes off again half a second later |
| reed | Shaved cane, 13: winds up in 0.42 s | Cork cheek, 22: half the sway, twice the breath | Overblown, 36: goes through four |
| ring | Trued shank, 12: every 9 s | Wide shoulder, 22: 12 m | Sympathetic strings, 36: shows people for 9 s, floors the nearest |
| vest | Second layer, 12: shield 75 | Quilted back, 20: mends after 2.5 s | Whalebone, 34: shield 100, health 125 |
| clapper | Deeper pouch, 10: five | Heavy tongue, 20: 6.5 m | Peal, 34: throws out three small ones |

### The firing range

    node tools/range.mjs                                    every rule (add --touch --size 844x390 for a phone)
    node tools/range.mjs --sheet f.png [--room cellar]      every gun held, aimed, reloading, firing
    node tools/range.mjs --cost                             triangles, draw calls, script time
    node tools/range.mjs --try "js" [--shot f.png]          run something with G, W, P and run(sec, ...buttons)
    node tools/play.mjs --mod ../../tools/range.js --beat drill    the test pilot fights with each gun


SHARED EDITS

One line in `src/actors/player.js` (line 109): look speed is multiplied by `(this.lookK ?? 1)`, which weapons.js sets for the scope and for thumb help.


SOUNDS WANTED

None. `reload_hush` was asked for by `src/actors/brains/soldier.js:264`, which plays `'reload_' + gun name`. The same line also asks for `reload_verger` and `reload_officer`. All three now exist in `src/audio/sfx/foes.js`.


WEAK OR UNTESTED

- **Triangles.** The target was about 9,000. The reed is at 10,002, the bell-caster at 9,506 and the carbine at 9,362. For half a second while striking with the key, any gun is about 1,950 higher.
- **Devices.** No real phone, graphics card or gamepad. Gamepad aim help was checked only by setting the device to `pad`.
- **Upgrades.** I checked that every tier changes the numbers, and that the vest works. I did not watch octave, echo, peal, overblown or the others in play.
- **Not tested in play:** the reed going through two people, and the Ring throwing off a Tick that is already clamped on. A loose Tick is hurt by it (18 to 8).
- **Mufflers.** One that has swung its shield aside to fire takes the Ring in person instead of on the shield. That is the enemies' rule.
- **HUD.** In the reload pictures the rail still shows a full row of pins beside the figure 1. I think the animation had no real time to run between simulated frames, but I did not check.
- **Sound.** Checked by name only; nobody has listened to it.
- **Stuck-hands check.** I did not run the new check against the old code. The evidence is the log showing the fault and a clean run afterwards.
- **Contact sheets.** They were taken before the last small edits (formatting, the reed's hip spread, drops, damage from behind). Triangle totals were the same after formatting.


CHECKS

- `node tools/range.mjs`: "71 of 71 hold". The one later code edit was the damage from behind, checked by the next line.
- Blow from behind, 4 enemy kinds x key or V x 3 difficulties: 24 of 24 down.
- `node tools/range.mjs --touch --size 844x390`: "71 of 71 hold", before the drop change and its check were added.
- The rules include changing gun in the middle of 80 different actions (slowest 0.9 s to a shot) and six rounds of random key mashing.
- `play.mjs` on the range, beat `drill`: not finished after 81 s before the fix, FINISHED at 77 s after it.
- `play.mjs --level w1 --sec 30 --mortal`: FINISHED at 13.9 s with 0 knock-outs of the player.
- `node tools/loads.mjs`: "389 files all load".
- Draw calls: 2 for hands and gun, 3 while firing or striking.
- Triangles held: key 6,016, carbine 9,362, shutter 8,448, bell 9,506, reed 10,002, chorus 8,960.
- `Weapons.update` on a quiet machine: median under 0.1 ms, 95th percentile 0.1 ms, worst 0.9 ms. With the machine overloaded by other work: 0.1, 3.2 and 43 ms.
- Prettier is clean on my files, no line is over 150 characters, the longest file is about 625 lines, and none of my processes are left running.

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
