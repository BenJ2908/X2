# The script: what to say, and when

For whoever builds a level. Every line in the game is in `src/story/`. This page says which list belongs to which beat.
The comment above each scene in `src/story/lines/<level>.js` says where the player is standing and what they are doing: read
those for your own level, once, before you start.

## How to say it

```js
import T from '../story/lines/w2.js';
import { teller, pick, recording } from '../story/say.js';

await S.talk(T.lift_in);                       // a scene: every line in order
const id = await S.ask(T.lift_mast_choice);    // a choice { prompt, options, replies }: asks, plays the reply, returns the id
const signed = S.use({ at: 'form', text: 'Sign the hazard form' });
S.nag(T.lift_idle);                            // an _idle list: start it once the goal is set. It stops when the goal changes
await signed;
const wrong = teller(S, T.jam_wrong);          // any other list: call wrong() each time it happens. Never repeats, never talks over
await S.talk(T.organ.slice(0, 1));             // a scene with something in the middle of it: cut it there
await S.talk(T.close_empty.slice(1));
recording(S, T.tram_induction, 4);             // a recording: runs by itself, waits while anybody else is talking
```

- **Scene or list?** A name ending in `_idle _miss _wrong _good _bad _hit _hurt _close _near _air _walk _watch _fight _stop
  _wave _low _lost _seal _burst _inhale _again`, with or without `_dissent` or `_loyal` after it, is a **list**: one line each
  time, in order, then nothing. Everything else is a **scene**. (In `hub` the `chatter_` and `shop_` lines are lists too.)
- `{ radio: true }` is the wireless. `{ hold: 2 }` is two more seconds of nobody speaking. **Do not shorten a hold.** They are
  the acting. Do not put music stings, barks or objectives on top of one.
- A line that stops without a full stop has been cut off: play the thing that cuts it off at once.
- **Fipple** speaks in brackets and the voice engine whistles what the brackets describe. Other people's brackets are only
  printed. Fipple does not go in the Echo.
- **Two guards with a conversation:** `S.spawn(g, [['verger', a, { chat: 'x', who: 'lightowler', lines: T.rings_soup }], ['verger', b,
  { chat: 'x', who: 'cobb' }]])`. The first one spawned speaks first and they take turns, so spawn whoever has the first line first.
- **Barks** (shouting in a fight) happen by themselves. Do not write any. If a beat has its own fight lines, they are below.
- **On the wireless nobody needs to exist.** Anyone else who speaks should be there: `S.npc('dunnock', mark)`.
- **Objectives.** Use the ones given here, word for word. They say what to do and never how anybody feels about it. A key or button
  goes in `S.hint`, never in anybody's mouth.
- Nobody aboard says *weapon* or *target*. No em dashes in anything the player can read.

## The week

The strike is at six on Sunday morning. The player works a Watch, sleeps, and wakes in the Great the next morning.

| Watch | Day | Then the Great, `n` = Watches finished | How the Watch should feel |
|---|---|---|---|
| 1 | Saturday | n 1, Sunday, 7 days | A first day. Funny, busy, kind. Everything the last Watch needs is hidden in here as a joke. |
| 2 | Sunday | n 2, Monday, 6 days | The loudest and happiest. Everybody talks at once, mostly about money. |
| 3 | Monday | n 3, Tuesday, 5 days | Farce at the tops of their voices, then a kettle, and one quiet line. You are good at this. |
| 4 | Tuesday | n 4, Wednesday, 4 days | Achterberg never stops talking. Then she stops. |
| 5 | Wednesday | n 5, Thursday, 3 days | The best day anybody ever had at work. It should feel wonderful right up to the last forty seconds. |
| 6 | Thursday | n 6, Friday, 2 days | Slow and quiet, very funny in the middle. No music, no wireless, no hum. |
| 7 | Friday | n 7, Saturday, tomorrow | Fast and frightened. *Dissent:* everybody helps, and it costs them. *Loyal:* nobody stops you, and it costs you. |
| 8 | Saturday night | the endings | Every joke comes back once, slower. |

## Flags

`S.flag('cap', true)` to set, `S.flag('cap')` to read. `G.save.data.path` is `'dissent'` or `'loyal'` and is set by hand in Watch Six.

