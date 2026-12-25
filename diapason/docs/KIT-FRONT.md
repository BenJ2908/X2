# Kit: front of house

Everything for the rooms the public sees: the Console (the bridge), the Great (the concourse) and the crew's own rooms.
Source: `src/gfx/decks/front.js` and `src/gfx/decks/front/*.js`. Look at it all with `tools/frontroom.js`:

```
node tools/shot.mjs --mod "../tools/frontroom.js?room=hub&n=5&sky=card" --out /tmp/x --tier low --size 960x540 --cam a:0,1.65,-4.5,0,0.08
```
Rooms: `hub` (the whole concourse, `n` = Watches finished), `great` (hall only), `shops` (every shop in two rows), `board` (the departure board), `bridge`, `crew`, `swatch`.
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
| `windowLight` | warm, 300 | `false`, or `{ color, power, range }` (a bare number does nothing) |
| `paint` | none | `{ field, vault, pipes }`: tints for the wall panels, the coffers and the cloth behind the pipes |
| `playable` | false | leave out the keys of the two lower manuals; `F.organ.decks` has their frames |
| `marks` | `'b.'` | prefix for the marks, or false |
| `from` | | `{ cell, gap, id, door }`: portal, lining and door to the room outside. That room has its floor at y 4.05 and its north wall at `26.6 + gap` |

**What comes back, and the part that goes there when `live`:**

| Frame | What | Moving part |
|---|---|---|
| `helm.wheel` `{ r }` | hub of the wheel; turn about z | `helmWheel(mb)` |
| `helm.bubble` `{ range }` | spirit level; slide along x, −range to range | `bubble(mb)` |
| `signals.lamps[3]` | red, amber, green | `lens(mb, { r, tint })` |
| `signals.keys[3]` `{ w, d }` | rock about x | `signalKey(mb, { tint })` |
| `wind.stops[12]` `{ name, travel }` | pull along z by `travel`. Names: Lark Gale Draught Sigh Kettle Gust Yawn Bellow Breeze Squall Puff Lull | `stopKnob(mb, { out, face })` |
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
| `antechamber(b, room, o)` | dresses a console room: portraits at the bay centres, benches, lamps, two sentry spots. See *The antechamber* below | 6.2k, 8.9k |
| `strikeDesk(b, { at, ry, dais, live, slot })` | the one object | 9.6k, 11.8k |
| `organConsole(b, { at, ry, bench, live, step })` | four curved manuals, 288 stops' worth of jambs | 14.4k, 17.5k |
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
| `brassRail(b, [[x, z], ...], y, { h, every, mid, solid })`, `arcRail(b, { r, a0, a1, y })` | | 30, 85 a metre |
| `pipe`, `pipeRow(b, { at, n, w, top: (t) => height, r, mat: (i) => 'brass' })` | display pipes in ranks | 95 a pipe |
| `dial(b, { at, ry, r, kind, text, needle })`, `jewel(b, { at, r, tint, on })`, `knob`, `lever`, `keys(b, { n, curve })`, `tablet` | small hardware, all face +z | 70 to 240 |

### The antechamber

`antechamber(b, room, o)` dresses any `console` room as the Precentors' antechamber: portraits hung in the middle of each bay on the two long (north to south) walls,
one of them only a pale patch and a brass plate (*CAESURA. On loan.*), benches under every other one, a tall lamp in each corner. Call it from the room's `dress`, as above.
`o`: `people` (`[[name, look], ...]`, `look` as for `picture`; six former Precentors by default), `missing` (the plate's words, or false), `south: true` (a sunburst clock over the
south door). Returns `{ portraits: [frame], missing: frame, vergers: [frame, frame] }`: the two Vergers stand either side of the north door, facing you as you come in.
A plain `console` room of 11 × 13 m is 12k, 15.4k triangles before this.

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
Put a door anywhere in these: the piers keep 0.7 m clear of its edges by themselves.
**Narrow doors, in any style:** people who walk by themselves use points half a metre apart. A door narrower than 1.2 m needs its middle within
0.2 m of a half metre (−35.4 is good, −35.25 is not), or nobody but the player finds the way through. From 1.2 m up it does not matter.
The stretch from −17.4 to −23.4 is right beside the workbench: a long narrow room behind it makes a range.

