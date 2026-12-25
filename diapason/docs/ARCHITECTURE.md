# How Diapason is put together

Plain ES modules, Three.js r170 (vendored), no build step, no audio files. Everything you see and hear is made in code; the only
pictures are two kinds the game made itself, the portraits and the finished light (see the README).

```
src/core     engine (renderer, tiers), card (what can this graphics card do?), pace (sharpness that follows the machine),
             brink (a phone whose page died gets a plainer picture), input, save, util
src/gfx      builder, materials, texgen, signs, kit + decks (architecture), bake, post, fx, backdrop, ships
src/world    level, physics, nav, doors, mover, script
src/actors   player, weapons, combat, actor (base), body + looks, enemies, npc
src/audio    audio (mixer, effects, ambience), voice, music
src/story    cast, talk, cine, text
src/ui       hud, menus, touch, portraits
src/modes    turret, flight, command, strike, tuning, valves
src/levels   index, hub, w1..w8, sim
tools        serve, lab + shot (look at one level), bot + play (play the real game headless)
```

## Units and axes

Metres, seconds, radians. y up. **Yaw 0 looks toward -z**; positive yaw turns left. Forward for yaw `a` is `(-sin a, -cos a)` in (x, z). Colours are linear HDR in shaders, hex/palette names in builders.

## G, the game (`src/game.js`)

`G.engine G.input G.save G.settings G.events G.audio G.music G.fx G.player G.combat G.weapons G.hud G.menus G.talk G.cine G.level G.script G.mode`