| Flag | Who sets it, and when | Who reads it |
|---|---|---|
| `dark` | w3 `tenders`: how many districts lost their lamps, 0 to 3 | hub n 3: `averill_if_dark`, `board(3, true)` |
| `told_stroud` | w5 `lift_mast_choice`: true if `'lights'` | w8 dissent: `stroud_page_lights` or `stroud_page_moon` |
| `path` (save data) | w6 `choice` | everything after |
| `cap` + `mercy` | w6 `rings`: the player puts Pruett's cap back on him | w8 `stroud_cap` |
| `back` + `mercy` | w6 `out`: the last Verger is let go | w8 `stroud_back` |
| `gap` + `mercy` | w7 dissent `chase`: a line is thrown to Stroud | w8 `stroud_gap` |
| `mercy` | true if any of those three is | hub n 6 `cobb_6_dissent` or `_hard`; w8 dissent: Stroud talks or fights, `door_dissent`, the roll |
| `fled` | w7 loyal `chase_sure_loyal`: true for `'spare'` | w7 `squeeze_fled_loyal` or `squeeze_shot_loyal`; w8 loyal roll; `end_turn_door`; the last slip |
| `letter` | hub n 7: the player takes Nine's envelope | the last slip, on every ending |

Not flags: tone cards are `G.save.data.tones.length`; knocks in the last Watch are `G.save.data.slips['w' + n]?.deaths`.

## Watch One. Clock In (`w1`)

There: Fipple from the tram on. Dunnock from `punch`. Mabbutt and Binns from `shift`.

| Beat | In order | When it happens |
|---|---|---|
| `tram` | `recording(tram_induction)` the whole way across; `tram_squeak` after its second line; `tram_found` when the player looks under the bench; `tram_oiled`; `tram_doors` as the doors open | `tram_bflat` the moment the recording asks for the B flat; `tram_squeak_idle`; `tram_idle` once the doors are open |
| `punch` | `punch_clock` as the card is stamped; `punch_meet`; `punch_kettle`; `punch_locker`; `punch_key` when the key is taken; `punch_ring`; `punch_ring_done` when the crib opens | `punch_clock_idle`, `punch_idle`, `punch_ring_idle` |
| `strings` | `strings_in` after a good look; `strings_4_go`, `strings_4`, `strings_4_done`; `strings_hum` on the way; `strings_7_go`, `strings_7` over the tuning (23 s), `strings_7_done`; `strings_9_go`, `strings_9`, `strings_9_clamp`, lamps to amber on its last line | `strings_4_step` on the ninth step; `strings_4_miss` turned past it; `strings_window`; `strings_9_duct` at its mouth; `strings_card` if he is near when the card is found; `strings_idle` |
| `breach` | `breach_tannoy`; `breach_wall` on the knocks; `breach_ring` as the first empties climb out; `breach_people` from one that is staggering; `breach_carbine` | `breach_idle` |
| `shift` | `shift_crew`; `shift_top` with the second group; `shift_duct` with the third; `shift_ticks`; `shift_clear` | `shift_strings` first shot that hits a string; `shift_down` when Mabbutt is; `shift_choir` once, when they have done something good; `shift_bad` |
| `snap` | `snap_gantry`; `snap_fray`; the string goes and **nobody speaks for five seconds**; `snap_after`; `snap_tannoy` | `snap_idle` |
| `tea` | `tea`, sitting down | `tea_idle` |

Objectives: Find the squeak. Oil it. Get off at the Yoke. / Put your card in the clock. Report to Dunnock. Get the pitch key from your
locker. Ring the bell-plate by the crib. / Tune string Four. Tune string Seven, one level up. Tune string Nine, through the duct. See
what is on string Nine. / Get the carbine from the crib. / Hold the String Hall. / Hit string Nine with the key. / Have your tea.

## Watch Two. Hazard Pay (`w2`)

There: Achterberg (in person in `lift`, `jam`, `hook` and `sign`; by wireless from the booth in `hold`, from her cutter in `close`). Wicks
from `curtain`: he runs out, hands over the gun and goes under the counter until `close_empty`.