| Option | Default | |
|---|---|---|
| `shops` | all open | `{ kind: false }` to leave one out, `{ kind: { closed, chalk, sign, sub, tint, ... } }` for `shopfront` options. Kinds: `boots barber buns canteen hats umbrellas workbench post stores tickets` |
| `menu cards posters papers drawing lost mastheads tram` | | texts, in the shapes `story/notices.js` gives them |
| `dim` | 1 | brightness of every lamp in the hall |
| `window` | 1 | light coming in from outside |
| `bunting` | 0 | strings of flags across the hall |
| `live` | false | leaves out four parts for the level to hang and move: lift needles `needle(mb, { r: 0.46 })` at `lifts[i].dial` (straight up at 0, turn about z by minus the angle), the open lift's doors `liftLeaf(mb, { side: ±1 })` at `lifts[i].door`, the middle tram gate `gate(mb, -0.7, 0.7, 0)` at `tram.gate` (312 triangles), the tube `telescopeTube(mb)` at `telescope.tube` |
| `lifts` | | options for `liftBank` |
| `banners seats marks` | true | |
| `room` | | more Plan options for the hall (`dress` is called after everything else) |

Frames: `lifts[3] { door, dial, call, car, stand }`, `duty { cards[4], stand }`, `notice { frame, items[] }`, `board[2]` (hand to `FlapBoard`), `clocks[3]`, `shops[kind] { sign, front, counter, keeper, menu, mat, ... }`,
`kiosk { counter, keeper }`, `tram { berth, gate, stand }`, `lost { stand, list }`, `posters[]`, `seats[]` (`{ x, y, z, yaw }`, 36 places to sit), `telescope { eye, tube, stand }`, `sentry[]`, `window`.

Marks: `g.window g.middle g.lifts g.lift.0..2 g.duty g.notice g.tram g.stair.s g.stair.n g.mezz.s g.mezz.mid g.mezz.n g.telescope g.kiosk g.lost`, and for each shop
`g.<kind>` (customer) and `g.<kind>.in` (whoever serves).

Cost: 161k, 210k triangles with everything open and nobody in it, 27 draw calls, one cell (so all of it is drawn from anywhere in the hall). `seats: false` saves 10k, 20k.
The real view outside (`makeBackdrop(..., { view: 'gap' })`) adds about 120k and 45 draw calls on low when the window is in sight.
The hall alone (20 × 48 m, vaulted) is 53k, 78k; a low flat side hall in the same style, 8 × 20 m, is 15k, 21k.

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
(4.8k, 5.2k) The platform edge is solid from end to end, the gate included, open or not. Boarding is a use point at `tram.gate` and a cut, not a walk.

### Style `great`

A nave with organ pipes for walls. Two long sides, one warm, one cool. Works from 5 m to 14 m high (`ceil: 'vault', rise`), and low and flat for side halls.
Room options: `bay` (4), `rise`, `lampEvery` or `lampsAt: [z, ...]`, `lamp` (13; false for none), `lampY`, `lampR`, `strip`, `mouth`, `bell`, `foot` (powers of the lamps in the pipes), `glass: [cool, warm] | null` (colours of the half-round windows),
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
| `canteen` | Mother Pell's: range, urns, slate, stools at the counter. `menu` text. Frames `menu counter keeper` | 10.7k |
| `barber` `boots` `umbrellas` `hats` | glass fronts | 4.4k 4.8k 5.9k 5.6k |
| `post` `tickets` `stores` | brass grilles. Frames `counter keeper` | 3.4k 2.6k 6.2k |
| `buns` | open counter, the oven is lit | 5.7k |
| `workbench` | an alcove you walk into. Frames `mat { w, d }` (where the gun lies), `vice`, `stand` | 5.1k |
| any, `closed` | | 0.9k |

Loose parts: `counter(b, { x0, x1, z, d, h, mat, top })`, `grille(b, x0, x1, y0, y1, z, [[x, w]])`, `awning(b, { at, w, out, fall, tints })`, `rollShutter(b, { x0, x1, h, z, chalk })`, `coneLamp(b, { at, drop, tint, power })`,
`workbench(b, { at, ry, w })` (3.7k), `barberChair` (580).

### Standing about

