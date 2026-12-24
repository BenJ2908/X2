# The eight Watches, the hub and the side jobs

Each Watch is 6 to 10 minutes for a person. Every one has its own main verb, so no two play alike.
Beat ids in `code` are real: they are what the level file exports and what checkpoints store.
Sizes are metres. Coordinates: -z is "forward" when yaw is 0. Leave room to move, fighting spaces want 8 m sight lines minimum and
two ways round everything.

| # | File | Main verb | New toy | Rank after |
|---|---|---|---|---|
| 1 | `w1.js` | tune, then survive | pitch key, Ring, pressure carbine | Tuner, Second Class |
| 2 | `w2.js` | hold ground, run machinery | shutter gun, clappers | Tuner, First Class |
| 3 | `w3.js` | turret | bell-caster | Acting Gunner |
| 4 | `w4.js` | spacewalk, snipe, shelter | long reed | Sub-Cantor |
| 5 | `w5.js` | run the bridge, command a battle | the Console | Cantor of the Watch |
| 6 | `w6.js` | sneak, listen, choose | (key only at first) | none, or a commendation |
| 7 | `w7.js` | fly | the cutter | none |
| 8 | `w8.js` | everything, then decide | chorus | your answer |

Every level also exports `tour`: free roaming with no fighting and every toy working. The title screen's
**Visitor's pass** offers it for all decks from the first launch, so anyone can walk straight onto the bridge.

Each Watch hides one **tone card** (a brass punched card on a small stand, glinting, soft chime within 6 m). Using it sets
`save.data.tones` and plays Caesura's log for that Watch.

---

## 1 · Clock In (`w1`)

**Places.** Tram car (3 × 12), Yoke platform (12 × 26), punch hall with lockers and Dunnock's desk (9 × 14), tool crib behind a
bell-plate shutter, and the **String Hall**: 30 wide, 70 long, 24 high, a pit down the middle, twelve tension cables from
thick-as-a-leg to thick-as-an-oak rising out of the pit and through the roof, walkways at floor, +5 and +10, bridges between, capstans the size of cars, one
long window onto the Gap. A crawl duct joins the two sides below floor level.

- `tram` You stand in a small tram crossing the Gap. Look out both sides: tines lit like cities, Ottava, warm dust. The
  tannoy gives the safety induction. A squeak from under a bench: Fipple, dented. *Oil it* and it follows you. The car pulls in. (The car is still; the backdrop moves.)
- `punch` Platform, punch clock (put your card in, it stamps), locker, pitch key. Dunnock. He teaches **Ring**: ring the bell-plate and the crib shutter opens.
- `strings` Tune string 4 (taught), 7 (Dunnock talks while you work), then 9. Getting between them teaches stairs, bridges, the duct. Nine will not come true. There is something clamped to it. It is felt.
- `breach` Lights drop to amber, then a boring head in indigo comes through the end wall. Three empties. You have no gun: Ring staggers them, Dunnock is shouting about the crib. Inside, a pressure carbine on a rack.
- `shift` Fight along the hall with two crew who fire badly and shout well. Three groups, three directions, then Ticks off the ceiling.
- `snap` A Muffler and a Stopper hold the far gantry and cannot be reached. String 9 is fraying. *Hit it with the key.* It lets go: the cable whips the length of the hall, sweeps the gantry clean and drags the boring head back out through the hole; the blast shutter drops. **The big moment of the level.** Give it time, sound and dust.
- `tea` Dunnock pours tea into the lid. "There's nineteen minutes left on your shift."

*Tone card:* on a ledge behind the cable drums, visible from the second bridge, reached through the duct.

## 2 · Hazard Pay (`w2`)

**Places.** Service lift, crew lobby, **Swell Deck**: 64 × 100, 28 high, six cutters hung from overhead rails, galleries at +6 down both long sides, a glazed control booth, fuel carts,
tool chests, crane, painted floor lanes. The -z end is a wall of louvres forty metres wide, open to the dust behind a shimmering pressure curtain.

- `lift` Down with Achterberg, who is eating a pie. A hazard pay form to sign.
- `jam` Shutter Three has no wind. Open the wind-chest and route pressure (**valves** puzzle).
- `curtain` The Quiet's tender noses in through the curtain and drops its ramp. The quartermaster shoves a shutter gun at you and hides.
- `hold` Three shutters must be cranked shut by hand (hold Use, about 9 s each, interruptible, progress kept). Waves from the ramp, Ticks along the rails, flanks along the galleries.
- `hook` A Muffler squad is dug in behind the tender. From the booth, run the overhead crane (slide it along the rail, let go) and drop a cutter on them.
- `close` The tender is jamming the last shutter. Achterberg is in a hanging cutter with the engine lit. Knock off its three rail clamps while she burns. It shoves the tender out. Shutter. Silence.
- `sign` "You're all right, Forty. Don't tell anyone I said." Form countersigned.