| Beat | In order | When it happens |
|---|---|---|
| `lift` | `lift_in`; `lift_form`, reading it; sign; `lift_signed`; `lift_open` as the door goes up | `lift_idle` |
| `jam` | `jam`; the wind-chest; `jam_done` | `jam_wrong` each time wind goes somewhere it should not; `jam_idle` |
| `curtain` | `curtain_nose`; `curtain_wicks`; take the gun; `curtain_ramp` | `curtain_idle` |
| `hold` | `hold`; `hold_one` and `hold_two` as shutters come home | `hold_kept` first time off a crank; `hold_rails` with the first Ticks; `hold_gallery` with the first empties up there; `hold_shells` between shots; `hold_live` **in a lull, so it is heard**; `hold_good`, `hold_bad`, `hold_idle` |
| `hook` | `hook`; `hook_booth` at the levers; `hook_drop` a second after it lands | `hook_miss`, `hook_idle` |
| `close` | `close`; `close_one`, `close_two`, `close_three` by clamp; `close_push` as it slides out; shutter; silence; `close_empty` | He pulls the plug after its first line. `close_idle` |
| `sign` | `sign`; sign; `sign_done` | `sign_idle` |

Objectives: Sign the hazard form. / Open the wind-chest. Send wind to Shutter Three. / Take the shutter gun. / Crank the three shutters
shut. / Get up to the booth. Drop the cutter on them. / Shoot the three clamps off the rail. / Sign for everything.

## Watch Three. Battery Six (`w3`)

There: Threlkeld and Bao, who are deaf, so they are in capitals. Merriweather, asleep, throughout. Obuya by wireless. They stop shouting
once here (`kettle`) and once in Watch Eight. Protect both.

| Beat | In order | When it happens |
|---|---|---|
| `climb` | `climb_tannoy`; `climb`; `climb_ears` at the gun-house door | `climb_tea` by the stove; `climb_sleeper` near him; `climb_idle` |
| `seat` | `seat`; `seat_hit`, one line for each drogue | `seat_moon` as the gun swings past Tacet, **do not let them miss it**; `seat_miss` |
| `moths` | `moths_call`; `moths_lead`; `moths_count` between flocks; `moths_done` | `moths_heat` first time the barrels glow; `moths_good`, `moths_bad`, `moths_idle` |
| `jam` | `jam`; `jam_caster` at the green locker; `jam_lever` once the Ticks are down; `jam_done` | `jam_idle` |
| `tenders` | `tenders`; `tenders_near`, one line for each; `tenders_lit` if every street is still lit | `tenders_dark_1`, `_2`, `_3` as each street goes. Set `dark` |
| `rest` | `rest`; then **no sound at all, no voices**: `rest_silence` and `rest_hit` (dampers one to five) are writing on a slate; `rest_done` on the sixth, with all the sound back at once | `rest_miss` |
| `kettle` | `kettle`; `kettle_out` at the door | `kettle_sleeper` on the way past |

Objectives: Report to the gunners. Go through to the gun. / Sit down. Hit three drogues. / Shoot down the raiders. / See what has
stopped the hoist. Take the bell-caster. Clear the shaft. Pull the lever. / Stop the tenders before they land. / Hit the six lids as
they open. / Go and get your tea.

## Watch Four. Outside Work (`w4`)

There: Achterberg, by wireless, all the way to `back_in`, when she is sitting inside the lock with her boot in the door. Nobody else.

| Beat | In order | When it happens |
|---|---|---|
| `lock` | `lock`; `lock_suit`; the door opens; **five seconds of sky**; `lock_open` | `lock_idle` |
| `first` | `first_mine`; `first_mine_done`; start a pulse by hand, `first_pulse`; `first_pulse_done` | From here to the end: `pulse_idle` if they are slow when the lamps run; `pulse_thrown` the first time they are thrown |
| `plain` | `plain`; `plain_fish` in the first quiet stretch; `plain_two`; `plain_owing` in the second; `plain_three` | `plain_plate` at a loose plate near some empties; `plain_hut`; `plain_air` when it is low; `plain_idle` |
| `mast` | `mast_go`; `mast_rack`; the Stoppers; **the scope scene**: `mast_scope`, `mast_scope_on`; say nothing on the climb down or for 20 s after; `mast_down` | `mast_good`, `mast_idle`; `mast_scope_idle` until the moon is in the glass |
| `field` | `field_in`, cut off by the edge of the Damper; no voices inside it; `field_back` when it breaks (she has been talking all along); `field_done` | |
| `back` | `back`; `back_40`, `back_20`, `back_10` by the clock; `back_in` | |

The scope scene (40 s) is the hinge of the game. No music, nobody shooting. Say it only while the moon is in the glass:
`for (const l of T.mast_scope_on) { await S.until(onMoon); await S.say(...l); }`. The tram and the light that goes out are in the lines, so
they have to be in the picture.

