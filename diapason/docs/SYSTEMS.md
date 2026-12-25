# What each finished system offers

Written by the people who built them. Read the parts your level leans on; the header comment of each file says the rest.
Rooms and props are in `KIT-FRONT.md` and `KIT-WORKS.md`. The rules everybody shares are in `ARCHITECTURE.md`.

## Crew, friends, Fipple and machine bodies

### Crew, friends and Fipple (`src/actors/npc.js`)

```js
async setup(S, L) {
  L.crew = {
    dunnock: S.npc('dunnock', 'desk', { do: 'type', talk: [['dunnock', 'You are in my light.'], ['forty', 'Sorry.']] }),
    pell: S.npc('pell', 'bench', { do: 'sit', held: 'mug', chat: ['Tea is in the pot, love.'] }),
    binns: S.npc('binns', 'stores', { do: 'carry', route: ['stores', { at: 'shelf', wait: 3 }] }),
    fipple: S.npc('fipple', 'start', { follow: true }),
  };
},
// in a beat
await L.crew.dunnock.lead('hatch');
await L.crew.dunnock.say('This is the hatch. It sticks.');
await L.crew.fipple.sendTo('grille', { emote: 'curious' });
L.crew.dunnock.fight(true, { hold: 'hatch' });
S.spawn('first', [['hush', 'foe0'], ['hush', 'foe1']]);
await S.clear('first');
L.crew.dunnock.follow(true);
```

`S.npc(who, mark, o)` puts somebody in the level and returns them. `G.spawnNPC(who, mark, o)` is the same without a script.
- `who`: a key of `story/cast.js` or any look (`tuner gunner clerk rigger cook pilot medic verger officer timpanist`, or `crew` for anybody). A name nobody knows is allowed: it gets a voice, a colour and `o.name`, and lines such as `['ropehand', 'text']` work.
- `mark`: a mark's name, `{x,y,z,yaw}`, `[x,y,z,yaw]` or an actor.
- Call it in `setup`, which runs again at every restart. In a beat's `skip`, place people with `warp`.
- If somebody only turns up later, add `crew: ['fipple', 'caesura']` to the level definition, and their bodies are built during loading.

**Placing marks.**
- Seat: x and z on the seat itself, y on the floor beside it, yaw the way they face.
- Leaning: about 0.4 m from the wall, facing away from it.
- Desk or panel: where they stand or where the chair is, facing it.
- Anybody placed in a doorway narrower than 3.6 m is moved aside (`doorway: true` prevents it).
- Paths need rooms joined by a door to be no more than about 0.5 m apart (0.4 is normal). With a wider gap nobody can walk through.

**Options: who they are**

| option | meaning |
|---|---|
| `look`, `name`, `seed`, `scale` | another look, the name in prompts, which of the faces, size |
| `team` | `crew`; vergers, stroud and ambry default to `verger` |
| `color`, `voice`, `pitch` | only for names not in the cast |
| `hp` | 90, only matters when fighting |

**Options: what they do**

| option | meaning |
|---|---|
| `do` | see the list below; default `idle` |
| `held` | a prop (`mug flask lamp clipboard notebook pencil wrench book pie tray`) or a gun kind |
| `seat` | seat height in metres, if the seat has no collision shape |
| `height` | height of the hands for `type` and `work` |
| `low: false` | `work` without kneeling |
| `radius` | how far `sweep` ranges, 1.6 m |
| `route` | list of marks or `{ at, wait: seconds or [from, to], do }`, walked round and round |
| `pause` | wait at each stop, default `[2, 5]` seconds |
| `wander` | potter about within so many metres |
| `pace` | `'run'` (3.2 m/s) or metres per second; the normal walk is 1.45 |