| Prop | Options -> result | Cost |
|---|---|---|
| `liftBank(b, { at, ry, n, pitch, floors, show, open, live, title })` | 2.2 m deep; `lifts[i].dial` turns a needle from −90° to 90° over `floors`; `door { w, h, leaf }` for two `liftLeaf(mb, { side: ±1 })` | 3.8k, 5.1k |
| `liftCar(b, { w, h, d })` -> frame | inside of a lift, doorway at z = 0 | 700 |
| `dutyBoard(b, { at, ry, cards })` -> `{ cards[], stand }` | | 1k, 1.4k |
| `corkBoard(b, { at, ry, w, h, title, items })` -> `{ frame, items[] }` | `items: [{ text, style, x, y, w, h, tilt, art, fg, bg }]` | 600 |
| `posterFrame(b, { at, ry, w, h, text, art, lamp })`, `posterPillar(b, { at, items })` | `text: 'HEAD\|small'`, `art: fork ear waves hand cup` | 190, 600 |
| `hallClock(b, { at, h, text })`, or `{ wall: 4, r }` on a bracket, or `{ wall: 6, r, flat: true, out }` flat on a wall | shows the real time | 870 |
| `hallBench(b, { at, ry, w, single })`, `planter(b, { at, kind, r, long, grow })`, `plant(b, { at, kind })` | plants: `palm aspidistra fern dead` | 490, 670, 360 |
| `kiosk(b, { at, ry, papers })` -> `{ counter, keeper }` | newspapers | 2.1k |
| `lostProperty(b, { at, ry, w, list })`, `letterBox`, `litterBin`, `sentryBox(b, { at, ry, lit })`, `telescope(b, { at, live })` | tube: `telescopeTube(mb)` | 1.6k 240 110 470 500 |
| `hangSign(b, { at, ry, text, w, drop })`, `banner(b, { at, text, w, h, drop })`, `bunting(b, { from, to, sag })` | | 90, 310, 5 a flag |

---

## 3 · The crew's rooms

### Style `crew`

Mess rooms, bunk rooms, offices, small corridors: lino, half-tiled walls, a wooden rail, painted ship's ribs, two hot pipes, an enamel lamp over each table. 2.4 to 3.4 m high.

```js
p.room('mess', { x: [10.5, 19.5], z: [-20, -13.4], h: 2.9, style: 'crew', scheme: 'green', dress(b, r) {
  messTable(b, { at: [13.5, 0, -16.4] });
  stove(b, { at: [12, 0, -20], h: 2.9 });                            // north wall
  piano(b, { at: [19.5, 0, -17], ry: -Math.PI / 2 });                // east wall
  washingLine(b, { from: [11, 2.36, -18.6], to: [19, 2.3, -18.5] });
} });
```

| Room option | Default | |
|---|---|---|
| `scheme` | `'green'` | tiles, band, wall colour, skirting and lamps together: `green cream rose blue` |
| `bay` | 2.4 | metres between ribs. There is one in the middle of a 4 m wall unless you say `bay: 4`, and shelves and pictures want to hang between them |
| `dado` | 1.3 | height of the tiles |
| `lampPower`, `lampEvery`, `lampDrop`, `lampAt` | 6, 2.9, | one row of lamps down the long way; `lampAt` is the row's x (or z) when it should not be the middle; `lamp: 'none'` for none |
| `pipes`, `border` | true | the two pipes under the ceiling; the plain edge round the lino |
| `floorTint` | | |

Cost of the bare room: 9 × 6.6 m 3.4k, 8.7k; 3.5 × 3.8 m 1.3k, 2.4k; a corridor 24 m long 5.9k, 15.4k. Four surfaces of its own plus the lamps, about ten draw calls a cell once it is furnished.

### Furniture

Wall things (*w*) have their back at `at` with +z into the room. The rest stand free; long things run along x.