Objectives: Put the suit on. Go outside. / Unscrew the mine. Throw it away from the station. Get into the lee. / Find the second mine.
Find the third mine. / Climb the signal mast. Take the long reed. Clear the radiators. Tell Achterberg what the moon looks like. / Find
the last three mines. / Get back to the lock.

## Watch Five. The Console (`w5`)

There: Stroud in the lift. Cobb and Lightowler on the door. On the bridge Ambry at the organ, Obuya at Plot, and people called `helm`,
`signals` and `wind` at theirs. By wireless in the roll: Dunnock, Wicks, Threlkeld, Pell, Stroud.

| Beat | In order | When it happens |
|---|---|---|
| `lift` | `lift`; `lift_badge`; `lift_mast`; ask `lift_mast_choice`, set `told_stroud`; `lift_door`; `lift_ante` | `lift_portrait` at the pale square on the wall |
| `rounds` | The doors open and **nobody speaks for five seconds**; `rounds`; `rounds_post`; then in any order `rounds_helm`, `rounds_signals`, `rounds_wind`, `rounds_plot`, each with its `_done` | `rounds_helm_miss`, `rounds_signals_miss`, `rounds_wind_miss`, `rounds_plot_miss`; `rounds_cloth` at the covered dial, **do not let them miss it**; `rounds_idle` |
| `organ` | `organ`: he plays five notes after its first line and the fourth is sour; `organ_tune` over the tuning (45 s, let it finish); `organ_true`; `organ_play`, then half a minute of organ and every hand on the bridge still | |
| `action` | `action`; `action_teach`; `action_six`; `action_quiet` halfway; `action_last`; `action_win` | `action_wave`, `action_low`, `action_hit`, `action_good`, `action_bad`; `action_again` if the table is lost |
| `boarders` | `boarders`; **no voices** while the Damper stands, though his hands go on playing; `boarders_done` | |
| `proving` | `proving`; `proving_plate` and `proving_rock` at the desk; `proving_roll`; `proving_key`; the key; **eight seconds of nobody**; `proving_after`; `proving_clap` under the clapping | `proving_idle` |
| `count` | `count`, walking to the lift; then the slip, with no music | |

`bench_card` if Ambry is near when the card in the organ bench has finished. `return` when the player comes back between Watches.
Objectives: Go in. / Go round the desks. / Go up to the organ. Mend the F. / Take the table. / Clear the bridge. / Go down to the
desk with Ambry. Turn the key. / Go and get some supper.

## Watch Six. The Echo (`w6`)

There: Obuya in the canteen corner. Cobb and Lightowler walking the first ring. Sergeant Pruett asleep in the guard room. Caesura. The number
on the napkin, and on her door, is **C 11**.

| Beat | In order | When it happens |
|---|---|---|
| `ask` | `ask`; `ask_things` once the napkin is turned over; `ask_count` as the player gets up | `ask_idle` |
| `down` | `down`: Fipple stays at the hatch; the hum stops, **four seconds**, `down_hum`; `down_foam` from two backs walking away | |
| `rings` | `rings_pruett` at the guard room; take the key | Overheard, any order: `rings_soup`, `rings_exam` (Lightowler first), `rings_boots` (Cobb first). `rings_cap` if his cap is put back on: set `cap`, `mercy`. `rings_caught` first time seen. Records: `rings_post`, `rings_letter_ferry`, `rings_letter_cups`, `rings_letter_school`, `rings_letter_unison`, `rings_register`, each on its own paper. At the card table `cards`, `cards_kettle`, `cards_smoke`; `kettle`, `lamps`, `ears`, `smoke` from whoever is called away by one of those; `lodger` at the window of A 8. `custody`, one scene in the dark each time the player is taken: they wake up in A 6, and the card table is empty for a while |
| `cell` | `cell`, before we can see her; `cell_talk`; hold Use to hum the A, she sings a third above it; `cell_third`; hum again, **as long as they like**; `cell_ear`; `cell_ask` | `cell_idle`; `cell_sit` while her chair is empty |
| `choice` | two things to use, side by side, lit and marked alike: the wheel of her door, and the telephone to Captain Stroud. Then `choice.replies`; set `path` | |
| `out` *(dissent)* | `out_walk` one line at a time; `out_door`, then she sings and it opens; the spoke is bolted, so round by the guard room: `out_cards`, she sings and the kettle starts, `out_kettle`, `out_now`; `out_lodger` passing A 8; `out_bolt`, `out_lamps`, she sings and the lamps go, `out_lamps_after`; `out_hum` at the threshold; `out_shutter` while it is wound up; `out_lobby`; the fight in two waves, `out_phone` between them; `out_yield` when the last Verger is let go: set `back`, `mercy`; `out_done` | `out_after` after a fight in the passages. `out_fight` from under the desk, `out_help` once when it is going badly, `out_drum` and `out_behind` with the second wave. If he is shot instead, leave `out_yield` out |
| `stand` *(loyal)* | `stand`; the fight; `stand_done`; `stand_notes`; `stand_ambry` on the wall telephone | `stand_watch` from her bed |

