# KIT-WORKS: the working decks

Everything below comes from one import and builds with the ordinary builder:

```js
import { Plan } from '../gfx/kit.js';
import { string, capstan, Shutter } from '../gfx/decks/works.js';   // importing it also registers the room styles
```

- **Styles** are used through Plan: `p.room('hall', { x: [-13, 13], z: [-39, 39], h: 24, style: 'strings', … })`. Each deck lists the extra room options its style reads.
- **Props** are `fn(b, { at: [x, y, z], ry, … })`, called inside `b.inCell(room, () => { … })`. They bring their own simple colliders and lamps. Unless it says otherwise, `at` is the middle of the foot, the front faces local +z, and a thing that hangs on a wall has its back on the wall at local z = 0.
- **Model** means it only takes a ModelBuilder: use it in `new Mover(L, { at, build: (b) => craneTrolley(b) })`. **Both** means it works in either.
- **Classes** move. Make them after the level has loaded (in `setup`), in the same place as their static part. `to(v, seconds)` returns a promise, `set(v)` is at once, `open` is where it is now.
- Sizes are width x height x depth in metres. Triangle counts are for the medium tier; low is 15 to 40 per cent less.
- A door class with an `id` can be named in `L.portal(a, b, box, id)`: what lies behind it is not drawn while it is shut.
- **Steps.** The player's feet climb 0.14 m. Anything higher needs a ramp under it or a jump. Everything here that looks like stairs already walks as a ramp; for your own steps use `ramp(b, foot, top, width)`. The bots' path grid climbs 0.42 m, so a robot may walk where a person cannot.
- **Openings.** A person is 1.78 m high and 0.72 m wide, crouching 1.12 m high.
- To see any of it: `node tools/shot.mjs --mod ../tools/works-strings.js --cam a:0,1.7,34,0,0.1` (also `works-hangar works-pedal works-echo works-yoke works-hull works-battery works-choir`). Those files are also the longest examples there are.
- `node tools/works-check.mjs --mod ../tools/works-yoke.js --wind --cells` counts triangles and finds faces that are inside out; `--planes` lists faces that share a plane, which flicker. It works on any level module.
- **Light.** Mean picture brightness of the test levels at eye level, low tier, of 255: Yoke 65 to 81, String Hall 36 to 66, Swell Deck 56 to 69, Bellows 71, Echo 56 to 91, hull trench 65, Battery Six 71 to 80, Choir 62. The aim is 70 to 95 where people talk and work and never under 45 where they fight, so give the String Hall more `lamp` wherever there is a fight. Every style takes `lamp` (power) as a room option.
- `node tools/works-walk.mjs --mod ../tools/works-hull.js` walks a person along the routes in the module's `walks` list, with the real colliders and the player's own footwork, in Node, in a second or two, and says where they get stuck. It works on any level module that exports `walks: [[name, [[x, y, z], [x, z], …], { low: true }], …]`. Every stair, bridge, trench and ramp in this document has been walked with it.

## The Yoke: tram, platform, punch hall, tool crib (Watch 1)

Bottle-green tile, cream vault, opal globes, a gap with lamps going down into it. Test level: `tools/works-yoke.js`.
Atmosphere: `ambient: [0.022, 0.02, 0.018]`, `fog: { color: [0.07, 0.058, 0.04], density: 0.007 }`. Doorways look right with `p.link(a, b, { …, trim: 'bottle' })`.

**Putting the tram in.** The car hangs in the platform's slot, its middle 1.57 m from the edge, in a cell of its own with `sky: true` so that the backdrop shows through its windows:

```js
p.room('platform', { x: [-6, 6], z: [-13, 13], h: 6.2, style: 'yoke', slot: { side: 'w', w: 4, open: ['n'] }, title: 'THE YOKE' });
p.cut('platform', 'n', { at: -4, w: 3.6, h: 4.4, y0: 0, kind: 'louvre' });              // the tunnel mouth
L.cell('tram', { box: [-5.1, -0.6, -5.1, -2.0, 4, 7.1], sky: true });
p.build();
L.portal('tram', 'platform', [-5.1, 0, -5, -2, 2.6, 7], 'tram');                       // the whole side of the car, tied to its doors
b.inCell('tram', () => tramCar(b, { at: [-3.57, 0, 1], straps: false }));
// setup: doors shut = the platform does not exist yet. Ride with L.backdrop.travel(k), black out for a moment, then open.
const doors = new TramDoors(L, { at: [-3.57, 0, 1], id: 'tram' });
const straps = new TramStraps(L, { at: [-3.57, 0, 1] });                                // straps.push(1) at every hoop
await doors.to(1, 1.6);
```

**The crib.** `shutterFrame` on the wall, `Shutter` in the same place, `bellPlate` beside it; on the strike: `await crib.to(1, 2.6)`. The same two with `look: 'blast'` are the blast shutter.
**Locker 40.** `lockerBay(…, gap: [40])`, then `new Hinged(L, { at: bay + lockerAt(i, n), w: 0.45, h: 1.84, build: (b) => lockerDoor(b), label: 'Open your locker' })`.

### Platform

- **Room style `yoke`** (`style: 'yoke'`). Room options read by this style: slot ({ side: 'w' | 'e', w: 4, deep: 8 }: where the tram hangs; the floor stops at a lettered edge), title (station name on the walls), bay (3.6 between ribs), spring (height where the vault starts, 0.62 h; rooms under 4.6 m get a flat ceiling), field (floor tint), dado, tint (wall above), lamp (power, 6; 3.4 under a flat ceiling), step (metres between lamps, one per bay)
- **`nameBoard`** · 2.5 x 0.6 x 0.0 m, 44 tris. Enamel station name on a wall. at = bottom centre. o: text, w (2.4), h (0.5)
  `nameBoard(b, { at: [5.98, 1.86, 0], ry: -Math.PI / 2, text: 'THE YOKE' });`
- **`stationClock`** · 0.6 x 1.5 x 0.2 m, 496 tris. Two-faced clock hanging from an iron scroll. at = point on the ceiling; the faces look along ±z. o: drop (0.8), r (0.3), light (2.5)
  `stationClock(b, { at: [1.2, 5.9, -4], drop: 1.9, r: 0.34 });`
- **`teaKiosk`** · 2.5 x 2.5 x 1.2 m, 662 tris. Kiosk for tea, with its shutter down. Backs onto a wall. at = floor. o: w (2.4), h (2.5), d (1.1), text, note
  `teaKiosk(b, { at: [5.94, 0, 8.4], ry: -Math.PI / 2 });`
- **`tramRail`** · 0.3 x 1.3 x 7.0 m, 996 tris (7 m). Overhead running rail for a hanging tram, on brackets from the vault or ceiling. p, q = its ends. o: up (how far to the ceiling, 0.9), step (3.6)
  `tramRail(b, [-3.57, TRAM.rail, -13], [-3.57, TRAM.rail, 13], { up: 1.9 });`

### Tram

- **`TRAM`**. Sizes that a level author needs: w and len outside, sill and head of the windows, doorway width, and how far above the floor the middle of the running rail is.
- **`tramCar`** · 3.0 x 4.1 x 12.3 m, 21,302 tris. The car, still. at = middle of its floor; it runs along its own z with the driver's end at -z and the doorway on +x. Put it in a cell with sky: true. Its middle belongs 1.57 m from the platform's edge. o: n ('3'), dest ('THE YOKE'), lamps (3: power each), glass (true), hanger (true), lost (true: umbrella, lunch tin), straps (true; false when you use TramStraps), color
  `tramCar(b, { at: [-3.57, 0, 1], straps: false });`
- **`tramDoor`** · 0.8 x 2.2 x 0.1 m, 792 tris. One of the two door leaves, hung outside the car on rollers. Model. Origin at the sill in the middle of the leaf, outside toward +z. o: w, hand (which edge meets the other leaf: 1 or -1)
  `new Mover(L, { at, ry: Math.PI / 2, build: (b) => tramDoor(b, { hand: 1 }) });   // TramDoors does this for you`
- **`tramBench`** · 3.0 x 0.9 x 0.5 m, 578 tris (3 m). Leather bench for trams and waiting rooms. Back against a wall at z = 0, sitting toward +z, 0.38 m clear underneath. o: at (floor), ry, len (3), tint ('oxblood'), solid (true)
  `tramBench(b, { at: [5.94, 0, -3.4], ry: -Math.PI / 2, len: 3.2, tint: 'bottle' });`
- **`strapRow`** · 0.1 x 0.3 x 2.1 m, 732 tris (6). Both. Leather straps with steel rings on a rail that runs along z through the origin. o: len, n, tint. One turn about z swings the lot (see TramStraps).
  `b.at([0.5, 2.3, 0], () => strapRow(b, { len: 9.6, n: 14 }));`
- **`handPole`** · 0.1 x 2.5 x 0.1 m, 216 tris. Brass pole from floor to ceiling with rubber where hands go. p = foot, h
  `handPole(b, [0.66, 0, 1], 2.55);`
- **`lunchTin`** · 0.3 x 0.2 x 0.2 m, 226 tris. Lunch tin with a leather strap round it. Origin on the shelf it stands on.
  `b.at([2, 0.49, 3], () => lunchTin(b));`
- **`umbrella`** · 0.1 x 0.1 x 0.9 m, 386 tris. A furled umbrella lying along z.
  `b.at([2, 0.5, 3], () => umbrella(b));`

### Punch hall and tool crib

- **`lockerAt`**. Where locker i of n is: the middle of its door sill, in the frame of the bay.
- **`lockerDoor`** · 0.4 x 1.8 x 0.1 m, 182 tris. Both. One locker door, centred, facing +z, origin at its sill. o: tint, n (number; static only), name (static only)
  `new Hinged(L, { at, w: 0.45, h: 1.84, build: (b) => lockerDoor(b), label: 'Open your locker' });`
- **`lockerBay`** · 2.8 x 2.1 x 0.9 m, 2,008 tris (6). Lockers in a row, backs to the wall. o: at (floor at the wall), ry, n (6), first (1), tint, open: { 37: 1.2 } (angle), gap: [40] (no door: hang one with Hinged at lockerAt(i, n)), names: { 38: 'O. PELL' }, coats: { 40: 'mustard' } (seen in open ones)
  `lockerBay(b, { at: [9.6, 0, -6.98], n: 12, first: 31, gap: [40], open: { 36: 1.5 }, coats: { 40: 'mustard' }, names: { 38: 'NOT MINE' } });`
- **`hangingCoat`**. Both. Coat on a hook, its loop at the origin. o: at, ry, tint ('mustard'), long (0.95)
  `hangingCoat(b, { at: [1, 1.7, 0.15], tint: 'slate' });`
- **`coatPegs`** · 2.1 x 1.0 x 0.2 m, 1,076 tris. Row of coat pegs on a walnut board. at = middle of the board, on the wall. o: w (2), coats: [tint | null, …] one per peg
  `coatPegs(b, { at: [6.44, 1.72, 5.4], ry: Math.PI / 2, coats: ['mustard', null, 'slate'] });`
