# What each finished system offers

Written by the people who built them. Read the parts your level leans on; the header comment of each file says the rest.
Rooms and props are in `KIT-FRONT.md` and `KIT-WORKS.md`. The rules everybody shares are in `ARCHITECTURE.md`.

## Bodies, poses and faces

### People (src/actors/body.js, src/actors/looks.js)

Levels normally use `S.npc(...)` and `S.spawn(...)`. This is what those are built on, and what `look`, `seed`, `held` and clip names mean.

`makeBody(G, look, { seed, team, shadow })` (src/actors/bodies.js) returns a body.
- `seed` picks who it is. Left out, people take turns, so a crowd is not cloned.
- `shadow: false` leaves out the patch on the floor.
- `scale` is ignored by people.

    const b = makeBody(G, 'clerk', { seed: 3 });
    L.scene.add(b.root);

#### Looks
- Named: `dunnock pell achterberg stroud ambry obuya caesura`
- Crew (number of different people): `tuner 4, gunner 4, clerk 4, rigger 4, cook 3, pilot 4, medic 4`
- Vergers: `verger 3, officer 2, timpanist 2`
- The Quiet: `hush stopper muffler`
- `'crew'` gives the next job in turn. An unknown name does the same and warns.
- Names from story/cast.js that wear a crew look:
  - tuner: mabbutt 3, teale 1, binns 2
  - clerk: wicks 3, signals 2, wind 1, hone 0
  - gunner: threlkeld 0, merriweather 1, bao 2
  - pilot: helm 1. medic: averill 2
  - verger: cobb 1, lightowler 2. officer: pruett 1
  - hush: nine, quiet, linnet
- To give another name a face, add a line to `ALSO` in src/actors/looks.js: `kettering: ['cook', 2]`. It then works in `S.npc`, `makeBody` and the portraits.

#### What a body reads from its actor, every frame
- `pos vel speed yaw`: feet are planted on the floor. Walking, running, backwards and sideways follow from these.
- `crouch` 0 to 1
- `aiming` true: raises the gun. Point it with `body.aim(yaw, pitch)` (yaw in the world, pitch up).
- `look`: a point { x, y, z } for eyes and head, or null
- `talking` true: lips move, and hands help if they are free
- `strafe`, `grounded`, `stunned`
- `guard === false` (muffler): holds its door aside
- `softly` true before a fall: goes down gently

#### Clips: `body.play(clip, { loop, speed, hold })` returns seconds (0 if there is nothing to play)
Until told otherwise (stop with `body.play('idle')`):
- `sit`: finds a walkable surface 0.25 to 0.9 m high under the person; otherwise sits at 0.47 m
- `lean`: back to a wall
- `sleep`: slumped, on the floor or on a seat
- `type`: `height` = height of the hands in metres; default 1.05 standing, seat + 0.37 seated
- `carry`: both arms in front; `wide` = half the width of the load, default 0.2
- `talk`: gestures; starts by itself while `actor.talking`

Timed, in seconds:
- `kneel 1.7, drink 3.4, wave 2.1, salute 1.7, point 1.5, shrug 1.25, nod 0.95, look 2.6, alert 0.75`
- `stagger 0.85, throw 0.8, melee 0.95, reload 1.7, getup 1.15, land 0.5, stamp 1.5`
- `crank 1.2`: one pull on a lever. With `loop: true` it keeps winding a wheel.
- `'fire'`: the kick of the gun in hand

`loop` repeats, `hold` stays in the last pose, `speed` 2 is twice as fast. Upper-body clips go on top of `sit`:

    body.play('sit');
    body.play('type', { height: 0.84 });
    body.setHeld('mug'); body.play('drink');

Walking off ends `sit`, `lean` and `sleep`.

#### Hands: `body.setHeld(kind | null)`
- Guns: `key carbine shutter bell reed chorus clapper hush stopper muffler verger officer mortar`
- Props: `mug flask lamp clipboard notebook pencil wrench book pie tray`. Drinks and plates are kept level, also when seated.

#### Being hit
- `flinch(hit, dmg)`: a knock by direction and body part
- `fall(hit, actor)`: knocked out. Hat, gun and door come loose and roll. It stops updating once still (2 to 7 s, 9 at most).
- The hit decides the fall: head, arm, leg, hard push, blast, key take-down. `hit.fall` forces one:
  - people: `sit fold spin tree thrown trip slump`
  - empties: `drop crumple kneel fling`
- `play('getup')` brings somebody round again.

    actor.fall({ dir: { x: 0, y: 0, z: 1 }, push: 1.5, part: 'body', fall: 'sit' });

- `rayHit(actor, o, d, max)` returns `{ t, part }` or null; parts: `head body arm leg shield tank`
- `muzzle(out, i)`: end of the barrel; `i` 0 or 1 for the timpanist's drums
- `head(out)`: middle of the head
- `hitShield(hit, left)`: the door is knocked back; `left` = share remaining, 0 to 1
- `breakShield(hit)`: the door falls and stays on the floor
- `dispose()`

#### Cost
- One draw call per person, one for what they hold, one for a door, one per level for all floor shadows.
- Past 15 m the plainer model is used. Past 25 m, or behind the camera, they update less often.

### Portraits (src/ui/portraits.js)

`portrait(G, who)` returns a 192 x 192 canvas, the same one every time.
- It photographs whoever goes by that name in the level right now, otherwise whoever the cast list means. Machines work too (`'fipple'`).
- `forty` is an enamel badge, `mum` and `post` are a letter.
- `tannoy` and `crew` return null, and the card draws its own sign.

    g.drawImage(portrait(G, 'pell'), 0, 0, 168, 168);

Voices on the wireless: list them in the level definition so they are photographed while the loading card is up. Otherwise the first line of somebody not in the level makes the game sculpt them on the spot. The level's `crew` list is included automatically.

    export default { id: 'w4', speakers: ['stroud', 'helm', 'signals'], crew: ['achterberg'], ... }

### Trying people out
- `node tools/play.mjs --level cast --mod ../../tools/castroom.js`: everybody in a row, a short conversation, then a fight with Vergers and the Quiet.
- In tools/lab.html with `?mod=../tools/castroom.js`:
  - `cast.put('cook', x, z, yaw, { held, pose, crouch, aiming, body: { seed } })`
  - `cast.line(names)`
  - `cast.walk('stroud', 7, { v: 1.5 })`
  - `cast.fall('verger', 'sit', [0.4, 0.8, 4])`
  - `cast.clear()`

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

## Enemies

### Enemies

#### Bringing them in (`src/actors/enemies.js`)

```js
// in the level's definition: every kind that can turn up, including those a breach or a boss brings.
// They are compiled while the level loads. An unknown name stops the load and says so.
enemies: ['hush', 'muffler', 'tick'],

// in a beat
S.spawn('dock', [
  ['hush', 'dock1'],
  ['hush', 'dock2', { from: 'dockdoor' }],
  ['muffler', 'dock3', { hold: 6 }],
]);
await S.clear('dock', { text: 'Clear the dock' });
```

- `S.spawn(group, [[kind, mark, options], …])` returns everyone in that group so far, so take names from it (`const [a, b] = …`) only the first time you use a group.
- `S.alive(group)` says how many are standing. `S.clear(group or [groups], { text, left, markAt, mark })` waits until no more than `left` (0) stand. The marker points at the nearest one once `markAt` (3) or fewer are left; `mark: false` hides it.
- `G.spawnEnemy(kind, mark, options)` makes one that `S.alive` and `S.clear` do not count.
- A mark is a name or `{ x, y, z, yaw }`.
- A breach takes the same list: `await br.send('dock', ['hush', ['stopper', { hold: true }]])`.

| Kind | Side | Health | What it does | What beats it |
|---|---|---|---|---|
| `hush` | quiet | 60 | Works in pairs: one shoots while the other moves. One felt charge each, for people who stay put | Anything. A blue glint means it is about to fire |
| `muffler` | quiet | 230, shield 260 | Walks at you behind a shield and shoves | Three or four Rings break the shield, or get behind it. Bullets hardly mark it |
| `stopper` | quiet | 55 | A thin line finds you for 1.75 s, then one heavy shot, then it moves | Break the line, or hit it: one bullet spoils its aim |
| `tick` | quiet | 18 | Scuttles, coils, leaps, holds on and drains you | A key stroke |
| `damper` | quiet | 150 | A walking dome 9 m across: no Ring inside it, and hardly any sound | Its eye, when open. The rest takes less than half |
| `verger` | verger | 90 | Same group = a line that fires by numbers. Rushes with a baton while you reload | Break the line, get to its side |
| `officer` | verger | 115 | Gives the orders, throws three flash charges | First of all |
| `timpanist` | verger | 270 | Three mortar rings on the floor, stamps if you come close | The tank on its back takes double |
| `metronome` | verger | 210 | Fires in patterns, on the beat | The weight on its arm and the drum behind |
| `grand`, `rest` | verger, quiet | see below | Bosses | |

#### Options

| Option | Meaning |
|---|---|
| `drop: 6` | Falls in from that height in metres |
| `from: 'mark'` | Comes in from there and runs to its place (`pace: 'walk'` to walk). Calm ones stroll |
| `from: 'breach'` | Climbs out of a boring head. `br.send` does this for you |
| `alert: true / false` | Fights at once (normal), or stands about until it notices something |
| `patrol: ['p1', { at: 'p2', wait: 4, clip: 'lean' }]` | Walks these rounds. `patrolBack: true` goes there and back again |
| `asleep: true` or `'sit'` | Asleep on the floor, or in that pose |
| `chat: 'key'` | Those with the same key stand together and talk. `lines: [[0, 'text'], [1, 'text']]` on the first one spawned (0 is that one, 1 the next). Without lines they use the script's own |
| `clip: 'lean'` | A pose for one who only stands there |
| `hold: true / 6 / 'mark'` | Stays within 2.5 m, that many metres, or that mark's `r` (4) |
| `cover: 'mark'` | The first thing it hides behind is there (soldiers: hush, verger, officer) |
| `arrest: true` | Tells you to stand still before anything else (vergers) |
| `lamp: true / false` | Carries a lamp. Vergers on patrol do anyway |
| `hp`, `shield`, `name`, `look`, `who` | Other health, shield, name, body, speaker |
| `silent: true`, `drops: false`, `keep: true` | Says nothing, leaves nothing behind, is not tidied away once it is down |
| `rush: true` | An officer who also charges with the baton |
| `field: 6` | Radius of a damper's dome |
| `onDown(e, hit)` | Called when it goes down |

