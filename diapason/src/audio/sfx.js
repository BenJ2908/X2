// Every effect in the game, by name. The recipes live in sfx/*.js and are played with G.audio.play('bell') or G.audio.at('bell', pos).
//
// HOW TO ADD A SOUND
// 1. Write it in sfx/levels.js, whose first recipes are short and there to be copied. The key is the name. If somebody already asks for a name
//    and gets a stand-in, G.audio.missing says which. A second name for a sound you have goes in NEAREST, further down.
//
//      bell: {
//        loud: -15,            // how loud its loudest eighth of a second is, in LUFS. The bank turns it up or down to fit, so the
//                              // gains inside a recipe only matter against each other. Guide: tiny -25, handling -21, steps -27,
//                              // warnings -18, blows -14, shots -12, blasts and bosses -9.
//        dur: 2.6,             // seconds to render. Silence at the end is cut off, a tail that is still going is faded.
//        n: 2,                 // how many different takes. Vary them with p.rand(a, b), or with the take number i.
//        pr: 6,                // who wins when there is too much at once: 2 scenery, 5 furniture, 7 shots, 8 warnings, 10 the story
//        max: 3,               // and at most this many of it together
//        ref: 5, range: 60,    // metres: full loudness this near, nothing beyond that. Not needed for things in your own hands.
//        vary: 0,              // random detuning, normally 0.03. Zero for anything with a tune in it.
//        make(p, i) {          // p is a Patch: see synth.js for all it can do, and sfx/parts.js for clack, clunk, puff, whoosh, pipe...
//          p.hit(440, 'bell', { d: 2, g: 0.6 });                            // something struck: a pitch and what it is made of
//          p.tone([220, 440], { type: 'reed', a: 0.02, hold: 0.1, d: 0.3 }); // something blown or bowed, here sliding up
//          p.noise({ color: 'pink', a: 0.003, d: 0.2, bp: [1400, 500] });    // air, grit, cloth
//        },
//      }
//
//    Also: ch: 2 (stereo, for things with no place), loop: true (goes on, played with G.audio.loop; make it a second or more and the
//    ends are blended), take: 'cycle' (in turn) or 'climb' (one step further with every shot of a burst), gap (seconds before it may
//    sound again), duck: 0.5 (pushes the music down), bus: 'ui' (never muffled, never slowed), send: 0 (no echo), walls: 0 (through walls).
// 2. Tuning. The station is an A: 55, 110, 220, 440. Notes come from A B D E F# (110 123.47 146.83 164.81 185). Keep C and C# for the
//    answer (tone cards, Caesura, the strike). The Quiet are a semitone flat, on G# (103.83 207.65 415.3) with D# (155.56 311.13).
// 3. Look at it, since nobody here can hear it:   node tools/listen.mjs bell --out /tmp/x   (add --takes for every take)
//    It prints and draws. "small" worse than -6 means a laptop loses most of it: add something between 200 Hz and 4 kHz.
//    "<<<" marks what is wrong: clip, dc, end (a click), level (it cannot be made as loud as asked, so it is all spike: soften it).
// 4. node tools/listen.mjs --needs   reads the source and writes down in needs.js which places ask for it, so that it is made while they
//    load. Do that again whenever a level starts to use a sound it did not use before. If you forget, it plays a little late once.
import guns from './sfx/guns.js';
import enemies from './sfx/enemies.js';
import foes from './sfx/foes.js';
import boarders from './sfx/boarders.js';
import bosses from './sfx/bosses.js';
import surfaces from './sfx/surfaces.js';
import station from './sfx/station.js';
import machines from './sfx/machines.js';
import moments from './sfx/moments.js';
import desk from './sfx/desk.js';
import ui from './sfx/ui.js';
import levels from './sfx/levels.js';
import flight from './sfx/flight.js';
import strike from './sfx/strike.js';
import jobs from './sfx/jobs.js';
import decks from './sfx/decks.js';