- **`punchClock`** · 1.8 x 1.5 x 0.4 m, 1,130 tris. The clock everybody works for, standing on a cast bracket against a wall. at = floor at the wall. o: racks (true: IN on the left, OUT on the right), text. new PunchClock(L, { at, ry }) gives it its lever and your card.
  `punchClock(b, { at: [6.44, 0, -1.2], ry: Math.PI / 2 });`
- **`class PunchClock`**. The clock's moving parts: Use puts your card in, the lever stamps it, and it goes to the IN rack. new PunchClock(L, { at, ry }) with the same at and ry as punchClock(b). o also: label ('Punch in'), name ('FORTY'), time ('05:51'), when, locked, onPunch(clock). done = a promise for the stamp.
  `const clock = new PunchClock(L, { at: [6.44, 0, -1.2], ry: Math.PI / 2, onPunch: () => S.set('in') });  await clock.done;`
- **`teaFlask`** · 0.2 x 0.3 x 0.1 m, 522 tris. Steel flask, with its lid beside it full of tea.
  `teaFlask(b, { at: [0, 0.98, 0] });`
- **`dunnockDesk`** · 2.1 x 1.4 x 0.9 m, 3,888 tris. Dunnock's desk: a high walnut table with a green top, nine dials (one for each string), a lamp, the tea. at = floor in the middle; he stands at -z, you at +z. o: lamp (5), dials ([9 values 0..1]), wrong (9)
  `dunnockDesk(b, { at: [12.2, 0, 3.2], ry: Math.PI });`
- **`noticeBoard`** · 1.6 x 1.1 x 0.0 m, 576 tris. Cork board of notices. at = bottom centre on the wall. o: w (1.5), h (1), notes: [texts]
  `noticeBoard(b, { at: [15.36, 1.15, 4], ry: -Math.PI / 2, notes: ['CHOIR PRACTICE\nIS OPTIONAL.'] });`
- **`toolWall`** · 2.5 x 1.6 x 0.2 m, 2,504 tris. Wall of tools, each hung in front of its own painted shadow. at = bottom centre on the wall. o: w (2.4), h (1.5), gone: [slots] (only the shadow is left; [5]), note, tools: [names]
  `toolWall(b, { at: [18.4, 0.95, 1.56], ry: Math.PI, w: 3.3 });`
- **`binShelves`** · 1.9 x 2.0 x 0.4 m, 3,070 tris. Shelves of small bins with labels nobody agrees with. at = floor at the wall. o: w (1.8), h (2), cols, rows (6), tint
  `binShelves(b, { at: [18.3, 0, -2.98], w: 3 });`
- **`gunRackSlot`**. Where gun i of n lies in a gunRack, in the rack's frame: { at: middle of the gun, on its side with the muzzle toward -x }.
- **`gunRack`** · 1.4 x 2.0 x 0.3 m, 822 tris. Walnut rack for long tools and pressure carbines, held level on leather-lined pegs. at = floor at the wall. o: w (1.3), n (4 places), text
  `gunRack(b, { at: [20.76, 0, -0.7], ry: -Math.PI / 2 });`
- **`cribCounter`** · 1.9 x 1.1 x 0.6 m, 590 tris. Counter for signing things out: walnut top, enamel front, ledger, bell. at = floor in the middle, public side +z. o: w (1.8), d (0.55), text
  `cribCounter(b, { at: [17.3, 0, 0.75], ry: -Math.PI / 2, w: 1.5 });`

### Things that open

- **`shutterLeaf`** · 2.4 x 0.9 x 0.1 m, 272 tris (crib); 364 tris (blast). One leaf of a telescoping shutter. Model. Origin bottom centre, face toward +z. o: w, h, look ('crib': bottle and brass | 'blast': steel and yellow), i (0 = the lowest)
  `new Mover(L, { at, build: (b) => shutterLeaf(b, { w: 2.4, h: 0.9, look: 'crib', i: 0 }) });   // Shutter does this for you`
- **`shutterFrame`** · 3.1 x 3.7 x 0.4 m, 1,710 tris (crib); 1,016 tris (blast). Channels, housing and sill for a Shutter; stands against a wall opening, all of it on the +z side of `at` (middle of the sill). Same at, ry, w, h, n and look as the Shutter. o also: text (sign on the housing), lamps (true for blast: two amber lamps in the alert group)
  `shutterFrame(b, { at: [15.36, 0, -1], ry: -Math.PI / 2, w: 2.2, h: 2.4, text: 'TOOL CRIB' });`
- **`class Shutter`**. A shutter that goes up into its lintel, each leaf picking up the next. new Shutter(L, { at (middle of the sill), ry, w (2.4), h (2.6), n (3 leaves), look ('crib' | 'blast'), open (0), id, onMove(v) }) to(v, seconds) returns a promise; set(v); open (0..1). Give it `id` and use the same id for the portal: what is behind it is not drawn while it is shut.
  `const crib = new Shutter(L, { at: [15.36, 0, -1], ry: -Math.PI / 2, w: 2.2, h: 2.4, id: 'crib' });  await crib.to(1, 2.6);`
- **`class Hinged`**. Anything on a hinge: cell doors, wedge doors, lockers, lids. new Hinged(L, { at (middle of the sill when shut), ry (the way it faces), w, h, t (0.05), hinge ('left' | 'right' as you face it), angle (1.9; negative = away from you), build(b) (any of the door models, centred), open (0), label (adds a Use prompt), sec (0.8), solid (true), locked, onUse(open), id }) to(v, seconds) -> promise; toggle(); open (0..1)
  `const door = new Hinged(L, { at: [4.8, 0, -17], w: 1.05, h: 2.12, t: 0.16, build: (b) => cellDoor(b, { n: 10 }), hinge: 'left' });  await door.to(1);`
- **`class TramDoors`**. The tram's two doors. new TramDoors(L, { at, ry }) with the same at and ry as tramCar. to(v, seconds), set(v), open; id as for Shutter.
  `const doors = new TramDoors(L, { at: [-3.57, 0, 1], id: 'tram' });  await doors.to(1, 1.6);`
- **`class TramStraps`**. Straps that swing with the ride. new TramStraps(L, { at, ry }) with the same at and ry as tramCar, and tramCar(b, { straps: false }). push(a): a jolt sideways, 1 is a good one; lean: steady tilt in radians (a long curve); idle: how much it trembles by itself (1).
  `const straps = new TramStraps(L, { at: [-3.57, 0, 1] });  straps.lean = 0.1;  straps.push(1);`

### Ducts and tunnel mouths

- **Room style `duct`** (`style: 'duct'`). Low riveted duct, to be crawled through. Rooms 1.3 to 1.6 m wide and 1.25 to 1.5 m high. Room options: ring (1.2 between joints), lamp (1.6; one every `lampEvery` = 4 m), tint, pipe (false: no pipe along the floor)
- **`ductHatch`** · 2.6 x 1.6 x 0.3 m, 688 tris. Frame round a duct mouth, with its grille leaning beside it. at = middle of the sill, on the wall, facing +z. o: w (1.1), h (1.3; a crouching person is 1.12 high, so never under 1.2), text, grille (1: which side it leans on; 0 none)
  `ductHatch(b, { at: [10.5, 0, 6.98], ry: Math.PI });`
- **`tunnelMouth`** · 3.9 x 6.9 x 0.5 m, 1,506 tris. Iron surround for the mouth of a tram tunnel, lamps all the way round it. at = middle of the opening at platform height, facing +z. o: w (3.6), h (4.4), below (1.5: how far it goes down past the platform), lamps (0xffb765), text
  `tunnelMouth(b, { at: [-4, 0, -12.98], text: 'OTTAVA PIER' });`

## The String Hall (Watches 1, 2, 7)

Glazed brick, oxide iron, nine strings going up into the light and down into the dark. Test level: `tools/works-strings.js` (244,000 triangles at medium, 216,000 at low, for a hall 26 by 78 by 24 m; the strings and the pits are a third of it).
Atmosphere: `ambient: [0.02, 0.019, 0.018]`, `fog: { color: [0.075, 0.052, 0.032], density: 0.009 }`. Red alert: lamps in group `'alert'` are yours to add; the hall itself only dims with `L.setPower`.

### Strings and the pit

- **Room style `strings`** (`style: 'strings'`). Room options read by this style: bay (5.8), holes [[x0,z0,x1,z1], …] cut in the floor, dado / tint (brick colours), levels [5, 10] (heights of the iron courses on tall walls), lights (false: no arched windows), glass ({ e: 0xbfd8c6 }: colour of the arched lights by side), lamp (power), lampY, girders (false), field (floor tint)
- **`archLight`** · 3.4 x 6.4 x 0.3 m, 216 tris. Tall arched light: milk glass with a lamp room behind it. In a wall frame. at = bottom centre. o: w, h, power (1 = usual), color, seed, near (bevels, for one at eye level)
  `archLight(b, { at: [2, 9, 0], w: 2.4, h: 6, near: true });   // inside a wall frame`
- **`string`** · 1.2 x 9.3 x 1.3 m, 1,390 tris (r 0.55, 9 m); 1,364 tris (r 0.30, 9 m); 938 tris (r 0.09, 9 m). A tension string: twisted cable from the pit to the roof, with its number, bands and roof collar. o: at (where it crosses the floor), r (0.075 to 0.55), up (to the ceiling), down (into the pit), n (its number), mark (tint of the painted strand), collar (true), halo (light power through the roof, 26), face (yaw the number plate looks toward), solid
  `string(b, { at: [0, 0, -12], r: 0.3, up: 24, down: 26, n: 4, mark: 'mustard', face: Math.PI / 2 });`
- **`roofCollar`** · 2.5 x 0.9 x 2.5 m, 464 tris. Cast collar where a string leaves through the roof, with light coming down round it. at = ceiling height. o: r, halo (power 26, 0 for none)
  `roofCollar(b, { at: [0, 24, -12], r: 0.3 });   // string() adds its own`
- **`stringGuide`** · 5.0 x 0.8 x 2.0 m, 700 tris. Split guide ring with four rollers that steadies a string where it passes a floor or a bridge, on a beam spanning the pit. at = centre at floor height. o: r (string), span (beam length along local x), n (number painted on the beam)
  `stringGuide(b, { at: [0, 0, -12], r: 0.3, span: 5, n: 4 });`
- **`pit`**. The pit. Rings of small lamps that crowd together as they go down, so it looks far deeper than it is. o: box [x0, z0, x1, z1], y (floor), depth (26), rail (true | list of gaps {side:'nesw', from, to}), tint, pipes, kerb, lamp (power 3.4), sign
  `pit(b, { box: [-3, -30, 3, -10], depth: 26, rail: [{ side: 'e', from: 4, to: 6.4 }] });   // the room needs holes: [[-3, -30, 3, -10]]`

### What turns them, and what stands about