| Prop | Options -> result | Cost |
|---|---|---|
| `bunk(b, { at, ry, tiers, tint, frame, curtain, plate, made, ladder, shelf, lamp, power })` *w* | 2.05 long, 0.88 deep. -> `{ berths: [{ x, y, z, w, d }], plate, lamp }`, a berth is the top of its blanket. `tiers: 1` for a bed; `made: false` for just got up; `plate` text (`false` for none); `ladder: 1 \| -1 \| 0` | 2k, 2.4k |
| `messTable(b, { at, ry, w, benches, laid, seed, cloth, paper })` | table 2.4 with two benches, cups, plates, the paper. -> `{ seats }` | 1.7k, 2.4k |
| `cardTable(b, { at, ry, chairs, game })` | green baize, a hand of cards. -> `{ seats, top }` | 2.2k, 4k |
| `bentChair(b, { at, ry, tint })` -> seat | works in a ModelBuilder too, if one has to be kicked over | 420, 960 |
| `sofa(b, { at, ry, w, tint, throw, whole })` *w* | three legs and four books. -> `{ seats }` | 1.5k, 2.3k |
| `officeDesk(b, { at, ry, w, type, phone, chair, text, lamp, seed })` | you sit on the +z side; `text` is in the typewriter. -> `{ stand, paper, phone, seat }` | 2.2k, 3.9k |
| `filingCabinet(b, { at, ry, drawers, open, tint, label, top })` *w* | `open` is the drawer that is out, 0 at the top. -> `{ drawers }` | 210, 430 |
| `stove(b, { at, ry, h, lit, pot })` *w* | `h` is the ceiling the flue goes to. -> `{ kettle, door, stand }` | 1.3k, 1.7k |
| `sink(b, { at, ry, w, mirror })` *w* | -> `{ tap, stand }` | 1.2k, 1.5k |
| `radiator(b, { at, ry, w, h, tint, socks })` *w* | | 530, 850 |
| `coatRow(b, { at, ry, n, y, full, tints })` *w* | coats, hats, boots. -> `{ hooks }` | 450, 660 a hook |
| `shelfOfThings(b, { at, ry, w, ys, seed, things })` *w* | `things`: list of `jar book cup kettle radio plates pot` | 1.4k, 1.8k |
| `washingLine(b, { from, to, sag, items, tints })` | `items`: list of `shirt johns towel vest sock` | 160 a metre |
| `piano(b, { at, ry, stool, lid, name, tune, text })` *w* | -> `{ keys, music, stand, seat }` | 1.8k, 2.8k |
| `gramophone(b, { at, ry, s })` | -> `{ disc }` | 540, 790 |
| `ragRug(b, { at, ry, w, d, tints })` | oval, flat on the floor | 260, 420 |

From other sections and just as much at home here: `corkBoard`, `posterFrame`, `coneLamp`, `letterBox`, `plant`, `pie`, `radio`, `suitcase`.

### The practice organ

`practiceOrgan(b, { at, ry, h, live, bench, stops, tune, plate })` *w*: one keyboard of three octaves from C, six stops, thirteen pipes, a treadle, a bench. 1.7 wide, 2.35 high (2.8k, 4k).
Returns `{ keys, stops, pipes, treadle, music, seat, stand }`. `keys` has 37 frames `{ ..., black, note }`, `note` in semitones above the bottom C; the origin of a key is its hinge.

```js
// build
this.organ = practiceOrgan(b, { at: [17, 0, -4.4], live: true });
// setup: one geometry for the whites and one for the blacks
const geo = [false, true].map((black) => { const mb = new ModelBuilder(); organKey(mb, { black }); return mb.geometry(); });
const u = L.G.engine.mats.actorUniforms();
const mat = L.G.engine.mats.actor(u, {});
L.light(u, this.organ.music.x, this.organ.music.y, this.organ.music.z);   // the light of the room at that point
this.keys = this.organ.keys.map((f) => {
  const m = new THREE.Mesh(geo[+f.black], mat);
  m.position.set(f.x, f.y, f.z);
  m.quaternion.fromArray(f.q);
  L.scene.add(m);
  return m;
});
// down: keys[i].rotateX(0.06), and back up with rotateX(-0.06)
```
A key is 36 mm wide and 0.2 deep, so for the mouse and for touch take the key whose frame is nearest to where the ray meets the plane through `keys[0]` with normal `up`.
Stops: `stopKnob(mb, { out, face })` at each `stops[i]`, pulled along its z by `travel`. Leave `live` out and everything is simply built.

### Your bunk