`do` is one of:
- `idle`: stands about, turns to you when you stop in front.
- `sit`: with a mug, flask or pie in hand they take sips.
- `lean`.
- `sleep`: on the seat under the mark, or on the floor.
- `type`: sits if there is a seat under the mark, else stands.
- `drink`.
- `work`: mends what is in front of the mark.
- `sweep`, `watch` (lookout along the mark's yaw).
- `carry`: a crate, round the route if there is one.
- `hide`: stays down.
- Any other clip name is repeated over and over.

**Options: company**

| option | meaning |
|---|---|
| `talk` | adds the prompt "Talk to <name>", see below |
| `label`, `once`, `reach` | the prompt's text, one conversation only, distance (2.5 m) |
| `chat` | lines said in passing when you come near, each once |
| `glance: false` | does not look up at you |
| `alert` | `'stay'`: takes no notice of alarms or enemies; `'duck'`: only ducks |
| `shelter` | a mark to run to when it starts |
| `follow` | `true` or `{ near, far, side }` |
| `fight` | `true` or `{ gun, hold, radius, bold, immortal }` |

`talk` is one of:
- a list of lines, each `'their own line'` or `[who, text, o]`;
- a list of such lists: one conversation per visit, the last one repeats;
- `async (npc) => {}`, which may use anything the script can do.

They stop, face you, and go back to what they were doing. The prompt is hidden while somebody is speaking, while a choice is open, and while they are down, walking on your orders, frightened or fighting.

**What they do by themselves.** They glance at you, nod or salute, step aside when you walk at them, look at whoever is speaking, and go back if pushed away. They ride lifts while standing or sitting. On a red alert they duck. With an enemy near they run for cover or to `shelter`, then return to work. People who are not fighting cannot be hurt or targeted.

**Methods**

| method | result |
|---|---|
| `say(text, o)` | Promise; queued with the script's other lines |
| `bark(text)` | said in passing; false if somebody else is talking |
| `goToMark(mark, { run, near, direct, do })` | Promise: true on arrival, false if another order came first. Never hangs: if they cannot walk there they are put there. They stay and idle, or do `do` |
| `goTo(point, o)` | the same without the promise |
| `lead(mark, { wait: 7, back: 4, run, do })` | Promise; walks ahead, waits when you fall behind, resolves when both are there |
| `leave(mark, o)` | Promise; walks off and is removed once unseen, or after 6 s |
| `warp(mark, yaw)` | there at once |
| `set(do, { at, held, seat, height, wander, route })` | a new job; ends following |
| `face(point, actor or yaw)` | turns and stays so |
| `watchFor(point, actor, true or null)` | keeps the eyes on it (`true`: you) |
| `aimAt(point, actor, true or null)` | holds the gun on it without firing |
| `hold(kind or null)` | gun or prop in hand |
| `play(clip, o)` | one gesture (`wave salute point nod shrug throw look` …); returns seconds |
| `emote(name, sec)` | Fipple's moods; people do the nearest gesture |
| `follow(on, { near: 2.2, far: 7, side })` | walks with you |
| `fight(on, { gun, hold, radius: 9, bold, immortal })` | fights on your side |
| `setTalk(talk or null, { label, once, reach })` | changes what they have to say |
| `getUp(helped)`, `danger(reach)`, `remove()` | on their feet now; nearest enemy who is after somebody; gone |

Fields to read: `who name place chore chatting follower fighter errand fright asleep down`.

What has the say, first to last: getting up, your orders (`goToMark lead leave`), a conversation, a fight, a fright, following, the job. So a follower sent somewhere with `goToMark` comes back to you afterwards. Call `follow(false)` first, or use `set`, to leave them there.

**Followers** keep to one side and a little behind. They run when you are more than `far` ahead, crouch when you crouch, and do not stop in narrow doorways. If they are hopelessly lost and nobody is looking, they turn up again 4 to 11 m from you. They cannot climb ladders, use vents or jump: `warp` them on the other side.

**Friends who fight** take cover, fire badly and shout.
- They stay within `radius` of the `hold` mark. Without `hold` they stay near you if following, else near their own place.
- They wait until an enemy is after somebody, unless `bold`.
- `gun`: `carbine shutter reed verger officer`.
- When their hp is gone they fall, and get up after 12 to 20 s, or when you hold Use on "Help <name> up". Event `got-up { actor, helped }`. With `immortal: true` they never fall.

**Fipple** is `S.npc('fipple', mark, o)` with everything above, and it flies. Extra options: `hover` (1.3 m) and `pat: false` (no "Pat Fipple" prompt).
- Following, it floats where you can see it, visits things that can be used, points the way to the current goal after about 13 s of standing still, falls asleep after 45 s, hides behind you in fights and boasts afterwards.
- `sendTo(mark or {x,y,z}, { emote: 'proud', sec, stay: 1.5, through, near })`: Promise. With `{x,y,z}`, y is the height of the kettle itself. `emote: null` for none. `stay: true` keeps it there. `through: true` goes through walls and grilles.
- `emote(mood, sec)`: `calm attention delight alarm sulk bravado sleep curious no yes proud sad hide wave point laugh`; `sec` 0 keeps it until the next one.
- `toot(text)` whistles. Its bracketed lines are whistled automatically.
- `fight(true)` only makes it boast.

### Machine bodies (`src/actors/machines.js`)

`MACHINES = { tick, damper, metronome, fipple, grand, rest }`. `makeBody(G, 'rest')` returns one; each class has `static size = { radius, height }`. Each has the same interface as a person's body, one skinned mesh and a plainer copy used by itself at a distance. Levels spawn machines as enemies; the brains drive the bodies. Every file's header lists all it responds to.

| body | reads from the actor | poses, clips and calls | hit parts |
|---|---|---|---|
| tick, 0.5 m | `speed`, `crouch` 0..1 (wind-up), `air`, `latched`, `vel` | `leap land clamp free alert` | body leg head |
| damper, 2.4 m | `speed`, `aiming` (opens the eye) | `pulse` (lands at `PULSE_AT` 0.62 s) `alert stagger`; `open` | body leg, head while the eye is open |
| metronome, 2.3 m | `speed`, `aiming` (opens the doors) | `fire wind alert stagger`; the arm keeps `G.music.beat`; `onTock(side, n)` is when to fire | head tank body leg |
| rest, 4.6 m | `speed`, `look` | `setPose`: `stand walk raise slam` (`SLAM_AT` 0.32) `hush` (`HUSH_AT` 1.0) `sweep` (`SWEEP_AT` 0.55) `kneel collapse`; `hideSeal(i)`, `fist(out, i)`, `onStep` | seal0..seal4 head body arm leg |
| grand, 7 m | `speed`, `aiming`, `look`, `talking` | `setPose`: `stand walk inhale play slam` (`SLAM_AT` 0.95) `kneel ruin`; `setChest(i, open)`, `hurtChest(i)`, `breakChest(i)`, `fire(i)`, `muzzle(out, i)` with i 0..9, `hands(k)`, `foot(out, i)`, `onStep` | chest0..chest2 while more than a third open, head body leg |
| fipple, 0.45 m | `vel`, `look`, `talking` | `emote`, `mood`, `pointAt`, `hover` | body |

### Trying it
- `node tools/play.mjs --mod ../../tools/machineroom.js` plays a small mission with eleven crew and Fipple.
- Add `--job check` for a self-test of the crew's habits, or `--tour` for everybody at work with no fighting.

## Weapons, ammunition, upgrades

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

## Effects

### Effects (`G.fx`, `src/gfx/fx.js`)

Combat already draws tracers, hits, blasts and shots in flight, so `G.combat.shoot`, `fire` and `blast` need no help. Call `G.fx` for things you stage yourself.

- **Positions and directions** are any `{x, y, z}`.
- **Colours** are a hex number, a `THREE.Color`, `[r, g, b]` in linear light, or one of these names: `brass white bronze teal ice indigo wool red ember glass steam dust`.
- **Who owns which colour:** brass and white for the player, teal and indigo for the Quiet, red-orange for the Vergers.
- **A restart clears everything**, emitters and beams included. Start lasting ones in `setup(S, L)`, which runs again after every restart, or in the beat that needs them.
- **`settings.reduce`** is handled for you: no ripple, faint flashes, about half the particles.

#### Bursts: `burst(name, pos, { r, dir, normal, color, n, life })`

One call, one event. `r` is in metres. Unknown names give `blast`.

| Name | Usual `r` | Also takes | Use it for |
|---|---|---|---|
| `blast` | 3 | `color` | any explosion with no better name |
| `clapper` | 4.5 | | the player's grenade |
| `bell` | 2.6 | `normal` | the bell-caster's shot: waves across floor and walls |
| `mortar` | 3.2 | | a Verger shell landing |
| `mine` | 3.6 | | the Quiet's mine: pulls in, then a ball of silence |
| `flash` | 2.4 | | a white flash canister |
| `ring` | 7 | `color`, `life` | the player's big Ring |
| `stamp` | 2 | | a great weight coming down: dust and floor, no light |
| `shield_break` | 0.9 | `color` | a held note or shield snapping |
| `felt` | 1.4 | `dir` | a quilted shield giving up |
| `tick_pop` | 1.4 | | a tick or a small Quiet thing bursting |
| `suit_down` | 1 | `dir` | an empty's breath leaving |
| `machine_break` | 1 | | a machine or prop giving out |
| `wax` | 1.2 | `dir` | a wax seal breaking |
| `disc` | 1 | `normal` | a metronome shot landing |
| `key_hit` | 1 | `normal` | the pitch key striking |
| `ping` | 0.3 | `normal`, `color` | one small ring; faces the player if it has no normal |
| `dust` | 0.8 | `color` | a landing, a footfall, a puff off a valve (`r: 0.06` works) |
| `dust_fall` | 1.2 | `n` streams | a ceiling letting go; put `pos` on the ceiling |
| `steam_burst` | 1 | `dir` | a joint blowing |
| `paper` | 1 | `dir`, `n` | forms thrown in the air |
| `glass` | 0.8 | `dir` | a pane breaking; `r` is half its size |
| `confetti` | 1 | `dir`, `n`, `color` | a small celebration, seen from close by |
| `string_snap` | 6 | `dir` along the string | a string parting; `r` is half its length |
| `spawn_cut` | 1.1 | `normal`, `life` 1.4 | the Quiet boring through a wall |

`spawn_cut` stitches its way round in `life` seconds, then opens about a third of a second later. Bring the enemies in then.

These other names also work: `tone turret` → blast, `hush tick` → tick_pop, `stopper` → mine, `verger officer grand` → mortar, `metronome` → disc, `key` → key_hit, `shield` → shield_break, `machine` → machine_break, `steam` → steam_burst, `landing` → dust, `seam` → spawn_cut, `string` → string_snap.

```js
G.fx.burst('spawn_cut', { x: 4, y: 1.4, z: -7.9 }, { r: 1.1, normal: { x: 0, y: 0, z: 1 } });
```

#### Things that go on: `emitter(kind, pos, dir, { rate, size, color, sec, reach })`

Returns `{ stop(), move(pos, dir) }`. `rate` is per second. `sec` stops it by itself. It sleeps when the player is more than `reach` metres away (26).

| Kind | Usual `rate` | What it is | Notes |
|---|---|---|---|
| `steam` | 17 | a jet along `dir` | `size: 0.05` suits a bench model |
| `smoke` | 6 | a slow plume | takes `color` |
| `drip` | 0.6 | a drop, its ripple and its sound | finds the floor below, up to 14 m |
| `dust` | 2.5 | a crack in the ceiling that keeps running | `size` is half its length |
| `sparks` | 0.6 | a damaged panel spitting, with light and sound | takes `color` |
| `felt` | 4 | tufts and teal breath drifting along `dir` | `size` is half the patch; good near the Quiet |
| `paper` | 2.4 | forms blowing out along `dir` | |
| `notes` | 3 | hoops of sound leaking along `dir` | takes `color`; good for "this is live" or "this leaks" |

`gas` means steam and `leak` means drip. `steam(pos, dir, o)` is `emitter('steam', …)`.

```js
const leak = G.fx.steam({ x: 2, y: 2.2, z: -4 }, { x: 0, y: -0.4, z: 1 }, { size: 0.8 });
// later
leak.stop();
```

#### Beams: `beam(id, from, to, { kind, color, w, build, hold })`

Call it again with the same `id` to move the beam. `beam(id, null)` lets it go. With `hold`, it goes by itself that many seconds after the last call. `w` is half its width in metres.

- `chorus`: three braided lines; `build` 0..1 thickens them.
- `grand`: a stave of solid notes; `build` 0..1 opens it.
- `sight` (or `stopper`): a wandering line that steadies as `settle` goes 0..1.
- `verger` (or `officer`): a thin red line.
- `hush`: a soft teal line.
- `plain`: brass, or your `color`. Use it for signals, laser lines and pointers.

With no `kind`, the start of the `id` decides (`'grand12'` is a grand one).

#### Small helpers

- `ring(pos, { r 1, color, life, normal up, w, ease 2.4, waves })`: one ring. Flat on the floor unless given a `normal`. Above 2 m with no `normal` it also gets a ball of pressure. Above 5 m with no `color`, `normal` or `waves` it is the player's Ring.
- `sparks(pos, dir, n 10, color)`: struck sparks.
- `smoke(pos, { n 3, size 0.2, life 1.2, color, rise 0.6, soft, dir, alpha })`: a few puffs, once. `soft` makes thin wisps, a negative `rise` sinks, and a longer `dir` pushes harder.
- `debris(pos, { n 6, mat, size, speed 4, dir, spread 0.9, color })`: solid bits that bounce and lie still. `size` is metres across. `mat` is one of `metal brass enamel stone tile wood glass rubber foam felt stuffing cork button machine lacquer wax key paper chad`.
- `decal(kind, pos, normal, size, { glow, life 24 })`: a mark that fades out over `life` seconds. `size` is metres across. Use it only on things that do not move.
  - Kinds: `dent` (metal), `chip` (stone), `split` (wood), `crack` (glass, big damage), `craze` (tile), `scuff` (cloth), `felt` (the Quiet), `burn` (heat), `figure` (a small brass rosette).
  - Other names: `scorch` → burn, `hole bullet` → dent, `stone` → chip, `wood` → split, `glass tile` → crack, `cloth` → scuff, `wool` → felt, `ring chladni` → figure.

#### Shaking the building

- `quake(strength 0.5)`: 0 to 1. Dust pours off the ceiling around the player for one or two seconds. It does not shake the camera or make a sound.
- `wave(pos, { r 8, life 0.9, color, ease, w, tail, waves, push, shade, power })`: a ripple of light through the walls and floor themselves. `shade` makes it darken what it passes. Four can run at once, so keep it for big moments.
- `chladni(pos, r 2, life 3, color)`: brass dust gathers on the floor below `pos` into the figure of a note. One at a time.

```js
// something huge lands next door
G.fx.quake(0.8);
G.fx.wave({ x: 0, y: 0.5, z: -12 }, { r: 14, life: 1 });
```

#### The picture itself

- `pulse(x, y, strength, { life, reach })`: a ripple across the screen. `x` and `y` are 0..1 with y up. A strength of 1 is a big one.
- `flashScreen(amount 0.3)`: whitens the picture, never more than three times a second.
- `tint(color, amount 0.5, sec 1)`: washes the picture with a colour. White is no change. `tint(null)` lets go early.

#### Shots, if you stage one yourself

- `muzzle(pos, dir, kind)`: the first instant at the barrel, with its light. Kinds: `tone scatter reed bell chorus turret ring clapper hush muffler stopper verger officer mortar metronome grand tick mine`. `key` gives nothing.
- `tracer(from, to, kind, look)`: the line an instant shot leaves. Kinds: `tone scatter reed chorus turret bell clapper hush tick mine stopper verger officer metronome mortar grand`. `key` and `ring` give nothing. `look` is `{ id }` to borrow another kind's look, `{ build }` for chorus, or `{ color: [r, g, b], width }` for tone.
- `impact(hit, kind)`: `hit` needs `x y z nx ny nz surf`. Surfaces: `metal enamel stone wood cloth glass rubber felt tile foam`. The usual material names work too (`brass steel iron copper terrazzo plaster marble walnut oak carpet velvet leather paper wool ceramic` and so on); anything unknown is metal. If `hit.actor` is set, empties lose stuffing, Vergers throw sparks and buttons, and machines chip.
- **Shots in flight** (`G.combat.fire`) are drawn from `kind`: `bell clapper hush tick stopper mine verger officer mortar flash metronome grand turret tone`. `look` may be a kind's name or `{ id, scale }`. A grand bar also takes `{ width, length, color: [r, g, b] }`.
- **A `mortar` shot** marks where it will land by itself, unless the shot has a `target`.

```js
G.fx.impact({ x: 1, y: 1.2, z: -5, nx: 0, ny: 0, nz: 1, surf: 'wood' }, 'verger');
```

#### Dust in the air

`dust` in the level definition sets how much hangs in the light: 0 none, 1 usual.

## Sound and voices

**One-off sounds**
- `G.audio.play(name, { vol, rate, pan })` plays a sound with no place: your hands, the interface.
- `G.audio.at(name, pos, { vol, rate, range, ref, follow, lid, walls })` plays it in the world.
  - `pos` is a vector, a mark or a person. `range` is where it ends and `ref` is how near it is at full loudness, both in metres.
  - `follow` is an actor to stick to. `lid` is a low-pass in Hz. `walls: 0` ignores walls.
- Both return `{ dur, on, set({ vol, pos, rate }), stop(sec) }`.
- In a script: `S.sound('bell_plate', 'crib')`, where the second argument is a mark or a position. With no second argument, or a mark that does not exist, it plays nowhere in particular.
- `G.audio.step('terrazzo', { vol, pan, at })` plays one footfall of the player's. Any floor or wall name used by materials works.
- `G.audio.need(['string_snap'])` makes sounds ready soon. This is rarely needed: any name written in a level's own functions is found and prepared when the level loads. Names used only inside imported helper functions are not found that way, so use `need()` for big moments there.

**Loops**
- `const l = G.audio.loop('w1:pump', 'steam', pos, { vol, rate, range, ref, pan, follow })`. A null `pos` means nowhere in particular.
- `l.set({ pos, vol, rate, range, pan })` changes it and `l.stop(0.4)` ends it. The same id is always the same loop.
- A loop started while the level is being built is scenery and survives a restart. One started during play goes quiet on a restart until somebody asks for it again.
- `G.audio.stopLoops(sec)` stops them all. Leaving a level does this for you.

**Mix scenes**
- `G.audio.mix('play' | 'pause' | 'muffled' | 'suit' | 'silence')`.
- `muffled` is dazed. `silence` is inside a Damper's field. `suit` comes on by itself in cells with reverb `hull`. The pay slip has its own scene.
- Resuming from a pause returns to the scene that was set before it.

**Reverbs**
- `room hall corridor hangar vast booth echo hull cabin`, from `cell.reverb`, cross-faded as you walk. `echo` is bone dry.

**Ambience**
- Set it per room with `p.room('concourse', { …, ambience: 'concourse' })` or `L.cell(id, { box, ambience })`, or per level with `def.ambience`.
- Order: `G.audio.ambience(what, sec)`, then the cell, then the level, then the default for the cell's reverb. The level setting is not applied to echo, hull and cabin cells. `G.audio.ambience(null)` hands control back.
- Places: `room hall corridor hangar vast booth cabin hull echo concourse mess offices works strings tram bellows choir bridge brig title silence`.
- `brig` is only your own pulse. The hum is really gone there, so use it at that threshold.
- Or mix your own: `{ hum: 1, vent: 0.5, far: [['door', 0.4], ['cup', 0.6, 1.1]], each: 20 }`. Entries in `far` are `[sound, level, rate]`, and one plays roughly every `each` seconds.
- Layers: `hum vent works murmur bellows wind rails pipes strings choir bridge gap contact blood breath cabin`. A level of 1 is normal.
- `vent` and `bridge` fade when a cell loses power. `murmur` and `works` drop on red alert.
- The Bellows breathe on a nine-second clock, 4 s in and 5 s out. Set `L.breath` (seconds) to drive it yourself.

**Voices**
- `S.say(who, text, { radio: true })` does all of this for you.
- Directly: `G.audio.voice(who, text, { at, radio, bark, vol })` returns `{ dur, stop() }`. `dur` is right even with no sound.
- Punctuation does the acting: questions rise, statements fall, exclamations start high and drop. One voice per person:
  - Forty clarinet, Dunnock bassoon, Fipple tin whistle, Mother Pell concertina, Achterberg cornet, Stroud cello, Ambry organ, Obuya oboe, Caesura struck glass (very quiet).
  - Vergers trombone, the Quiet breath and cork, `tannoy` chime organ. A name not in the cast gets an instrument of its own and keeps it.
- Fipple follows bracket directions such as `[two rising notes]`, `[a long slide down]`, `[trill]`, `[sigh]`.

**Sounds by theme**
- Guns: `shot_carbine shot_shutter shot_bell shot_reed dry pump shell_in reload_carbine_out reload_carbine_in reload_shutter_out reload_shutter_in reload_bell_out reload_bell_in reload_reed_out reload_reed_in reload_chorus_out reload_chorus_in swap ads scope charge vent melee_swing melee_hit clapper_throw clapper_ring blast ring ring_ready ring_dull`
- Enemy shots and warnings: `shot_hush shot_stopper stopper_aim stopper_lock shot_verger shot_officer shot_mortar mortar_fall shot_metronome shot_muffler shot_grand ready_hush ready_verger ready_officer ready_mortar ready_metronome ready_tick ready_grand reload_hush reload_verger reload_officer reload_mortar quiet_chime notice verger_whistle verger_present whiz timpanist_roll`
- Enemy moves: `shove_wind shove_hit baton_out baton_hit charge_pull charge_land charge_beep flash_bang stamp_wind stomp muffler_wind metronome_tick metronome_ping metronome_wind metronome_step tick_scuttle tick_leap tick_coil tick_land tick_clamp tick_drain tick_free damper_step damper_draw damper_pulse land_soft swing step_boot step_shoe step_felt step_heavy`
- Going down: `knockout shield_hit shield_break suit_down verger_down machine_down tick_break damper_break damper_drop metronome_break button_ting`
- Bosses: `grand_step grand_lift grand_breath grand_note grand_chord grand_rise grand_tink grand_burst grand_beam_high grand_beam_low grand_shut grand_fall rest_step rest_slam rest_raise rest_sweep rest_tear rest_throw rest_draw rest_hush rest_kneel rest_fall seal_break`
- Boarding: `breach_knock breach_fall breach_slam breach_push breach_bloom breach_drag breach_shutter breach_open`
- Surfaces: `impact_` + `metal stone tile wood cloth felt glass rubber foam carpet grate hull leather`; `step_` + `metal grate stone tile wood carpet foam rubber hull snow`; `jump land crouch glass_break metal_crash`
- Station: `door door_heavy shutter_big shutter_small lift_start lift_stop tram_stop tram_bell punch_clock bell_plate bell horn lamp_on valve lever switch crank crane_drop airlock hatch locker ladder power_down power_up steam_burst drip spark_zap frog_croak pat`
- Ships and guns: `engine_start engine_stop boost cutter_fire near_miss turret_fire turret_overheat lock_on lock_warn hull_hit coupler_break hammer_slam latch clamp_release`
- Big moments: `string_pluck string_fray string_snap explosion_far pulse_warn pulse_tick pulse_wave strike_note choir_tone tines_still oxygen_low air_fill mine_tick mine_off`
- Desk and mess: `kettle cup pour paper page stamp coin coins footlocker typewriter typewriter_return telephone telephone_up tannoy_chime radio_on radio_off oil key_turn pen stop stop_push flap snore wake scissors organ_note glass_note applause`
- Interface: `tick click pick use goal goal_done toast hint timer denied hurt heartbeat heal pickup upgrade buy slip_print slip_total promote tone_card card_chime secret save noticed spotted map medal tuned`
- Loops: `shot_chorus damper_hum alarm breach_cut breach_drill lift_run tram_run crank_run crane_run steam wind_curtain engine_cutter turret_turn hoist string_hum strike_charge breath_suit low_health`
- Not to be confused: `stamp` is the rubber stamp on a desk and `stomp` is the Timpanist's boot. `bell_plate` is the big plate you Ring and `bell` is a small bracket bell.

**Adding a sound**
- Copy the nearest recipe in `src/audio/sfx/levels.js` and change it. The how-to is at the top of `src/audio/sfx.js`: every field, a loudness guide, tuning.
- Look at it with `node tools/listen.mjs bell --out /tmp/x`. Faults are marked `<<<`.
- `node tools/listen.mjs --names` lists every sound the source asks for that does not exist. Run it after each level. It cannot read names built at run time.

**Tuning rules (music too)**
- The station is on A = 55 Hz and uses A B D E F#.
- Keep C and C# for the answer: tone cards, Caesura, the strike.
- The Quiet are a semitone flat, on G# with D#. Vergers are in tune.

**For the music owner**
- `G.audio.musicBus` and `G.audio.ctx` are null until the first click or key. The event `sound-on` then carries the context.
- All volume settings are unity at their defaults. Music drops about 7 dB under voices and up to about 9 dB under big blasts.

## Still being finished

Their builders are at work right now. Until their section appears here, read the header comment of the file.

- Bodies, poses and faces: `src/actors/body.js, src/actors/looks.js, src/ui/portraits.js`
- Enemies: `src/actors/enemies.js`
- Head-up display, menus, touch: `src/ui/hud.js, src/ui/menus.js, src/ui/touch.js`
- Music: `src/audio/music.js`
- The view outside, ships, cockpit: `src/gfx/backdrop.js, src/gfx/ships.js`
- Mode: tuning: `src/modes/tuning.js`
- Modes: valves and crane: `src/modes/valves.js, src/modes/crane.js`
- Mode: turret: `src/modes/turret.js`
- Mode: flight: `src/modes/flight.js`
- Mode: command: `src/modes/command.js`
- Mode: strike: `src/modes/strike.js`