- `G.state`: `boot title loading play pause dead slip`. `G.time` is play time and stops when paused. `G.real` never stops.
- `G.speed` slow motion multiplier. `G.freeze(sec)` hit-stop.
- `G.goto(levelId, beat, {args})`, `G.tour(levelId)` (free roam), `G.touring`, `G.sideJob(levelId, name, args)`, `G.side`, `G.restart()`, `G.endShift(o)`, `G.checkpoint(level, beat)`, `G.tally()` (this shift's `{time,shots,hits,kills,deaths,breaks,accuracy}`).
- Save: `G.save.data` = `{chapter (Watches finished 0..8), unlocked (highest playable), rank, scrip, path:'dissent'|'loyal'|null, flags, tones:[levelIds], up:{}, stats, best:{}, ending, seen:[endings], difficulty:0|1|2, at, shift}`; `G.save.flag(k,v)`, `G.save.write()`.
- `G.spawnEnemy(kind, mark, o)`, `G.spawnNPC(who, mark, o)`, `G.runMode(name, o)` (Promise of its result).
- Events on `G.events`: `state {now,was}`, `beat id`, `hit {actor|target,part,dmg,kill}`, `down {actor,hit}`, `died hit`, `alert name`, `door {id,locked}`, `mode name|null`, `beat-tick n` (music beat), `settings`, `device`, `checkpoint`.
- Order inside `tick(dt)`: input, script, mode, player, weapons, combat, level (all things and actors), cine, talk, fx, hud, then menus, audio, music.
- Call other systems with optional chaining where they might be missing in the lab: `G.audio?.play?.('x')`.

## Levels (`src/world/level.js`)

```js
export default {
  title, seed, start: 'markName',
  ambient: [r,g,b], sky: [r,g,b] | [[up],[down]] | null, fog: { color:[r,g,b], density }, sunShadow: { dir, color, power, radius } | null,
  bake: { rays, cell, probe }, nav: true, music: 'calm', killY: -30,
  build(b, L) { /* static geometry only: runs once, then the light is baked */ },
  async setup(S, L) { /* everything that moves or can change; runs at every start and every restart */ },
  beats: [ { id, at: 'mark', async skip(S, L) {}, async run(S, L) {} }, … ],
  async tour(S, L) { /* free roam, no fighting, every toy working; never returns */ },
  jobs: { async name(S, L) { /* optional side job off the duty board; ends with S.jobDone({...}) */ } },
};
```

- `build` must be pure: no reading the save, no G state. `L.mark(name,x,y,z,yaw)`, `L.zone(name,[x0,y0,z0,x1,y1,z1])`, `L.cell(...)`, `L.portal(...)` go here.
- A restart keeps the building and calls `L.reset()` (drops actors, things, uses, targets, doors, dynamic colliders), then `setup`, then for each earlier beat its `skip`, then the current beat's `run`.
  So: **whatever a beat changes permanently, its `skip` must reproduce instantly** (doors unlocked, geometry moved). Weapons come back with the checkpoint; if a beat
  hands one over, let its `skip` call `S.issue('carbine')`, which gives it only to somebody who has not got it (a test that starts half way, for instance).
- `L.backdrop = { scene, camera, scale, origin, visible, update(dt) }` is drawn first at its own scale. Make it with `gfx/backdrop.js` in `build` or `setup`. Cells that can see outside need `sky: true`.
- Lists: `L.actors` (addActor/dropActor), `L.things` (add/remove; needs `update(dt)`, optional `root`, `dispose`), `L.targets` (addTarget: `{pos, r|box, hp, team, onHit, onBreak, surf}`), `L.uses` (use `addUse(L, {pos|follow, label, hold, reach, when, fn, once, locked})` from `world/script.js`), `L.doors` (Map).
- `L.setAlert('green'|'amber'|'red')`, `L.setPower(cell|'all', 0..1)`, `L.flash(x,y,z,color,power,range,life)`.
- `L.light(u, x,y,z)` lights a moving object's uniforms from the baked probes. Do it every frame for things that move.
- `new Mover(L, {at, ry, build(b), cols:[{c,h}]})` (`world/mover.js`): lifts, crane loads. `await m.moveTo([x,y,z], sec, {ry, ease})`. Riders are carried.
- `G.player.wind` (Vector3, m/s) pushes the player about without their consent; `gravity`, `speedK`, `frozen` and `active` do what they say. All reset at a restart.
- Uses with `hold` may add `keep: true` (progress survives letting go) and `onHold(k, dt)` (turn the crank while they hold).

## Building (`src/gfx/builder.js`, `src/gfx/kit.js`, `src/gfx/decks/*.js`)

`Builder` primitives, all `(material, options)`: `box lathe cyl sphere torus sweep tube extrude quad mesh`, plus `glow(shape,o)`, `screen(o)`, `wall(o)` (invisible collider), `light(o)`.
Common options: `at:[x,y,z]` bottom-centre, `ry|rot`, `tint`, `gloss`, `solid` (collider too), `seg` (longest edge; light lives on vertices), `bevel`, `skip:'y- z-'`. Read the header comments; they are the reference.
Materials: enamel panel steel brass iron rubber terrazzo tile tread grate walnut leather cloth corrugated carpet foam hull plate glass.
Tints: white bone cream ivory celadon bottle deepgreen oxide oxblood rust ochre mustard ink soot slate fog felt feltdark sky coral.

`Plan(b, L)` lays out rooms on a grid and builds floor, walls, ceiling, lamps, colliders, cells, portals and door specs:
`p.room(name,{x:[a,b], z:[a,b], y, h, style, ceil:'vault'|'none', rise, sky, reverb, bare:'nesw', dress(b,r,ctx)})`, `p.link(a,b,{at,w,h,door:{type:'louvre'|'heavy',locked}|null,id})`, `p.window(room,side,{at,w,h,y0,light})`, `p.build()`.
Big or odd spaces are built by hand with the primitives: call `L.cell` and `L.portal` yourself. `b.inCell(name, fn)` chooses where geometry goes.
Props and styles are catalogued in `docs/KIT-FRONT.md` (concourse, bridge, crew rooms) and `docs/KIT-WORKS.md` (hangar, reactor, brig, gallery, hull, stringworks).

Budgets per level: 550k triangles total, 220k in any one view, 380k vertices, 130 draw calls per view, load under 5 s on this machine. Check with the numbers `tools/shot.mjs` prints.
Two surfaces must never share a plane (z-fighting). Nothing floats. Every edge a hand could touch has a bevel. Every wall says something: a sign, a pipe, a panel, wear.

**Things that move** are built with `ModelBuilder` (same primitives, one merged mesh, one draw call): `const b = new ModelBuilder(); …; new THREE.Mesh(b.geometry(), mats.actor(u, {}))`.
Its materials have no textures, so each brings its own colour (brass is brass, walnut is brown); `tint` replaces it. Names: `enamel steel brass iron rubber leather cloth felt skin glass walnut glowing hull plate`.

**Controls you can work by hand** (`src/world/toys.js`): `new Wheel(L,{at,ry,r,hold,keep,label,onTurn(k),onDone})`, `Lever({on,onThrow(on)})`, `Stop({text,onPull(out)})` (organ stop with a printed face),
`Button({tint,lit,onPress})`, `Gauge({r,text,value,red})` (set `.value`), `Lamp({tint,on})` (set `.on`). `at` is the point on the panel, +z faces the user. They light themselves, add their own prompt and are cleared at a restart. See them in `tools/toysroom.js`.
Have the player work one with `await S.work(wheel, { text: 'Open the valve' })`; `toy.use.locked = true` refuses (and says so), `toy.use.off = true` hides the prompt.
**Tone cards** (`src/world/card.js`): `placeCard(S, L, [x,y,z], {ry})` in `setup` puts this Watch's card on a surface and does the rest.

**The Quiet's way in** (`src/world/breach.js`): `breachPoint(b, L, id, {cell, at, ry, r})` in `build` after the wall exists, `new Breach(S, L, id)` in `setup`, then in a beat
`await br.open()` (frost, a circle of light, three polite knocks, the wall falls in, the head blooms: nine seconds), `await br.send(group, ['hush', ['stopper', {…}]])`,
`await br.drag()` (hauled back out), `await br.seal()` (blast shutter), and `br.set('open'|'sealed'|'hole'|'whole')` in a `skip`. See it in `tools/breachroom.js`.

Dialogue lives in `src/story/lines/<level>.js` as `export default { sceneName: [[who, text, opts?], …] }`; play it with `await S.talk(T.sceneName)`. Barks are in `src/story/barks.js`.

## Script (`src/world/script.js`)

`S.wait(sec)`, `S.until(fn)`, `S.event(name, fn)`, `S.say(who, text, {radio})`, `S.talk([[who,text],…])`, `S.bark`, `S.choose(prompt,[{id,text}])`,
`S.objective(text, at, {kind,up,note})`, `S.done()`, `S.reach(markOrZone,{text,r})`, `S.use({at,label,hold,text})`,
`S.spawn(group,[[kind,mark,opts],…])`, `S.alive(group)`, `S.clear(group|[groups],{text,left})`,
`S.door(id)`, `S.alert`, `S.music`, `S.power`, `S.sound(name, at, o)`, `S.shake`, `S.toast`, `S.hint(text,sec)`, `S.give(weapon,ammo)`, `S.fade(to,sec,color)`,
`S.ask({prompt, options, replies})` (asks, plays the reply, returns the id), `S.nag([[who,text],…], every)` (mutters while the player dawdles), `S.timer(label, sec)` → `{left, stop(), out}`,
`S.camera(keys,o)`, `S.scene(keys, lines, o)`, `S.npc(who, mark, o)`, `S.mode(name,o)`, `S.flag(k,v)`, `S.end({next, rank, notes})`, `S.args`.
The campaign's last shift ends with `S.end({ ending: 'strike'|'mute'|'turn', next: 'title', beat: 'desk' })`: Continue then goes back to that beat, so the other endings can be tried.

- Everything runs on game time. When the player leaves or restarts, pending waits never resolve, so code after an `await` can assume it is still wanted.
- Do not use setTimeout, Date or wall-clock time in gameplay.
- Keep the player doing something. No more than about 12 seconds of talk without a job to do, unless it is a scene.
- **The test pilot follows `S.goal`.** Any objective made with `reach`, `use` or `clear` can be completed by the bot. If you make your own, set `S.objective(text, at, {kind:'reach'|'use'|'fight'})`.

## Actors

`Actor` (`src/actors/actor.js`) moves on the nav grid: `goTo(p,{run,near,direct})`, `stop()`, `face(p|yaw)`, `look` (point for the head), `hurt(hit)`, `fall(hit)`, `remove()`; override `think(dt)`, `onHurt`, `onDown`, `armor(d,hit)`. Teams: `player crew verger quiet`. `G.combat.setHostile(a,b,on)`.
`actor.who` ties an NPC to its name in `story/cast.js`, so subtitles animate the right face and the voice comes from the right place.

**Body** (`src/actors/body.js`): `new Body(G, look, {team})` →
`root` (Object3D), `u` (actor uniforms), `update(dt, actor)`, `setHeld(kind|null)`, `aim(yaw,pitch)`, `play(clip,{loop,speed,hold})`, `flinch(hit,dmg)`, `fall(hit,actor)`, `rayHit(actor,o,d,max)` → `{t,part}` with parts `head body arm leg shield tank`,
`muzzle(out)`, `head(out)`, `dispose()`. It reads from the actor: `speed vel yaw pace crouch aiming talking look down downT`.

Make bodies with `makeBody(G, look, {team})` from `src/actors/bodies.js`; it picks a person (`body.js`, `looks.js`) or a machine (`machines.js`). Both have the same interface.
Clips for `play`: `idle talk sit type lean sleep drink wave salute point crank kneel throw reload melee stagger alert look carry getup shrug nod`. A clip a body does not have is ignored.
Gun models come from `src/gfx/guns.js`: `GUNS[kind] = { build(modelBuilder), muzzle, left }`, right-hand grip at the origin, barrel along -z. Kinds: `key carbine shutter bell reed chorus hush stopper muffler verger officer mortar`.
Anything that first appears mid-level should register a sample with `G.warmers.push((G, L) => [object3D])` so its shader is compiled while the loading card is up.

**Enemy kinds** (`src/actors/enemies.js`): `hush muffler stopper tick damper verger officer timpanist metronome`, bosses `grand rest`. `spawnEnemy(G, kind, mark, {group, patrol:[marks], asleep, alert:false, cover, hold:markOrRadius, ...})`.

## Combat (`src/actors/combat.js`)

`G.combat.shoot({from,dir,team,by,dmg,range,spread,falloff,kind,muzzle,push,pierce})`, `.fire({from,dir,speed,dmg,team,by,kind,look,gravity,bounce,blast,homing,target,onHit})` (moving shot), `.blast({at,r,dmg,team,by,push,kind})`, `.trace(p,d,o)`.
`hit = { dmg, dir, from, at, kind, by, team, push, part }`. Shot kinds (`kind`) name their look and sound: player `tone scatter bell reed chorus clapper ring key turret`, Quiet `hush stopper tick mine`, Vergers `verger officer mortar metronome`, `grand`.

## Weapons (`src/actors/weapons.js`)

`give(name, ammo)`, `has(name)`, `select(name)`, `holster(on)`, `list`, `cur`, `def(name)`, `ammo` (per weapon `{mag, spare}`), `grenades`, `heat`, `snapshot()`, `restore(k)`, `enter(L)`, `update(dt)`, `visible`.
Names: `key carbine shutter bell reed chorus`. Upgrades live in `save.data.up` as `{carbine:0..3, shutter:…, bell:…, reed:…, ring:…, vest:…, clapper:…}`.

## Effects (`src/gfx/fx.js`)

`tracer(from,to,kind,look)`, `impact(hit,kind)`, `burst(name,pos,{r,color,dir})`, `muzzle(pos,dir,kind)`, `ring(pos,{r,color,life,normal})`, `decal(kind,pos,normal,size)`, `smoke(pos,o)`, `sparks(pos,dir,n,color)`,
`steam(pos,dir,{rate,size})` → `{stop()}`, `beam(id,from,to,{color,w})` / `beam(id,null)`, `debris(pos,{n,mat,size,speed})`, `enter(L) reset() leave() update(dt)`. Draws `G.combat.shots` itself.

## Sound

`G.audio`: `unlock()`, `play(name,{vol,rate,pan})`, `at(name,pos,{vol,rate,range})`, `loop(id,name,pos|null,{vol,rate,range})` → `{set({pos,vol,rate}), stop(sec)}`, `step(surface,{vol,pan})`, `voice(who,text,{at,radio})` → `{dur, stop()}`,
`mix('play'|'pause'|'muffled'|'suit'|'silence')`, `stopLoops()`, `applySettings(s)`. Reverb follows `cell.reverb`: `room hall corridor hangar vast booth echo hull cabin`.
Ask for the sound you want by a sensible name even if it does not exist yet. Unknown names warn once in the console and are collected in `G.audio.missing`; the audio owner makes them.
`G.music`: `set(state)` with states `title calm hub work tense fight boss stealth suit bridge flight strike dead sad end silence`, `sting(name)` (`goal secret promote reveal down win`), `beat {bpm,phase,n}`.

## HUD (`src/ui/hud.js`) and menus (`src/ui/menus.js`)

`hud.objective(text,note)`, `marker(id,fn|null,{icon,label,kind})`, `prompt(text,progress 0..1|-1,locked)`, `subtitle(s|null)`, `choice(c|null)`, `toast(text,{icon,sec})`, `hint(text,sec)`, `hurt(angle|null,amt)`, `hit(kind)`, `boss(name|null,frac)`,
`timer(label|null,sec)`, `gauge(id,{label,value 0..1,warn}|null)`, `letterbox(on,skippable)`, `show(on)`, `reset()`, `draw()`, `update(dt)`, `applySettings(s)`.
`menus.title() loading(info) progress(p,s) pause() back() dead(hit) slip(o) → Promise close() update(dt) drawTitle()`.
Colours: ink `#17130f`, bone `#f3ead6`, cream `#ece2c9`, brass `#d9a441`, oxide `#c4573c`, celadon `#9fd8c2`, Quiet `#7f8fd6`. Titles in **Federo**, everything else in **Sofia Sans Semi Condensed**. Flat shapes, hairlines and rivets; no glass panels, no glow, no gradients behind text.

## Modes (`src/modes/<name>.js`)

```js
export async function create(G, L, o) {
  return { done /* Promise of the result */, update(dt), draw?(), dispose(), auto(dt, bot), lock: true|false, player: false, hideHands: true };
}
```
- `lock:false` frees the mouse for pointing at things. `player:true` leaves the player walking; otherwise `G.engine.camera` is the mode's and nobody else moves it.
- `src/modes/common.js` has what they share: `View` (glide the camera somewhere and back into the player's eyes) and `Cursor` (one pointer for mouse, finger, stick and arrow keys, with targets in the world).
- `draw()`, if there is one, runs just before each picture. `dispose()` may come at any moment (the player can leave): it must undo everything.
- `auto(dt, bot)` must play the mode well enough to finish it, through the same inputs a person uses. The automated playthrough depends on it.
- Everything works with mouse and keyboard, touch, and gamepad. Always offer a way to fail and retry without losing the Watch.

## Testing

From `diapason/`:

```
node tools/shot.mjs --mod ../src/levels/w1.js --out /tmp/x --tier low --cam name:x,y,z,yaw,pitch[,fov] --cam … [--alert red] [--size 960x540] [--eval "js"]
node tools/play.mjs --level w1 [--beat id] [--sec 240] [--mortal] [--pick id,id] [--until beat] [--shots dir --every 20] [--eval "js"] [--size 960x540]
node tools/play.mjs --level w1 --sheet /tmp/x/w1.png      # one labelled contact sheet of the whole playthrough
node tools/play.mjs --level w1 --die 3        # knocked out 3 s into every beat: every restart must come back clean
node tools/play.mjs --level w1 --tour --roam --sec 600   # blunders about and lists every place you can fall out of or get stuck in
node tools/play.mjs --level w6 --path loyal --chapter 5   # start with that much of the campaign behind you
node tools/play.mjs --level w3 --job survival
node tools/play.mjs --title --shots dir
node tools/loads.mjs                          # names the file that stops the game from loading, if one does (three seconds)
```
`shot` builds one level and photographs it from given cameras (no game loop). `play` runs the real game with the bot, without drawing except for `--shots`; it prints every beat, choice and fault, and exits non-zero on console errors.
In the page: `diapason` is `G`, `bot` is the test pilot, `await diapason.sim(sec)` runs time without drawing, `diapason.draw()` draws once.

This machine has four cores and software rendering, and others are using it too. Put many `--cam` in one run rather than starting many runs. Use `--tier low --size 960x540` unless you are judging materials. Keep each command under about a minute.
Look at every picture you take, and judge it as a stranger would.

## House rules

- Own your files. If a shared file needs something small, make the smallest additive edit and say so in your report; never reformat or restructure a file you do not own.
- Prettier style is applied for you afterwards; write normal readable code with short comments that say why.
- No new dependencies, no network, no data URIs of images or audio, no `eval`, no `alert/confirm/prompt`.
- Allocate nothing per frame in hot paths. Reuse vectors. Pool particles. No per-frame DOM writes unless the value changed.
- The number of lights in the scene never changes after load, and materials are never swapped, so shaders do not recompile during play.
- Let hands feel things: `G.player.shake(v)` and `kick(p, y)` rumble a gamepad and buzz a phone by themselves; elsewhere call `G.input.rumble(heavy, light, ms)`.
- Respect `G.settings`: `reduce` (reduced motion), `shake`, `subtitles`, `assist`, `hold`, `autofire`, `invert`, `sens`.
- Text on screen follows `docs/WORLD.md`. No em dashes in on-screen text.
- Finish with things working: run the game, read the console, look at the pictures.
