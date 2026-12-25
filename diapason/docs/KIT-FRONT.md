# Kit: front of house

Everything for the rooms the public sees: the Console (the bridge), the Great (the concourse) and the crew's own rooms.
Source: `src/gfx/decks/front.js` and `src/gfx/decks/front/*.js`. Look at it all with `tools/frontroom.js`:

```
node tools/shot.mjs --mod "../tools/frontroom.js?room=hub&n=5&sky=card" --out /tmp/x --tier low --size 960x540 --cam a:0,1.65,-4.5,0,0.08
```
Rooms: `hub` (the whole concourse, `n` = Watches finished), `great` (hall only), `shops` (every shop in two rows), `bridge`, `crew`, `swatch`.
`sky=card` puts a quick painted sky outside; leave it off for the real one (its first frame is slow on this machine).

## How the kit works

```js
import { Plan } from '../gfx/kit.js';
import { concourse, buildBridge, kettle, polished } from '../gfx/decks/front.js';   // importing it registers the styles
```

- **Styles** are names you give a Plan room: `p.room('mess', { x: [0, 8], z: [-6, 0], h: 3, style: 'crew', ... })`. The ones here are `great`, `console`, `crew`.
- **Props** are functions `(b, { at: [x, y, z], ry, ...options })`, called inside `b.inCell(name, () => { ... })` or in a room's `dress(b, room)`.
  Things that stand on the floor have their feet at `at` and face +z. **Wall things** want `at` on the wall and `ry` so that +z points into the room:
  north wall (−z) `ry: 0`, south `Math.PI`, west (−x) `Math.PI / 2`, east (+x) `-Math.PI / 2`.
- Props bring their own colliders. The tops of small ones are not walkable.
- **Frames.** Anything a player touches comes back as a frame `{ x, y, z, ry, q, n, up, ... }` in world coordinates: `n` points out at the person using it.
  To hang a moving part exactly there: `mesh.position.set(f.x, f.y, f.z); mesh.quaternion.fromArray(f.q);`
- **`live: true`** leaves out the parts a level animates. The table under each prop says which function makes the missing part;
  build it once in a `ModelBuilder` (one draw call) or with the ready toys in `src/world/toys.js`.
- **Polished brass.** Wrap your own dressing in `polished(b, () => { ... })` in any room here: brass becomes the `gilt` surface these rooms use, and
  shares its draw call. Outside it you get the ordinary duller brass and one more draw call.
- **Numbers in brackets** are triangles on the low and the high tier. Everything built through `lod()` follows the tier by itself.

---

## 1 · The Console

### `buildBridge(b, L, o) -> frames`

The whole bridge in one call: 46 wide, 54 deep, 17 high, three curved tiers falling to a stage, a window for the far wall. Call it in `build`.
Room frame: −z toward the window, +x starboard, y = 0 on the stage. Floors: stage 0, first tier 1.35, second 2.7, top 4.05 (`BRIDGE.top`).

```js
export default {
  id: 'w5',
  build(b, L) {
    L.backdrop = makeBackdrop(L.G, L, { view: 'bridge' });
    const p = new Plan(b, L);
    p.room('ante', { x: [-5.5, 5.5], z: [27.1, 40], y: 4.05, h: 4.6, style: 'console', runner: 'z', runnerW: 3.4, dress: (bb, r) => antechamber(bb, r) });
    p.cut('ante', 'n', { at: 0, w: 3.2, h: 3.4 });
    p.build();
    this.F = buildBridge(b, L, { live: true, from: { cell: 'ante', gap: 0.5, id: 'bridge-door', door: { type: 'louvre', tint: 'oxblood' } } });
  },
};
```

| Option | Default | |
|---|---|---|
| `at` | `[0,0,0]` | moves the whole room |
| `cell`, `label` | `'bridge'`, `'The Bridge'` | |
| `live` | false | leave out every part listed under *moving part* below |
| `organ` | true | false for Watch 8, once it has been taken away |
| `orrery`, `props` | true | props: portraits, benches, tea, the sheeted globe along the back wall |
| `slot` | 0 | tone cards already in the strike desk, 0 to 6 |
| `motto` | | the words over the window |
| `windowLight` | 1 | how much light comes in |
| `marks` | `'b.'` | prefix for the marks, or false |
| `from` | | `{ cell, gap, id, door }`: portal, lining and door to the room outside. That room has its floor at y 4.05 and its north wall at `26.6 + gap` |