```js
p.room('bunk', { x: [10.5, 14], z: [-37.2, -33.4], h: 2.7, style: 'crew', scheme: 'rose', bay: 4, lampPower: 4, dress(b, r) {
  this.bed = bunk(b, { at: [12.9, 0, -37.2], tiers: 1 });            // '40-117 / ONE PERSON ONLY' is on it already
  shelfOfThings(b, { at: [14, 0, -34.8], ry: -Math.PI / 2, w: 1.2, ys: [1.5], things: n > 2 ? ['jar', 'book', 'cup'] : ['cup'] });
  corkBoard(b, { at: [12.2, 1.2, -33.4], ry: Math.PI, w: 1.2, h: 0.8, items: mementoes(n) });
} });
```

---

## 4 · Small things

All stand on `at` (tops of tables, shelves, floors) and have no colliders, except the suitcase. Dress with them; most cost less than a door handle.

| | Cost | | Cost |
|---|---|---|---|
| `cup(b, { at, ry, tea: false, tint })` | 66 | `typewriter(b, { at, ry, text })` | 680, 1.4k |
| `kettle(b, { at, ry, tint })` | 430, 610 | `telephone(b, { at, ry })` | 370, 570 |
| `teapot(b, { at, ry, cosy })` | 310, 480 | `radio(b, { at, ry })` | 194 |
| `urn(b, { at, s })` | 440, 690 | `newspaper(b, { at, ry, text: 'MASTHEAD\|headline' })` | 12 |
| `jar(b, { at, r, h, tint })` | 70 | `bookRow(b, { at, ry, w, d, seed })` | 150 |
| `bottle(b, { at, h, tint })` | 72 | `parcel(b, { at, size, ry })` | 50 |
| `plates(b, { at, n, r })` | 210 | `suitcase(b, { at, ry, size, tint, open, text })` | 340 |
| `pie(b, { at, r })` | 90 | `basket(b, { at, r, h, tint, fill })` | 150 |
| `scales(b, { at, ry })` | 300 | `hat(b, { at, ry, kind: 'cap' \| 'bowler', tint })` | 120 |
| `till(b, { at, ry })` | 310 | `boots(b, { at, ry, tidy, tint })` | 176 |
| `counterBell(b, { at })` | 110 | `hungCoat(b, { at: the hook, tint, h, scarf })` | 260, 450 |

`coarse(b, () => { ... })` round goods that are only ever seen across a counter takes about a third off them.

---

## 5 · Signs, surfaces, helpers

**Sign styles** for `sign(b, text, { at, ry, w, h, style, bg, fg, px })` from the kit, added here:

| Style | Text |
|---|---|
| `notice` | `'HEAD\|body'`, typed on a sheet of paper |
| `menu` | `'TITLE\|item .. price\|item .. price'`, chalk on a slate |
| `rota` | `'TITLE\|a,b,c\|a,b,c'`, a ruled table |
| `paper` | `'MASTHEAD\|headline'` |
| `drawing` | a child's drawing with a caption |
| `music` | one line of music with a title |
| `portrait` `landscape` `chart` | paintings: the text is the seed (use `picture` for a framed one) |
| `gilt` | gold letters straight on wood |
| `shop` | shop fascia, cream on a colour |
| `chalk` | chalked words, no ground |
| `floors` | arc of a lift dial, comma list |
| `flaps` | blank flap rows |
| `balcony` `frieze` `check` `tools` | ornament used by the pieces above |

`px` is print size in pixels a metre: 230 for things you read from a step away, less for things you only see. All the signs of a level share one sheet of 1024 px on low and medium; when it fills up, print gets smaller by itself.
The concourse with two small rooms off it uses about two thirds of a sheet, the bridge with its antechamber about three quarters, so keep further posters small.

**Surfaces** (material names for the builder and `face`): `parquet`, `burl` (veneer), `tufted` (buttoned leather), `lino` (checker), `gilt` (polished brass; `polished()` uses it).

**Helpers**: `polished(b, fn)`, `coarse(b, fn)`, `frameOf(b, [x, y, z], extra)` (a frame like the ones above, at a point of the current frame),
`cushion(b, mat, { size: [w, h, d], puff, square, tint })`, `surface(b, mat, nu, nv, (u, v) => [x, y, z], { wrapU, flip, both })`, `frameMould(b, mat, { x0, x1, y0, y1, z, profile })` (moulding round a panel).

On the low tier `polished()` also drops rounded edges finer than 8 mm. Give a box `bevel: 0.01` or more if its edge has to catch the light there as well.