The cell is nearly three minutes of talk and the best thing in the game. Sit the player on the chair, keep the camera theirs, and put
nothing on the screen but the words. The slip after this one is `w6_dissent` or `w6_loyal` by itself.
Objectives: Look at the napkin. Go down through the hatch. / Get the key to C 11. Find C 11. / Hum the A. / *(dissent)* Walk her out. Clear
the lobby. / *(loyal)* Wait for the Captain. Hold the cell.

## Watch Seven. The Gap (`w7`)

There: Achterberg in the front seat from the end of `scramble`. The player flies from the back. Everyone else by wireless.

| Beat | Dissent | Loyal |
|---|---|---|
| `scramble` | `scramble_dissent`; `scramble_walk_dissent`, one line from each deckhand they pass; `scramble_wicks_dissent`; `scramble_seat_dissent`; `scramble_idle_dissent` | `scramble_loyal`; `scramble_seat_loyal`, and hold it |
| off the rail | `fly` | `fly` |
| `couplers` | `couplers_dissent`; `couplers_door_dissent`; `couplers_1_dissent` to `couplers_4_dissent`; after the second `couplers_trams_dissent`, then `couplers_vergers_dissent` | `couplers_loyal`; `couplers_silence_loyal` in a lull, until then she says nothing; `couplers_lost_loyal`, `couplers_good_loyal`; `couplers_done_loyal`; `couplers_again_loyal` |
| `chase` | `chase_dissent`; `chase_twice_dissent`; `chase_choice_dissent`; then `chase_saved_dissent` (set `gap`, `mercy`) or `chase_left_dissent` | `chase_loyal`; `chase_count_loyal`; `chase_lined_loyal`; ask `chase_sure_loyal`, set `fled` |
| `squeeze` | `squeeze`; `squeeze_dissent`, his "now" is the gap between the hammers; `squeeze_through_dissent`; `squeeze_shutter`; `squeeze_done_dissent` | `squeeze`; `squeeze_fled_loyal` or `squeeze_shot_loyal`; `squeeze_shutter`; `squeeze_done_loyal` |

In the air, either path: `fly_idle`, `fly_close`, `fly_hit`, `fly_good`, `squeeze_again`; `fly_tram` at the dead tram. On the loyal path use
`fly_close` and `fly_good` only after `couplers_silence_loyal`, and sparingly.
Objectives: Get to the cutter on rail four. / *(dissent)* Break the four couplers. *(loyal)* Keep them off the couplers. / *(dissent)* Do not be
caught. *(loyal)* Catch the cutter from rail two. / Go between the hammers. Get in under the shutter.

## Watch Eight. Eight Bells (`w8`)

There: Stroud at the far end of the Choir. Cobb and Lightowler on the bridge door. Ambry, and on the dissent path Obuya, on the bridge. The
countdown says `clock_start`, `clock_10`, `clock_5`, `clock_1`, never over a scene. It stops when the player reaches the desk.

| Beat | Dissent | Loyal |
|---|---|---|
| `pedal` | `pedal_dissent`; `pedal_strings_dissent`; `pedal_lung_dissent`; `pedal_stop_dissent`; `pedal_fight_dissent`; `pedal_idle_dissent` | `pedal_loyal`; `pedal_quiet_loyal`; `pedal_stop_loyal`; `pedal_idle_loyal` |
| `choir` | `choir_dissent`; `choir_tone_dissent`; `choir_chorus`; `choir_key_dissent`; `choir_idle`; then Stroud, below | `choir_loyal`; `choir_tone_loyal`; `choir_chorus`; `choir_key_loyal`; `choir_idle`; `stroud_loyal`, ask `stroud_loyal_choice`, `stroud_loyal_key` |
| `console` | `door_dissent` if `mercy`, or two empty chairs and a helmet; `console_dissent`; `console_grand`; **the Grand**, below; `console_grand_done` | `door_loyal`; `console_loyal`; `console_rest`; **the Rest**, below; `console_rest_done` |
| `desk` | the roll, below; ask `desk_choice`; `desk_idle` | the same |
| `end` | below | below |