**What comes back, and the part that goes there when `live`:**

| Frame | What | Moving part |
|---|---|---|
| `helm.wheel` `{ r }` | hub of the wheel; turn about z | `helmWheel(mb)` |
| `helm.bubble` `{ range }` | spirit level; slide along x, −range to range | `bubble(mb)` |
| `signals.lamps[3]` | red, amber, green | `lens(mb, { r, tint })` |
| `signals.keys[3]` `{ w, d }` | rock about x | `signalKey(mb, { tint })` |
| `wind.stops[12]` `{ name, travel }` | pull along z by `travel`. Names: Lark Gale Draught Sigh Kettle Gust Yawn Bellow Breeze Squall Puff Lull | `stopKnob(mb, { text })` |
| `wind.card` `{ w, h }` | where the card lies | |
| `guns.dials[5]` `{ r }`, `guns.levers[5]` | needle about z; lever about x | `needle(mb, { r })`, `lever(mb, {})` |
| `plot.chart`, `plot.r` | middle of the lit glass, +y out of it | the battle, see `src/modes/command.js` |
| `strike.*` | `keys[2] cover knob{travel} lever{rest,pull} yoke door rack{slots[6],lamps[6]} slot lamps[6] stand` | all of them: `src/modes/strike.js` does it |
| `organ.manuals stops[2] music bench seat` | bench is the hinge of its lid; the tone card lies inside | `organBenchLid(mb)`: about x by −1.2 to open |
| `pipe` | collar of the flat pipe; slides along y | `tuningCollar(mb)`; the tuning mode wants this one |
| `orrery.tilt hub moon planet` | put the parts at them and turn them about their own y | `orreryStation(mb)`, `orreryMoon(mb)`, `orreryPlanet(mb)` |
| `chair.seat tubes[] panel` | the commander's chair | |
| `helm.stand` ... `strike.stand` | where a person using it stands; every station has one | |
| `door`, `window`, `breach`, `clock` | `breach` is the port gallery wall where a pod comes through | |

**Marks** (`L.marks['b.door']` ...): `door aisle landing helm signals wind guns plot strike chair organ pipe window` are for the player;
`crew.helm crew.guns crew.signals crew.wind crew.plot ambry stroud` for people; `breach gallery.port gallery.starboard wing.port wing.starboard stage.port
stage.starboard tier2.port tier2.starboard top.port top.starboard` for the fight.

Light: every work place has its own stage lamp, `stageLamp(b, from, to, { power, angle, color, stem })`, if you want another.

### Style `console`: antechambers, chart rooms, private lifts

Walnut panels between fluted pilasters, coffered ceiling with a lit cove, parquet with a carpet runner. Looks right from 3.4 to 5.5 m high.
Room options: `runner: 'x' | 'z' | false`, `runnerW`, `runnerAt`, `bay` (3.6), `dado`, `lamp: 'bowl' | 'none'`, `lampPower`, `lampDrop`, `cove` (1), `panel` (coffer size, 1.5).

### Props for it