- **`capstanHead`** · 3.6 x 2.0 x 4.9 m, 4,448 tris. Both. The turning part of a capstan: ratchet, drum, cable turns, head with bar sockets. Origin on its axis at floor height. o: bars (2), tint
  `new Mover(L, { at: [8, 0, 4], build: (b) => capstanHead(b) });   // turn root.rotation.y`
- **`capstan`** · 5.3 x 2.2 x 4.9 m, 7,340 tris. Capstan as big as a car: bed, ratchet, pawl, drum, brass plate. Turns one string; its line goes to a sheave at the pit edge (local +x). o: at, ry, n (string number), head (false leaves the turning part out, for a Mover built with capstanHead), line (metres to the sheave, 2.9; 0 none), tint
  `capstan(b, { at: [7.6, 0, -12], ry: Math.PI, n: 4, head: false });`
- **`sheave`** · 1.0 x 1.1 x 0.4 m, 664 tris (stand); 680 tris (hung). Grooved wheel in cheeks. at = axle centre. o: r (0.4), stand (height of a floor pedestal under it), hang (length of a strap above it), tint; axle along local z
  `sheave(b, { at: [4, 1.1, 0], stand: 1.1 });`
- **`tuningStand`** · 2.3 x 2.1 x 2.8 m, 1,954 tris. Where a string is tuned: a round iron step, a walnut lectern with a scope and two dials, a brass ear trumpet pointed at the string. Stand at local +z, face -z. The string is at local z = -reach. o: at, ry, n, reach (1.9), wheel (true: a fixed hand wheel; false leaves room for toys.js Wheel)
  `tuningStand(b, { at: [1.9, 0, -12], ry: Math.PI / 2, n: 4, wheel: false });`
- **`cableDrum`** · 1.1 x 1.9 x 1.9 m, 3,140 tris. Cable drum standing on its rims; cable still on it. Good cover. o: at, ry (axle along local x), r (0.95), w (0.9), tint, cable (r of the cable, 0.045; 0 for an empty drum), label
  `cableDrum(b, { at: [-9, 0, 6], ry: 0.4, label: 'E FLAT' });`
- **`rosinBarrel`** · 0.6 x 0.9 x 0.6 m, 1,168 tris (open). Rosin barrel. o: at, ry, open (lid off, amber lumps inside), r (0.3), h (0.86), label
  `rosinBarrel(b, { at: [-10, 0, 9], open: true });`
- **`bellDisc`** · 0.8 x 1.0 x 0.1 m, 736 tris. Both. The plate that rings: a bronze disc on two short chains. Origin = the pin it swings from; hangs down 1.05 m. o: r (0.42), text
  `new Mover(L, { at: [x, 2.24, z], build: (b) => bellDisc(b, { r: 0.42 }) });`
- **`bellPlate`** · 1.5 x 2.7 x 0.7 m, 1,316 tris; 1,010 tris (wall). Bell-plate on a stand or a wall bracket: hit it with the key and whatever it belongs to opens. Faces +z. Its centre is `at` + [0, 1.62, 0.1]. o: at, ry, wall (bracket instead of a stand), disc (false: leave the plate out and hang bellDisc on a Mover at [0, 2.24, 0.1]), text, lamp (glow colour, group), sign
  `bellPlate(b, { at: [15.36, 0, 1.3], ry: -Math.PI / 2, wall: true });`
- **`forkRack`** · 3.0 x 1.8 x 0.1 m, 3,430 tris. Rack of great tuning forks on a wall. One hook is empty; everybody knows which. at = bottom centre on the wall. o: w (3)
  `forkRack(b, { at: [-12.9, 1.1, 20], ry: Math.PI / 2 });`
- **`craneHook`** · 0.8 x 2.3 x 0.3 m, 1,312 tris. Both. Crane block and ramshorn hook hanging from `at`. o: drop (rope length above it, 3), s (scale 1), tint
  `craneHook(b, { at: [0, 9, 4], drop: 3 });`
- **`dangerZone`**. Painted working area round a pit or machine: hazard border with a cream line inside. pts: [[x, z], …] loop
  `dangerZone(b, [[-4, -31], [4, -31], [4, -9], [-4, -9]]);`
- **`floorNumber`**. Painted figure on the floor, eight feet from anything that matters.
  `floorNumber(b, 4, { at: [5, 0, -12] });`

### Ironwork: columns, galleries, stairs, rails

- **`lacedColumn`** · 0.9 x 6.0 x 0.8 m, 384 tris (6 m). Laced column: two channels tied by diagonal bars, on a cast foot. For halls; you can see through it. o: at, ry, h, w (0.56), d (0.42), tint, foot, back (true: laced on both sides), rivetTo (4: rivets below this height), pitch
  `lacedColumn(b, { at: [6, 0, 0], h: 10 });`
- **`platedColumn`** · 0.8 x 6.0 x 0.7 m, 612 tris (6 m). Plated column: wide riveted plates front and back. The one to put against a wall (back:false). o: at, ry, h, w (0.5), d (0.4), tint, foot, back, pitch (0.3 rivets), rivetTo (5)
  `platedColumn(b, { at: [12.8, 0, 0], ry: -Math.PI / 2, h: 24, back: false });`
- **`girder`** · 8.1 x 1.4 x 0.3 m, 752 tris (8 m). Lattice girder between two points on its underside. o: h (1.4), w (0.34), tint, pitch (= h), rivet (detail near the eye), seg (length of a chord piece), solid (true)
  `girder(b, [-12, 18, 0], [12, 18, 0], { h: 1.4 });`
- **`knee`**. Portal frame joint: triangular knee between a post and a beam. at = inside corner, reach along local +x and -y.
  `knee(b, { at: [-12, 18, 0], r: 1.2 });`
- **`bracket`** · 0.1 x 1.3 x 1.6 m, 168 tris. Cast bracket under a gallery. at = where its top meets the wall; reaches out along +z. o: reach (1.6), drop (1.3), tint
  `bracket(b, { at: [12.9, 5, 0], ry: -Math.PI / 2, reach: 2.2 });`
- **`guard`** · 5.1 x 1.1 x 0.2 m, 376 tris (cross 5 m); 1,324 tris (hoops 5 m); 322 tris (mesh 5 m). Guard rail through [[x, z], …] at height y. The one that looks made for the place. o: infill 'cross' | 'lines' | 'hoops' | 'mesh' | 'none', tint, top (material of the hand rail), topTint, h (1.08), pitch (1.7), balls, loop, solid
  `guard(b, [[-4, 0], [4, 0], [4, 5]], 5, { infill: 'lines' });`
- **`gallery`** · 8.1 x 2.9 x 2.2 m, 1,692 tris (8 m). Iron gallery along a wall. p to q is its wall edge; the top of the deck is at p[1]. side says where the deck lies: [x, z] = toward that point (easiest: any point in the middle of the room), 1 = on your right as you walk from p to q, -1 = on your left. o: w (2.2), side (1), gaps [[from, to], …] openings in the rail in metres from p, brackets (one every 3.4 m, 0 for none), drop (bracket depth), rail ('cross' …, false), wallRail (true, or [[from, to], …] gaps: a rail on the wall edge too), ends 'both' | 'p' | 'q' (rails across the ends), floor ('grate'), tint, guard (options)
  `gallery(b, [12.9, 5, 30], [12.9, 5, -30], { side: [0, 0], w: 2.2, gaps: [[20, 21.6]] });`
- **`bridge`** · 8.2 x 1.6 x 2.5 m, 1,588 tris (8 m). Footbridge from p to q along its centre line, hung between two shallow lattice girders that double as parapets. Let it overlap the floor by about half a metre at each end: the plated ends cover the joint. o: w (2.2), tint, h (1.12 parapet)
  `bridge(b, [-9, 5, 0], [9, 5, 0], { w: 2.2 });`
- **`platform`** · 4.1 x 3.7 x 3.1 m, 1,618 tris (4 x 3). Iron platform: grating on joists, rails where you ask for them. at = centre of the deck, top surface at its y. Local n is -z, e is +x. o: size [w, d], rails ('nesw'), gaps {n: [[from, to], …]} in metres from the west or north end, legs (their height, 0 for none), tint, floor, rail (infill), cross (braces between the legs)
  `platform(b, { at: [0, 3, 0], size: [4, 3], legs: 3, rails: 'nes' });`
- **`ironStairs`** · 1.6 x 4.1 x 5.5 m, 1,796 tris (3 m). Open iron stair climbing toward local -z from `at` (centre of its foot). Walks as a ramp. o: rise, run (rise × 1.35), w (1.4), tint, tread (tint of the treads), nose ('brass' | 'steel'), rail ('cross' | 'lines' | false), rails 'both' | 'left' | 'right', landing (metres of level deck at the top), closed (solid risers)
  `ironStairs(b, { at: [10, 0, 12], rise: 5, w: 1.4, landing: 1.2 });`
- **`ladder`** · 0.8 x 5.0 x 0.7 m, 448 tris (5 m). Wall ladder, for the look of it (nobody can climb it). at = foot, against a wall at local z = 0. o: h, w (0.42), cage (true above 3 m), tint
  `ladder(b, { at: [12.9, 0, 4], ry: -Math.PI / 2, h: 5 });`
- **`flywheel`** · 1.6 x 1.6 x 0.2 m, 328 tris. Big spoked hand wheel or flywheel standing upright, axis along local z. at = hub centre. o: r, spokes, tint, rim
  `flywheel(b, { at: [0, 1.4, 0], r: 1.2 });`

### Lamps and visible light

- **`highbay`** · 0.9 x 1.4 x 0.9 m, 606 tris. High-bay lamp: enamelled steel shade, white inside, on a long rod. at = mouth of the shade. o: drop (rod length), r (0.42), tint ('bottle'), color, power (16), range (15), spill (0.25: how much goes up and sideways), angle (1.35: half the cone, radians), soft (0.45), seg (sides of the shade), group, flicker, light
  `highbay(b, { at: [0, 9, 0], drop: 6, power: 16 });`
- **`swanLamp`** · 0.4 x 0.5 x 0.8 m, 696 tris. Swan-neck lamp on a wall. at = plate on the wall; reaches out along +z. o: reach (0.55), r (0.2), shade 'cone' | 'globe', tint, power (6), range (8)
  `swanLamp(b, { at: [12.9, 2.4, 0], ry: -Math.PI / 2 });`
- **`uplight`** · 0.4 x 0.2 x 0.4 m, 196 tris. Floor uplight that washes a wall or a rib. at = on the floor, throws along +y leaning toward local +z by `lean`. o: power (14), range (12), r (0.16), color
  `uplight(b, { at: [12.4, 0, 0], ry: -Math.PI / 2, power: 14 });`
- **`floodlight`**. Theatre flood on a yoke. at = what it stands on; throws along local +z, tipped up by `tilt` (0.7 rad). o: power (60), range (26), angle (0.5), color, r (0.2), tint, light
  `floodlight(b, { at: [0, 0, 6], ry: Math.PI, tilt: 0.7, power: 60 });`
