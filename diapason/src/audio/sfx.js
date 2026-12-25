// Every effect in the game, by name. The recipes live in sfx/*.js.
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
};

// Not every sound needs every sample. These have next to nothing above 10 kHz (first list) or 14 kHz (second), so they are made at
// half or three quarters of the rate, which saves a quarter of the memory and a good deal of the time.
const DARK = `explosion_far tines_still step_hull organ_note glass_note damper_hum power_down low_health tone_card secret timpanist_roll
  shot_chorus breach_knock shutter_big tannoy_chime tuned bell_plate breath_suit goal alarm hoist latch heal hammer_slam hurt medal
  step_grate rest_step strike_note goal_done clapper_ring mortar_fall ready_mortar grand_step string_hum telephone stop promote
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
  step_felt: 'step_carpet',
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
const FAMILY = { impact: 'impact_metal', step: 'step_metal', shot: 'shot_hush', ready: 'ready_hush', reload: 'reload_carbine_in', door: 'door', lift: 'lift_run', turret: 'turret_turn', engine: 'engine_cutter', ring: 'ring', bell: 'bell_plate' }; // prettier-ignore

/** The closest thing we have to a sound we do not have: [name or null, is it a proper second name for it?] */
export function stand(name) {
  const [head, ...rest] = String(name).split('_');
  const tail = rest.join('_');
  const same = SURFACE[tail] && `${head}_${SURFACE[tail]}`;
  const like = (same && SFX[same] && same) || NEAREST[same] || NEAREST[name];
  return like ? [like, true] : [FAMILY[head] || null, false];
}