*Tone card:* up on the crane gantry, along the rail.

## 3 · Battery Six (`w3`)

**Places.** Funicular up the outer tine, gunners' mess (they are all a bit deaf and shout), hoist room, the **gun-house**: a round room, 11 m across, with a ring-mounted twin gun and a cupola of
armoured glass; everything outside it is backdrop at distance.

- `climb` Mess room. Three gunners, one kettle, one of them asleep. The regular gunner has a cold.
- `seat` Sit down. Three practice drogues. (**turret** mode.)
- `moths` Raiders in flocks. Lead them, watch the barrel heat.
- `jam` The hoist jams. Out of the seat: Ticks in the hoist shaft, the bell-caster in a locker, a lever to free the feed.
- `tenders` Boarding tenders making for the tine. Each one that latches costs a district its lights.
- `rest` A Quiet monastery ship, the *Long Rest*, comes out of the dust and swallows sound. Hit its six dampers as they open, in order, while shooting down slow felt mines.
- `kettle` Quiet again. The sleeping one never woke.

*Tone card:* on a ledge in the hoist shaft.

## 4 · Outside Work (`w4`)

**Places.** Airlock, then the **hull**: 170 × 170 of overlapping plate like a slate roof, trenches, vent ridges, *lees* (bent-plate shelters like bus stops), a maintenance hut, radiator fins, a signal mast with a
platform at +22. Hard low sun with real shadows. Ottava fills a third of the sky.

**Rules out here.** Gravity 0.35. An air gauge (about two minutes) refilled at posts. Sound is only your suit, the radio and what comes up through
your boots. Every 75 s the station runs a **proving pulse**: lamps along the hull run toward you for ten seconds, then a wave crosses the plating. Be in a lee, or be thrown.

- `lock` Suit up. Achterberg on the radio.
- `first` First limpet mine, near the lock: unscrew it (hold Use) and throw it off. First pulse, first lee.
- `plain` Mines two and three, empties hopping between ridges.
- `mast` Climb. A long reed left in a rack. Stoppers on the radiators. Then the radio asks what you can see of the moon. Through the scope, the empty moon has streets, and they are lit. Achterberg stops talking, for once.
- `field` Mines four to six inside a **Damper**'s silence: no music, no Ring, no radio until you find it and break it.
- `back` A pulse nobody scheduled. Sixty seconds to the lock.

*Tone card:* in the hut, under a mug.

## 5 · The Console (`w5`)

**Places.** Private lift, antechamber with portraits and two Vergers, and the **bridge**: a theatre, 46 wide, 54 deep, 17 high. Top tier: Ambry's organ console and
the commander's chair. Middle tiers: two curved banks of desks (helm, signals, wind, plot, guns). Bottom: the strike desk, alone in front of one window 38 m
wide, looking straight down the Gap to the tips of the tines and Tacet between them. A brass model of the station hangs in the middle of the room and moves with the real one. Walnut, oxblood leather, brass, organ pipes
up both sides. This room has to be the best-looking place in the game.

- `lift` Up with Captain Stroud, who inspects your fingernails and gives you a badge.
- `rounds` Ambry knows your name and your mother's. Four stations, each a small real toy: helm (trim the station until the bubble sits), signals (repeat three lamps), wind (set the stops to the card), plot (Obuya and a pencil).
- `organ` One pipe is flat. Tune it while he watches. Then he plays, and the whole bridge stops to listen.
- `action` The Quiet's fleet. You have the table. (**command** mode: five batteries, a wind budget split between guns, shutters, repair and trim; about four minutes.)
- `boarders` A pod through the side gallery, a Damper with it. The bridge goes silent. Fight across the tiers.
- `proving` One sixteenth power, one asteroid the size of a cathedral town. He lets you turn the key. (**strike** mode.) It should be beautiful and you should wish it were not.
- `count` Obuya, very low: "Eleven million and some. I counted twice."

After this Watch the bridge is open from the hub, with every toy working.

*Tone card:* inside the organ bench.

## 6 · The Echo (`w6`)

**Places.** Staff canteen corner, service hatch, reception, three rings of corridor lined in foam wedges with mesh floors, records room, guard room, the deep
cell. Dark, small lamps, long gaps between them. The station hum stops at the threshold.

**Rules in here.** Foam eats footsteps; plate does not. A noise ring on the HUD. Guards walk routes with lamps and talk. From behind, the key puts one to sleep. Ring shows everyone through walls for a few
seconds and tells everyone where you are. Being seen is trouble, never an instant fail: they try to arrest you, and call two more.

