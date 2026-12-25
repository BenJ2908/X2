// Which sounds each place can ask for, read from the source by `node tools/listen.mjs --needs`. Do not edit: run it again.
// Only these are made ahead of time. A name that is missing here still plays, a little late the first time.
export const NEEDS = {
  all: `
    ads alarm bell blast button_ting charge_beep charge_land charge_pull clapper_ring clapper_throw click cloth coin crank crouch cup
    denied door door_heavy drip dry flap flash_bang goal goal_done heal heartbeat hint hoop horn hurt impact_carpet impact_cloth
    impact_felt impact_foam impact_glass impact_grate impact_hull impact_leather impact_metal impact_rubber impact_stone impact_tile
    impact_wood jump knockout land land_soft latch lever louvre machine_down map medal melee_hit melee_swing mine_off notice noticed page
    paper pat pick pickup promote ready_hush reload_carbine_in reload_carbine_out reload_hush ring ring_dull ring_ready save scope
    shield_break shield_hit shot_carbine shot_hush shove_hit shove_wind slip_print slip_total snore spark_zap spotted stamp steam
    steam_burst step_boot step_carpet step_felt step_foam step_grate step_heavy step_hull step_metal step_rubber step_shoe step_snow
    step_stone step_tile step_wood stop stop_push string_snap suit_down swap swing switch tick timer toast tram_far use vent wake whiz`,
  hub: `
    applause baton_hit baton_out bell_plate buy footlocker kettle lift_bell lift_doors lift_run lift_start pump purr ready_officer
    ready_verger reload_bell_in reload_bell_out reload_officer reload_reed_in reload_reed_out reload_shutter_in reload_shutter_out
    reload_verger shell_in shot_bell shot_officer shot_reed shot_shutter shot_verger tannoy_chime telephone telephone_up tram_bell tram_run
    tram_stop upgrade verger_down verger_present verger_whistle`,
  w1: `
    bell_plate breach_bloom breach_cut breach_drag breach_fall breach_knock breach_push breach_shutter breach_slam cable_whip card_chime
    collar_tap kettle kettle_sing key_turn lift_stop locker metal_crash muffler_wind oil organ_note pawl pawl_lift ready_tick shot_muffler
    shot_stopper shutter_big stamp_wind stomp stopper_aim stopper_lock stove string_fray string_pluck string_sing strobe_shut tick_break
    tick_clamp tick_coil tick_drain tick_free tick_land tick_leap tick_scuttle tone_card tram_bell tram_doors tram_hoop tram_run tram_stop
    tuned valve`,
  w2: `
    air_fill bell_plate boost breach_drag breach_fall breach_slam card_chime charge clamp_release coupler_break crane_drop crane_run
    damper_hum engine_cutter engine_start explosion_far frog_croak glass_break glass_note hoist kettle lift_run lift_start lift_stop locker
    louvre_motor metal_crash muffler_wind organ_note pen pump radio_off radio_on ready_tick reload_bell_in reload_bell_out
    reload_shutter_in reload_shutter_out shell_in shot_bell shot_muffler shot_shutter shot_stopper shutter_big shutter_small stamp_wind
    stomp stopper_aim stopper_lock tick_break tick_clamp tick_coil tick_drain tick_free tick_land tick_leap tick_scuttle tone_card valve
    wind_curtain`,
  w3: `
    bell_great bell_plate card_chime chain_free clamp_release damper_break explosion_far glass_break glass_note gong hull_hit kettle
    kettle_e locker metal_crash moth_dive moth_past power_down power_up pump ready_tick reload_bell_in reload_bell_out reload_shutter_in
    reload_shutter_out rest_bell rest_draw rest_fall rest_hush rest_kneel rest_raise rest_slam rest_step rest_sweep rest_tear rest_throw
    rest_turn seal_break shell_in shot_bell shot_shutter tender_drink tick_break tick_clamp tick_coil tick_drain tick_free tick_land
    tick_leap tick_scuttle tone_card tram_bell turret_fire turret_overheat turret_turn valve`,
  w4: `
    air_fill airlock breath_suit card_chime clamp_release damper_break damper_draw damper_drop damper_hum damper_pulse damper_step lamp_run
    metal_crash mine_tick mine_unscrew muffler_wind oxygen_low pulse_climb pulse_lee pulse_tick pulse_warn pulse_wave pump ready_tick
    reload_bell_in reload_bell_out reload_reed_in reload_reed_out reload_shutter_in reload_shutter_out rest_bell rest_draw rest_fall
    rest_hush rest_kneel rest_raise rest_slam rest_step rest_sweep rest_tear rest_throw rest_turn seal_break shell_in shot_bell
    shot_muffler shot_reed shot_shutter shot_stopper shutter_big stamp_wind stomp stopper_aim stopper_lock string_pluck tick_break
    tick_clamp tick_coil tick_drain tick_free tick_land tick_leap tick_scuttle tone_card valve`,
  w5: `
    applause bell_plate big_feed breach_bloom breach_cut breach_drag breach_fall breach_knock breach_push breach_shutter breach_slam
    card_chime catch_old charge clamp_release collar_tap counter_push counter_topple crank_run damper_break damper_draw damper_drop
    damper_hum damper_pulse damper_step explosion_far far_guns footlocker fork_stop glass_answer glass_note glove_close hammer_swing
    hull_lean hull_scrape jam_in jam_touch kettle key_turn ladder lamps_fail lever_over lever_rest lid_down lid_lift lift_bell lift_doors
    lift_run lift_start lift_stop lock_on locker lung_far moon_break moth_engine muffler_wind organ_note pawl pawl_lift pen pencil
    pencil_roll power_down power_up proving_note pump quiet_chime radio_on ready_tick reload_bell_in reload_bell_out reload_reed_in
    reload_reed_out reload_shutter_in reload_shutter_out rest_bell rest_draw rest_fall rest_hush rest_kneel rest_raise rest_slam rest_step
    rest_sweep rest_tear rest_throw rest_turn rock_break seal_break shell_in shot_bell shot_muffler shot_reed shot_shutter shot_stopper
    shutter_big stamp_wind stomp stopper_aim stopper_lock stove strain strike_charge strike_note string_fray string_hum string_pluck
    string_sing strobe_shut table_notch tick_break tick_clamp tick_coil tick_drain tick_free tick_land tick_leap tick_scuttle tines_still
    tone_card tuned turret_fire valve`,
  w6: `
    baton_hit baton_out breach_bloom breach_cut breach_drag breach_fall breach_knock breach_push breach_shutter breach_slam card_chime
    door_foam door_squeak hatch hum_a kettle kettle_whistle key_turn knock ladder lamp_on locker mortar_fall muffler_wind pour pump
    ready_mortar ready_officer ready_verger reload_bell_in reload_bell_out reload_mortar reload_officer reload_reed_in reload_reed_out
    reload_shutter_in reload_shutter_out reload_verger shell_in shot_bell shot_mortar shot_muffler shot_officer shot_reed shot_shutter
    shot_stopper shot_verger sing_note sing_third stamp_wind stomp stopper_aim stopper_lock telephone telephone_up timpanist_roll tone_card
    valve verger_down verger_present verger_whistle`,
  w7: `
    baton_hit baton_out bell_plate boost clamp_release coupler_break cutter_fire engine_cutter engine_start engine_stop explosion_far
    fan_chop gap_pass gap_wind hammer_slam hatch hoist hull_hit hull_scrape lock_on lock_warn metal_crash moth_engine near_miss power_down
    pump ready_officer ready_tick ready_verger reload_bell_in reload_bell_out reload_officer reload_reed_in reload_reed_out
    reload_shutter_in reload_shutter_out reload_verger shell_in shot_bell shot_officer shot_reed shot_shutter shot_verger shutter_big
    shutter_small tannoy_chime tick_break tick_clamp tick_coil tick_drain tick_free tick_land tick_leap tick_scuttle tine_hum tone_card
    valve verger_down verger_present verger_whistle`,
  w8: `
    baton_hit baton_out case_door catch_old charge choir_tone clamp_release damper_break damper_draw damper_drop damper_hum damper_pulse
    damper_step fork_stop glass_answer glass_note glove_close grand_beam_high grand_beam_low grand_breath grand_burst grand_chord
    grand_fall grand_lift grand_note grand_rise grand_shut grand_step grand_tink hammer_swing horn_draw jam_in jam_touch kettle kettle_c
    key_turn lamp_on lamps_fail lever_over lever_rest lid_down lid_lift lift_run lift_start lift_stop locker lung_in lung_out
    metronome_break metronome_ping metronome_step metronome_tick metronome_wind moon_break mortar_fall muffler_wind pawl pencil pencil_roll
    power_down proving_note pump quiet_chime ready_grand ready_metronome ready_mortar ready_officer ready_tick ready_verger reload_bell_in
    reload_bell_out reload_chorus_in reload_chorus_out reload_mortar reload_officer reload_reed_in reload_reed_out reload_shutter_in
    reload_shutter_out reload_verger rest_bell rest_draw rest_fall rest_hush rest_kneel rest_raise rest_slam rest_step rest_sweep rest_tear
    rest_throw rest_turn rock_break seal_break shell_in shot_bell shot_chorus shot_grand shot_metronome shot_mortar shot_muffler
    shot_officer shot_reed shot_shutter shot_stopper shot_verger shutter_big shutter_small stamp_wind stomp stopper_aim stopper_lock strain
    strike_charge strike_note string_hum tick_break tick_clamp tick_coil tick_drain tick_free tick_land tick_leap tick_scuttle
    timpanist_roll tines_still tone_card tram_bell valve verger_down verger_present verger_whistle`,
  sim: `
    applause baton_hit baton_out bell_plate breach_slam clamp_release crane_drop crank_run damper_break damper_draw damper_drop damper_hum
    damper_pulse damper_step glass_note grand_beam_high grand_beam_low grand_breath grand_burst grand_chord grand_fall grand_lift
    grand_note grand_rise grand_shut grand_step grand_tink hatch kettle lamp_on metronome_break metronome_ping metronome_step
    metronome_tick metronome_wind mortar_fall muffler_wind power_down power_up pump ready_grand ready_metronome ready_mortar ready_officer
    ready_tick ready_verger reload_bell_in reload_bell_out reload_mortar reload_officer reload_reed_in reload_reed_out reload_shutter_in
    reload_shutter_out reload_verger rest_bell rest_draw rest_fall rest_hush rest_kneel rest_raise rest_slam rest_step rest_sweep rest_tear
    rest_throw rest_turn seal_break shell_in shot_bell shot_grand shot_metronome shot_mortar shot_muffler shot_officer shot_reed
    shot_shutter shot_stopper shot_verger stamp_wind stomp stopper_aim stopper_lock string_fray tick_break tick_clamp tick_coil tick_drain
    tick_free tick_land tick_leap tick_scuttle timpanist_roll tuned upgrade verger_down verger_present verger_whistle`,
};