**Stroud, dissent.** `stroud_dissent`. With `mercy`: one of `stroud_cap`, `stroud_gap`, `stroud_back` (the first whose flag is set);
`stroud_page_lights` if `told_stroud`, else `stroud_page_moon`; `stroud_pencil`, dropping it on the second line. She goes on looking for it.
Without: `stroud_hard`; `stroud_hard_idle`; `stroud_beaten`; the player takes the key off her belt.

**The Grand.** It has no event for what it is about to play, but `grand.lastPiece` changes just before. Each piece has a pair of
lines, the first for the first time:

```js
const heard = {};
let was = '';
S.until(() => {
  if (grand.lastPiece !== was) {
    was = grand.lastPiece;                                  // scale chords stamp stamps stave beam canon
    const p = T['grand_' + was.replace('stamps', 'stamp')];
    if (p) S.bark(...p[heard[was] ? 1 : 0]);
    heard[was] = true;
  }
  return grand.down;
});
```

`grand_scale grand_chords grand_stamp grand_stave grand_beam grand_canon`. On the `boss` events: `grand_inhale` (what `inhale`),
`grand_burst` (`burst`), `grand_call`, `grand_rise`, `grand_last`. `grand_bad` when the player is badly hurt.
**The Rest.** `rest_hush` (a pair, on `hush`), `rest_seal` (on `seal`).

**The roll.** A recording asks each deck whether it is ready, and says Thank you whatever it is told. It gets laughs in Watch Five
(`proving_roll`). Here it is the same questions in the same order. Say it at the desk, with no music, the tannoy's gaps all the
same length, and Tacet in the window with its lights on.
- *Dissent:* `desk_dissent`; `desk_roll_dissent`; `desk_roll_stroud` if `mercy`, else `desk_roll_cobb`; `desk_roll_audience_dissent`.
- *Loyal:* `desk_loyal`; `desk_roll_loyal`; `desk_roll_audience_fled` if `fled`, else `desk_roll_audience_shot`.

**The choice.** The best way is three things on the desk to use, and no menu: the key, the yoke, the slot. The words are in
`desk_choice`. The slot shows `locked` until there are six cards. As a menu:

```js
const n = S.G.save.data.tones.length;
const c = T.desk_choice;
const have = ['none', 'one', 'two', 'three', 'four', 'five'][n];
const options = c.options.map((o) => (o.needs > n ? { id: 'short', text: o.locked.replace('{n}', have) } : o));
let id;
do id = await S.choose(c.prompt, options); while (id === 'short');
await S.talk(c.replies[id]);                                // nobody says anything for 'strike'
```

**The endings.** Finish with `S.end({ ending: id, next: 'title', beat: 'desk' })`. The slip picks itself and is the last thing they read.
For `strike` add `rank: 6`: it is stamped Promoted, Precentor, and the remark underneath depends on it.
- **strike.** The Note. Nothing between the tines. **Ten seconds.** `end_strike`. No music, nobody else, ever again.
- **mute.** `end_mute`; `end_mute_roll`; `end_mute_six`; `end_mute_six_battery`; cut to the Great, everyone with their coats on,
  `end_mute_coats`; the stairs, two people and a flask, `end_mute_last`. He hums the theme, and this time he does not leave the gap.
- **turn.** The hum stops everywhere. **Five seconds.** `end_turn`; `end_turn_here_dissent` or `end_turn_here_loyal`; `end_turn_door` only
  on the loyal path when not `fled` (she is still in the cell); `end_turn_tacet`, over a kettle, a tram bell and a door; then the second
  voice, a third above, and **nobody speaks until the phrase is over**; `end_turn_voice`. Those are the last words in the game.

Objectives: Pull the three stops. Take the lift. / Get to the far end of the Choir. / *(dissent)* Go down to the desk. Stop the organ.
*(loyal)* Stop the last one. / Put your hand on the desk. Then none at all.

## The Great (`hub`)

`pick(T, 'pell', n, path)` finds tonight's version of anything here. On talking to somebody: first any `_if_` line that applies, once; then
the scene for `n`, once; after that `teller(S, T.pell_again, 0, true)`, which goes round and round. `n` 0 is a visitor.