| Prop | Options | Cost |
|---|---|---|
| `antechamber(b, room, o)` | dresses a console room: portraits at the bay centres, benches, two sentry spots. See section 1, *The antechamber* | 3.4k |
| `strikeDesk(b, { at, ry, dais, live, slot })` | the one object | 9.6k, 11.8k |
| `organConsole(b, { at, ry, bench, live, step })` | four curved manuals, 288 stops' worth of jambs | 16.5k, 17.5k |
| `orrery(b, { at, ry, up, pitch, roll, live })` | hangs from `up` metres of rod | 10k, 12.2k |
| `commandChair(b, { at, ry, tubes })` -> `{ seat, tubes, panel, stand }` | sitter faces −z | 5.6k, 7.2k |
| `stationDesk(b, { kind, r, a, len, y, live })` | `'helm'` 7.8k, `'signals'` 6.7k, `'wind'` 5.2k, `'guns'` 4.4k; bent round the frame's origin at radius `r`, middle at angle `a` | |
| `plotTable(b, { at, ry, r, h })` -> `{ chart, r }` | glowing chart | 1.7k, 2.4k |
| `picture(b, { at, ry, w, h, art, name, line, look, lamp, missing, power })` | `art: 'portrait' \| 'landscape' \| 'chart'`; `look: 'plain' \| 'beard' \| 'glasses' \| 'bun' \| 'cap'`; `name` seeds the face; `missing: true` leaves the pale patch and the plate | 260, 320 |
| `trumpetClock(b, { at, ry, r, n, reach })` | sunburst over a door | 3.4k, 5.3k |
| `chartCabinet`, `teaTrolley`, `sheetedGlobe` | `{ at, ry }` | 3.1k, 2.4k, 1.2k |
| `banquette(b, { at, ry, w, tint })` | buttoned wall bench | 130 a metre |
| `rug(b, { at, ry, w, d, border, tint })`, `runner(b, { from: [x, z], to, w, y, tint })` | | 60 |
| `torchere(b, { at, h, power, light })` | tall lamp that lights the ceiling | 260, 400 |
| `sconce(b, { at, ry, r, out, power, range })`, `bowlLamp(b, { at, drop, r, power })`, `pictureLamp(b, { at, ry, w, power })` | | 210, 340, 160 |
| `readingLamp(b, { at, ry, w, h, power })` | green glass | 260, 340 |
| `speakingTube(b, { at, ry, h, text, cork })`, `tubeCluster(b, { at, names })` | | 250 each |
| `windowWall(b, { at, ry, w, sag, lean, y0, y1, facets, rows, glass, solid, light })` -> `{ facets, R, edge }` | a bowed window up to 40 m wide, mullions leaning out | 1.6k |
| `drape(b, { at, ry, w, h, folds, tie, tint, both })` | | 660, 880 |
| `brassRail(b, [[x, z], ...], y, { h, every, mid, solid })`, `arcRail(b, { r, a0, a1, y })` | | 65 a metre |
| `pipe`, `pipeRow(b, { at, n, w, top: (t) => height, r, mat: (i) => 'brass' })` | display pipes in ranks | 95 a pipe |
| `dial(b, { at, ry, r, kind, text, needle })`, `jewel(b, { at, r, tint, on })`, `knob`, `lever`, `keys(b, { n, curve })`, `tablet` | small hardware, all face +z | 70 to 240 |

### The antechamber