`e.setTarget(actorOrPlayer)` makes it fight that one (`null` lets it choose), `e.retire()` takes it out of the fight but leaves it standing there for a scene, `e.state` is `arriving`, `unaware`, `curious`, `searching` or `fighting`, `e.aware` is 0 to 1, and `e.spot()` tells it where its foe is.

#### Who fights whom

The Quiet fight the player, the crew and the Vergers without being told. Vergers leave the player alone until you say otherwise, and every restart forgets it, so say it at the start of **each** beat where they are hostile:

```js
G.combat.setHostile('verger', 'player');
```

Crew who are not fighting cannot be hit and are ignored. Crew who are (`npc.fight()`) are treated like anyone else.

#### Guards (Watch 6 and the late hub)

Anyone with `patrol`, `asleep`, `chat` or `alert: false` is a guard: it can be crept past, taken down, and it calms down again.

```js
G.combat.setHostile('verger', 'player');
S.spawn('watch', [
  ['verger', 'p1', { patrol: ['p1', { at: 'p2', wait: 4 }, 'p3'], arrest: true }],
  ['verger', 'desk', { asleep: 'sit' }],
  ['verger', 'hatchA', { chat: 'hatch', lines: [[0, 'Is it supposed to do that?'], [1, 'It never has before.']] }],
  ['verger', 'hatchB', { chat: 'hatch' }],
]);
```

- **Seeing.** On Swing, straight ahead in good light: noticed in 0.3 s at 2 m and 3.4 s at 28 m. Crouching nearly halves the rate, standing still takes a third off, running adds half. Darkness can cut it to about a quarter, lamplight adds a quarter. Day is slower, Graveyard quicker.
- **Hearing.** Footsteps make them look. A shot or a shout makes them search. Several shots, or steps close by, wake a sleeper.
- **From behind, unaware or asleep:** one key stroke puts down a hush, verger, officer, muffler or stopper at once and quietly (event `takedown`).
- **A colleague on the floor** in view within 13 m is walked up to and then reported.
- **The alarm.** One guard who has seen you from more than 5 m runs to the nearest mark whose name begins with `call` (within 45 m) and pulls it. Give each call point a mark with a `yaw`. The lamps go red, colleagues within 70 m search, sleepers within 45 m wake. Stop the runner and there is no alarm. With no `call` mark there is never one. `L.mind.raiseAlarm(enemy)` does it from a script.
- **Calm again.** When nobody fights or searches any more (20 to 40 s after losing you) they go back to their places and the lamps go back to what they were (event `alarm-over`).
- **Arrest.** The guard shouts and holds you at gunpoint for about 2.6 s on Swing (event `arrest`). If you are still more than 3 m away it runs for the bell; nearer, or if you hurt it, it fights. Nobody is taken away by itself: if standing still should mean being caught, wait for `arrest` in your beat and play that scene.
- **Conversations** start when the player is within 15 m and stop when somebody notices something.

#### Events (`G.events`)

`noticed { actor, level }` (0 to 1), `spotted { actor, target }`, `calmed { actor }`, `takedown { actor }`, `arrest { actor }`, `alarm { actor, at }`, `alarm-over`, `clamped { actor }` (a tick has hold of you), `shield-broken { actor }`, `silence` (true or false: inside a dome), `boss { … }`.

#### The Grand

```js
S.event('boss', (e) => {
  if (e.what === 'burst') S.say('ambry', T.burst[e.phase - 1]);
  return e.what === 'down';
});
S.spawn('boss', [['grand', 'stage', { hold: 8, helpers: ['wingA', 'wingB'] }]]);
await S.clear('boss', { text: 'Stop the Grand' });
```

It plays two or three patterns, then has to breathe. While it breathes (8, 6.6 or 5.4 s by shift) three wind chests stand open and nothing else can hurt it. It cannot turn meanwhile: the belly chest faces the front, the other two are on its sides. Each chest that bursts ends a movement: it kneels, drops tea and ammunition, sends for Metronomes and plays harder.

- Event `boss { actor, name: 'grand', what, phase, chest }`. In order: `start`, then `inhale`, `open`, `shut` again and again, then `burst`, `kneel`, `call`, `rise`. After the second chest it is `last` instead of `rise`. The third chest is `down` and nothing else.
- Options: `hold` (it strays 7 m otherwise), `helpers: [marks]` for the Metronomes, `calls: false` for none, `helperHp` (130), `chestHp` (380 each).
- Give it 7 m of height, open floor about 9 m to each side, and something to hide behind. List `'grand'` and `'metronome'` under `enemies`.

#### The Rest

It walks at you and does not stop. Only its five wax seals matter: 0 chest, 1 right shoulder, 2 left shoulder, 3 belly, 4 back. It slams, sweeps at those who go round it, throws felt, and every 15 to 20 s lets go of a silence that hurts everyone who is not behind something. With only the back seal left it turns away before each silence, and that is the chance.

- Event `boss { actor, name: 'rest', what, seals, seal }`, `what` being `start`, `seal`, `kneel`, `hush` (get behind something), `sheltered` (you did), `last` (one seal left), `down`. `seals` is how many are left.
- Options: `sealHp` (240 each), `hold`, `calls: true` with `helpers: [marks]` for three ticks after the second and the fourth seal.
- Needs 5 m of height and several solid things taller than the player. List `'rest'`, and `'tick'` if it calls them.

Both show and clear their own bar (`G.hud.boss`), their helpers run down when they fall, and `S.event` as above takes itself off after a restart.

#### What the shift changes

| | Day | Swing | Graveyard |
|---|---|---|---|
| May shoot at the same time | 2 | 3 | 4 |
| Reaction time | × 1.6 | 1 | × 0.7 |
| Length of every warning | × 1.35 | 1 | × 0.8 |
| Best aim | 46 % | 68 % | 85 % |
| Seconds before anybody aims true | 2.4 | 1.3 | 0.6 |

#### Trying it

```
node tools/play.mjs --mod ../../tools/arena.js --sec 300 --mortal --aim 0.6 --eval "window.ARENA={mix:'hush*5,muffler',runs:6,pilot:'person'}"
```

`mix` is `kind*count@mark`, comma separated. `scene` is `fight`, `war`, `guards` or `idle`; `diff` is 0 to 2; `pilot: 'person'` plays like somebody who only knows what is on the screen. The head of `tools/arena.js` has the rest.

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

## Head-up display, menus, touch

### The interface (`src/ui/`)

Levels talk to it through the script (`S`), modes through `G.hud` and `G.touch`. `G.hud.reset()` runs before every level. Inside a mode, take down the gauges, timer and markers you put up when the mode ends.

**Keys in text.** Duties, notes, hints, toasts and mode help may contain `{fire} {aim} {reload} {ring} {grenade} {melee} {jump} {crouch} {sprint} {use} {next} {prev} {lamp} {map} {skip} {pause} {move} {look}`. They are drawn as the right key for the current device and redrawn when the device or a binding changes.

#### From a level script

- `S.objective(text, at, { note, kind, up = 1.5, sound })` sets the duty. `at` is a mark's name, a position, a function returning a position or null, or nothing. `sound: false` keeps it quiet.
- `S.done()` hands the duty in.
- `S.timer(label, sec)` returns `{ left, stop(), out }`. `out` is a promise: true when time ran out, false when stopped.
- `S.toast(text, o)` and `S.hint(text, sec = 6)` work like the HUD calls below.
- `S.end({ rank, next, beat, notes, ending, slip })` ends the Watch with a pay slip.
  - `next` is a level id (default `'hub'`) or `'title'`.
  - `notes` is `[[label, number paid | words | fn(tally)]]`.
  - `ending` is `'strike'`, `'mute'` or `'turn'`: the slip is printed but not paid, then credits, then title.
  - `slip: false` skips the slip.
- `S.jobDone({ key, title, score, unit, low, pay, medal, lines })` ends a side job with a score card.
  - `low: true` means a smaller score is better.
  - `medal` is `'Gold'`, `'Silver'` or `'Bronze'`.
  - `lines` is `[[label, value]]`.
  - Best score and record are worked out for you. "Go again" restarts, anything else goes to the Great.

```js
S.objective('Hold the shutters', 'shutters', { note: '{use} to crank.', kind: 'use' });
const clock = S.timer('Tender clear in', 90);
if (await clock.out) S.done();
```

#### HUD calls (`G.hud`)

- `objective(text, note)`; `objective(null)` hands it in.
- `marker(id, fn, { kind, icon, label, compass })`; `marker(id, null)` removes it. `fn()` returns `{ x, y, z }`, or null for "not now".
  - Kinds: `goal reach use fight item ally danger key` (default `item`).
  - `compass: false` keeps it off the strip.
  - The id `'goal'` belongs to `S.objective`.
- `toast(text, { icon, sec = 3.4, sound })`. `icon` is a name from the list below, or one or two letters. `sound: false` is silent. Repeating a text keeps it up. Four at most.
- `hint(text, sec = 6)`; `hint(null)` clears it.
- `gauge(id, { label, value, text, warn, icon })`, with `value` from 0 to 1; `gauge(id, null)` removes it. The ids `air heat noise tine integrity wind` bring their own picture.
- `timer(label, sec)`; `timer(null)` hides it. The last ten seconds are red and tick.
- `boss(name, 0..1)`; `boss(null)` hides it.
- `place(text)` announces a place. A cell's `label` does this on entry.
- `prompt(text, progress = -1, locked = false)`. 0 to 1 draws the hold ring, `locked` a padlock. `addUse` calls it for you.
- `reticle(kind, { spread, hot })`. Kinds: `dot key carbine shutter bell reed chorus turret flight none`. `reticle(null)` goes back to the gun. It is cleared when a mode ends.
- `hurt(angle, amt)`: 0 is ahead, positive is left, null is from nowhere.
- `hit('hit' | 'head' | 'down' | 'shield')`.
- `subtitle({ who, name, color, text, radio })`, `choice(...)` and `letterbox(on, skippable)` are used by the talk and scene systems. Levels do not call them.

Icons: `fire aim reload ring clapper melee jump crouch swap use lamp pause sprint full goal key card scrip badge gun lock tick cross warn note shield medal air heat ear fork clock horn back save turn`.

```js
G.hud.gauge('air', { label: 'Air', value: 0.4, text: '40', warn: true });
G.hud.marker('valve', () => valve.pos, { kind: 'use', label: 'Valve 3' });
G.hud.toast('Tone card found', { icon: 'card' });
```