- **`haloRing`**. Ring of light round something that passes through a roof or floor. at = centre; faces down. o: r (inner), w (0.12), color, power, range
  `haloRing(b, { at: [0, 23.9, 0], r: 0.6 });`
- **`haze`**. Visible light: soft cones or curtains hanging in the air, one draw call for the whole list. Call it from build(), inside the cell it belongs to. list: [{ at:[x,y,z] (mouth), r (0.4), r2 (2), h (6), k (0.1 strength), color, dir:[0,-1,0] }] or { quad:[A,B,C,D] fades from AB to CD }
  `haze(b, L, [{ at: [0, 23.5, -12], r: 0.5, r2: 2.4, h: 16, k: 0.08 }]);`

## The Swell Deck: hangar (Watch 2)

I-beam ribs with great shoulders, bays with painted numbers, a wall of louvres. Test level: `tools/works-hangar.js` (203,000 triangles at medium).
Atmosphere: `ambient: [0.022, 0.021, 0.022]`, `fog: { color: [0.13, 0.085, 0.062], density: 0.006 }`. When shutters close, dim the deck a little so that it is felt: `L.setPower('deck', 0.6)`.

Louvres: cut the wall with `p.cut(room, side, { at, w: 16, h: 20, y0: 0, kind: 'louvre' })`, put a `louvreFrame` in the hole, a `PressureCurtain` just outside it, and in `setup` a `LouvreBay` with the same numbers.

### Structure and overhead