export const SFX = {
  ...guns,
  ...enemies,
  ...foes,
  ...boarders,
  ...bosses,
  ...surfaces,
  ...station,
  ...machines,
  ...moments,
  ...desk,
  ...ui,
  ...levels,
  ...flight,
  ...strike,
  ...jobs,
  ...decks,
};

// Not every sound needs every sample. These have next to nothing above 10 kHz (first list) or 14 kHz (second), so they are made at
// half or three quarters of the rate, which saves a quarter of the memory and a good deal of the time.
const DARK = `explosion_far tines_still step_hull organ_note glass_note damper_hum power_down low_health tone_card secret timpanist_roll
  shot_chorus breach_knock shutter_big tannoy_chime tuned bell_plate breath_suit goal alarm hoist latch heal hammer_slam hurt medal
  step_grate rest_step goal_done clapper_ring mortar_fall ready_mortar grand_step string_hum telephone stop promote
  breach_drag turret_turn reload_chorus_in shot_stopper tick_clamp shot_grand grand_rise door_heavy lift_run crane_run engine_stop
  rest_fall damper_drop damper_pulse grand_beam_low`;
const DIM = `shot_mortar tram_run crank_run reload_chorus_out metal_crash clamp_release pulse_wave snore stopper_aim hull_hit kettle pour
  stamp charge breach_push land_soft rest_slam grand_note suit_down impact_hull choir_tone coins upgrade verger_down ready_grand wake
  wind_curtain engine_cutter coin grand_chord engine_start near_miss airlock strike_charge grand_fall rest_draw grand_burst`;
for (const [list, rate] of [[DARK, 22050], [DIM, 32000]]) for (const n of list.split(/\s+/)) SFX[n].rate ??= rate; // prettier-ignore

/** Other names people give the same floor or wall. */
export const SURFACE = {
  enamel: 'metal',
  panel: 'metal',
  steel: 'metal',
  iron: 'metal',
  brass: 'metal',
  copper: 'metal',
  plate: 'metal',
  machine: 'metal',
  terrazzo: 'stone',
  concrete: 'stone',
  marble: 'stone',
  plaster: 'stone',
  brick: 'stone',
  ceramic: 'tile',
  porcelain: 'tile',
  mesh: 'grate',
  grating: 'grate',
  grid: 'grate',
  velvet: 'carpet',
  wool: 'felt',
  canvas: 'cloth',
  paper: 'cloth',
  flesh: 'cloth',
  suit: 'cloth',
  water: 'rubber',
  ice: 'snow',
  dust: 'snow',
};
// steps on things that only have an impact, and the other way about
const NEAREST = {
  step_cloth: 'step_carpet',
  step_leather: 'step_carpet',
  step_glass: 'step_tile',
  impact_snow: 'impact_foam',
  quiet_warn: 'quiet_chime',
  machine_break: 'machine_down',
  ready_stopper: 'stopper_aim',
  ready_muffler: 'muffler_wind',
  empty_down: 'suit_down',
  quiet_down: 'suit_down',
  reload_out: 'reload_carbine_out',
  reload_in: 'reload_carbine_in',
  shot_turret: 'turret_fire',
  shot_clapper: 'clapper_throw',
  clamp: 'clamp_release',
  drill: 'breach_drill',
  phone: 'telephone',
  chime: 'tannoy_chime',
  explosion: 'blast',
  death: 'suit_down',
};
const FAMILY = {
  impact: 'impact_metal',
  step: 'step_metal',
  shot: 'shot_hush',
  ready: 'ready_hush',
  reload: 'reload_carbine_in',
  door: 'door',
  lift: 'lift_run',
  turret: 'turret_turn',
  engine: 'engine_cutter',
  ring: 'ring',
  bell: 'bell',
};

/** The closest thing we have to a sound we do not have: [name or null, is it a proper second name for it?] */
export function stand(name) {
  const [head, ...rest] = String(name).split('_');
  const tail = rest.join('_');
  const same = SURFACE[tail] && `${head}_${SURFACE[tail]}`;
  const like = (same && SFX[same] && same) || NEAREST[same] || NEAREST[name];
  return like ? [like, true] : [FAMILY[head] || null, false];
}