`antechamber(b, room, o)` dresses any `console` room as the Precentors' antechamber: portraits hung in the middle of each bay on the two long walls, one of them only a
pale patch and a brass plate (*CAESURA. On loan.*), benches under them, a torchere in each corner, a clock over the far door.
`o`: `people` (`[[name, look], ...]`), `missing` (the plate's words, or false), `doors` (`'ns'`: walls with a door in them; no clock is hung on the last).
Returns `{ portraits: [frame], missing: frame, vergers: [frame, frame] }`: the two Vergers stand either side of the north door.

---

## 2 · The Great

### `concourse(plan, o) -> frames`

The whole hall, 20 × 96 × 14, as one Plan room with everything in it. Call it before `p.link` and `p.build`; the object it returns fills up during `p.build()`.

```js
const p = new Plan(b, L);
const F = concourse(p, {
  live: true,
  cards: Object.values(DUTY), menu: forWatch(MENU, n, path), posters: forWatch(POSTERS, n, path), papers: forWatch(PAPERS, n, path),
  drawing: forWatch(DRAWINGS, n, path), lost: forWatch(LOST, n, path),
  dim: n > 6 ? 0.55 : 1, bunting: n > 4 ? 6 : 0,
  shops: { boots: { closed: n >= 5, chalk: 'GONE TO THE TINES FOR A BIT' } },
});
p.room('bunk', { x: [10.5, 14], z: [-37.2, -33.4], h: 2.7, style: 'crew' });
p.link('hall', 'bunk', { at: -35.4, w: 1.1, h: 2.2, door: { type: 'louvre' } });
p.build();
```

```
 z  0  lifts (middle), duty board (x 7.6), notices (x -7.6)          port  (-x), under the mezzanine      starboard (+x), full height
        stairs up, z -3 to -12                                       boots      -17.9                     workbench  -12.4  (walk in)
    -36  departure board, two faces, hung at y 5                     HONE       -25.9                     post       -28.4
    -48  medallion                                                   buns       -33.9                     stores     -42.4
        stairs up, z -93 to -82                                      PELL'S     -45.8 (15.6 wide)         kiosk      -49.2
    -96  the window: a fork ten metres high, the Gap behind it       hats       -57.9                     tickets    -55.9
                                                                     umbrellas  -65.9                     trams      -68.5
```

Free wall for doors (`GREAT_FREE`): port z −71 to −81; starboard z −1 to −7.6, −17.4 to −23.4, −33.2 to −37.6, −78 to −95. Doors up to 3.4 m high fit under the pipes' frieze.

| Option | Default | |
|---|---|---|
| `shops` | all open | `{ kind: false }` to leave one out, `{ kind: { closed, chalk, sign, sub, tint, ... } }` for `shopfront` options. Kinds: `boots barber buns canteen hats umbrellas workbench post stores tickets` |
| `menu cards posters papers drawing lost mastheads tram` | | texts, in the shapes `story/notices.js` gives them |
| `dim` | 1 | brightness of every lamp in the hall |
| `window` | 1 | light coming in from outside |
| `bunting` | 0 | strings of flags across the hall |
| `live` | false | leaves out dial needles, the open lift's doors, the tram gate, the telescope tube |
| `lifts` | | options for `liftBank` |
| `banners seats marks` | true | |
| `room` | | more Plan options for the hall (`dress` is called after everything else) |

Frames: `lifts[3] { door, dial, call, car, stand }`, `duty { cards[4], stand }`, `notice { frame, items[] }`, `board[2]` (hand to `FlapBoard`), `clocks[3]`, `shops[kind] { sign, front, counter, keeper, menu, mat, ... }`,
`kiosk { counter, keeper }`, `tram { berth, gate, stand }`, `lost { stand, list }`, `posters[]`, `seats[]` (`{ x, y, z, yaw }`, 36 places to sit), `telescope { eye, tube, stand }`, `sentry[]`, `window`.

Marks: `g.window g.middle g.lifts g.lift.0..2 g.duty g.notice g.tram g.stair.s g.stair.n g.mezz.s g.mezz.mid g.mezz.n g.telescope g.kiosk g.lost`, and for each shop
`g.<kind>` (customer) and `g.<kind>.in` (whoever serves).

Cost: 170k triangles on low with everything open, 27 draw calls, one cell. Leave the seats out (`seats: false`) to save 11k.

### The departure board

```js
const board = new FlapBoard(L, F.board);            // setup
board.set(notices.board(n));                        // riffles round to it; set(say, true) for at once
board.update(dt);                                   // every frame. board.busy is true while it clatters
```
On its own: `departureBoard(b, { at, ry, both, hang | legs, title }) -> { faces, clock }` (1.6k, 2k). 27 letters a row, 18 in the heading.

### The tram

`tramStop(b, { at, ry, name, w, live }) -> { berth, gate, stand }` is a tunnel behind an opening you cut first: `p.cut('hall', 'e', { at: -68.5, w: 15, h: 4.7, kind: 'arch' })`.
```js
const tram = makeShip(G, 'tram', {});  const q = F.tram.berth;      // setup
tram.root.position.set(q.x, q.y, q.z);  tram.root.quaternion.fromArray(q.q);  L.scene.add(tram.root);   // it arrives along its own z
```
(4.8k, 5.2k)

### Style `great`

A nave with organ pipes for walls. Two long sides, one warm, one cool. Works from 5 m to 14 m high (`ceil: 'vault', rise`), and low and flat for side halls.
Room options: `bay` (4), `rise`, `lampEvery`, `lamp` (13; false for none), `lampY`, `lampR`, `strip`, `mouth`, `bell`, `foot` (powers of the lamps in the pipes), `glass: [cool, warm] | null` (colours of the half-round windows),
`cross`, `stave`, `notes` (floor and ceiling ornament), `openEnds: 'n'` (no vault wall over a window), and
**`skirt`**: `{ w: 4.2 }` or `{ e: [[z0, z1, 3.7], ...] }` keeps the lower wall flat where a shop, stair or board stands against it.

| Piece | Options | Cost |
|---|---|---|
| `mezzanine(b, { at, ry, w, d, y, gaps, ends, every \| posts, lamps })` | gallery along a wall, 3 m deep at 4.2 m; `gaps: [[x0, x1]]` where stairs arrive; `posts` and `lamps` take lists of x | 180 a metre |
| `grandStair(b, { at, ry, w, rise, landing, open, carpet, light })` | climbs toward −z of its frame; `open: 'left' \| 'right' \| 'far'` is the side the landing leads to | 1.9k |
| `parapet(b, { from, to })`, `medallion(b, { at, r, words })`, `crownLamp(b, { at, drop, r, n, power })` | | 35 a metre, 320, 900 |
| `trumpetPier(b, x, h, o)`, `reeds`, `lunette`, `staveVault` | wall frame pieces, for walls the Plan does not make | 490, 300, 210, 90 a metre |
| `promenadeWindow(b, { at, ry, w, h, rise, light, color, glass })` | end wall of the hall as one window; room wants `bare: 'n', openEnds: 'n', sky: true` | 4.1k |

### Shops

`shopfront(b, { at, ry, kind, w, d, h, sign, sub, tint, awning, closed, chalk, split, roof, power }) -> { front, sign, counter?, keeper?, menu?, mat? }`

At the wall, 2.5 m deep and 3.6 high (fits under `mezzanine`), 7.7 wide (canteen 15.6). Lit room behind, with its own goods. `closed: true` pulls the shutter down and `chalk` writes on it.
`awning: [tintA, tintB] | null`, `split` for a column in the middle of it, `roof` when nothing is built over it.

| Kind | | Cost |
|---|---|---|
| `canteen` | Mother Pell's: range, urns, slate, stools at the counter. `menu` text. Frames `menu counter keeper` | 11.2k |
| `barber` `boots` `umbrellas` `hats` | glass fronts | 4.8k 5.2k 6.1k 6.4k |
| `post` `tickets` `stores` | brass grilles. Frames `counter keeper` | 3.5k 2.7k 6.5k |
| `buns` | open counter, the oven is lit | 6k |
| `workbench` | an alcove you walk into. Frames `mat { w, d }` (where the gun lies), `vice`, `stand` | 5.6k |
| any, `closed` | | 1k |

Loose parts: `counter(b, { x0, x1, z, d, h, mat, top })`, `grille(b, x0, x1, y0, y1, z, [[x, w]])`, `awning(b, { at, w, out, fall, tints })`, `rollShutter(b, { x0, x1, h, z, chalk })`, `coneLamp(b, { at, drop, tint, power })`,
`workbench(b, { at, ry, w })` (3.7k), `barberChair` (580).

### Standing about

| Prop | Options -> result | Cost |
|---|---|---|
| `liftBank(b, { at, ry, n, pitch, floors, show, open, live, title })` | 2.2 m deep; `lifts[i].dial` turns a needle from −90° to 90° over `floors`; `door { w, h, leaf }` for two `liftLeaf(mb, { side: ±1 })` | 4.6k, 5.1k |
| `liftCar(b, { w, h, d })` -> frame | inside of a lift, doorway at z = 0 | 700 |
| `dutyBoard(b, { at, ry, cards })` -> `{ cards[], stand }` | | 1.2k |
| `corkBoard(b, { at, ry, w, h, title, items })` -> `{ frame, items[] }` | `items: [{ text, style, x, y, w, h, tilt, art, fg, bg }]` | 600 |
| `posterFrame(b, { at, ry, w, h, text, art, lamp })`, `posterPillar(b, { at, items })` | `text: 'HEAD\|small'`, `art: fork ear waves hand cup` | 240, 600 |
| `hallClock(b, { at, h, text })` or `{ wall: 4, r }` for a bracket | shows the real time | 870 |
| `hallBench(b, { at, ry, w, single })`, `planter(b, { at, kind, r, long, grow })`, `plant(b, { at, kind })` | plants: `palm aspidistra fern dead` | 580, 670, 360 |
| `kiosk(b, { at, ry, papers })` -> `{ counter, keeper }` | newspapers | 2.1k |
| `lostProperty(b, { at, ry, w, list })`, `letterBox`, `litterBin`, `sentryBox(b, { at, ry, lit })`, `telescope(b, { at, live })` | tube: `telescopeTube(mb)` | 1.6k 240 110 470 500 |
| `hangSign(b, { at, ry, text, w, drop })`, `banner(b, { at, text, w, h, drop })`, `bunting(b, { from, to, sag })` | | 90, 310, 5 a flag |