- **Waking up:** `ambry_<n>` through the wall while the screen is still dark, then `wake_1` to `wake_5`, `wake_6_dissent`, `wake_6_loyal`, `wake_7`.
  `letter_1` to `letter_7` are in the pigeonhole by the bunk, and are from the player's mother.
- **People:** `pell_`, `dunnock_`, `achterberg_`, `stroud_`, `obuya_`, `fipple_`, `hone_`, `averill_`, `nine_` (under the mezzanine stairs),
  and `cobb_`, which is two people overheard (use it as guards' `lines`, or play it when the player is near). `wicks_5` is one morning only.
  `chatter_<n>`: one line from somebody passing, never more than one a minute.
- **Choices:** `dunnock_4`. `nine_6`, then `nine_6_job`, `nine_6_like`, `nine_6_dog` straight after it.
- **Extras:** `pell_if_deaths` (knocked out more than twice in the last Watch), `pell_if_perfect` (not once), `hone_if_deaths`,
  `averill_if_dark` (n 3, `dark`), `dunnock_if_cards_3`, `dunnock_if_cards_6`.
- **n 6 and 7 on the dissent path the player is hiding.** Everyone keeps their voice down and looks somewhere else. Caesura is in Pell's dry
  store for `pell_6_dissent`. `stroud_6_dissent` and `cobb_6_dissent` (or `cobb_6_dissent_hard` without `mercy`) are overheard from behind a
  pillar. `ambry_6_dissent_phone` is a wall telephone that rings as the player goes past it.
- **n 6 and 7 on the loyal path** people stand up. `achterberg_7_loyal` and `obuya_7_loyal` are an empty chair and a napkin: things to
  look at, not people.
- **n 7:** `stroud_7` is overheard at the tram stop. After it, on the dissent path, Pell has `pell_7_dissent_card`. `nine_7` hands over an
  envelope: set `letter` when it is taken.
- **Pell's other counter:** `shop_greet` on opening it, `shop_buy`, `shop_poor`, `shop_sold` (nothing left of that kind), `shop_idle`,
  `shop_leave`: say one at random. The patter for each thing by tier, first to third: `shop_carbine`, `shop_shutter`, `shop_bell`,
  `shop_reed`, `shop_ring`, `shop_vest`, `shop_clapper`.

Everything written on a wall is in `src/story/notices.js`, by `n`: `forWatch(POSTERS, n, path)`, and the same for `PAPERS`, `TANNOY`, `MENU`,
`CROSSWORD`, `LOST`, `DRAWINGS`. `SIX` is the singing at six o'clock. `board(n, dark)` is the departure board. `SHOPS` has the shop fronts and
the day each one shuts. `PLATES`, `DUTY` and `LIFT` are what they say. `DECKS.w1` to `DECKS.w8` are recordings for the working decks.

## Side jobs

- **Simulator** (`sim`): `in`; `start`; `wave` before each; `rebuild`; `shop` every third; `medal_5`, `medal_10`, `medal_20`; `good`, `bad`,
  `idle`; `out`; `best`. All but `in`, `start` and `out` are lists.
- **Battery Six again:** w3 `again`, and `again_best` on a record. The `moths_` lists do for the rest.
- **String round:** w1 `strings_4_miss` and `strings_idle`. **Picket:** w7 `picket`, the `fly_` lists, `picket_best`.
- **A visitor's pass:** `tour` in every file, said once on the way in. On the bridge also `tour_organ` and `tour_desk`.

## The rest of the words

- **Tone cards:** `placeCard` plays `src/story/tones.js` by itself, 15 to 25 seconds each. Do not talk over them. Where each one lies is in
  the comment above it.
- **Pay slips:** `S.end` finds its own. `notes: [[label, amount]]` adds a line, if something odd happened.
- **Barks:** `src/story/barks.js`. **Tips:** `src/story/tips.js`, for the loading card.

## Who sounds like what

Dunnock never hurries and never answers the question. Achterberg fills every gap, so her silences are the loudest thing in the game.
Stroud uses a contraction three times in the whole game, and all three matter. Ambry is always kind and always means it: never play him as a
villain, not a look, not a chord. Caesura has had six years to polish everything until the player opens the door. Obuya counts. The Quiet
are never sarcastic. The tannoy is a recording: it is not cruel, it is not anything, and that is what is wrong with it.