- `ask` Obuya, not looking at you, sliding a cell number across on a napkin.
- `down` Through the hatch. The hum stops.
- `rings` Two rings, one sleeping sergeant, one key.
- `cell` Caesura. The best scene in the game. She has had six years to prepare it and she is delighted to have company.
- `choice` **Open the cell** or **Call Captain Stroud**.
- `out` *(dissent)* Bring her out. She walks when you walk. She can sing one note that opens wedge doors. Vergers and a Timpanist hold the lobby.
- `stand` *(loyal)* Stroud is on her way. The Quiet come through the walls first. Hold the cell while Caesura watches you work.

*Tone card:* in records, filed under C.

## 7 · The Gap (`w7`)

**Places.** A short run across Swell Deck on foot, then **flight** down the Gap: the tines as city walls on both sides, couplers bridging them, cranes, tram wires, dust, wrecks.

- `scramble` On foot to a hanging cutter. *(dissent: Vergers in the way, Achterberg already in the front seat. Loyal: she is late and you are both in trouble.)*
- `couplers` *Dissent:* knock out four coupler heads so the tines cannot be struck together, with Verger cutters behind you. *Loyal:* keep the Quiet's bombers off the same four.
- `chase` *Dissent:* Stroud's own cutter. *Loyal:* the cutter with Caesura in it; Achterberg has a clean shot lined up for you and asks if you are sure.
- `squeeze` The hammers are being tested. Fly between them, then through the closing shutter of the Pedal intake.

*Tone card:* turning slowly in the broken ring of a dead tram, halfway down.

## 8 · Eight Bells (`w8`)

Uses every weapon. The countdown is on the HUD.

- `pedal` The **Bellows**: a pleated lung 30 m high in a white-tiled hall. It breathes in for four seconds and out for five; the wind moves you, opens some ways and shuts others. Set three stops. *Dissent:* Timpanists, Metronomes. *Loyal:* Mufflers, Dampers.
- `choir` The gallery of resonators. A warm-up tone rolls through every 40 s; stand in a niche. The chorus is in a case. At the far end, Stroud, alone, with her notebook. What she does depends on you: *dissent* she can be talked round if you showed any mercy to Vergers, otherwise she fights you, once, properly; *loyal* she hands you her key and will not go further.
- `console` *Dissent:* Ambry sits at the organ and the organ stands up: **the Grand**, a walking console of pipes that attacks in patterns you can hear coming. *Loyal:* the Quiet's last push, and their champion, **the Rest**, a Muffler the size of a truck; Ambry plays throughout.
- `desk` It is very quiet. The strike desk. **Turn the key. Jam the yoke. Turn it round** (needs six tone cards; otherwise shown as a blank card slot with the number you have).
- `end` The ending you chose, then a last pay slip, then credits.

*Tone card:* the eighth is played, not found: under the last key of the organ in the Choir.

---

## The hub: the Great (`hub`)

**Places.** The concourse: 20 × 96, vault 14 high, chandeliers, shops on both sides, a mezzanine, a promenade window onto the Gap, a departure board with the countdown, tram stop, lift
bank, Mother Pell's canteen, a workbench alcove, the duty board, your bunk, and a practice room with a small organ you can actually play.

Between Watches you wake here. Talk to people (each has something new after every Watch, and remembers what you did), spend scrip, read the noticeboard, then report to the lift bank.

- **Pell's counter:** upgrades for scrip. Three tiers each for carbine, shutter gun, bell-caster, long reed, Ring, vest, clapper pouch.
- **Workbench:** fit what you bought; try it on a target down the range.
- **Duty board:** side jobs for scrip and a best score. **Simulator** (`sim`), **Battery Six again** (turret survival), **String round** (tuning against the clock), **Picket** (flight score run).
- **Lift bank:** next Watch, or any deck already visited. After Watch 5: the Console.
- The mood darkens Watch by Watch: posters change, more Vergers, fewer shops, the countdown gets short. After Watch 6 on the dissent path the hub is a place you sneak through.

## The Simulator (`sim`)

A grey tiled room that rebuilds itself out of padded blocks into three layouts. Endless waves drawn from every enemy, a shop breath every third wave, a medal at 5, 10 and 20.

## Pay slips

The end of a shift is a pay slip from Accounts: base wage, hazard pay per boarder "assisted to the floor", accuracy bonus, deductions (breakages, laundry, air, soup, singing flat), a remark from the line manager,
and rank changes. Funny every time, and it carries the story: the deductions get stranger. Scrip earned is spendable in the hub.