- **Room style `hangar`** (`style: 'hangar'`). Room options read by this style: bay (10 between ribs), haunch (radius of the rib's shoulder), number (true: bay numbers), lamp (power), lampY, lampRows (3), uplights (true), field / dado / tint (paint), ribs (false for none)
- **`rib`** · 0.4 x 11.7 x 24.1 m, 1,472 tris (24 x 12). One great rib: foot, post, shoulder, roof beam, all from one bent I-section. In a frame with x along the room, z across it, y up from the floor. o: x, w (span), h, haunch, d (depth 0.9), tint, cuts [[side ±1, y], …] start that leg higher, plain
  `b.at({ x: 0, z: 0, ry: Math.PI / 2 }, () => rib(b, { x: 0, w: 48, h: 24, haunch: 7 }));   // the style already builds one per bay`
- **`fireHose`** · 0.8 x 1.6 x 0.3 m, 1,166 tris. Hose on a drum in a red ring. at = bottom of the drum on a wall.
  `fireHose(b, { at: [23.9, 0.7, 4], ry: -Math.PI / 2 });`
- **`overheadRail`** · 10.3 x 1.8 x 0.3 m, 320 tris (10 m). Overhead rail (monorail I-beam) along [[x, y, z], …] with hangers up to the roof. o: hang (metres up to the roof; 0 none), step (5), tint, stops
  `overheadRail(b, [[-20, 12, 0], [20, 12, 0]], { hang: 6 });`
- **`cutterHanger`** · 2.8 x 3.1 x 5.2 m, 1,276 tris. Hanger for a cutter: two padded arms on a yoke, hanging from an overhead rail. at = underside of the rail; the cutter's spine goes `drop` below. o: drop (2.4), len (5 between arms), span (2.6 between pads), tint
  `cutterHanger(b, { at: [0, 12, 0], drop: 2.4 });`
- **`gantryCrane`** · 13.6 x 7.6 x 8.0 m, 2,028 tris (12 x 7). Gantry crane, everything but the trolley: two A-legs on floor rails and a pair of girders between them. Spans local x. at = floor, centre. o: span (16), h (9), rails (length of floor rail along z, 0 none), n, tint. The trolley runs along x at y = h with its wheels 1.5 m apart (craneTrolley).
  `gantryCrane(b, { at: [0, 0, -8], span: 16, h: 9, rails: 30 });`
- **`craneTrolley`** · 1.7 x 1.1 x 1.6 m, 2,424 tris. Model. Crane trolley: rides two rails 1.5 m apart (z = ±0.75) along x. Origin = top of the rails; the rope drum hangs between them. Add craneHook(b, { at: [0, -0.4, 0], drop }).
  `const t = new Mover(L, { at: [0, 9, -8], build: (b) => { craneTrolley(b); craneHook(b, { at: [0, -0.4, 0], drop: 4 }); } });  await t.moveTo([5, 9, -8], 3);`

### Louvres and the pressure curtain

- **`louvreBlade`** · 8.1 x 1.8 x 0.4 m, 988 tris. Model. One louvre: a shallow riveted aerofoil on a steel shaft, pivot at the origin, long axis x, standing upright (chord along y). The +z face is the inside. o: w (16), chord (1.8), t (0.34), tint ('cream'), back ('oxide')
  `new Mover(L, { at, build: (b) => louvreBlade(b, { w: 16, chord: 1.8 }) });   // LouvreBay does this for you`
- **`louvreFrame`** · 9.2 x 9.2 x 2.2 m, 2,904 tris (6 x 8). Static frame for one bay of louvres, set into a wall opening. at = bottom centre of the opening, +z into the room. o: w (16), h (20), blades (12), pier (1.5: width of the piers either side), n (painted number), tint, dial (true)
  `louvreFrame(b, { at: [0, 0, -34], w: 16, h: 20, blades: 12, n: 3 });`
- **`swellDial`** · 1.0 x 1.0 x 0.1 m, 294 tris. The openness of a shutter, in the only units Ambry accepts. Static face; the pointer is swellPointer(). at = bottom centre on a wall.
  `swellDial(b, { at: [9.4, 1.2, -33.9] });`
- **`swellPointer`** · 0.4 x 0.1 x 0.0 m, 116 tris. Model. Pointer for swellDial: origin at its hub (dial at + [0, 0.45, 0.07]), points along +x at 0. Turn it with rotation.z = 3.52 - 3.9 * open.
  `new Mover(L, { at, build: swellPointer });   // or give the dial's place to LouvreBay as o.dial`
- **`class LouvreBay`**. One moving bay of louvres. Build it after the level has loaded: new LouvreBay(L, { at, ry, w, h, blades, open }) in the same place as its louvreFrame. set(0..1) at once · to(0..1, seconds) glides and resolves · open (current) · onMove(open) · passes shots and sight when more than a third open. o.rays: { color, k, el (height of the light, radians), reach, floor, air, sheets } stripes of light on the floor and in the air, or false. o.dial: [x, y, z] of a swellDial to hang a pointer on (in the bay's frame).
  `const bay = new LouvreBay(L, { at: [0, 0, -34], w: 16, h: 20, blades: 12, open: 0.8 });  await bay.to(0, 4);`
- **`class PressureCurtain`**. The shimmer that keeps the air in. Additive, one quad, no collider. new PressureCurtain(L, { at (bottom centre), ry, w, h, color, k }). touch(x, y) sends a ring out from a point in its own plane; k fades it (0 = off).
  `const film = new PressureCurtain(L, { at: [0, 0, -34.6], w: 16, h: 20 });  film.touch(2, 5);`

### On the deck

- **`floorDrain`** · 2.0 x 0.0 x 0.4 m, 64 tris. Grating over a dark channel in the floor. o: size [w, d], frame ('steel')
  `floorDrain(b, { at: [0, 0, 4], size: [6, 0.4] });`
- **`controlBooth`** · 6.3 x 3.5 x 4.2 m, 5,760 tris (6 m). Glazed control booth. The glass leans out over the deck on its +z side; the way in is at the back (-z), 1.1 m wide, on the left as you face the glass. at = centre of its floor. o: w (6), d (3.2), h (2.7), tint, under (length of the brackets below, 0 on the ground), name, desk (true), light (power)
  `controlBooth(b, { at: [21, 7, 0], ry: -Math.PI / 2, name: 'SWELL CONTROL' });`
- **`boothDesk`**. Sloping desk with three screens, a row of dials and three big levers. Stand on its -z side. o: w (4)
  `boothDesk(b, { at: [0, 0, 0], w: 4 });`
- **`toolChest`** · 1.1 x 1.2 x 0.9 m, 1,542 tris. Steel tool chest on castors, one drawer left open. o: w (1.1), tint, open (drawer 0 to 5, or false), clutter (true)
  `toolChest(b, { at: [6, 0, 3], ry: 0.3, open: 2 });`
- **`fuelCart`** · 2.9 x 1.5 x 1.3 m, 2,916 tris. Fuel cart: a tank on four wheels with a pump, a dial and a hose that has been put back badly. 2.6 long (local x). o: tint, label
  `fuelCart(b, { at: [-8, 0, 6], ry: 0.6 });`
- **`cableReel`** · 1.2 x 1.2 x 1.5 m, 1,898 tris. Cable or hose reel in a stand. o: r (0.55), w (0.6), tint, hose ('rubber' | 'strand' | 'cloth'), wall (hung on a wall instead of standing)
  `cableReel(b, { at: [10, 0, 2], hose: 'rubber' });`
- **`chocks`** · 1.0 x 0.2 x 0.4 m, 238 tris. Pair of wheel chocks on a cord.
  `chocks(b, { at: [2, 0, 2] });`
- **`boardingSteps`** · 1.0 x 2.8 x 3.2 m, 1,584 tris. Steps on wheels for climbing into a cutter. Climb toward local -z. o: h (1.9), w (0.9), tint. Walks as a ramp; platform on top.
  `boardingSteps(b, { at: [3, 0, 5], h: 1.9 });`
- **`crankStand`** · 0.9 x 1.8 x 0.8 m, 910 tris. Hand crank for a shutter: a big wheel on a cast column with a pointer rail. Stand at +z. The wheel's hub is at [0, 1.12, 0.3] in its frame. o: n (shutter number), wheel (true: fixed wheel; false leaves the shaft bare for toys.js Wheel), tint
  `crankStand(b, { at: [10.5, 0, -32], n: 3, wheel: false });`
- **`windChest`** · 2.3 x 3.1 x 1.0 m, 3,198 tris. Wind-chest: walnut cabinet with a glazed front full of brass valves, fed by trunks. The valves puzzle opens on it. o: w (2.2), h (2.1), glass (true), label
  `windChest(b, { at: [-23.8, 0, 10], ry: Math.PI / 2 });`
- **`deckLamps`** · 7.2 x 0.0 x 0.3 m, 240 tris (7 m). Row of flush deck lamps through [[x, z], …], every `pitch` metres. They throw no baked light; they point the way. o: pitch (2.4), color, group, y
  `deckLamps(b, [[0, 30], [0, -30]]);`

## The Bellows: pedal (Watch 5)

White tile and black iron, lungs of oxblood leather that breathe, trunks to walk through. Test level: `tools/works-pedal.js` (172,000 triangles at medium).
Atmosphere: `ambient: [0.02, 0.022, 0.023]`, `fog: { color: [0.075, 0.085, 0.083], density: 0.008 }`.

```js
buildLung(b, L, 'lungA', { cell: 'gallery', at: [0, 0, -12], w: 9, d: 13, h: 24 });            // in build()
const lung = new Lung(L, 'lungA');  lung.breathe({ in: 4, out: 5, onTurn: (dir) => {} });      // in setup()
player.wind.set(0, 0, 6 * lung.flow);                                                          // every frame, in a trunk
```

### Room, trunks, valves, dials

- **Room style `pedal`** (`style: 'pedal'`). Room options read by this style: bay (7 between ribs, 3.4 in low rooms), spring (height where the ribs leave the wall, 0.34 h), check (side of the border squares), dado and field (tints), wet (0..1: how much of the floor is wet, 0.45), lamp (power of the bracket globes, 7), uplights (power, 30; 0 none), laylight (power, 150; 0 none), ribs (false for none), dials (true), rose (a dial as big as a rose window high on the walls listed, 'ns' or 'ew'; false for none), tubes (how many ranks of speaking tubes at most)
- **`pressureDial`** · 3.3 x 3.7 x 0.2 m, 1,186 tris; 1,356 tris (no hand). Pressure dial like a church clock: lit opal face, iron tracery, brass bezel, a hand that wanders. at = centre, on a wall. o: r (1.2), name, value (0..1 fixes the hand), hand (false: leave it off and hang dialHand), light (power 4, 0 none)
  `pressureDial(b, { at: [0, 9, -21.9], r: 1.2, name: 'PEDAL C', hand: false });`
- **`dialHand`** · 0.2 x 1.4 x 0.1 m, 152 tris. Both. Hand for a pressureDial with hand:false. Origin at the hub, points up at 0; rotation.z = 2.2 - 4.4 * value. o: r
  `const hand = new Mover(L, { at: [0, 9, -21.8], build: (b) => dialHand(b, { r: 1.2 }) });  hand.root.rotation.z = 2.2 - 4.4 * value;`
- **`speakingTubes`** · 1.3 x 1.9 x 0.3 m, 2,572 tris. Rank of brass speaking tubes with whistles in their mouths. at = floor, against a wall. o: n (5), top (height they run up to), labels
  `speakingTubes(b, { at: [8.9, 0, 4], ry: -Math.PI / 2, n: 5, top: 6 });`
- **`windTrunk`** · 3.9 x 3.9 x 8.2 m, 3,052 tris (8 m); 2,134 tris (lifted 1 m). Wind trunk: a pipe big enough to walk through, laid along local -z from `at` (middle of its walking surface at the near end). White tile and lamps inside. o: len (12), r (1.7 inside; headroom is 1.58 r), tint, lift (0: sunk into the floor with a plate to walk on; more: that many metres in the air on saddles, with a grating), lamps (true), open (true: walkable; false: a solid pipe to look at)
  `windTrunk(b, { at: [0, 0, -10], len: 12, r: 1.7 });`
- **`palletDisc`** · 2.1 x 2.1 x 1.1 m, 924 tris. Both. The moving part of a pallet valve: a leathered iron disc two metres across on a spindle. Origin at the seat centre, opens along +z. o: r (1), tint
  `new Mover(L, { at: [0, 1.6, -9.9], build: (b) => palletDisc(b, { r: 1 }) });   // slide it along +z to open`
- **`palletValve`** · 2.8 x 3.6 x 1.8 m, 2,898 tris. Seat, bridge and lever of a pallet valve in a wall. at = centre of the opening on the wall. o: r (1), disc (true: fixed; false leaves it out for a Mover with palletDisc), lift (0 shut … 0.6), n, tint
  `palletValve(b, { at: [0, 1.6, -9.9], r: 1, disc: false, n: 2 });`
- **`puddle`** · 2.0 x 0.0 x 1.4 m, 4 tris. Standing water. o: at, ry, w, h, v (0..: another shape)
  `puddle(b, { at: [2, 0, 3], w: 1.6, h: 1, v: 1 });`

### Bellows

- **`bellows`** · 1.6 x 1.7 x 1.2 m, 792 tris (open); 792 tris (shut). Both. A whole small bellows: base board, pleats, top board, weights. Origin at the floor in the middle. o: w (1.4), d (1), h (1.4), n (5), open, low, tint, weights (3)
  `bellows(b, { at: [0, 0, 0], w: 1.4, d: 1, h: 1.4, open: 0.6 });`
- **`buildLung`**. Build a breathing bellows of any size. Call from build(), then drive it with new Lung(L, name) once the level has loaded. It lives in a cell of its own so that its leather keeps the light baked onto it while it moves. o: at (floor, centre), ry, cell (the room it stands in), w (9), d (13), h (24 when full), pleats (14), low (0.55: share of h when empty), rest (0.6: the pose the light is baked in), base (1.5: height of the plinth), tint, frames (an iron hoop every n pleats, 3), posts (true: guide posts at the corners up to `postTop`), weights (true), floods (big ones only; 48: power of the floodlights round the foot, 0 none), floodColor
  `buildLung(b, L, 'lungA', { cell: 'gallery', at: [0, 0, -12], w: 9, d: 13, h: 24 });`
- **`class Lung`**. The breathing itself. new Lung(L, name) after load, for a name given to buildLung. setOpen(0..1) · breathe({ in: 4, out: 5, low: 0.1, high: 1, hold: 0.25, phase, onTurn(dir) }) · stop() · open · flow (-1..1: air moving in is positive) · top (height of its lid)
  `const lung = new Lung(L, 'lungA');  lung.breathe({ in: 4, out: 5 });`

## The Echo: brig (Watch 6)

Foam wedges on every side, wire to walk on, small lamps. Test level: `tools/works-echo.js` (90,000 triangles at medium).
Atmosphere: `ambient: [0.01, 0.01, 0.0115]`, `fog: { color: [0.012, 0.011, 0.012], density: 0.02 }`, `reverb: 'dead'`. Cells go in as a room option: `cells: [{ side: 'n', at: -12.4, n: 7, name: 'HUMMED' }, …]`; the foam is cut to fit. The deep cell is the same style with pale foam: `tint: 0xe2d9c6, tile: 0.9, depth: 0.6, plain: 'e'`.

### Foam, wire, cells

- **Room style `echo`** (`style: 'echo'`). Room options read by this style: tile (0.75), depth (0.45 of foam in front of the wall), tint, plain ('nesw': sides with flat felt instead of wedges), dado (0; 1.25 gives a bone enamel dado with a walnut rail for rooms where people work), deck ('wire' | 'lino'), deep (0.95 below the wire), glow (light below, 5), lamps ([[x, z], …] or how far apart, 3.6), lampY (tips of the ceiling wedges), lamp (power, 20), spill (0.5), lampColor, cells ([{ side, at, …options of cellFront }]: cell fronts along the walls, with the foam cut to fit; `at` counts like Plan.cut), clear ([{ side, at, w, h, y0 }]: bare board to put something on)
- **`wedges`** · 3.0 x 3.0 x 0.5 m, 296 tris (3 x 3); 116 tris (3 x 3, no caps). Both. A field of foam wedges on a plane: local x along it, y up it, tips toward +z. Tiles of `n` wedges lie crosswise to their neighbours. o: tile (0.75), n (3 per tile), depth (0.45), tint, holes [{ x0, x1, y0, y1 }] kept clear, caps (true: close the ends of each wedge; leave off overhead), lost (0.006: chance that a tile has come off), back (true: dark board behind), seed. About 32 triangles a square metre with caps, 21 without.
  `b.at({ x: 0, y: 0, z: -5 }, () => wedges(b, -3, 3, 0, 3));`
- **`wireFloor`** · 3.0 x 1.0 x 3.0 m, 250 tris (3 x 3). Wire mesh to walk on, stretched in flat bars, over wedges with a little light among them. o: deep (0.95: how far down the pit goes), pitch (1.5 between bars), glow (power of the light below, 5; 0 none), tint, wedges (true)
  `wireFloor(b, -3, 3, -5, 5, 0);   // the style lays one in every room with deck: 'wire'`
- **`hoodedLamp`** · 0.2 x 0.7 x 0.2 m, 274 tris. Small hooded lamp on a stem from above. at = mouth of the hood. o: stem (0.5), r (0.1), color, power (5), range (7), spill (0.2: share that goes everywhere, not only down), light
  `hoodedLamp(b, { at: [0, 2.3, 0], stem: 0.6, power: 5 });`
- **`cellDoor`** · 1.1 x 2.1 x 0.5 m, 1,186 tris. Both. Leaf of a cell door: bone enamel outside with a round window, a food hatch and a big brass handle; foam wedges inside. Origin at the bottom centre, outside faces +z. o: w (1.05), h (2.12), t (0.16), n (number), window (true), inside (true: wedges on the back), tint
  `new Hinged(L, { at: [4.8, 0.035, -16.97], w: 1.05, h: 2.12, t: 0.16, build: (b) => cellDoor(b, { n: 10 }) });`
- **`cellFront`** · 2.6 x 2.8 x 0.8 m, 2,082 tris. Front of a cell, standing 0.55 m proud of the foam: rounded bone enamel, door with a round window, number, name card, a lamp over it. at = on the wall, floor level; faces +z. o: w (2.6), h (2.75), d (0.55), n, name (card), door (true: shut; false: leave a hole for a Mover with cellDoor), lit (lamp power, 3), look (dim light behind the window), tint
  `cellFront(b, { at: [-12.4, 0, -17.4], n: 7, name: 'HUMMED', door: false });   // or the room option `cells``
- **`wedgeDoor`** · 1.3 x 2.3 x 0.7 m, 364 tris. Both. Door made of foam: the leaf that closes a wedge corridor. Wedges on both sides, bone frame, brass push plate. Origin at the bottom centre. o: w (1.3), h (2.3), depth (0.3)
  `new Hinged(L, { at: [0, 0, 9.6], w: 1.3, h: 2.3, t: 0.3, build: (b) => wedgeDoor(b) });`

### In the rooms

- **`brigDesk`** · 3.2 x 1.5 x 1.9 m, 1,744 tris. Reception desk: a half round of bone enamel with a walnut top, a green shade, a ledger and a bell nobody rings. Stand at local +z to be received. o: r (1.5), h (1.08), sign, lamp (power, 5)
  `brigDesk(b, { at: [0, 0, 13.4] });`
- **`deskLamp`** · 0.3 x 0.4 x 0.2 m, 240 tris. Banker's lamp with a green glass shade. at = desk top.
  `deskLamp(b, 5, { at: [0.5, 0.77, 0], ry: 0.3 });`
- **`recordShelves`** · 2.5 x 2.5 x 1.1 m, 4,514 tris. Records: card drawers below, box files above, letters on brass. Backs onto a wall at local z = 0. o: w (2.4), h (2.5), d (0.46), letters ('A' … on the drawers), ladder (false), seed
  `recordShelves(b, { at: [10.46, 0, -0.5], ry: -Math.PI / 2, w: 6, ladder: true, letters: 'CCDEFGHABB' });`
- **`cot`** · 0.8 x 0.9 x 2.0 m, 768 tris. Iron cot with a thin mattress, a pillow and a folded blanket. Head at local -z. o: made (true), tint (blanket)
  `cot(b, { at: [-2.9, 0, -25.8], tint: 'oxblood' });`
- **`notationWall`** · 4.0 x 2.2 x 0.0 m, 12 tris. The wall she has been writing on for six years. at = bottom centre, on a wall (faces +z). o: w (4), h (2.4), rows, text (a remark in the corner), fg, px (90)
  `notationWall(b, { at: [4.485, 0.55, -23], ry: -Math.PI / 2, w: 7.4, h: 2.7 });`
- **`silentEar`** · 0.6 x 1.7 x 0.7 m, 650 tris. Ear on a stand: a measuring microphone that has heard nothing since it was installed. o: h (1.6), lamp (true: a small red eye)
  `silentEar(b, { at: [0.9, 0, -15.2] });`
- **`slipperRack`** · 1.4 x 0.9 x 0.3 m, 4,112 tris. Felt slippers for visitors, in pigeonholes. Hangs on a wall. at = bottom centre. o: cols (5), rows (3), sign (true)
  `slipperRack(b, { at: [-4.93, 1.36, 14.4], ry: Math.PI / 2, cols: 6 });`
- **`keyBoard`** · 0.9 x 1.1 x 0.1 m, 1,100 tris. Board of cell keys, each a small tuning fork on a hook with a brass tag. at = bottom centre, on a wall. o: cols (6), rows (3), missing (index left empty)
  `keyBoard(b, { at: [-5.4, 1.4, -3.97] });`
- **`guardDesk`** · 2.0 x 1.3 x 0.8 m, 2,780 tris. Guard's listening desk: six round scopes with nothing on them, a gooseneck microphone, tea. Sit at local +z. o: lines (0: how alive the scopes are)
  `guardDesk(b, { at: [-7.7, 0, -0.4], ry: Math.PI / 2 });`
- **`pathLamp`** · 0.1 x 0.6 x 0.1 m, 168 tris. Bollard with a hooded slot, for the edge of a wire floor. o: h (0.62), power (1.6)
  `pathLamp(b, { at: [1.4, 0, 2] });`

## Outside: the hull (Watch 4)

Steel slates, trenches, lees like bus stops, a mast you can climb. Test level: `tools/works-hull.js` (134,000 triangles at medium for 170 by 170 m).

```js
ambient: [0.004, 0.004, 0.005], sky: [[0.05, 0.03, 0.018], [0.004, 0.004, 0.005]], bake: { cell: 0.5, probe: 4 },      // the usual 0.25 m bake grid is far too fine for a place this size
sunShadow: { dir: [-0.86, 0.3, 0.42], color: [1, 0.86, 0.66], power: 9, radius: 34, far: 160 },
p.room('hull', { x: [-85, 85], z: [-85, 85], h: 42, style: 'hull', ceil: 'none', sky: true, reverb: 'hull', holes: [TRENCH, …], numbers: [{ text: '4', at: [-8, 30], h: 16 }], near: [[0, 66, 12]] });
```

Give every trench to the room as a hole and then to `trench()` as the same rectangle. The wave travels along +z in the test level, so every lee opens toward +z.

### Slates, trenches, ridges, fins

- **Room style `hull`** (`style: 'hull'`). Room options read by this style (use ceil: 'none', sky: true): everything hullField takes, and parapet (a turned-up edge 1.1 m high on walls that are not bare). It has no lamps: use sunShadow and lampPost.
- **`hullField`** · 12.0 x 0.3 x 12.0 m, 5,481 tris (12 x 12). Overlapping plates, each row lapped over the next like a slate roof. r = [x0, z0, x1, z1]; they fall toward +z, the lip facing that way. You walk at height y. o: plate ([4, 3.2]: across, down), holes ([[x0, z0, x1, z1], …]: trenches, ridges, houses), numbers ([{ text, at: [x, z], h (10), ry, tint ('cream') }]), seed, tints, loose (0.03: share of plates that have lifted), gone (0.012: share that are missing), seg (2.2: split the plates this finely where lamps shine on them), near ([[x, z, r], …]: places that get rivets), solid (true)
  `hullField(b, [-40, -40, 40, 40], 0, { holes: [[-3, -10, 3, 10]], numbers: [{ text: '7', at: [12, 0], h: 10 }] });   // the style does this from the room's options`
- **`trench`** · 16.0 x 2.8 x 3.9 m, 3,258 tris (16 m). A trench: walls, grating, pipes, small lamps, steps up at both ends. Fills [x0, z0, x1, z1]; give hullField the same rectangle as a hole. Runs along its longer side. 2 to 4 m wide is right. o: y (0), depth (2.2), steps ('both' | 'lo' | 'hi' | false), planks ([distance along it, …]: footbridges 1.4 m wide), lamps (every 8 m), power (3), pipes (true), gaps ([{ side: 'nesw', at, w }, …]: where another trench of the same depth joins; at is the coordinate of its middle. For one of the two ends only the side matters: that end is left open) 'lo' is the end with the smaller coordinate, and planks are measured from it.
  `trench(b, [-60, -20, 40, -16.6], { planks: [30, 60], steps: 'lo' });`
- **`ventRidge`** · 12.1 x 1.6 x 2.2 m, 560 tris (12 m). Long vent with sloping louvres and warm breath inside: cover to the chest or over your head. at = floor in the middle, runs along local x. o: len (12), h (1.45), w (2.2), glow (0.8), tint
  `ventRidge(b, { at: [-22, 0, 44], len: 12 });`
- **`radiatorFins`** · 12.6 x 7.1 x 3.5 m, 1,168 tris. Radiator: tall fins standing on edge, too close together to walk between. at = floor in the middle, fins stand across local x. o: w (12), h (7), d (3), pitch (0.75), tint, hot (true: their feet glow)
  `radiatorFins(b, { at: [44, 0, 30], ry: 0.5, w: 14, h: 9 });`

### Shelters, lamps, hut, mast, mines

- **`LEE`**. Sizes of a lee: stand within x ±1.4 and z -0.75 to 0.5 of its frame and the wave goes over you.
- **`lee`** · 3.4 x 3.1 x 2.0 m, 1,082 tris. Bent-plate shelter from the proving pulse, open toward +z (away from where the wave comes from). at = floor in the middle. o: n (its number), w (3.4), lamp (3), text (small notice), tint
  `lee(b, { at: [-9, 0, 56], n: 1 });`
- **`lampLens`**. Where the lens of a lampPost is, in the world: feed these to LampRun.
  `LAMPS.map(lampLens)`
- **`lampPost`** · 0.5 x 2.6 x 0.5 m, 576 tris. Short post with a glass drum on top, lit faintly by itself; LampRun makes it flash. at = foot. o: h (2.4), idle (0.5: glow at rest), color
  `for (const l of LAMPS) lampPost(b, l);   // LAMPS = [{ at: [-26, 0, 70] }, …]`
- **`class LampRun`**. Lamps that flash one after another, along the hull and toward you. new LampRun(L, { at: [lampLens(…), …], dir ([0, 0, 1]: the way the flash travels), width (9 m of lamps lit at once), color, power (26) }) run(k): k = how far along the line of lamps the flash is, 0 before the first, 1 past the last; anything outside is dark. Drive it with the same number as the backdrop's pulse(k).
  `const run = new LampRun(L, { at: LAMPS.map(lampLens), dir: [0, 0, 1] });  run.run(k); L.backdrop.pulse(k);`
- **`airPost`** · 1.7 x 2.1 x 1.3 m, 1,292 tris. Post that refills your suit: gauge, coil of hose, brass mouthpiece. at = foot, faces +z. o: power (2)
  `airPost(b, { at: [4.6, 0, 70], ry: Math.PI });`
- **`lifeline`** · 10.2 x 1.0 x 0.2 m, 392 tris (10 m). Line of brass stanchions with a wire between them. pts [[x, z], …] at height y. o: h (0.95), step (3.2), sag (0.07), solid (false)
  `lifeline(b, [[-2, 70], [-2, 40], [-11, 20]], 0);`
- **`limpetMine`** · 1.5 x 0.5 x 1.3 m, 1,228 tris. Model. The Quiet's limpet mine: a felt cushion on three claws with a tuning fork in its middle, humming the wrong note. Origin on the plate it sits on. o: wheel (true: include the screw that you turn; false to hang limpetWheel on a part of its own at [0, 0.37, 0]), lit (3)
  `new Mover(L, { at: [7, 0, 40], build: (b) => limpetMine(b, { wheel: false }) });`
- **`limpetWheel`** · 0.3 x 0.1 x 0.3 m, 348 tris. Model. The screw on top of a limpet mine: turn it about y (three turns and it lets go).
  `new Mover(L, { at: [7, 0.37, 40], build: limpetWheel });   // spin root.rotation.y while Use is held`
- **`HUT_MUG`**. Where the mug stands in a hullHut, in the hut's own frame.
- **`hullHut`** · 4.5 x 3.9 x 4.0 m, 2,884 tris. Riveted hut for whoever drew the short straw: curved roof, porthole, stove, shelf with a mug on it, bunk. Walk in at +z. at = floor in the middle. o: w (4), d (3.2), text
  `hullHut(b, { at: [-38, 0, 58], ry: 0.5 });`
- **`MAST`**. Where things are on a signalMast, in its own frame: middle of the platform, the rack for the long reed, where you stand to look out.
- **`signalMast`** · 6.6 x 31.1 x 6.6 m, 17,288 tris. Signal mast: lattice tower with stairs winding up inside it to a platform, a pole with arms above that. 5.4 m square at the foot; the first stair starts at +z on the left (x = -1.9). at = foot in the middle. o: h (22), tint, lamps (true), arms ([0.5, -0.4, 0.9]: angles of the semaphore arms)
  `signalMast(b, { at: [4, 0, -58] });`
- **`lockHouse`** · 7.1 x 4.5 x 6.2 m, 818 tris. The block the airlock comes out of: rounded plate house with a doorway in its +z face for a Shutter({ look: 'blast' }) or a level's own passage. Hollow: put a room inside it. at = sill in the middle of the front. o: w (7), h (4.4), d (6), door ([2.4, 2.5]), n ('4')
  `lockHouse(b, { at: [0, 0, 82], ry: Math.PI });`

## Battery Six: funicular, mess, hoist shaft (Watch 3)

Cream rooms with rounded shoulders and oxide ribs, a chequered floor, bottle-green tile: the same tile as the gun-house. Test level: `tools/works-battery.js` (37,000 triangles at medium).
Atmosphere: `ambient: [0.018, 0.017, 0.016]`, `fog: { color: [0.05, 0.04, 0.03], density: 0.006 }`.

The **gun-house** itself is not in this kit. It is `gunHouse(b, L, { at, yaw, name, door })` in `src/modes/turret/house.js`, and it keeps the same shells as `roundRack` and `Hoist`.

**The ride.** The bottom platform's edge is 2.4 m in front of the car's origin, the top platform's edge is at `[0, len / 2 + 1.6, -len - 2.4]` from it (for `ry: 0`). Cut both station walls with `p.cut(room, side, { at, w: 2.8, h: 3, y0: 0, kind: 'louvre' })` and put the way between them in a cell of its own with `sky: true`:

```js
L.cell('tine', { box: [-3, -4, -2.4, 4, 18.6, 26.4], sky: true });
L.portal('low', 'tine', [-1.4, 0, 26, 1.4, 3, 26.8]);
b.inCell('tine', () => funicularWay(b, { at: [0, 0, 24], len: 24 }));            // open: 1 leaves the right-hand side open to the sky, going up
// setup
const car = new Funicular(L, { at: [0, 0, 24], len: 24, open: 'bottom' });
await car.gate('bottom', 0);  await car.ride(1, 14);  await car.gate('top', 1);  // whoever is inside is carried along
```

**The shaft.** `style: 'battery', shaft: true` with `holes: [[-0.8, -22, 0.8, -21.35]]` where the chains go through the floor; `hoistFrame` and `Hoist` with the same `at, ry, down, up`; `feedStand` with a `Lever` from `world/toys.js` at `[0, 1.05, 0.16]` in its frame. The tone card's ledge: a `platform` with `legs: 0` part of the way up `ironStairs`.

### Mess and hoist

- **Room style `battery`** (`style: 'battery'`). Low rooms with cream shoulders and oxide ribs. Room options read by this style: rib (2.4 between ribs), cove (0.9: radius of the shoulders; 0 square), dado (tint of the tile), tint (paint above), floor ('lino' | 'tread'), holes ([[x0, z0, x1, z1], …] in the floor), lamp (power of the caged lamps, 4; 2.2 on the walls of a shaft), lampEvery (4.8), shaft (true: a tall room; tile all the way up, no shoulders, oxide girts, lamps on the long walls every 4 m)
- **`round`** · 0.1 x 0.6 x 0.1 m, 160 tris. Both. One round for the twin gun, standing on its base: brass, 0.56 tall. o: at, seg (10)
  `round(b, { at: [1, 0.9, 0] });`
- **`roundRack`** · 1.7 x 1.9 x 0.4 m, 2,600 tris (1.6 m, 2 rows). Rack of rounds against a wall. o: w (1.6), rows (1), gone (0.2: share already used), seed
  `roundRack(b, { at: [-3.58, 0, -8.6], ry: Math.PI / 2, w: 1.9 });`
- **`gunnersTable`** · 2.6 x 1.0 x 1.9 m, 1,298 tris. Long mess table under a chequered cloth, two benches, three mugs, a slate for people who cannot hear each other. at = floor in the middle, runs along local x. o: w (2.6), benches (true)
  `gunnersTable(b, { at: [0.2, 0, -10.8], ry: Math.PI / 2 });`
- **`bunkRack`** · 2.3 x 2.4 x 0.9 m, 1,070 tris. Bunks in a steel frame with a curtain on each: one drawn, with boots sticking out of it. Backs onto a wall. at = floor at the wall. o: tiers (2), sleeper (0: which tier has the boots; false: nobody), tint (curtains)
  `bunkRack(b, { at: [-3.58, 0, -12.6], ry: Math.PI / 2 });`
- **`messStove`** · 0.7 x 2.6 x 0.7 m, 1,198 tris. Pot-bellied stove with the kettle on it. at = floor. o: pipe (2.6: how high the flue goes; 0 none), power (3)
  `messStove(b, { at: [3.05, 0, -13.9], pipe: 3.05 });`
- **`scoreBoard`** · 1.9 x 1.3 x 0.1 m, 180 tris. Chalk board where the battery keeps score. at = bottom centre on the wall. o: w (1.8), h (1.1), rows: [[what, how many], …]
  `scoreBoard(b, { at: [3.58, 1.32, -10.6], ry: -Math.PI / 2 });`
- **`HOIST`**. Sizes of the ammunition hoist: distance between the two chains, and how far apart its cradles hang.
- **`hoistFrame`** · 1.8 x 4.0 x 1.2 m, 1,714 tris (15 m). Endless chain hoist, everything that stays still: two guide rails, wheels at both ends, a trough at the loading height. Runs up a wall behind it. at = floor of the hoist room in the middle of the hoist, front toward +z. o: down (10: how far it goes below), up (5: how far above), table (true: the loading trough), text. new Hoist(L, { at, ry, down, up }) sets it going.
  `hoistFrame(b, HOIST_AT);   // HOIST_AT = { at: [0, 0, -21.9], down: 9, up: 9.4 }`
- **`hoistCradle`** · 1.1 x 0.2 x 0.2 m, 556 tris. Model. One cradle of the hoist with two rounds lying in it. Origin between the chains. o: full (true)
  `new Mover(L, { at, build: (b) => hoistCradle(b) });   // Hoist does this for you`
- **`class Hoist`**. The hoist running: cradles going up in front and down again behind. new Hoist(L, { at, ry, down, up }) with the numbers given to hoistFrame. speed (0.9 m/s; 0 stops it) · jam() stops it with a jerk and leaves it shuddering · free() starts it again · jammed · height(i): where cradle i is.
  `const hoist = new Hoist(L, HOIST_AT);  hoist.jam();  …  hoist.free();`
- **`feedStand`** · 0.6 x 1.5 x 0.6 m, 472 tris. Pedestal for the lever that frees the feed; hang a toys.js Lever on it at [0, 1.05, 0.16]. at = floor, front +z. o: text
  `feedStand(b, { at: [-2.1, 0, -20.4], ry: Math.PI / 2 });`

### Funicular

- **`FUNI`**. Sizes of the funicular: slope (radians), terraces with their depth and rise, width, room above each terrace, width of the way out at either end. The car is terraces x deep long: 2.4 m either way from its origin, and its top terrace is 1.6 m above its lowest.
- **`funicularCols`**. Colliders of a funicularCar, for a Mover's `cols`. The one with `tilt` is the ramp up the middle: Mover cannot lean a box by itself, so Funicular does it.
  `cols: funicularCols()`
- **`funicularCar`** · 2.7 x 5.6 x 5.1 m, 5,482 tris. Both. Funicular car: three terraces like a small theatre, benches on each, windows that lean with the hill, a way out at the bottom end (z +2.4, floor 0) and at the top end (z -2.4, floor +1.6). It climbs toward -z; origin at the level of its lowest terrace, in the middle of its length. o: tint ('oxblood'), glass (true), solid (true; static only)
  `funicularCar(b, { at: [0, 0, 24] });   // standing still; Funicular makes the one that moves`
- **`funicularGate`** · 1.1 x 1.0 x 0.1 m, 728 tris. Model. Folding gate for the end of the car or of a platform: brass lattice, 1.1 m wide. Origin at the floor in the middle, facing +z.
  `new Mover(L, { at, build: funicularGate });   // Funicular does this for you`
- **`class Funicular`**. The car on its way. new Funicular(L, { at, ry, len, tint, open }) with the at, ry and len given to funicularWay; open: which gate starts open ('top', 'bottom' or none). ride(k, seconds, ease) goes to a point along the way (0 bottom, 1 top) and returns a promise; whoever stands in the car is carried · gate(end, v, seconds) opens (1) or shuts (0) 'top' or 'bottom' · k: where it is · floor(end): [x, y, z] just outside the open end
  `const car = new Funicular(L, { at: [0, 0, 24], len: 24, open: 'bottom' });  await car.ride(1, 14);`
- **`funicularWay`** · 5.4 x 20.1 x 31.3 m, 7,258 tris (24 m). The way it runs on, one straight slope: rails, sleepers, cable, a stair beside it, iron hoops with lamps, and a skin of plate that leaves the sky open on one side. at = where the car's origin is at the bottom station (the bottom platform's level, 2.4 m in from its edge); it climbs toward local -z, half a metre for every metre, and ends at the edge of a platform at [0, len / 2 + 1.6, -len - 2.4]. Nobody walks on it; it has no colliders. o: len (30: measured along the level), open (1: which side sees out, -1 the other, 0 closed), hoop (5 between hoops), power (4), stairs (true)
  `funicularWay(b, { at: [0, 0, 24], len: 24 });`

## The Choir (Watch 8)

Eight rows of horns on walnut steps, from finger size to 2.9 m, all looking at whoever comes in; one 6 m across at the far end. Test level: `tools/works-choir.js` (228,000 triangles at medium, 186,000 at low; the eight stands of horns are 161,000 of them, and nearly all of it is in view from the door).
Atmosphere: `ambient: [0.014, 0.013, 0.012]`, `fog: { color: [0.055, 0.036, 0.022], density: 0.009 }`, `reverb: 'hall'`. A bay is 11 m: 8.4 m of `choirTiers` and a 2.6 m `choirPier`.

```js
throats.push(...choirTiers(b, { at: [2.95, 0, z], ry: -Math.PI / 2, len: 8.4, turn: 0.45, seed: 3 }));      // right-hand side; the left one has ry: Math.PI / 2, turn: -0.45
choirPier(b, { at: [2.95, 0, z - 5.5], ry: -Math.PI / 2, depth: 9.95 });
// setup, every 40 s
const tone = new ChoirTone(L, { throats, dir: [0, 0, 1] });       // rolls from the great horn toward the door
const safe = PIERS.map(nicheOf);
await tone.roll(5, (front) => { if (Math.abs(front - player.pos.z) < 0.6 && !safe.some((f) => f(player.pos.x, player.pos.z))) player.hurt(…); });
```

### Horns, piers, the aisle, the tone

- **Room style `choir`** (`style: 'choir'`). A long nave. Room options read by this style: bay (11: distance between the cream ribs), aisle (5.8: width of the pale floor in the middle), runner (2.2: width of the carpet; 0 none), dado (3.2: height of the walnut), tint (paint above it), lamp (26: hidden lamps that wash the walls; 0 none), rise (0.16 of the width: height of the vault)
- **`horn`** · 0.1 x 0.1 x 0.1 m, 38 tris (r 0.055 (static)); 336 tris (r 0.36); 1,016 tris (r 1.45). Both. One resonator, its mouth at the origin facing +z. o: r (0.5: radius of the mouth), len (1.35 r), kind ('cream' | 'brass'), half (build only one half of the outside, which saves a third: the angle in the plane of the mouth of the side people can see, 0 = +x, 1.57 = up; default all of it), neck (true: a pipe that bends down behind it; how far, in metres)
  `horn(b, { at: undefined, r: 0.5, neck: true });   // place it with b.at({ x, y, z, ry, rx }, () => horn(b, …))`
- **`RANKS`**. The rows of a stand, front to back: r mouth radius, d depth of the step, h how far it steps up.
- **`ranksSize`**. Depth of a stand with these rows, and the height of its last step.
- **`choirTiers`** · 8.5 x 8.1 x 10.9 m, 20,170 tris (8.4 m, 8 rows); 12,408 tris (8.4 m, 5 rows). A stand of horns: walnut steps going up and back, eight rows from finger size to 2.9 m across. at = floor in the middle of its front edge, facing +z. o: len (8.4), rows (RANKS, or a few of them: RANKS.slice(0, 5) is 3.3 m deep and 2 m high), turn (0.4: radians they all look aside, toward whoever comes in; under 0.15 their outsides are built all round, which costs more), lamps (3.2 between footlights; 0 none), power (7), brass (0.16: share of brass ones), seed, hush (0: share left out) Returns the throats [x, y, z, nx, ny, nz, r] in the world: keep them for ChoirTone.
  `throats.push(...choirTiers(b, { at: [-2.95, 0, 4.6], ry: Math.PI / 2, turn: -0.45 }));`
- **`greatHorn`** · 9.0 x 9.8 x 11.5 m, 6,626 tris. The great one: 6 m across the mouth, on a walnut dais, with lamps going down its throat until you cannot see them. at = floor under the mouth, facing +z. o: r (3), y (height of its middle, r + 0.75), power (60), text
  `greatHorn(b, { at: [0, 0, -38.6] });`
- **`nicheOf`**. The place in a pier that is out of the sound: inside(o)(x, z) says whether a point is in the niche of choirPier(b, o).
  `const safe = PIERS.map(nicheOf);  safe.some((f) => f(player.pos.x, player.pos.z))`
- **`choirPier`** · 2.8 x 13.1 x 9.1 m, 2,798 tris. Pier between two stands of horns: a niche lined with buttoned leather at the bottom, a sheaf of cream pipes above. at = floor in the middle of its front, facing +z. o: w (2.6), depth (9), h (13), text (false: none), lamp (5)
  `choirPier(b, { at: [2.95, 0, -0.9], ry: -Math.PI / 2, depth: 9.95 });`
- **`conductorStand`** · 4.7 x 2.0 x 4.4 m, 2,366 tris. Where the conductor would stand: a round podium up four steps, a brass rail on the far side, a desk with the score. at = floor in the middle, the steps are toward +z. o: r (1.7), text
  `conductorStand(b, { at: [0, 0, -28.4] });`
- **`tuningRail`** · 1.2 x 0.2 x 10.1 m, 340 tris (10 m). Pair of brass rails let into the floor for the tuning trolley. p, q = its ends [x, y, z]. o: gauge (0.9)
  `tuningRail(b, [2.2, 0, 20], [2.2, 0, -21]);`
- **`tuningTrolley`** · 1.2 x 2.0 x 1.8 m, 3,788 tris. Both. The tuner's trolley: a deck on four flanged wheels, a ladder to a high seat, a rack of forks and a mallet. Origin on the floor in the middle, runs along z. Chest-high cover. o: solid (true; static only)
  `tuningTrolley(b, { at: [-2.2, 0, 1.6] });   // or new Mover(L, { at, build: (b) => tuningTrolley(b) })`
- **`velvetRope`** · 4.3 x 1.0 x 0.3 m, 1,800 tris (3 posts). Brass posts with red velvet rope between them, which nobody needs. pts: [[x, z], …] on the floor. o: y, sag (0.26), solid (false)
  `velvetRope(b, [[-1.35, 19], [-1.35, 17], [-1.35, 15]]);`
- **`choirShell`** · 3.0 x 4.0 x 3.1 m, 1,192 tris. Sound shell that hangs over the aisle on three wires: a cream dish with its lamp hidden above the rim. at = the point on the ceiling it hangs from. o: drop (4), r (1.5), power (70: down the aisle), up (10: on the vault)
  `choirShell(b, { at: [0, 16.9, 4.6], drop: 6 });`
- **`chorusCase`** · 1.4 x 1.6 x 0.6 m, 1,016 tris. Case for the chorus: walnut on brass legs, buttoned velvet, two pegs to hang it on. at = floor, faces +z. o: door (true; false leaves a hole for caseDoor), text. The weapon goes at [0, 1.12, 0].
  `chorusCase(b, { at: [-9.6, 0, -33], ry: Math.PI / 2, door: false });`
- **`CASE`**. Size of the case's door, for Hinged.
- **`caseDoor`** · 1.1 x 0.6 x 0.1 m, 320 tris. Both. The case's door: a brass lattice in a walnut frame, so that you can see what is inside; with glass behind it when it stands still (glass on moving things is not clear). Origin at its sill, in the middle, facing +z.
  `new Hinged(L, { at: [x, CASE.sill, z], w: CASE.w, h: CASE.h, build: caseDoor, label: 'Open the case' });`
- **`class ChoirTone`**. The warm-up tone: light running through every throat in the room, rank after rank. new ChoirTone(L, { throats (all that choirTiers returned), dir ([0, 0, 1]: the way it travels), width (7 m behind the front), color, power (3), glow ({ at: [x, y], power, range }: a real light that rides on the front; false none) }) run(k): 0 before the first, 1 past the last · roll(seconds, onMove(front)) plays it once and returns a promise · front: where it is now, along dir (metres; compare with the player's position · dir)
  `const tone = new ChoirTone(L, { throats });  await tone.roll(5, (front) => check(front));`

## Building blocks

What the decks are made of. Useful when a level needs one odd thing. **Both** means static or model.

### Shapes and surfaces

- **`tone`**. A tint that looks the same on moving things as on the walls: static surfaces carry a texture that darkens them, models do not.
- **`rect`**. Rectangle, optionally with cut corners. For section().
- **`iShape`**. I-beam: d deep, w across the flanges.
- **`cShape`**. Channel lying on its back: open side up. w across, d deep, wall t.
- **`section`**. Both. A bar of constant section from p to q. shape: [[side, up], …] counter-clockwise looking along the bar. o: up (which way is up for the section), seg, caps, tint, gloss, smooth (round the corners' shading), skip:[edge numbers]
  `section(b, 'enamel', [0, 0, 0], [0, 4, 0], rect(0.1, 0.2), { tint: 'oxide' });`
- **`strut`**. Both. Flat bar between two points: w across, t thick, flat face toward `up`. Eight triangles.
  `strut(b, 'iron', [0, 0, 0], [1, 2, 0], { w: 0.1, t: 0.05 });`
- **`ibeam`**. Both. I-beam from p to q. d deep, w wide.
  `ibeam(b, [0, 0, 0], [0, 6, 0], { d: 0.4, w: 0.2 });`
- **`bend`**. Both. A section swept along a polyline that lies in one plane (normal n), corners mitred and soft. shape: [[along n, outward], …] as for section(). Outward is to the right of travel when you look against n. o: tint, gloss, seg, caps
  `bend(b, 'enamel', [[0, 0, 0], [0, 3, 0], [2, 4, 0]], [0, 0, 1], rect(0.1, 0.2), { tint: 'oxide' });`
- **`arc`**. Points of an arc in the xy plane: centre [x, y], radius, from angle a to angle c (radians). z fixed.
- **`loft`**. Both. Soft body through elliptical rings [[y, rx, rz, cx, cz], …] from bottom to top: coats, sacks, cushions. o: seg (8), tint, gloss, at
  `loft(b, 'cloth', [[0, 0.2, 0.15], [0.3, 0.24, 0.2], [0.6, 0.05, 0.05]], { tint: 'ochre' });   // a sack`
- **`ball`**. Both. Small ball for rail posts and finials, twelve triangles and a soft shine.
- **`rivets`**. Both. Domed rivets at these points, all facing n. Six triangles each (o.sides).
  `rivets(b, spaced([-2, 1, 0.01], [2, 1, 0.01], 0.3), [0, 0, 1], { r: 0.02, tint: 'cream' });`
- **`spaced`**. Evenly spaced points from p to q, both ends included.
  `for (const [x] of spaced([-4, 0, 0], [4, 0, 0], 1.4)) post(b, …);`
- **`ringPts`**. Points on a circle in the plane facing n.
- **`bolts`**. Both. Six-sided bolt heads with a washer, facing +y of a frame turned to n. For things seen up close.
  `bolts(b, ringPts([0, 0.05, 0], 0.19, [0, 1, 0], 4), [0, 1, 0], { r: 0.02 });`
- **`gear`**. Both. Wheel or gear blank with teeth, lying flat (axis y). teeth: 'ratchet' | 'gear'. Origin at its underside.
  `gear(b, 'iron', { r: 0.8, h: 0.12, n: 24, teeth: 'gear', tint: 'soot' });`
- **`chain`**. Both. Chain between two points, drawn as alternating flat links. Keep it short: 28 triangles a link.
  `chain(b, [0, 2.6, 0.1], [0, 1.35, 0.1], { r: 0.02, pitch: 0.11 });`
- **`rope`**. Both. Twisted rope or cable from p to q; strands stand proud. Vertical runs only need p and q. o: r, strands (6), pitch (metres per turn), mat ('strand'), tint, mark (tint of one painted strand), seg (radians per ring)
  `rope(b, [0, 0, 0], [0, 5, 0], { r: 0.05 });`
- **`shaded`**. Both. Like b.mesh, with a brightness per vertex (o.shade, 0..1: dark in the folds, bright on the crowns) and, if you like, a gloss per vertex (o.shine).
  `shaded(b, 'leather', { pos, nor, idx, shade, tint: 'oxblood' });`
- **`wetSlab`**. Flat floor with wet places in it: dull where dry, a mirror where not. Same frame as slab(). o: tint, gloss (1 dry), wet (0..1 share of the floor, or a function (x, z) giving 0..1), seg
  `wetSlab(b, 'tile', -3, 3, -5, 5, 0, { wet: 0.3 });`
- **`bulk`**. Collider for something whose visible surface is inside the box: you bump into the box, but the shadow comes from a smaller core, so the outside of the thing stays lit. o: like b.wall, plus core (metres taken off each side and the top, 0.25)
  `bulk(b, { at: [0, 0, 0], size: [2.5, 1.45, 0.9], core: 0.2 });`
- **`wear`**. A mark somebody left. kind: runs | blot | wet | hands | scuffs | tally | chalk. Stands on +z like a sign; flat:true lays it on the floor. o: at, ry, w, h, fg, text (chalk), gloss (0.1 makes a blot look wet), v (pick another drawing)
  `wear(b, 'hands', { at: [1.2, 0.9, 0.003], w: 0.8, h: 0.4 });   // in a wall frame`
- **`curvedSign`**. Lettering wrapped round something cylindrical. at = on the axis, at the bottom of the lettering; ry = the way it faces. o: r, h, w (measured round the curve), style …
  `curvedSign(b, 'B FLAT', { at: [0, 1.4, 0], ry: 0, r: 0.3, h: 0.14, w: 0.5, style: 'stencil' });`
- **`floorWithHoles`**. Floor with rectangular holes [[x0, z0, x1, z1], …]; also adds the colliders unless solid:false.
  `floorWithHoles(b, 'tread', [-4, -4, 4, 4], [[-1, -1, 1, 1]], 0, { seg: 1 });`
- **`ramp`**. Invisible slope to walk up, its surface running from p (foot, middle) to q (top, middle), w wide. People's feet climb 0.14 m and no more, so every step higher than that needs one. o: surf, over (0.05: how far it goes on at both ends)
  `ramp(b, [0, 0, 2], [0, 0.6, 0.6], 1.4);`