#### On a level or an actor

- `def.compass = [[yaw, 'NAME'], ...]` replaces the deck names on the strip.
- `actor.revealed = seconds` draws a figure through walls.
- The events `noticed { actor, level }` (0 to 1) and `spotted { actor, target }` drive the ear marks.

#### On a mode

- `lock: false` frees the mouse.
- `player: true` keeps the walking HUD. Without it there is no crosshair unless you call `hud.reticle`.
- `dial: true` keeps the wind gauge.
- `plain: true` hides compass, dial and ammunition.
- `help: 'text'` is printed on the break card.

#### Touch layouts

`G.touch.layout(name, { buttons, labels })`

- `walk`: stick, look, and fire aim reload ring grenade jump crouch melee next use. It offers only what would do something, so no gun means no fire button.
- `turret`: look, and fire fire2 aim use.
- `flight`: stick, look, and fire aim sprint crouch use.
- `point`: fingers act as the mouse.
- `none`: only the break button.

A mode named like a layout gets it. Otherwise `lock: false` gets `point`, and the rest get `walk`. A call made while the mode starts wins. It goes back to `walk` at the end.

```js
G.touch.layout('flight', { labels: { sprint: 'Boost' } });
```

#### Screens

`G.menus.open('pass' | 'roster' | 'settings' | 'credits')`. `soon: true` on a level in `src/levels/index.js` shuts it on the pass and the roster and puts up a notice.

#### Lengths that fit

Duty about 60 characters, note 110, toast 36, boss name 26, gauge label 8.

#### Trying it

`node tools/ui.mjs --out dir --size 960x540,1280x720 [--touch] [--only play-boss,menu-pass]` photographs every state in `tools/ui-states.js` and lists whatever touches, scrolls or leaves the window.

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
- `G.audio.need(['string_snap'])` makes sounds ready soon. This is rarely needed: `node tools/listen.mjs --needs` reads the source and writes down in `src/audio/needs.js` which sounds each place (its helpers and desks included) can ask for, and those are made while it loads. Run it again after giving a level a sound it did not have. A sound that is not on the list still plays, a little late the first time.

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

## Music

### Music (`src/audio/music.js`, `src/audio/score.js`)

`G.music` always exists. Before the player's first click it is silent but keeps counting beats, so nothing needs to check for audio.

#### Choosing the music

`G.music.set(name, { now, bar })`, or `S.music(name)` in a script (name only).

- Asking for the piece already playing does nothing. An unknown name warns and plays `calm`.
- The change happens by itself at a musical moment. `now: true` does not wait. `bar: 25` starts at that bar, counted from 0.
- A level's first piece comes from `music: 'tense'` in its definition, otherwise `calm`. The game sets `title` and `dead` itself.

```js
S.music('tense');                      // something is wrong
G.music.set('fight', { now: true });   // an ambush
```

| State | Use it for | Tempo |
|---|---|---|
| `title` | the title screen (set by the game) | 58 |
| `calm` | walking, talking, looking about, after a fight | 63 |
| `hub` | the canteen and the hub; the band thins as `save.data.chapter` rises (from 4, 5, 6 and 7) | 138, in 3 |
| `work` | tuning, valves, crane, any job done by hand; never clashes with a pipe tuned to A | 96 |
| `tense` | before a fight, searches; more joins at heat 0.3 and 0.6 | 80 |
| `fight` | any gunfight; three layers that follow the heat | 140 |
| `boss` | the Grand; three movements | 132 |
| `stealth` | hiding and sneaking; almost nothing | 50 |
| `suit` | outside, in the suit | 42 |
| `bridge` | Ambry's evening voluntary, and the loyal Rest fight while Ambry plays | 69 |
| `flight` | flying and turret work | 216, in 7/8, three beats a bar (1+1+1.5) |
| `strike` | the strike desk; one A gathers by itself over about 48 s | 60 |
| `dead` | the player is down (set by the game) | 40 |
| `sad` | a loss, bad news | 54 |
| `silence` | nothing at all; the beat keeps running | 96 |
| `end_strike` | first ending: only the hum | |
| `end_mute` | second ending: thousands singing, glad and out of tune | 92 |
| `end_listen` | third ending: the answer comes in | |

`title` and `calm` leave about two seconds empty after each phrase. That is the answer's place, so do not fill it.

| Going to | Changes on | What happens |
|---|---|---|
| `fight`, `boss`, `flight` | the next beat, within 0.9 s | a ratchet winds up into the first hit |
| anything else, from a fight | the next bar, within 2.4 s | a closing chord, then a gap of 2.6 s (1.2 s to `tense`) |
| `dead`, or away from it | at once | the wind sags out of the pipes |
| `silence` | the next beat | a fade of 2.6 s |
| an ending | the next bar, within 1.6 s | 3 s out, then 1 s of quiet |
| anything else | the next bar, within 2.8 s | 2 s out, 1.6 s in |

#### Stings: `G.music.sting(name)`

They play over the music, which makes room for them.

| Sting | Use it when |
|---|---|
| `goal` | a goal is done |
| `secret` | the player finds somewhere they were not meant to look; it ends on C#, a hint of the answer |
| `promote` | the player goes up a rank |
| `reveal` | something large comes into view |
| `down` | something big dies or loses its wind |
| `win` | the Watch is won |
| `card` | a brass card goes into a slot |

```js
S.G.music.sting('reveal');
```

#### Cards: `G.music.card(i, { now })`

Plays phrase `i` (0 to 7) of the answer, thin and distant. `'w3'` also works and means 2. The phrase waits until nobody has spoken for 1.7 s. `now: true` skips the wait. `src/world/card.js` and `src/modes/strike.js` already call it, so placing a card needs no music call.

```js
G.music.card(1);                 // after the log has been heard
G.music.card(7, { now: true });  // a card put into the desk
```

#### Tying something to the beat

`G.music.beat` is `{ bpm, phase, n, bar, step }`. `phase` runs from 0 to 1 through the beat, `n` counts up for ever, and `step` is the beat within the bar, from 0. It runs with or without sound.

```js
const off = G.events.on('beat-tick', (n) => { if (n % 4 === 0) lamp.flash(); });
off();                                 // when finished
await S.wait(G.music.ahead('bar'));    // then slam the door on the bar line
```

- `G.music.ahead('beat' | 'bar')` gives the seconds until the next one, for anything that needs a run-up.
- `'beat-tick'` arrives on the nearest frame. Beats missed in a long freeze are counted in `n` but not sent, so compare `n` and do not count events.
- Enemy brains can use `onBeat(G, div)` from `src/actors/brains/job.js`.
- `'music-cue'` sends `{ name, bar }`. `hole` marks the start of each gap in `fight`, `boss` and `flight`, which is a good moment for a shout or a blow. `end_listen` sends `answer`, `together` and `coda`.
- `'music-note'` sends `{ t, midi, vel, dur, stop, part }` for every note of `bridge`, for Ambry's hands and the keys.

```js
G.events.on('music-note', (e) => ambry.press(e.midi, e.dur));
```

#### How hot the fight is

`G.music.heat` (0 to 1) works itself out from nearby enemies, shots and hurts. The second layer of `fight` joins at 0.34, the third (with the tune) at 0.68.

`G.music.intensity = 0.8` takes over. Always hand it back with `G.music.intensity = null`, or the next fight stays pinned.

The Grand steers `boss` through `G.events.emit('boss', { name: 'grand', what, phase })`. `phase` 1 to 3 thickens the music. `inhale`, `kneel` and `down` stop the organ; `shut`, `rise` and `last` bring it back.

#### Making room and getting ready

- `G.music.duck(amount, sec)` lowers the music by `amount` (0 to 1). Voices and explosions already do this through the mixer.
- `G.music.prepare('boss', 'sting/win', 'stop/flute')` makes instruments early. The usual pieces for each level are listed in `LIKELY` in `score.js`.
- `G.music.name` is the current state.

#### The hub's organ

- `G.music.noteOn(midi, stop = 'principal', vel = 0.8, cents = 0)` returns true if the key will sound. `cents` plays it out of tune.
- `G.music.noteOff(midi, stop)` needs the same stop. `G.music.allOff()` is called for you when a level loads or the title opens. A pause silences held keys. A key goes quiet after 40 s.

```js
import { plays, ORGAN } from '../audio/score.js';   // path from your own file
G.music.prepare('stop/flute');                      // when the player sits down
G.music.noteOn(73, 'flute');  keys.push(73);        // key down
G.music.noteOff(73, 'flute');                       // key up
if (plays(keys)) organAnswers();                    // the four notes, in any octave
```

#### The tune and its answer, as data

All from `src/audio/score.js`:

- `TUNE[0..7]` and `ANSWER[0..7]` are phrases of `{ midi, name, at, beats, step, sharp }`. `at` is in beats from the phrase's own first note. A tune phrase lasts 8 beats, and its answer starts on beat 6, counting from 0. `step` is the place on a treble stave: E4 is 0 and even numbers sit on lines.
- `FOUR` is `[73, 74, 78, 76]` (C#5 D5 F#5 E5), the notes on the wall of Caesura's cell.
- `plays(keys, what = FOUR)` is true when the last keys pressed spell it. `what` can also be a phrase number, 0 to 7.
- `ORGAN` is `[{ stop, label, lo, hi }]`: flute, principal, octave, mixture, celeste, vox, reed, pedal.

```js
const note = ANSWER[0][0].name;                         // 'G#5', usable as the tuning mode's `note`
ANSWER[1].forEach((n) => drawNote(n.at, n.step, n.sharp));   // the cell wall
```

#### The strike desk

```js
G.music.set('strike');
G.music.intensity = placed / 8;   // voices .2, ratchet .3, plenum .4, faster heart .5, bombarde .6, posaune .7, tutti .8
G.music.intensity = null;         // when it is over
```

#### The endings

`S.end({ ending: 'strike' | 'mute' | 'turn' })` saves the ending and the credits choose the music. To start it earlier, inside Watch 8, set `end_strike`, `end_mute` or `end_listen` directly. The credits then carry on without restarting it.

Never use `set('end')` for "the fight is over". It means the end of the story.

`end_listen` runs like this: the tune alone from about 9 s, cue `answer` at 33 s (the voice by itself), cue `together` at 113 s (both voices, the whole station), cue `coda` at 181 s (dying away to one voice holding C#), then a quiet loop from 226 s.

#### Tools

```
node tools/score.mjs --state fight --heat 1 --sec 20 --out dir     picture, WAV and loudness
node tools/score.mjs --play "0 calm; 8 fight; 10 heat 1; 22 calm"  any sequence
node tools/score.mjs --read                                        voice leading, range, cadences
node tools/score-live.mjs w1 [--quick | --freeze]                  the real game with live sound
```

## The view outside, ships, cockpit

### The view outside: `src/gfx/backdrop.js`

```js
import { makeBackdrop, sunIn, buildGap, makeRock } from '../gfx/backdrop.js';
L.backdrop = makeBackdrop(L.G, L, { view: 'bridge' });
```

Assign the result to `L.backdrop`. The level then draws it, updates it and disposes it. `sunIn(view, yaw = 0)` returns `[x, y, z]`, the direction of the sun in level axes, for a level's `sunShadow.dir`.

**Views (`o.view`)**

| view | what it is |
|---|---|
| `gap` (default) | between the tines, from the promenade or the tram; has the tram line, so `travel(k)` works |
| `bridge` | straight down the Gap, symmetrical, Tacet between the tips |
| `hull` | standing on the plating; level up is outward |
| `battery` | on the roof of the outer tine, open sky on one side |
| `swell` | the hangar mouth, with leading lights |
| `flight` | sky and planets for `buildGap`; no station |
| `sky` | dust and planets only |
| `title` | used by the title scene |

**Options.** Any of them overrides the view's own value.

| option | meaning |
|---|---|
| `yaw` | turn the level, in radians |
| `at`, `up`, `forward` | level origin and axes in the station frame: 1 unit is 100 m, tines run along -z either side of x = 0 |
| `len` | length of the tines in units |
| `near` | nearest thing drawn, in units |
| `ottava: { dir, size, pole }`, `tacet: { dir, size }` | the planets |
| `outside: false` | the backs of the tines are never seen |
| `houses` | leave out for all; `-1` only the far wall of the Gap; `0` nothing inside the Gap |
| `roof: 'side'` or `'top'`, `roofing: { reach, wide, keep, n }` | things standing on the plating |
| `ride` | points of the tram line |
| `detail` | 0 or 1; the default is the tier's |
| `strike: true` | prepare the blurred copies at load (`bridge` does) |
| `rock: true` or `{ at, r, seed, seat, steps }` | the proving target |
| `room` | how far from its origin the view may be looked at from, in units (default 4, which is 400 m) |
| `roam: true` | draw every face. Needed if you fly the outside camera further than `room` |
| `quick`, `lead`, `bare`, `stretch` | internal |

**Result:** `scene, camera, scale (0.01), origin, visible, u, station, ottava, tacet, rock, sun` (Vector3, level axes)`, toSky, districts` (16)`, hoops`, plus the methods below and `update(dt)`, `dispose()`.

To drive the camera yourself, set `bd.free = true` and `bd.camera.userData.inS = true`, place `bd.camera` in the station frame, and pass `roam: true`.

### Moving the station's parts

| call | effect |
|---|---|
| `bd.travel(k)` | `gap` only. 0 is far out over the Gap, 1 is at the platform. The level stays still and the view moves |
| `bd.hoops` | 30 values of `k` at which a lit hoop goes by |
| `bd.setHammer(k)` | 0 at rest, 1 felt on brass, a little below 0 (such as -0.55) leans back. Stays where you put it |
| `bd.setDistrict(i, on)` | lights of one district. 0 to 7 left tine from root to tip, 8 to 15 right. `on` is true, false or 0..1 |
| `bd.pulse(k)` | `hull`: lamps run down the plating toward you. 1 is at you, a little past 1 has gone by |
| `bd.setScope(k)` | 1 shows the city lights on Tacet's night side |
| `bd.strike(k, amp = 1)` | the Note. 0 silence, .06 felt meets brass, .08 to .7 a wave of dust marches out and the tines blur, .7 to 1 it passes the tips and light bends. Set 0 when done |
| `bd.listen(k)` | 1 is perfectly still, with dust standing in patterns in the Gap |
| `bd.jam(k)` | the Mute: hammers stop short at .36, the dark runs out from .3 to .9, lights come back at half |
| `bd.crumble(k)` | the rock, with `rock: true`; see below |
| `bd.tacetEnd(k)` | needs `setScope(1)`. One ripple from .02 to .34 with lamps going out behind it, the last town holds to about .58, the edge loosens from .26 to .95, 1 is a paler smudge |

The Yoke and the couplers in these views have no moving parts. Couplers that open exist in `buildGap`.

```js
bd.strike(k, 1);                                  // Strike: k from 0 to 1 over the length of the Note
bd.setScope(1); bd.tacetEnd(k);                   // then what it did
bd.jam(k);                                        // Mute
bd.setHammer(-0.55 * k); bd.listen(k);            // Turn it round
bd.strike(k, 0.35); if (k > 0.66) bd.crumble(c);  // the proving, one sixteenth power
```

### The proving rock

`makeRock(G, { u: bd.u, at: [x, y, z], r = 15, seed, seat, steps })` returns `{ group, rock, r, pieces, turn, crumble(k), update(dt), dispose() }`. Units are hundreds of metres; add `group` to `bd.scene`. `seat: false` leaves out the claw. `makeBackdrop(…, { view: 'bridge', rock: true })` does all of this for you.

`crumble(k)`: 0 is a rock. From .05 to .3 it hums and sand runs to the still places. From .24 to .46 it opens along every seam. From .44 to .98 the pieces turn over and wear away. 1 is dust, which clears in about 20 s. The rock is about 4 degrees across from the bridge, so use a field of view of 8 to 20.

```js
const bd = L.backdrop = makeBackdrop(G, L, { view: 'bridge', rock: true });
bd.crumble(k);
```

### The Gap at flying height: `buildGap(G, o)`

Metres, level axes. Fly from z = 0 toward -z.

**Options:** `length` 9000, `width` 760, `sun` (`bd.sun`), `haze` 115, `detail`, `seed`, `couplers: [z…]` (default -1800, -3600, -5400, -7200), `hammers: [z…]` (default none), `hammerRest`, `cranes` 14, `wires` 12, `wrecks` 9, `intake: false` to leave it out.

**Result:**
- `group, u, length, width, bounds { x: 348.5, y: 462 }`
- `couplers: [{ z, up, root, head, pos, r: 62, broken, part(t) }]`; `part` 0 whole, 1 arms hang back
- `hammers: [{ z, k, set(t) }]`; 0 open, 1 they meet
- `trams`, `wrecks: [{ root, pos, r, axis, spin, col }]`
- `intake: { pos, r: 58, set(t) }` (0 open, 1 shut) or `null`
- `colliders: [{ c: [x,y,z], h: [hx,hy,hz], kind, on }]`, sorted along the run; moving ones are updated in place. Kinds: rib, wall, crane, tram, wreck, hammer, coupler, shutter
- `setDistrict(i, on)`, `update(dt)`, `dispose()`

```js
const bd = L.backdrop = makeBackdrop(G, L, { view: 'flight' });
const gap = buildGap(G, { sun: bd.sun, hammers: [-900] });
G.engine.scene.add(gap.group);
G.engine.camera.far = 7000;
G.engine.camera.updateProjectionMatrix();
gap.couplers[0].part(1);   // it opens
```

### Ships: `src/gfx/ships.js`

`makeShip(G, kind, o)`. Metres, -z forward, y up.

**Options:** `outside: true` (in open space, with haze), `sun`, `bd` (haze takes the colour of that sky), `fine: false` (fewer triangles), `crew: false`, `wreck: true` (tram), `side: 1` or `-1` (rest), `plume: false`, `env`, `u`, `shadow`.

**Result:** `kind, root, u, length, r, parts, hard, materials, burn(k), haze(metres or 0), shed(name, scene)` (returns a mesh or null)`, update(dt), dispose()`.

**Light:** indoors `L.light(s.u, x, y, z)`; in the open `openAir(s.u, bd.sun, lit = 1, k = 1)`. To put a ship in `bd.scene`, leave out `outside` and scale its root by .01.

| kind | length, r | parts | hard | extras |
|---|---|---|---|---|
| `cutter` | 11, 3 | body crew engineL engineR paint glass | seatFront seatBack gunL gunR exhaustL exhaustR bow belly tow hook0-2 | |
| `vcutter` | 11, 3 | body engineL engineR paint | same as cutter | |
| `moth` | 5.6, 2.2 | body wingL wingR | eye gun tail belly | `flap(v)` -.5..1.2, `null` flaps by itself; `pace` |
| `tender` | 20, 3.4 | body jaw paint | eye ramp hold exhaustL exhaustR mouth | `ramp(k)`, `rampK` |
| `bomber` | 12, 4.5 | body paint mute0-3 | eye load0-3 exhaustL exhaustR | `load[]`, `drop(scene)` returns a mesh or null |
| `rest` | 900, 70 | hull | eye bell belly door garden0-5 | `lamps(k)`; `gardens[6]`: `{ i, root, r: 44, out, u, k, to, dead, open(k), flash(k), kill() }` |
| `tram` | 12.2, 2.8 | body paint | lamp hoopF hoopB card roof | `lights(k)` |
| `barge` | 31, 4.4 | body | eyeL eyeR mast exhaustL exhaustR tow | |
| `borer` | 5.4, 2.2 | body | mouth step lamp | `open(k)`, `spin(a)`, `petals` |
| `drogue` | 8, 1.7 | body | tow lamp | |

```js
const s = makeShip(G, 'cutter', { outside: true, bd });
G.engine.scene.add(s.root);
s.haze(900); s.burn(0.6);
openAir(s.u, bd.sun, 1);      // each frame, then s.update(dt)
const wing = s.shed('engineL', G.engine.scene);
```

**Triangles, fine / coarse:** cutter 17.8k / 6.1k, vcutter 13.7k / 5.4k, moth 6.7k / 3.1k, tender 10.8k / 5.2k, bomber 13k / 6.2k, barge 19.6k / 8.9k, drogue 4.9k / 3.1k, tram 7.8k, borer 9.1k, rest 60.4k in 31 calls.

`makeFlock(G, kind, n, o)` makes many of one kind in three draw calls. It returns `{ group, u, count, haze(m), pose(i, position, quaternion, flap = .2, scale = 1), hide(i), flash(i, k), commit(), dispose() }`. Call `commit()` once per frame.

```js
const f = makeFlock(G, 'moth', 30, { outside: true, bd });
G.engine.scene.add(f.group);
f.pose(0, pos, quat, 0.4); f.commit();
```

`shipGeometry(kind, { fine: false })` returns one BufferGeometry for your own shader, with `aPart` (0 hull, -1 port wing, 1 starboard wing). `SHIPS[kind]` holds `length, r, hard, parts, build(modelBuilder, o)`.

### The cutter's cockpit

`makeCockpit(G, { crew: false, env, sun })`, from `src/gfx/ships.js`. The eye is at the origin and looks along -z. About 17,300 triangles in 9 calls.

**Handles:**
- `root, u, hard { muzzleL muzzleR achterberg heater badge pie stick bell }`
- `dial(name, v)`: `'revs' 'steam' 'hum' 'heat' 'trim'`
- `lamp(name, k)`: `'badge' 'left' 'right' 'low' 'fire' 'note'`
- `balance(-1..1)`, `stick(x, y, fire)`, `throttle(k)`, `badge(k)`, `heater(on)`, `chart(k)`
- `look(yaw, pitch = 0)` turns Achterberg; `push(x, z = 0)` leans the seat
- `light(sun, lit = 1, k = 1)`, `update(dt)`, `dispose()`

```js
const c = makeCockpit(G);
G.engine.vmScene.add(c.root);
mode.vm = true;                                   // Game.draw then shows vmScene
Object.assign(G.engine.vmCamera, { near: 0.03, far: 12, fov: G.engine.camera.fov });
G.engine.vmCamera.updateProjectionMatrix();
c.dial('revs', 0.7); c.stick(x, y, firing); c.light(bd.sun, 1); c.update(dt);
```

### The title view: `src/ui/titlescene.js`

`new TitleScene(G)`, `update(dt)`, `draw()`, `dispose()`; `ready`, `still` and `sharp` can be read. It builds itself in small steps while the poster is up. It draws every other frame on low, and keeps the camera still with `settings.reduce`. After about 4 s of pictures slower than 100 ms it holds as a photograph, retaken only if the window or canvas changes. A tram passes every 58 s and a cutter every 71 s.

## Mode: tuning

### Tuning (`src/modes/tuning.js`)

The player's trade: a key on a peg, a strobe drum in front of you, a cable as thick as a tree behind it. The pattern on the disc runs left when the string is flat, right when it is sharp, and stands still when it is true. The player holds it still while brass louvres close round the outer rings, then does the same, finer, for the inner rings. Then the string sings.

```js
const r = await S.mode('tuning', { string: 4, at: 'string4', lesson: true });
```

| Option | Default | Meaning |
|---|---|---|
| `string` | | What the plate says: `4` gives STRING 4, `'BOURDON'` stays as it is. Also picks the note. |
| `at` | where the player is | The stand: a mark whose yaw looks at the string, `{ at: [x, y, z], ry }`, or what `placeStrobe()` returned. The player is moved there. |
| `reach` | 1.9 | Metres from the mark straight ahead to the middle of the string, the same as `tuningStand`. |
| `cable` | found or made | What `placeString()` returned, or anything with `sing(k, dt)`. Without it the mode takes the `placeString()` that stands at `reach`; if there is none it puts a sheath that can move over the building's own string. `r` (0.34) and `up` (to the roof) say how big that is. |
| `strobe` | found or made | What `placeStrobe()` returned. Without it: the one that stands on the mark, or a new one. |
| `kind` | `'string'` | `'pipe'`: an organ pipe. Same idea, smaller; the key is a hammer that taps a collar down (sharper) and up. |
| `frame` | | For a pipe: what `tuningPipe(b, { at, ry, live: true })` returned. The mode brings the collar and a small strobe, which hangs a quarter of a metre to the left of the pipe. |
| `lesson` | false | Teach it: one short hint at a time, a slower string. |
| `partials` | 2 | 1 or 2 rings: rough, then fine. |
| `drift` | 1 | How hard it tries to creep away while it is held. |
| `clamped` | | `true`, or the point `[x, y, z]` where something is holding the string. It will not come true. |
| `clock` | | Seconds. When they run out the string slips and you start again with a fifth more time. |
| `note` | by number | Hertz, or a name such as `'A2'`. A pipe is F#3. |
| `helper` | `'Dunnock'` | Who offers to finish it after three slips or 70 seconds. |
| `quick` | false | A finish of 1 s instead of 3.7 s, and nobody looks up. |
| `stay` | false | The view stays at the instrument, because another tuning follows at once. |
| `on` | | `fn(what, info)`: the moments below. |

It resolves with `{ cents, time, perfect, misses, helped }`: how far out it was left, seconds of work, never past true and never slipped, how often it slipped, whether somebody else finished it. A clamped string resolves with `{ clamped: true, time }` and leaves the player looking at the clamp.

| Moment | Info | When |
|---|---|---|
| `start` | | the key is on the peg |
| `near` | `{ cents }` | the pattern has all but stopped, first time |
| `over` | `{ n }` | turned past it |
| `stage` | `{ n }` | a ring has closed |
| `slip` | `{ n, why }` | it slipped: `'clock'`, `'tight'` or `'clamp'` |
| `offer` | | somebody offers to finish it |
| `true` | the result | it is true and starts to sing |

Time: the test pilot needs about 7 s of work for a string with two rings, 4 s with one ring, 9 s for a pipe, 11 s for a clamped string. Our estimate for a person is two and a half times that. Add 1 s to walk up and 5 s for the finale. Afterwards the player stands a metre behind the instrument, facing it.

**A stand in a level**

```js
import { stand, stringHole, placeString, placeStrobe } from '../modes/tuning.js';
// build(b, L)
stringHole(b, { at: [0, 0, -1.9], r: 0.34, up: 18 }); // the collar in the roof, and something solid to bump into
stand(b, { at: [0, 0, 0], ry: 0 }); // the iron step: the same numbers as the mark
L.mark('string4', 0, 0, 0, 0);
// setup(S, L)
placeString(L, { at: [0, 0, -1.9], r: 0.34, up: 18, n: 4 });
placeStrobe(L, { at: 'string4', string: 4 });
```

- `stand(b, { at, ry })` in build(): the step the strobe stands on, 2 m across, 13 cm high.
- `stringHole(b, { at, r, up, halo })` in build(): what the building keeps of a string that setup() will place. `halo` is the power of the light round the collar in the roof (26, 0 for none).
- `placeString(L, { at, r, up, n, ry, waves, rest })` in setup(): a whole string that can move. `at` is where it goes through the floor, `up` metres to the roof, `ry` which way its number faces, `waves` how many bellies it swings in (by length), `rest` how much it hums by itself (0.03). Returns it: `sing(0..1)`, `run(top)` sends a wave up (it stops at `top` metres if given), `point(y)` is a point on it in the world.
- `placeStrobe(L, { at, ry, string })` in setup(): the instrument, there from the start. `at` is the mark or `[x, y, z]`. Returns it. Once its string is true both globes stay softly lit, so the player can see from across the hall which ones are done.

It also works at a `tuningStand()` with an ordinary `string()`; then it needs nothing but the mark. Leave 1.2 m clear behind the player, and 1.1 m in front of a pipe. When the string sings the view looks up along it. If there is a gallery over the stand it leans out from under it, up to 1.75 m; a gallery wider than that over the stand hides the finale, so use `quick` there.

**A string that will not come**

```js
const r = await S.mode('tuning', { string: 9, at: 'string9', clamped: [4.3, 9, -8] });
```

It very nearly comes, groans, and throws the key back, three times, each time sooner. Then the view goes up the string, a wave runs to the clamp and stops there with a felt thud.

**A pipe**

```js
F.pipe = tuningPipe(b, { at: [2.2, 0, 17], ry: -0.6, live: true }); // build()
await S.mode('tuning', { kind: 'pipe', string: 'F SHARP', frame: F.pipe }); // the beat
```

**The String round** (duty board)

```js
jobs: { strings: (S, L) => stringRound(S, L, 'round') },
```

- `stringRound(S, L, mark, { seconds: 90 })`: eight practice strings on a carousel come round to one stand until the kettle boils. The kettle is the clock: it steams, rattles and whistles. A clean string, never past true, buys 4 more seconds, later fewer. Each string is a little livelier than the last. Ends in `S.jobDone({ key: 'strings', … })` and then resolves with `{ score, clean, medal }`. Gold at 10, silver at 7, bronze at 4.
- `placeRound(L, mark)` in setup(): the carousel, there from the start. Without it `stringRound` brings it. It wants flat floor 5 m ahead of the mark and 3.4 m wide.

**For testers:** `G.mode.tune` is the game while it runs (`state`, `stage`, `held` 0..1, `misses`, `cents`). `node tools/tunehands.mjs` has `hands`, `look`, `leave`, `again`, `rest`, `medals` and `try`; its first lines say how.

## Modes: valves and crane

### Valves: `S.mode('valves', o)`

A wind-chest with its cover open. Turn the pipes a quarter at a time to lead the wind from the main to the gauges. Hang the chest in `setup()`, so that it is there before and after:

```js
import { Chest } from '../modes/valves.js';
const chest = new Chest(L, { at: [31.6, 0, -30], ry: -Math.PI / 2, size: [5, 4], seed: 'jam', outlets: 2, leaks: 2,
  labels: ['SHUTTER\nTHREE', 'GALLERY'], others: ['LAVATORIES', 'TEA URN'], title: 'WIND CHEST 3' });
await S.use({ at: chest.front, label: 'Open the wind-chest', text: 'Find out what ails Shutter Three' });
const r = await S.mode('valves', { cabinet: chest, lesson: true, onDone: () => shutter.to(0, 6) });
```

**Room.** `at` is on the floor at the foot of the wall, under the middle of the chest; `ry` 0 faces +z. A mark works too: put it at the foot of the wall with the yaw of somebody looking at the chest. The chest is about 1.4 m wide for four fittings and 1.6 m for five, 2.3 m high with pipes up to 0.8 m above that, and 0.32 m deep. Keep 2 m clear in front and 0.5 m either side. It is solid by itself.

**Options for the puzzle** (give them to the `Chest`, or to the mode if it hangs its own):
- `at`, `ry`: where it hangs. Left out: on the wall ahead of the player.
- `size` [4, 3]: a lesson. [5, 4] is a job, [6, 4] the most anybody wants.
- `seed`: number or string. The same seed gives the same board, and every board can be solved.
- `outlets` 1 (1 to 3, 4 on a wide board), `labels`: their names, `\n` breaks a line.
- `leaks` 0, `others`: pipes that belong to somebody else and must stay dry, and their names.
- `rust` 0: fittings that will not turn. `oneway` 0: valves that pass wind only along the arrow. `cracked` 0: split fittings that leak. `blanks` 0.2: share of spare places left empty.
- `clock`: seconds allowed, on a real clock on the board. None if left out. More on Day shift, less on Graveyard.
- `title`: the plate. `note`: the handwritten tag, '' for none. `open` true: the cover stands open from the start. `selfLit` false: its lamp fails with the lights of the room.

**Options for the mode:**
- `cabinet`: a `Chest` that is there already.
- `lesson` true: explain it once, and nudge a little sooner.
- `onDone()`: as the needles go up, a good second before the mode lets go. Start the machine here. `show` [x, y, z]: glance at that before going back.
- `onWrong(label, n)`, `onTurn(n)`, `onLate(n)`.
- `helper` 'Fipple': who offers to finish it after a few failures; null for nobody.
- `leave` true: the player may step back with {crouch} and take it up again later.
- `keep` false: take away a chest the mode hung itself.

**Resolves** `{ time, turns, perfect, helped, late, left }`. `left` true means nothing was solved.

**Chest:** `.front` (for `S.use`), `.cover(open)`, `.main(on)`, `.solved`, `.names`, `.others`, `.dispose()`.

### Crane: `S.mode('crane', o)`

The overhead crane, worked from a glazed booth. Hang it in `setup()`:

```js
import { Crane } from '../modes/crane.js';
// build
gantryCrane(b, { at: [0, 0, -14], span: 34, h: 15, rails: 0 });
controlBooth(b, { at: [0, 6, 45.6], ry: Math.PI, w: 9, d: 4, under: 6, desk: false });
L.mark('booth', 0, 6, 45, 0);
// setup
S.crane = new Crane(L, { rail: [[-11, 15.6, -14], [11, 15.6, -14]], load: 'cutter' });
// beat
const r = await S.mode('crane', { crane: S.crane, booth: 'booth', lesson: true,
  onMiss: () => S.say('hook_miss'), onIdle: () => S.say('hook_idle'), onHit: () => S.say('hook_drop') });
```

**Room.**
- `rail` is the two ends of the trolley's travel at the top of the rails. For a `gantryCrane` at [x, 0, z] that is `[[x - span/2 + 6, h + 0.6, z], [x + span/2 - 6, h + 0.6, z]]`: six metres short of the legs, because the cutter sticks out that far.
- Best across the view, 20 to 45 m from the booth and 13 to 18 m up. The load hangs about 7 m below the rail and wants as much again to fall.
- A rail running away from the booth works too; the lever then goes away and back.
- `booth` faces the glass and is not more than 2.5 m from it. The mode steps up to the window and brings the desk, so build the booth with `desk: false`.
- The load is 11 m long and 6 m wide. Nothing is checked on its way along the rail.

**Options for the `Crane`** (or give them to the mode, which then hangs it):
- `rail`; `load` 'cutter' | 'crate' (a piano) | Object3D | `(modelBuilder) => build it`, long side along x, origin in the middle.
- `start` 0.1: where along the rail it waits, 0 to 1. `rope` 1.7: metres above the hook. `pool`: radius of the pool of light. `lamp` 1: its brightness.

**Options for the mode:**
- `crane`: one that hangs there already. If its load is down, it is winched up first.
- `booth`: mark, its name or [x, y, z, yaw]. Left out: where the player stands.
- `zone`: a box or [boxes]. A drop that lands in one counts, whoever is there.
- `targets` () => actors. Left out: every enemy still standing within 9 m of the line of the rail.
- `posts` true: those who ran drift back to where they stood. False: they go where they like.
- `drops` 1: how many good ones it takes. `reload` 2: sets how long after a drop the winch starts (about half this many seconds; the winching itself takes nearly two). `blast` 8: how far off people are knocked down, in metres.
- `lesson` true. `free` true: for visitors, anything may be dropped, step back with {use}. `leave` true: may step back unfinished with {use}.
- `helper` 'Achterberg': offers to do it after four misses; null for nobody.
- `onDrop(at, { hit, down, n })`, `onHit(down)`, `onMiss(n)`, `onLet()`, `onNotice(actor)`, `onIdle(n)` (first after 14 s without a drop).
- `hold` 2.6: time to enjoy it before the view goes back.

**Resolves** `{ drops, hits, down, time, helped, left }`. If somebody else puts all the targets down first, it ends by itself, so test `r.hits` if that matters. On an empty deck without a zone, any drop counts.

**Controls:** A and D, arrows or stick for the lever (W and S when the rail runs away), mouse wheel or right-drag for a lever that stays put. Fire or Enter lets go, also A or RT on a pad. Space, crouch or B is the brake.

**Afterwards** trolley and wreck stay, and the wreck is solid enough to hide behind. `crane.dispose()` takes them away. The player cannot be hurt or aimed at during the mode.

## Mode: turret

**TURRET (src/modes/turret.js): Battery Six**

A gun with two barrels, a seat that turns with it, and a lot of sky. Shots take time to arrive, so everything has to be led. The barrels heat up and the ring has weight. What can be lost is the battery (a gauge) and the lights of three streets, never a life.

*1. Making the place*

```js
import { makeBackdrop, sunIn } from '../gfx/backdrop.js';
import { gunHouse } from '../modes/turret/house.js';
import { Battery } from '../modes/turret/battery.js';

// in the level
ambient: [0.05, 0.042, 0.038],
sunShadow: { dir: sunIn('battery'), color: [1, 0.82, 0.58], power: 2.5, radius: 10 }, // 3.2 makes the brass glare
build(b, L) {
  L.backdrop = makeBackdrop(L.G, L, { view: 'battery' });
  const h = gunHouse(b, L, { at: [0, 0, 0], yaw: 0, door: 'open' });
  L.mark('foot', ...h.foot);
},
async setup(S, L) {
  L.six = new Battery(L, { at: [0, 0, 0], yaw: 0, rest: true });
},
```

`gunHouse(b, L, o)` returns `{ foot: [x, y, z, yaw] }`, the place to stand to climb in. Call it in build(). The drum is 11.2 m across and 8 m high; the ledge outside is 15 m across.
- `at`, `yaw`: where it stands and which way azimuth 0 faces. The doorway is opposite.
- `door`: 'open' leaves a hole 1.5 by 2.1 m for your own passage. Anything else fills it with a shut steel door.
- `name` ('gunhouse'), `label` ('Battery Six').
- `cell: false` if the level has already made a cell for it.

`new Battery(L, o)` is the gun, its cupola and its sky. Call it in setup() with the same `at` and `yaw`. It adds itself to the level and is disposed with it.
- `rest: true` if the Long Rest is coming, so that it is compiled behind the loading card.
- `dome: false` if the room has its own cupola.
- `six.light(i, k)`: district i has k (0 to 1) of its lamps, on the terrace you can see and on the tine.
- `six.addRest()`: the same as `rest: true`, later.

*2. Playing it*

```js
const r = await S.mode('turret', {
  house: L.six,
  waves: 'moths',
  lesson: true,
  onEvent: (name, info) => (name === 'wave' ? S.say('w3.moths') : undefined), // use your own line ids
});
```

Options
- `house`: the Battery. Without one, the mode makes its own at `at` and `yaw` and takes it away again; it then compiles as it starts, which shows.
- `waves`: 'drill' | 'moths' | 'bombers' | 'tenders' | 'rest', a list of those, or a list of entries (section 4). Default 'moths'.
- `survival: true`: waves without end, each a little quicker, the Long Rest every tenth. Over when the battery is lost.
- `lesson: true`: teaches the handles, the lead and the vent, once each, when they are wanted.
- `onEvent(name, info)`: see section 3.
- `enter` (1.1) and `leave` (0.9): seconds to get into and out of the seat.
- `lost`: streets already dark when it begins, any of ['candlewick', 'tallow', 'reedham'].
- `stay: true`: an empty sky is not the end. The event `ready` says so (with the result so far), `G.mode.T.more(waves)` goes on in the same seat,
  `G.mode.T.up()` gets the player out of it, and only then does `S.mode` resolve. src/levels/w3/seat.js does this for four beats running.
- While it runs, `G.mode.T.empty = true` stops the hoist: the gun only clicks (event `empty`, once a pull) and the battery cannot be lost.
- `seed`: for the chances it takes.

Resolves with `{ won, score, hits, shots, accuracy, streak, kills, lost, dark, wave, fails, helped }`
- `streak` is the longest; `lost` is a number of streets and `dark` their names; `wave` is how many were reached.
- `helped` is true if Bao finished one. Survival always resolves `won: false`.

Losing: when the battery is gone the picture fades and the wave starts again in about 0.7 s, kinder each time, with the streets as they were when the wave began. After three losses the player may hold {use} to let Bao finish that wave.

Difficulty: the lead mark is full on Day, slightly fainter on Swing, absent on Graveyard.

Music: the mode sets the score from each wave's `music`, 'work' after a cleared wave, and silence when the Long Rest arrives. It leaves the last one playing, so set your own afterwards.

Controls: mouse, stick, finger or arrow keys aim; {fire} or jump fires both barrels; {reload} vents for two seconds; {aim} looks closer; {use}, or rocking the gun, frees a jammed ring.

*3. Events*

If `onEvent` returns a promise for `wave`, `say`, `clear` or `retry`, nothing more comes out of the dust until it is kept. Promises from other events are ignored.

- `seated {}`: in the seat, hands on the handles
- `wave { name, n, left }`: a wave begins; left: { moth: 15 }
- `clear { name, n, accuracy, hurts, bonus, score }`: it is over
- `call { kind, n, az, el }`: a glint in the dust, before anything can be hit
- `enter { kind, n }`: they are on their way
- `say { id }`: a { t, say } entry in the script
- `first {}`: the first shot of all
- `hit { kind, hp }`, `swallow { kind }`: damaged; the felt ate the shot
- `down { kind, left, streak, points, how }`: how: 'dive' is a moth caught on its way in
- `multi { n }`, `streak { n, mult }`: three in quick succession; every fifth in a row
- `miss { n }`, `idle {}`: n shots in a row hit nothing; nothing fired for nine seconds
- `again { kind }`, `through { kind }`: a drogue comes round again; a bomber got past
- `peel { side }`: a moth has started its dive
- `pink {}`, `overheat {}`, `vent { heat }`: the barrels
- `hurt { kind, battery }`: kind: 'dart' | 'mine' | 'mute'
- `jam {}`, `free {}`: the ring
- `near`, `latch`, `dark`: `{ street, name, district }`, and `lost` on `dark`; a tender arrives, drinks, and the street is out
- `lit { street, name }`: the lamps are back
- `rest { phase, … }`: appear, silence, breathe { order }, tell { n } (it opens in a second), lid { n, left }, lidmiss { n }, done (it folds and turns), gone
- `lost {}`, `retry { n, wave }`, `offer { n }`, `helped {}`: the battery gave out; again; Bao offers; Bao has it
- `moon {}`: the gun has swung past Tacet
- `over { …the result }`

*4. Waves as data (src/modes/turret/waves.js)*

A script is a flat list. `t` is seconds after the wave began or the last gate opened. Places are bearings from the gun, [azimuth, elevation, metres], in degrees: azimuth 0 is straight out, positive is left.

```js
[
  { wave: 'mine', breath: 2, music: 'fight' },          // a new wave, and where a lost battery goes back to
  { t: 0, say: 'moths_left' },                          // the event 'say'
  { t: 0, call: 'moths', from: [40, 27, 2700], n: 4 },  // a glint and the event 'call'
  { t: 2.8, kind: 'moth', n: 4, from: [40, 27, 2500], at: [24, 18, 400], pack: 1, every: 2.6, side: 1 },
  { gate: 1, breath: 1.6 },                             // wait until one is left, then the clock starts at 0 again
  { t: 0, kind: 'tender', from: [-30, 7, 2700], to: 'candlewick', speed: 60 },
]
```

- drogue: from, to, speed, hp
- moth: n, from, at (where they gather), pack (how many dive at once), every (seconds), side (1 left, -1 right, 0 either)
- bomber: n, from, to, speed
- tender: from, to (a street), speed, hp
- mine: n, from, spread [az, el, metres], speed. Only the light in the middle counts.
- rest: from, at, order (lids 1 to 6 from the bow), open (seconds), hp

Exports: `drill`, `moths`, `bombers`, `tenders`, `rest`, `SCRIPTS`, `STREETS` (candlewick is district 8, reedham 9, tallow 10), `scriptOf(waves)`, `survival(k)`.

The endless side job:

```js
async survival(S, L) {
  const r = await S.mode('turret', { house: L.six, survival: true });
  S.jobDone({ score: r.score, note: `${r.wave} waves`, won: true });
}
```

*5. Trying it*

- `node tools/play.mjs --mod ../../tools/turretroom.js --beat moths --until bombers` plays one variant. Beats: drill, moths, bombers, tenders, rest, alone. `--job survival` for the endless one. Each beat ends its level.
- `node tools/gunhands.mjs [mouse|touch|keys|pad] [leave] [--shots dir]` works the gun with each kind of hand, and leaves half way.

## Mode: flight

FLIGHT (src/modes/flight.js)

  const r = await S.mode('flight', { path: 'dissent', lesson: true, onEvent: (name, info) => { … } });

The cutter, four kilometres of open air between two cities, and Achterberg. It needs no room and no marks. It has its own sky, scenes and cockpit; the level is neither drawn nor touched while it runs. Start it from anywhere, best from behind a fade. It opens out of whatever colour the screen is covered with, or out of dust.

Build it behind the loading card. The first flight of a level should be prepared in setup(S, L), with the same course, path, from and to:
  import { prepare } from '../modes/flight.js';
  await prepare(S.G, L, { path: 'dissent', from: 'drop', to: 'coupler2' });
S.mode('flight', …) then starts at once. One flight per level can be kept ready. Unused, it is thrown away with the level.

OPTIONS
  path      'dissent' | 'loyal'. Default: the player's own path, else 'dissent'
  course    'dissent' | 'loyal' | 'tour' | 'picket', or a list of your own (see below)
  from, to  ids of pieces: start at one, stop after another. An id that is not on the course throws an error that lists the ids
              dissent: drop open coupler1 coupler2 door narrows coupler3 coupler4 tram chase gate squeeze
              loyal:   drop open coupler1 coupler2 narrows coupler3 coupler4 tram quarry gate squeeze
              tour:    drop open tram streets
  endless   true: the picket round for ever, with a score (same as course: 'picket')
  lesson    true: short hints, once each, when they are wanted
  card      false: the tone card in the tram has been taken already
  help      false: never offer to let Achterberg fly a bit (offered after three mishaps in one place; hold {use})
  hold      true: leave the screen covered at the end (dust, or black inside the intake) until the level calls S.fade(0, sec) or the next flight begins
  outside   true: begin with the outside view
  onEvent   (name, info) => …   The mode says nothing itself: all talk is the level's, hung on these

EVENTS
  drop {}  out {}  fly {}            let go of the rail; clear of the hull; the engine has caught and the stick is yours
  piece { id }                       a piece begins; this is also the checkpoint
  approach { n, how }                a coupler ahead; n already gone; how: clamps tunnel hammer shutters
  clamp { left }  coupler { n, how } a clamp off; the n-th coupler broken
  dark {}                            lamps go out down one side and the trams stop (dissent, after the second coupler)
  guard { n, want }  bomber { n }    loyal: a coupler to keep and how many bombers to stop; one is on its way
  muffled { weight, limit }          loyal: a soft weight has landed (eight silence a coupler)
  kept { n }  lost { n, how }        loyal: the coupler is safe, or silent
  again { n, how }                   flew past a coupler and is brought round for the n-th time
  door { pos }                       the safety curtain is down, and the way out is on the left (dissent)
  company { kind }                   somebody has come after you: verger or moth
  tram { pos }  card {}              the old number nine is near; the tone card is aboard
  chase {}  overshoot { n }  twice {}  choice { who, pos }  saved { who }  left { who }      Captain Stroud
  quarry {}  lined { who, pos }  shot { who }  spared { who }                                Obuya
  squeeze { every }  through { n }  shutter { pos }  in {}                                   the hammers, the intake
  fail { why, n, line }              why: paint, hammer or shutter; line: 0, 1 or 2, never the same twice running
  hit { why, paint }  near {}  idle {}  good {}  help { n }                                  small talk, well spaced out
  over { score, medal }              picket only

The shot at Obuya. Return nothing from 'lined' and the player answers by firing within nine seconds, or by not firing. Return a promise of 'shoot' or 'spare' to ask it out loud. While the question is open his ship cannot be hurt. After 'shoot' the player still has to pull the trigger within seven seconds, or he is away all the same.
  onEvent: (name) => name === 'lined' ? askThePlayer().then((i) => (i === 0 ? 'shoot' : 'spare')) : undefined
(askThePlayer stands for whatever the level uses to put a choice on the screen.)

RESOLVES WITH
  { win, time, score, shots, hits, down, clappers, spared (true, false, or null if it did not come up), stroud ('saved', 'left', null), card, couplers (broken), kept, lost, falls, checkpoints, rounds, medal }
win is always true: a fall goes back to the last checkpoint in under two seconds. medal is for picket only: bronze 200, silver 600, gold 1500.

CONTROLS
  mouse  look to steer, fire, hold aim to lock and let go to throw, W or Shift boost, S or C brake, A and D slide, V outside view
  keys   arrows steer, Space fires, F locks
  pad    either stick, RT fire, LT lock, A boost, B brake, bumpers slide, Y view
  touch  left thumb steers, dragging looks, four buttons; the lock throws by itself when the rings close

ONE FLIGHT IN SEVERAL BEATS, each a checkpoint that can be saved. Give `hold` to every part except the last.
  beat 1:  await S.mode('flight', { path: 'dissent', to: 'coupler2', hold: true, lesson: true, onEvent });
  beat 2:  await S.mode('flight', { path: 'dissent', from: 'door', to: 'coupler4', hold: true, onEvent });
  beat 3:  const { stroud } = await S.mode('flight', { path: 'dissent', from: 'tram', onEvent });

DUTY BOARD
  const r = await S.mode('flight', { endless: true });
  await S.jobDone({ key: 'picket', title: 'Picket', score: r.score, unit: 'points', medal: r.medal });

THE FOUR COUPLERS (how)
  clamps    knock off four clamps, then hit the red cap under the lid
  tunnel    through a trunk with two fans turning in it, shoot the cap, out through where it was
  hammer    the cap is above a slot with felt hammers sweeping through it
  shutters  the cap is behind shutters that open on the beat
On the loyal path the same four are defended against bombers. If you fly past a coupler before it is done, you are brought round again.

A COURSE OF YOUR OWN is a list, flown from top to bottom. Metres. x is across the Gap, y is up.
  [ { leg: { seed: 'out', width: 760 } },
    { id: 'open', piece: 'run', len: 2200, w: 46, path: [[0, 60], [-120, 10], [60, -40]],
      dress: ['bollards', { washing: 90 }], foes: [{ at: 300, kind: 'moth', n: 5, every: 0.3 }] },
    { id: 'c1', piece: 'coupler', how: 'clamps' } ]
  leg    a new stretch of the Gap, entered through dust. seed, width (470 to 760 are used), cranes, wires, wrecks, haze, dark: true (lamps out on the left)
  any piece   id, piece, len, w (half-width of the clear air), path [[x, y, how far along 0 to 1]], dress, only: 'dissent' or 'loyal'
  dress  'bollards', { frames: spacing }, { washing: spacing }, { hoops: spacing }
  run       foes [{ at, kind: 'moth' | 'verger', n, every }], hints [{ at, text, sec }] (shown with lesson), calm: true sends everybody home
  drop      hangs on a rail until {use}, fire or jump, or seven seconds, then falls through the hull
  tram      the wrecked tram and the card; side: -1 or 1
  coupler   how; foes: Vergers that come along; dissent: true to knock it out even on the loyal path
  chase, quarry, squeeze, door, patrol     need nothing but an id
Two couplers per stretch is what has been tested. End a course with `squeeze` to finish inside the intake.

TOOLS
  node tools/play.mjs --mod ../../tools/flightroom.js --beat dissent --sec 900 --tier low --size 640x360 --sheet /tmp/x.png
      beats: dissent loyal leave quarry tour picket wait. Job: picket. Add --until wait to stop after the last flight.
      --eval "G.flight = { from: 'chase', to: 'chase' }" adds options to every flight, so name one beat and --until the next.
      prepare: true builds the flight behind the loading card. ask: 'shoot' or 'spare' answers the question out loud.
  node tools/flightshot.mjs --o '{"from":"squeeze","to":"squeeze"}' --at '3 through#1+0.2 shutter+2' --out /tmp/x.png
      photographs any moment by the event that has just happened, plus seconds
  node tools/flighthands.mjs [mouse|touch|keys|pad]
      flies the first stretch with real input events for each kind of hand
A run that takes no pictures simulates faster than a flight can be built, so its clock can run out before the flight begins. Use prepare, or take a sheet.

## Mode: command

### COMMAND: the plot table (src/modes/command.js)

Quiet ships cross the chart toward the two tines. Five batteries fire by themselves, as fast as they have wind. Twelve measures of wind are shared between GUNS, SHUTTERS, REPAIR and TRIM on four linked sliders. A clean run takes about four minutes; a failure in phase three adds about two.

**`placeTable(L, { frame })`**: call it in `setup()`. It puts the lit chart on the table so that it is alive before anybody commands from it, compiles its shaders behind the loading card, and sets `L.plot`. `frame` is `{ x, y, z, ry }`, the middle of the glass with its near side toward +z turned by `ry`. `plotTable(b, …).chart` and `buildBridge(…).plot.chart` are such frames. It is disposed with the level.

**`S.mode('command', options)`**: runs the battle and resolves when it is won.

```js
import { placeTable } from '../modes/command.js';
// build():  this.F = buildBridge(b, L, …)
// setup():
placeTable(L, { frame: this.F.plot.chart });
// in a beat:
const r = await S.mode('command', {
  lesson: true,
  dark: true,
  onEvent: (what, e) => {
    if (what === 'let_go') { S.say('w5.something'); return true; } // true: the bridge does not say its own line
  },
});
if (r.let) S.flag('letGo', r.let);
```
(`S.say` and `S.flag` stand for whatever the level uses.)

Options:
- `phases`: `['lesson', 'two', 'let']` (default, all three), any part of that, or data shaped like `PHASES` in command/plan.js.
- `lesson`: true teaches it, one hint at a time (Guns, calling a ship, Shutters, Repair, Trim), and the battle crawls while a hint waits. Default: true on the first try of `'lesson'`.
- `frame`: only if `placeTable()` was not called.
- `onEvent(what, info)`: everything that happens. Return true to keep the bridge from saying its own fallback line.
- `hard`: 0, 1 or 2. Default: the player's shift.
- `helper`: who offers to take the table after three failures in one phase. Default `'Obuya'`. Touching anything takes it back.
- `stay`: true does not give the camera back at the end, for a scene that follows straight away.
- `dark`: true leaves lost districts dark in the window afterwards.
- `skill`: 0 to 1, how well `auto()` plays. Default 0.75.

Result: `{ win: true, lost: ['Saltbox', …], let: 'Far Mending' | null, stars: 1..3, time, tries, helped, score }`. `lost` includes the one let go. `tries` counts failures. `score` is 8 minus the districts lost. A failed phase starts again after 1.25 s, kinder each time, so the mode only ever resolves with a win.

Stars:
- 3: first try, nobody ever dark but the one let go, and the big one stopped short of the Yoke.
- 2: at most one failure and at most two other districts still dark at the end.
- 1: anything else, or somebody else finished it.

Controls:
- Drag a slider, press on its track, or use the wheel over it.
- Tap a ship: one more battery on it (two or more count double). Tap a battery and then a ship: that battery, that ship. Tap a battery twice: it chooses for itself again.
- Tap a dark battery or a hurt district: mend that first.
- Keys: 1 to 5 pick a battery; hold {use} on a slider and press up or down.
- Pad: hold {jump} on a slider and push up or down.

Events (`side` is -1 left, 1 right, 0 middle):

| event | info |
|---|---|
| phase | index, of, phase, title, again (how much kinder; 0 the first time) |
| wave | count, from ('ahead', 'left', 'underneath', …), kinds, big, last, phase |
| contact | id, kind ('moths', 'bombers', 'tender', 'big'), count, to, c |
| empty | use, to (a slider ran dry because another took its wind) |
| aim, free | battery, word ('Three'), kind, id |
| cross | id, kind, words (two or more batteries on one ship) |
| ship | c, left (one ship of a group is down) |
| down, big_down | id, kind, left, cross |
| big_moves | (none) it has fed and is coming for the Yoke |
| shrugged | name, side, id, again (shutters turned bombers away) |
| latched | name, side, id |
| pried | name, side, id, left |
| through | kind, name, side, yoke (goes on past a dark district) |
| battery_hit, battery_out | battery, word, lamps, side |
| battery_back, lamp | battery, word, thing, lamps; for a district: name, i, thing, lamps |
| district_hit | name, side, lamps, by |
| district_lost | name, i, side, doors, note, by, lost |
| district_back | name, i, thing, lamps |
| yoke_hit | lamps |
| blind | side (shutters fully shut, guns there cannot see) |
| choice | names, a, b, doors, notes (two place cards are up, 9 s to pick) |
| kept | name, i, asked (false: nobody chose in time) |
| let_go | name, i, side, doors, note, lost |
| open | (none) the big one is feeding and can be hit |
| reach | word or null (only that battery can hit the big one) |
| last | left, 6 to 1 |
| phase_won | index, of, lost |
| won | stars, lost, time |
| failed | tries, ease, phase |
| again | tries |
| helped | (none) the helper has the table |
| glance | sec (everybody looks up at the window for that long; a good moment to talk) |
| shut_mouth | (none) internal, ignore |

Room: a plotTable of radius 1.25, nothing taller than the table within 1.4 m on the near side, and the window beyond it. With `makeBackdrop(G, L, { view: 'bridge' })` the window shows guns flashing, districts going dark and the big ship. Without a backdrop it plays the same.

Testing:
- tools/tableroom.js has the beats lesson, two, let, whole, lose, end. `?room=small` is a quick room; `?t=seconds&phase=let` sets the moment for the `lab()` photo hook.
- `node tools/tablehands.mjs [mouse|touch|keys|pad|leave|offer]` uses real input.
- `node tools/command-sim.mjs [games] [--all] [--static]` plays without a page. Run `--static` after any change to the numbers.

## Mode: strike

**The desk: strike** (src/modes/strike.js, src/modes/strike/)

```js
import { placeDesk, strikeShow } from '../modes/strike.js';
```

**placeDesk(G, L, frames, { as: 'shut' | 'ready', tea: true })** goes in the level's setup.
- `frames` is what `strikeDesk(b, { live: true })` or `buildBridge(b, L, { live: true }).strike` gave back.
- It sets `L.strikeDesk`. The moving parts then stand on the desk whether anybody is playing or not.
- 'shut' has the glass down. 'ready' is how Watch 8 finds it: glass open, stop drawn, the other key turned.
- `L.strikeDesk.put('shut' | 'ready')` sets it again. After the proving the lever, stop and glass go home by themselves, but the two keys stay turned; use `put('shut')` for a later visit.
- For Watch 5 give the backdrop its rock: `makeBackdrop(G, L, { view: 'bridge', rock: true })`.

**Watch 5**

```js
const r = await S.mode('strike', { proving: true, partner: 'ambry', lesson: true });
// { win: true, score: 0.4..1, drops }
```

Turn a key while somebody turns the other and counts, lift the glass, draw the stop, pull the lever. Then forty seconds in which nobody has to do anything. It resolves a second too long after the note has gone. About a minute and a half in all.

- `partner`: a name from src/story/cast.js, or null (the other key is then turned already).
  - Stand them at (1.16, 0, 0.3) in the desk's axes, yaw 0.95. In those axes x runs along the desk, y is up from the top of the steps, z is toward the operator.
  - They put their own left hand on the key. Anybody more than 0.3 m from that spot is put there at once.
  - With nobody of that name in the level, a white glove on a black sleeve does it, from `shoulder: { x, y, z }` (default 1.08, 1.4, 0.5).
- `count`: the three things that are said, default `['One.', 'Two.', 'Three.']`.
- `lesson`: two short hints, the first time.
- `text`: other names for the handles, `{ key, glass, stop, lever }`.
- `on`: `{ step(name), count(n), again(drops), idle(n) }`. Step names are key, glass, stop, charge, lever, note, over. `idle` comes when nobody has touched anything for about fifteen seconds.
- Letting go of the key during the count starts the count again. After three times, or on the Day shift, it carries on where it was. After five the partner finishes it.

**Watch 8**

```js
const how = await S.mode('strike', { final: true, cards: save.data.tones.length }); // 'strike' | 'mute' | 'turn'
const show = strikeShow(G, L, how);
let t = 0;
const run = L.add({ update: (dt) => show.set((t += dt) / show.sec) });
await S.until(() => t >= show.sec);
L.remove(run);
show.dispose();
```

The player walks about freely with empty hands and may take hold of anything. Letting go gives the view back after 1.7 s, or as soon as they walk.
- Strike: their key, then the lever.
- Mute: the pitch key, down into the yoke.
- Turn: the little door, six cards one by one, then the lyre turned round.
- With fewer than six cards the door opens on empty slots and says how many there are.

Nothing nudges. It resolves at the detent, with the hand still on it.

- `jam`: 'key' (their pitch key, default) or 'pipe' (the B flat, thick end down). WATCHES.md and the script text differ on this, so both work.
- `text`: `{ few: 'A slot for punched cards. It wants six. You have {n}.', key, lever, jam, door, card, lyre }`.
- `on`: `{ touch(name), leave(name), card(i), few(n) }`.

**strikeShow(G, L, kind, o)** → `{ set(k), sec, dispose() }`
- `kind` is 'proving' (40 s), 'strike' (42 s), 'mute' (17 s) or 'turn' (36 s). `k` goes 0 to 1.
- Call it straight after the mode and it takes the picture over from the hand on the lever without a cut.
- For the three endings it owns the camera, the letterbox and the holster until `dispose()`. `o.view: false` leaves the camera to you; `o.sound: false` is silent.
- What it has done outside stays done when it has finished. `dispose()` before the end puts everything back. Opening the mode again, or starting another show, also puts everything back first.
- Strike: the moon's towns go out by districts from one side to the other, white, then no moon.
- Mute: the city's lamps go out along the Gap and come back; the tines are still.
- Turn: the dust stands in figures, then makes way, and at about 20 s one window lights on the dark side.

**Trying it**

```
node tools/play.mjs --mod ../../tools/strikeroom.js --beat proving|alone|final|pipe|few|show|away --pick strike|mute|turn --sec 90
node tools/strikehands.mjs mouse|touch|keys|pad [--proving|--final]
```

`?room=bridge` on the module path uses the real bridge.
