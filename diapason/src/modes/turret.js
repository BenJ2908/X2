// TURRET: Battery Six on the outer tine. A gun with two barrels, a seat that goes round with it, and a lot of sky.
// About being good at something. Shots take time to get there, so everything has to be led; the barrels get hot and have to
// be rested; the ring has weight. What can be lost is the battery (a gauge) and the lights of three streets, never a life.
//
//   const r = await S.mode('turret', { house: L.six, waves: 'moths', onEvent: (name, info) => { … } });
//
// WHAT IT NEEDS. A room and a gun, made by the level so that the player can walk up to them and sit down:
//   build(b, L)      L.backdrop = makeBackdrop(L.G, L, { view: 'battery' });
//                    const h = gunHouse(b, L, { at: [0, 0, 0], yaw: 0, door: 'open' });   // turret/house.js
//                    L.mark('foot', ...h.foot);                                           // where to stand to climb in
//   setup(S, L)      L.six = new Battery(L, { at: [0, 0, 0], yaw: 0, rest: true });       // turret/battery.js
// Without `house` it brings a Battery of its own to `at` and `yaw` and takes it away again: the shaders are then compiled
// when it starts, which shows. The gun-house fills a drum 11.2 m across and 8 m high; the ledge outside is 15 m across.
//
// OPTIONS
//   house      the Battery. at, yaw: where to put one if there is none.
//   waves      'drill' | 'moths' | 'bombers' | 'tenders' | 'rest', or a list of those, or a list of entries (turret/waves.js)
//   survival   true: waves without end, each a little quicker, the Long Rest every tenth; over when the battery is lost
//   lesson     true: teaches the handles, the lead and the vent, once each, when they are wanted
//   onEvent    (name, info): everything worth talking about; the list is below. If it returns a promise for 'wave',
//              'clear', 'say' or 'retry', nothing more comes out of the dust until that is kept.
//   enter      seconds to get into the seat (1.1). leave: seconds to get out of it (0.9).
//   lost       streets already dark when it begins, ['candlewick', 'tallow', 'reedham']
//   stay       true: when the script runs out they stay in the seat, the gun still theirs, and the event 'ready' comes with
//              the result so far. G.mode.T.more(waves) goes on from there; G.mode.T.up() gets them out of it, and only then
//              does S.mode resolve. G.mode.T.empty = true: the hoist has stopped, and the gun only clicks ('empty', once a pull).
//
// RESOLVES { won, score, hits, shots, accuracy, streak (the longest), kills, lost (streets), dark: [names], wave (how many
//   were reached), fails, helped (Bao finished one) }. Survival always resolves won: false.
//
// EVENTS
//   seated {}                    in the seat, hands on the handles
//   wave { name, n, left }       a wave begins; left: { moth: 15 }     clear { name, n, accuracy, hurts, bonus, score }  it is over
//   call { kind, n, az, el }     a glint in the dust, before anything can be hit    enter { kind, n }   they are on their way
//   say { id }                   a { t, say } entry in the script
//   first {}                     the first shot of all                 hit { kind, hp }   damaged   swallow { kind }  felt ate it
//   down { kind, left, streak, points, how }   how: 'dive' for a moth caught on its way in; left: of that kind in this wave
//   multi { n }                  three with one burst                  streak { n, mult }  every fifth in a row
//   miss { n }                   n shots in a row have hit nothing     again { kind }     a drogue is coming round again
//   peel { side }                a moth has started its dive           idle {}            nothing fired for nine seconds
//   pink {} overheat {} vent {}  the barrels                           moon {}            the gun has swung past Tacet
//   hurt { kind, battery }       kind: 'dart' | 'mine' | 'mute'        jam {} free {}     the ring
//   near { street, name } latch { street, name } dark { street, name, lost } lit { street, name }   tenders and the lamps
//   rest { phase, … }            appear, silence, breathe { order }, tell { n } (its lamp is lit, it opens in a second),
//                                lid { n, left } (one is gone), lidmiss { n }, done (it folds and turns), gone
//   through { kind }             a bomber has got past             lost {}            the battery gave out; retry follows
//   retry { n, wave } offer { n } helped {}    ready { …the result so far }    over { …the result }    empty {}
//
// CONTROLS. Mouse, stick, finger or arrow keys to aim; {fire} (or jump) both barrels, hold to keep firing; {reload} vents
// them for two seconds; {aim} looks closer; {use}, or rocking the gun, frees a jammed ring.
import * as THREE from 'three';
import { View, promise } from './common.js';
import { angleDelta, clamp, damp, lerp, makeRng, smooth, Spring, wrapAngle } from '../core/util.js';
import { Battery } from './turret/battery.js';
import { fly, follow, lead, marks } from './turret/field.js';
import { Gunner } from './turret/gunner.js';
import { DEG, GEO } from './turret/models.js';
import { Run } from './turret/run.js';
import { STREETS, scriptOf } from './turret/waves.js';

const V = () => new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const [v1, v2, v3, v4, s1] = [V(), V(), V(), V(), V()];
const [q1, e1] = [new THREE.Quaternion(), new THREE.Euler(0, 0, 0, 'YXZ')];
const SPEED = 820; // metres a second
const RATE = 5.2; // shots a second, barrels taking turns
const FOV = [62, 30];
const HOT = 0.7;
const MOON = 70 * DEG;

/**
 * What the three settings mean to a gunner. Slack is in degrees of forgiveness round the line of the shot; more: how many more
 * moths come down at a time; mend: how much of the glass is put right between the waves of the side job.
 */
const GRADES = [
  { lead: 1, box: 0.9, harm: 0.5, pace: 1.35, heat: 0.8, slack: 0.95, fly: 0.85, tough: 0.8, lid: 1.3, drink: 9, more: 0, mend: 0.35 },
  { lead: 0.8, box: 0.6, harm: 1, pace: 1, heat: 1, slack: 0.62, fly: 1, tough: 1, lid: 1, drink: 6, more: 0, mend: 0.2 },
  { lead: 0, box: 0, harm: 1.5, pace: 0.75, heat: 1.15, slack: 0.42, fly: 1.14, tough: 1.15, lid: 0.85, drink: 4.5, more: 1, mend: 0.1 },
];
const NAMES = { drogue: 'drogues', moth: 'moths', bomber: 'bombers', mute: 'mutes', tender: 'tenders', mine: 'mines', rest: 'lids' };

export async function create(G, L, o = {}) {
  const [done, finish] = promise();
  const T = new Turret(G, L, o, finish);
  return {
    done,
    lock: true,
    player: false,
    hideHands: true,
    T,
    update: (dt) => T.update(dt),
    dispose: () => T.dispose(),
    auto: (dt, bot) => T.auto(dt, bot),
  };
}

class Turret {
  constructor(G, L, o, finish) {
    Object.assign(this, { G, L, o, finish });
    this.grade = GRADES[G.save?.data?.difficulty ?? 1] || GRADES[1];
    this.rng = makeRng(o.seed ?? 611);
    this.speed = SPEED;
    this.six = o.house || new Battery(L, { at: o.at, yaw: o.yaw });
    this.six.inUse = true;
    const { mount, sky } = this.six;
    this.mount = mount;
    this.sky = sky;
    this.marks = this.six.marks;
    const list = o.survival && !o.waves ? [] : scriptOf(o.waves || 'moths');
    if (o.survival || list.some((e) => e.kind === 'rest')) this.six.addRest();
    this.rest = this.six.rest;

    this.foes = [];
    this.flocks = [];
    this.t = this.dt = 0;
    this.battery = 1;
    this.lost = new Set(o.lost || []);
    this.lamps = new Map();
    for (const [id, s] of Object.entries(STREETS)) this.light(s.i, this.lost.has(id) ? 0 : 1);

    // the seat
    const P = G.player;
    const cam = G.engine.camera;
    this.was = { yaw: P.yaw, pitch: P.pitch };
    this.start = { p: cam.position.clone(), q: cam.quaternion.clone(), f: G.engine.fov ?? cam.fov };
    this.seat = 0;
    this.aim = { yaw: mount.yaw, pitch: clamp(mount.pitch, 0.1, 0.5) };
    this.zoom = 0;
    this.nod = new Spring(190, 17);
    this.shove = new Spring(260, 21);
    this.roll = 0;
    this.trauma = 0;
    this.press = 0;

    // the gun
    this.heat = 0;
    this.locked = 0; // seconds before the handles answer again
    this.clock = 0;
    this.since = 9;
    this.queue = 0;
    this.barrel = 0;

    // the count
    this.score = this.shots = this.hits = this.kills = this.hurts = 0;
    this.streak = this.longest = this.dry = this.recent = 0;
    this.lastKill = -9;
    this.quiet = 0;
    this.offer = 0;
    this.taught = {};

    this.track = null;
    this.mark = { foe: null, k: 0, far: 700, size: 0.02, r: 0.02, at: V(), to: V(), bead: V().set(0, 0, -1), box: V().set(0, 0, -1) };
    this.shown = {};
    this.tags = new Map();
    this.dive = V();
    this.blind = 0; // seconds with nothing in sight to shoot at
    this.run = new Run(this, list, !!o.survival);

    mount.manned = false;
    mount.held = true;
    mount.clink = (p, k) => this.L.G.audio.at('tick', this.toLevel(p, s1), { vol: 0.25 + k * 0.5, rate: 1.4 + this.rng() * 0.5 });
    G.touch?.layout?.('turret', { buttons: ['fire', 'fire2', 'aim', 'reload', 'use'], labels: { reload: 'Vent' } });
    this.loop = G.audio?.loop?.('gun ring', 'turret_turn', null, { vol: 0 });
    this._markers();
  }

  // ---- what the sky asks of the gun ------------------------------------------------------------------------------
  get kind() {
    return 1 + 0.25 * this.run.fails; // kinder each time
  }
  get pace() {
    return this.grade.pace * (1 + 0.08 * this.run.fails);
  }
  get fly() {
    return this.grade.fly;
  }
  get tough() {
    return this.grade.tough;
  }
  get lid() {
    return this.grade.lid * (1 + 0.12 * this.run.fails);
  }
  get drink() {
    return this.grade.drink * (1 + 0.2 * this.run.fails);
  }
  get slack() {
    const touch = this.G.input.device === 'mouse' || this.G.settings.assist === false ? 0 : 0.18;
    return this.grade.slack * (1 + 0.12 * this.run.fails) + touch;
  }
  event(name, info = {}) {
    return this.o.onEvent?.(name, info);
  }
  add(f) {
    this.foes.push(f);
    if (f.kind === 'mine') this.teach('mine', 'Felt swallows a shot. Hit the light in the middle. {aim} looks closer.');
    return f;
  }
  count(kind) {
    let n = 0;
    for (const f of this.foes) if (f.alive && !f.minor && (!kind || f.kind === kind)) n++;
    return n;
  }
  lead(f, out) {
    return lead(this, f, out);
  }
  /** With `stay`: something else comes out of the dust for somebody who is still sitting there. */
  more(waves) {
    const list = scriptOf(waves);
    if (list.some((e) => e.kind === 'rest')) this.rest = this.six.addRest();
    this.failed = (this.failed || 0) + this.run.fails;
    this.run.fails = 0;
    this.run.more(list);
  }
  /** With `stay`: that will do. */
  up() {
    this.run.state = 'over';
    return this.end(true);
  }
  /** Which way somebody is looking, in the house's frame. */
  look(out) {
    const c = Math.cos(this.aim.pitch);
    return out.set(-Math.sin(this.aim.yaw) * c, Math.sin(this.aim.pitch), -Math.cos(this.aim.yaw) * c);
  }
  toLevel(v, out = v) {
    return this.mount.toLevel(v, out);
  }
  toLevelDir(v, out = v) {
    return out.copy(v).applyAxisAngle(UP, this.mount.home);
  }
  /** Something out there makes a noise: heard from its direction, fainter with distance. */
  sound(name, pos, o = {}) {
    const d = pos.length();
    s1.copy(pos).multiplyScalar(Math.min(1, 14 / (d || 1)));
    this.G.audio?.at?.(name, this.toLevel(s1), { vol: (o.vol ?? 1) * clamp(1.15 - d / 2300, 0.12, 1), rate: o.rate ?? 1, range: 60 });
  }
  glint(at, n) {
    for (let i = 0; i < Math.min(9, n); i++) {
      v1.copy(at);
      v1.x += (this.rng() - 0.5) * 420;
      v1.y += (this.rng() - 0.5) * 200;
      this.sky.puff(5, i ? v1 : at, 0, 0, 0, 0.7 + this.rng() * 0.5, 26, 40, 0.75, 1, 0.92, 6, i * 0.13);
    }
    this.sound('glass_note', at, { vol: 1.6, rate: 1.5 });
  }

  // ---- hits, misses and the count ----------------------------------------------------------------------------------
  _tick(at, k) {
    v3.copy(at).sub(this.mount.eye(v4)).normalize();
    this.marks.tick(this.toLevelDir(v3), k);
  }
  struck(f, at) {
    this._tick(at, 0);
    this.G.hud.hit('hit');
    this.sound('impact_felt', at, { vol: 1.3, rate: 0.7 });
    this.event('hit', { kind: f.kind, hp: f.hp / f.full });
  }
  swallowed(f, at) {
    this._tick(at, 2);
    f.flash = Math.max(f.flash, 0.25);
    this.sky.puff(0, at, 0, 0, 0, 0.9, 3, 9, 0.3, 0.28, 0.46, 0.8);
    this.sound('impact_felt', at, { vol: 0.8, rate: 0.45 });
    this.event('swallow', { kind: f.kind });
    if (f.big && this.t > (this.nagged || 0)) {
      this.nagged = this.t + 4;
      this.event('rest', { phase: 'lidmiss', n: f.order[f.step] });
    }
    this._dry();
  }
  wide() {
    this._dry();
  }
  _dry() {
    if (this.leaving) return;
    this.dry++;
    if (this.dry === 7 || (this.dry > 7 && this.dry % 14 === 0)) {
      this.event('miss', { n: this.dry });
      this.teach(
        'lead',
        this.grade.lead
          ? 'Shots take time to get there. Aim at the small brass ring in front.'
          : 'Shots take time to get there. Aim where it is going to be.',
      );
    }
    if (this.dry === 14) this._streak(0);
  }
  _streak(n) {
    this.streak = n;
    this.longest = Math.max(this.longest, n);
  }
  down(f, at) {
    this._tick(at, 1);
    this.G.hud.hit('down');
    this.sound('suit_down', at, { vol: 1.5, rate: f.full > 3 ? 0.6 : 1.1 });
    if (f.minor) {
      this.score += f.points;
      return;
    }
    if (f.full > 5) {
      this.G.freeze?.(0.05);
      this.sound('explosion_far', at, { vol: 1.2, rate: 0.8 });
    }
    this._credit(f.kind, f.points, f.kill);
    if (f.kind === 'tender' && f.street) this._untag(f);
  }
  _credit(kind, base, how) {
    const { left } = this.run;
    this.kills++;
    this._streak(this.streak + 1);
    const mult = Math.min(4, 1 + Math.floor(this.streak / 5) * 0.5);
    const points = Math.round(base * mult);
    this.score += points;
    if (left[kind]) left[kind]--;
    this.recent = this.t - this.lastKill < 1.1 ? this.recent + 1 : 1;
    this.lastKill = this.t;
    this.event('down', { kind, left: left[kind] || 0, streak: this.streak, points, how });
    if (this.recent === 3) this.event('multi', { n: 3 });
    if (this.streak % 5 === 0) this.event('streak', { n: this.streak, mult });
    this._chalk(kind);
  }
  _chalk(kind) {
    const { left } = this.run;
    if (!left[kind]) kind = Object.keys(left).find((k) => left[k] && k !== 'rest') || kind;
    const n = left[kind] || 0;
    if (!n && this.rest?.busy) return; // it is leaving: the slate still says to look
    const row = this.streak > 2 ? `${this.streak} in a row` : '';
    if (n) this.mount.write(`#${n}\n${n === 1 ? NAMES[kind].replace(/s$/, '') : NAMES[kind]} left\n${row}`);
    else this.mount.write(`#None\n${row}`);
  }
  lidHit(f, lid, at, dead) {
    if (!dead) return this.struck(f, at);
    this._tick(at, 1);
    this.G.hud.hit('down');
    this.G.freeze?.(0.07);
    this.trauma = Math.max(this.trauma, 0.35);
    this.sound('damper_break', at, { vol: 2, rate: 0.6 });
    this._credit('rest', f.points);
    this.mount.write(f.left ? `#${f.left}\n${f.left === 1 ? 'lid' : 'lids'} left` : '#Look');
    this.event('rest', { phase: 'lid', n: lid.i + 1, left: f.left });
    return undefined;
  }

  // ---- what they do to you ----------------------------------------------------------------------------------------------
  harm(kind, pos, k) {
    if (this.leaving || this.run.state !== 'run') return;
    const { mount } = this;
    const { glass } = mount;
    this.battery = Math.max(0, this.battery - (k * this.grade.harm) / this.kind);
    if (this.battery < 0.005) this.battery = 0; // ten tenths, less ten of them, is not quite nothing to a computer
    if (this.empty) this.battery = Math.max(0.12, this.battery); // nobody can be blamed for what they cannot shoot at
    this.hurts++;
    this._streak(0);
    const bearing = Math.atan2(-pos.x, -pos.z);
    let az = wrapAngle(bearing - mount.yaw);
    if (Math.abs(az) < 0.27) az = az < 0 ? -0.34 : 0.34; // there is no glass in the slot
    const el = clamp(Math.atan2(pos.y - 2.4, Math.hypot(pos.x, pos.z)), 0.12, 1.1);
    glass?.crack(az, el, kind === 'dart' ? 0.55 + this.rng() * 0.4 : 1.1);
    if (kind !== 'dart' && glass) {
      glass.cold(az, el, 1.3);
      glass.frost = Math.min(0.75, glass.frost + 0.28);
    }
    this.trauma = Math.min(1, this.trauma + (kind === 'dart' ? 0.5 : 0.8));
    this.roll += (az > 0 ? -1 : 1) * 0.02;
    this.G.hud.hurt(wrapAngle(bearing - this.aim.yaw), kind === 'dart' ? 0.35 : 0.7);
    this.G.input.rumble?.(0.8, 0.5, 220);
    this.sound('hull_hit', pos, { vol: 1.2, rate: kind === 'dart' ? 1.15 : 0.8 });
    this.sound(kind === 'dart' ? 'impact_glass' : 'glass_break', pos, { vol: 0.8 });
    this.L.G.fx?.smoke?.(this.toLevel(v1.set(pos.x, pos.y, pos.z).normalize().multiplyScalar(4.4).setY(3.2)), {
      n: 5,
      size: 0.7,
      life: 1.4,
      color: 0x8a86a0,
    });
    this.event('hurt', { kind, battery: this.battery });
    if (kind === 'mute' && !mount.jam && this.battery > 0) this._jam();
    if (this.battery <= 0) this._down();
  }
  _down() {
    this.event('lost', { battery: 0 });
    this.G.audio.play('metal_crash', { vol: 0.9, rate: 0.7 });
    this.G.audio.play('power_down', { vol: 0.8 });
    this.run.fail();
  }
  _jam() {
    this.mount.stick();
    this.G.audio.play('metal_crash', { vol: 0.8 });
    this.event('jam');
    this.G.hud.hint('The ring has jammed. Rock the gun left and right, or hold {use}.', 5);
  }
  _work(dt) {
    const { mount, aim, G } = this;
    const j = mount.jam;
    if (!j) return;
    let off = angleDelta(j.yaw, aim.yaw);
    if (Math.abs(off) > 0.42) aim.yaw = j.yaw + (off = clamp(off, -0.42, 0.42));
    const side = off > 0.09 ? 1 : off < -0.09 ? -1 : j.side;
    if (side !== j.side) {
      if (j.side) {
        j.left -= 0.17;
        this.trauma = Math.max(this.trauma, 0.25);
        G.audio.play('lever', { vol: 0.8, rate: 0.7 + this.rng() * 0.2 });
      }
      j.side = side;
    }
    if (this.helper ? this.helper.out.free : G.input.down('use')) j.left -= dt / 2.3;
    if (j.left > 0) return;
    mount.jam = null;
    this.trauma = Math.max(this.trauma, 0.3);
    G.audio.play('latch', { vol: 1, rate: 0.8 });
    this.event('free');
  }
  /** A moth goes by the glass, close enough to see the stitching. */
  pass(f) {
    this.sound('moth_past', f.pos, { vol: 1.2 });
    this.trauma = Math.max(this.trauma, 0.16);
  }

  // ---- streets -------------------------------------------------------------------------------------------------------
  /** One street's lamps, 0 to 1. */
  light(i, k) {
    this.lamps.set(i, k);
    this.six.light(i, k);
  }
  /** It let go in time: they come back, a few at once. */
  relight(i, k) {
    this.back ||= new Map();
    this.back.set(i, k);
    const [id, s] = Object.entries(STREETS).find((e) => e[1].i === i) || [];
    if (id) this.event('lit', { street: id, name: s.name });
    this.G.audio.play('power_up', { vol: 0.5 });
  }
  dark(f) {
    this.lost.add(f.id);
    this._streak(0);
    this._untag(f);
    this.sound('power_down', f.post, { vol: 1.6 });
    this.trauma = Math.max(this.trauma, 0.2);
    this.mount.write(`#Dark\n${f.street.name}`);
    this.event('dark', { street: f.id, name: f.street.name, district: f.street.i, lost: this.lost.size });
  }
  _lamps(dt) {
    if (!this.back?.size) return;
    for (const [i, k] of this.back) {
      const n = Math.min(1, k + dt * 0.8);
      this.light(i, n);
      n >= 1 ? this.back.delete(i) : this.back.set(i, n);
    }
  }
  /** The Long Rest brings its own quiet. */
  hush(on) {
    this.hushed = on;
    this.G.audio?.mix?.(on ? 'silence' : 'play');
    this.G.music?.set?.(on ? 'silence' : 'calm');
  }

  // ---- the script's side ------------------------------------------------------------------------------------------------
  wave(e) {
    if (e.music && !this.hushed) this.G.music?.set?.(e.music);
    this.count0 = { shots: this.shots, hits: this.hits, hurts: this.hurts, kills: this.kills };
    this.mount.glass?.mend();
    this.battery = Math.max(this.battery, this.run.endless ? Math.min(1, this.battery + this.grade.mend) : 1);
    this.helper = null;
    this.offer = 0;
    if (this.run.endless) this.G.hud.toast(`Wave ${e.n}`, { icon: 'gun', sec: 2 });
    const [kind, n] = Object.entries(this.run.left)[0] || [];
    this.mount.write(kind && kind !== 'rest' ? `#${n}\n${NAMES[kind]}` : '');
    if (this.o.lesson) this.teach('gun', 'Swing the gun with {look}. {fire} fires both barrels.', 6);
  }
  clear(e) {
    const c = this.count0 || { shots: 0, hits: 0, hurts: 0, kills: 0 };
    const shots = this.shots - c.shots;
    const accuracy = shots ? Math.min(1, (this.hits - c.hits) / shots) : 0;
    const hurts = this.hurts - c.hurts;
    const bonus = this.kills > c.kills ? Math.round(accuracy * 50) * 10 + (hurts ? 0 : 300) : 0;
    this.score += bonus;
    if (shots) this.mount.write(`#${Math.round(accuracy * 100)}%\nof shots`);
    if (bonus && !hurts) this.G.audio.play('bell_plate', { vol: 0.5 });
    if (!this.hushed && !this.run.endless) this.G.music?.set?.('work');
    this.run.tell('clear', { name: e.wave, n: this.run.k, accuracy, hurts, bonus, score: this.score });
  }
  /** Back to the start of the wave, with the glass swept up. */
  again() {
    for (const f of this.foes) f.leave?.();
    this.foes.length = this.flocks.length = 0;
    this.tags.clear();
    this._markers();
    this.sky.clear();
    const { mount } = this;
    mount.jam = null;
    mount.glass?.mend();
    mount.glass?.thaw(9);
    this.battery = 1;
    this.heat = this.locked = this.dry = this.trauma = 0;
    this._streak(0);
    this.back?.clear();
    this.lost = new Set(this.run.dark);
    for (const [id, s] of Object.entries(STREETS)) this.light(s.i, this.lost.has(id) ? 0 : 1);
    this.hush(false);
    this.G.music?.set?.(this.run.wave.music || 'fight');
    this.mount.write('#Again');
    this.G.audio.play('power_up', { vol: 0.6 });
  }
  /** Say a thing once, when it is wanted. */
  teach(id, text, sec = 5) {
    if (this.taught[id] || !this.o.lesson) return;
    this.taught[id] = true;
    this.G.hud.hint(text, sec);
  }

  // ---- every frame -------------------------------------------------------------------------------------------------------------
  update(dt) {
    if (this.gone) return;
    this.t += dt;
    this.dt = dt;
    const { mount, sky } = this;
    this._look(dt);
    this._work(dt);
    this._gun(dt);
    mount.aim(this.aim.yaw, this.aim.pitch);
    mount.heat = this.heat;
    mount.venting = damp(mount.venting, this.locked > 0.25 ? 1 : 0, 9, dt);
    mount.charge(this.battery, dt);
    mount.step(dt);
    sky.begin(dt);
    if (this.seat >= 1 && !this.leaving) this.run.update(dt);
    fly(this, dt);
    if (this.leaving) this.track = null;
    else follow(this);
    marks(this, dt);
    sky.end();
    this._lamps(dt);
    this._camera(dt);
    this._hud(dt);
    this._noise(dt);
  }
  _look(dt) {
    const { G, aim } = this;
    const I = G.input;
    const sitting = this.seat >= 1 && !this.leaving;
    this.zoom = damp(this.zoom, sitting && !this.helper && I.down('aim') ? 1 : 0, 9, dt);
    if (this.leaving) {
      aim.yaw += angleDelta(aim.yaw, 0) * (1 - Math.exp(-3 * dt));
      aim.pitch = damp(aim.pitch, 0.12, 3, dt);
      return;
    }
    if (this.helper) return this._helped(dt);
    if (this.seat < 0.6) return;
    const k = lerp(0.85, 0.42, this.zoom);
    let dx = I.look.x * k;
    let dy = I.look.y * k;
    const { x, y } = I.move;
    if (x || y) {
      // keys start slowly, so that a tap is a small correction
      this.press = Math.min(1, this.press + dt * 1.5);
      const s = lerp(0.4, 1.7, smooth(this.press)) * lerp(1, 0.4, this.zoom) * dt;
      dx += x * s;
      dy -= y * s * 0.8;
    } else this.press = 0;
    if (I.device !== 'mouse' && G.settings.assist !== false) [dx, dy] = this._steady(dx, dy, dt);
    aim.yaw = wrapAngle(aim.yaw - dx);
    aim.pitch = clamp(aim.pitch - dy, GEO.low, GEO.high);
  }
  /** Steady hand: near the bead the handles are heavier, and the gun goes with it a little. */
  _steady(dx, dy, dt) {
    const m = this.mark;
    if (!this.track) {
      this.steady = null;
      return [dx, dy];
    }
    const yaw = Math.atan2(-m.to.x, -m.to.z);
    const pitch = Math.atan2(m.to.y, Math.hypot(m.to.x, m.to.z));
    const off = Math.hypot(angleDelta(this.aim.yaw, yaw) * Math.cos(pitch), pitch - this.aim.pitch);
    const near = smooth(1 - off / (5 * DEG));
    this.moving = dx || dy ? 0.4 : Math.max(0, (this.moving || 0) - dt);
    const s = this.steady;
    if (s && s.f === this.track && this.moving > 0 && near > 0) {
      dx = dx * lerp(1, 0.55, near) - clamp(angleDelta(s.yaw, yaw), -0.05, 0.05) * near * 0.65;
      dy = dy * lerp(1, 0.55, near) - clamp(pitch - s.pitch, -0.05, 0.05) * near * 0.65;
    }
    this.steady = s || {};
    this.steady.f = this.track;
    this.steady.yaw = yaw;
    this.steady.pitch = pitch;
    return [dx, dy];
  }
  _helped(dt) {
    const o = this.helper.think(dt);
    const k = 1 - Math.exp(-7 * dt);
    this.aim.yaw = wrapAngle(this.aim.yaw + clamp(angleDelta(this.aim.yaw, o.yaw) * k, -2 * dt, 2 * dt));
    this.aim.pitch = clamp(this.aim.pitch + clamp((o.pitch - this.aim.pitch) * k, -1.6 * dt, 1.6 * dt), GEO.low, GEO.high);
  }

  // ---- the gun ------------------------------------------------------------------------------------------------------------------
  _gun(dt) {
    const { G } = this;
    const I = G.input;
    const g = this.grade;
    this.since += dt;
    this.clock -= dt;
    if (this.locked > 0) {
      this.locked -= dt;
      this.heat = Math.max(0, this.heat - this.cool * dt);
      this.mount.glass?.thaw(dt * 0.5);
      if (this.locked <= 0) G.audio.play('latch', { vol: 0.9, rate: 1.2 });
    } else if (this.since > 0.3) this.heat = Math.max(0, this.heat - 0.13 * dt);
    if (this.seat < 1 || this.leaving || this.run.state === 'fail') return;
    const by = this.helper?.out;
    if (this.queue > 0 && (this.queue -= dt) <= 0) this._shoot(1.05);
    if (this.locked > 0) return;
    if (by ? by.vent : I.hit('reload') && !this.mount.jam) return this._vent();
    const want = by ? by.fire : I.down('fire') || I.down('jump');
    if (this.empty) {
      if (want && !this.pulled) {
        G.audio.play('dry', { vol: 0.9, rate: 0.7 });
        this.event('empty');
      }
      this.pulled = want;
      return;
    }
    if (!want) {
      this.pulled = false;
      this.quiet += dt;
      if (this.quiet > 9 && this.count()) {
        this.quiet = 0;
        this.event('idle');
      }
      return;
    }
    this.quiet = 0;
    if (!this.pulled && this.since > 0.32) {
      // the first pull is both barrels, one a breath behind the other
      this._shoot(1.05);
      this.queue = 0.045;
      this.clock = 0.27;
    } else if (this.clock <= 0) {
      this._shoot(1);
      this.clock = Math.max(this.clock + 1 / RATE, 0.6 / RATE);
    }
    this.pulled = true;
    if (this.heat >= HOT && !this.pink) {
      this.pink = true;
      this.event('pink');
      this.teach('heat', 'The barrels are getting hot. {reload} opens the jackets.');
      if (!this.o.lesson && !this.taught.heat) this.taught.heat = true;
    }
    if (this.heat < HOT * 0.6) this.pink = false;
    if (this.heat >= 1) {
      this.locked = 3.4;
      this.cool = 1 / 3.2;
      this.queue = 0;
      this.event('overheat');
      G.audio.play('turret_overheat', { vol: 1 });
      this._steam(3, 1);
      this.mount.write('#Hot');
      if (!this.taught.hot) G.hud.hint('Too hot. The jackets open by themselves, slowly. {reload} does it in two seconds.', 4);
      this.taught.hot = true;
    }
  }
  _vent() {
    if (this.heat < 0.06) return void this.G.audio.play('click', { vol: 0.5 });
    this.locked = 2;
    this.cool = this.heat / 1.7;
    this.queue = 0;
    this.pink = false;
    this.event('vent', { heat: this.heat });
    this.G.audio.play('vent', { vol: 0.6 + 0.4 * this.heat });
    this._steam(1.5, 0.4 + this.heat * 0.6);
  }
  _steam(sec, k) {
    const { mount } = this;
    for (let i = 0; i < 2; i++)
      for (const z of [1.3, 2.1]) {
        mount.muzzle(i, v1, z);
        v2.set(i ? 0.8 : -0.8, 0.75, 0.15).applyAxisAngle(UP, mount.yaw);
        this.G.fx?.steam?.(this.toLevel(v1), this.toLevelDir(v2), { rate: 20 * k, size: 0.55, sec, reach: 1.6 });
      }
  }
  _shoot(k) {
    const { G, mount, sky, L } = this;
    const i = this.barrel;
    this.barrel ^= 1;
    const from = mount.muzzle(i, v1);
    // the two lines of fire cross where the thing being followed is, or a good way out
    const far = this.track ? this.mark.far : 700;
    const to = this.look(v2).multiplyScalar(far).add(mount.eye(v4)).sub(from).normalize();
    const gun = mount.dir(v3);
    const off = Math.acos(clamp(gun.dot(to), -1, 1));
    if (off > 4 * DEG) to.lerp(gun, 1 - (4 * DEG) / off).normalize();
    const loose = 0.0009 + 0.005 * Math.max(0, this.heat - HOT);
    to.x += (this.rng() - 0.5) * loose;
    to.y += (this.rng() - 0.5) * loose;
    to.z += (this.rng() - 0.5) * loose;
    sky.bolt(from, to, SPEED);
    this.shots++;
    this.since = 0;
    this.heat = Math.min(1, this.heat + 0.042 * this.grade.heat);
    const first = !this.fired;
    if (first) {
      this.fired = true;
      k = 1.5;
      this.event('first');
      G.freeze?.(0.05);
      G.audio.play('bell_plate', { vol: 0.7, rate: 0.6 });
      for (let n = 0; n < 5; n++)
        G.fx?.smoke?.(this.toLevel(s1.set(Math.sin(n * 1.26) * 4.6, 6.2, Math.cos(n * 1.26) * 4.6)), {
          n: 3,
          size: 0.6,
          life: 2.4,
          rise: -0.7,
          color: 0xbfae98,
          alpha: 0.3,
        });
    }
    mount.fire(i, k);
    const calm = G.settings.reduce ? 0 : (G.settings.shake ?? 1);
    this.nod.kick(0.145 * k * calm);
    this.shove.kick(0.62 * k * (G.settings.reduce ? 0.3 : 1));
    this.trauma = Math.max(this.trauma, 0.15 * k);
    this.roll += (i ? -1 : 1) * 0.0035 * calm;
    G.input.rumble?.(0.55 * k, 0.35, 70);
    G.audio.play('turret_fire', { vol: 0.95, rate: 1 + this.heat * 0.12 + (this.rng() - 0.5) * 0.03, pan: i ? 0.25 : -0.25 });
    this.toLevel(from, s1);
    this.toLevelDir(to, v3);
    G.fx?.muzzle?.(s1, v3, 'turret');
    if (!G.settings.reduce) L.flash(s1.x, s1.y, s1.z, 0xffc078, 60, 16, 0.09);
  }

  // ---- the seat -----------------------------------------------------------------------------------------------------------------
  _camera(dt) {
    const { G, aim, mount } = this;
    if (this.view) return this.view.update(dt);
    const cam = G.engine.camera;
    const calm = G.settings.reduce ? 0 : (G.settings.shake ?? 1);
    this.nod.step(dt);
    this.shove.step(dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    // the seat leans out of a turn
    this.roll = damp(this.roll, calm * clamp(mount.vy * -0.012, -0.03, 0.03), 7, dt);
    const s = this.trauma * this.trauma * calm;
    const sx = Math.sin(this.t * 43) * 0.011 * s + Math.sin(this.t * 71) * 0.006 * s;
    const sy = Math.sin(this.t * 37 + 2) * 0.012 * s;
    const p = mount.eye(v1);
    p.addScaledVector(mount.dir(v2), -clamp(this.shove.x, -0.06, 0.12));
    this.toLevel(p);
    e1.set(aim.pitch + this.nod.x * 0.35 + sx, mount.home + aim.yaw + sy, this.roll);
    q1.setFromEuler(e1);
    let f = lerp(FOV[0], FOV[1], this.zoom);
    if (this.seat < 1) {
      this.seat = Math.min(1, this.seat + dt / Math.max(0.01, this.o.enter ?? 1.1));
      const k = smooth(this.seat);
      const { start } = this;
      p.lerpVectors(start.p, p, k);
      p.y += Math.sin(Math.PI * k) * 0.22;
      q1.slerpQuaternions(start.q, q1.clone(), smooth(clamp(this.seat * 1.15)));
      f = lerp(start.f, f, k);
      if (this.seat > 0.72 && !mount.arms?.mesh.visible) {
        mount.manned = true;
        G.audio.play('impact_leather', { vol: 0.7 });
        G.audio.play('clamp_release', { vol: 0.5 });
      }
      if (this.seat >= 1) this.event('seated');
    }
    cam.position.copy(p);
    cam.quaternion.copy(q1);
    if (Math.abs(f - (this.fov || 0)) > 0.02) G.engine.setFov((this.fov = f));
    G.player.yaw = mount.home + aim.yaw; // the compass and the hurt marks go by this
    const moon = Math.abs(angleDelta(aim.yaw, MOON)) < 0.16 && this.zoom < 0.5;
    if (moon && !this.mooned && this.seat >= 1) {
      this.mooned = true;
      this.event('moon');
    }
  }

  // ---- what is written on the glass ------------------------------------------------------------------------------------------------
  _markers() {
    const H = this.G.hud;
    for (const id of ['gun tender 0', 'gun tender 1', 'gun tender 2', 'gun dive', 'gun next']) H.marker(id, null);
  }
  _untag(f) {
    const id = this.tags.get(f);
    if (id) this.G.hud.marker(id, null);
    this.tags.delete(f);
  }
  _hud(dt) {
    const { G, mount, shown } = this;
    const H = G.hud;
    const lag = Math.hypot(angleDelta(mount.yaw, this.aim.yaw), mount.pitch - this.aim.pitch) / DEG;
    const spread = this.leaving || this.seat < 1 ? -1 : Math.round(clamp(lag * 2.2, 0, 14)) + Math.round(this.zoom * 6);
    const hot = this.locked > 0 || this.heat >= HOT ? 1 : 0;
    if (spread !== shown.spread || hot !== shown.hot) {
      shown.spread = spread;
      shown.hot = hot;
      spread < 0 ? H.reticle('none') : H.reticle('turret', { spread, hot });
    }
    const b = this.leaving ? -1 : Math.round(this.battery * 100);
    if (b !== shown.battery) {
      shown.battery = b;
      H.gauge('battery', b < 0 ? null : { label: 'Battery', value: b / 100, warn: b <= 30, icon: 'gun' });
    }
    this._streets();
    this._tags();
    this._prompt(dt);
  }
  _streets() {
    const { shown, run } = this;
    const all = Object.keys(STREETS).length;
    const on = !this.leaving && (this.lost.size || run.left.tender || this.count('tender'));
    let k = 0;
    if (on) for (const s of Object.values(STREETS)) k += this.lamps.get(s.i);
    const n = on ? Math.round((k / all) * 50) : -1;
    if (n === shown.streets) return;
    shown.streets = n;
    const o = {
      label: 'Streets',
      value: k / all,
      text: `${all - this.lost.size}/${all}`,
      warn: n >= 0 && n < 50 && this.count('tender') > 0,
      icon: 'lamp',
    };
    this.G.hud.gauge('streets', n < 0 ? null : o);
  }
  /**
   * Tenders carry the name of the street they want; a moth on its way in is pointed out if it is out of sight, and so is
   * the nearest of them all when there has been nothing in sight to shoot at for a moment.
   */
  _tags() {
    const H = this.G.hud;
    let worst = null;
    let near = null;
    let seen = false;
    this.look(v1);
    for (const f of this.foes) {
      if (f.kind === 'tender' && f.alive && f.mark && f.fed === undefined && !this.tags.has(f)) {
        const id = `gun tender ${f.street.i % 3}`;
        this.tags.set(f, id);
        f.spot = V();
        // well over it, however far it is: the sight has to fit on what is under the name
        H.marker(id, () => (f.alive && f.fed === undefined ? this.toLevel(f.spot.copy(f.pos).setY(f.pos.y + 50 + f.pos.length() * 0.085)) : null), {
          label: f.street.name,
          kind: 'danger',
          icon: 'lamp',
        });
      }
      if (!f.alive) continue;
      const far = f.pos.length();
      const ahead = f.pos.dot(v1);
      if (f.state === 'dive' && ahead < far * 0.8 && (!worst || f.dive > worst.dive)) worst = f;
      if (f.minor || !(f.mark || f.big)) continue;
      if (ahead > far * 0.8 || this.tags.has(f)) seen = true;
      else if (!near || far < near.pos.length()) near = f;
    }
    this.blind = seen || !near ? 0 : this.blind + this.dt;
    const help = !this.leaving && (this.grade.lead || this.G.settings.assist);
    if (!help) worst = near = null;
    if (!!worst !== !!this.worst)
      H.marker('gun dive', worst ? () => (this.worst ? this.toLevel(this.dive.copy(this.worst.pos)) : null) : null, { kind: 'danger', icon: 'warn' });
    this.worst = worst;
    if (worst || this.blind < 1.2) near = null;
    if (!!near !== !!this.near)
      H.marker('gun next', near ? () => (this.near ? this.toLevel(this.dive.copy(this.near.pos)) : null) : null, { kind: 'fight', icon: 'gun' });
    this.near = near;
  }
  _prompt(dt) {
    const { G, mount, shown } = this;
    const { jam } = mount;
    let text = null;
    let p = -1;
    if (jam && !this.helper) {
      text = 'to free the ring';
      p = Math.round((1 - jam.left) * 25) / 25;
    } else if (this.offer > 0 && this.run.state === 'run') {
      this.offer -= dt;
      this.held = G.input.down('use') ? (this.held || 0) + dt : 0;
      text = 'to let Bao finish this one';
      p = Math.round(clamp(this.held / 0.7) * 20) / 20;
      if (this.held > 0.7) {
        this.offer = this.held = 0;
        this.helper = new Gunner(this, 0.9);
        this.helps = true;
        this.event('helped');
      }
    }
    if (text === shown.text && p === shown.p) return;
    shown.text = text;
    shown.p = p;
    text ? G.hud.prompt(text, p) : G.hud.prompt(null);
  }
  _noise(dt) {
    const v = Math.min(1, Math.abs(this.mount.vy) * 0.42 + Math.abs(this.mount.vp) * 0.2);
    this.whirr = damp(this.whirr || 0, v, 10, dt);
    this.loop?.set?.({ vol: this.leaving ? 0 : 0.7 * this.whirr, rate: 0.72 + 0.6 * this.whirr });
    // hot metal ticks as it cools
    if (this.heat > 0.25 && this.since > 0.6 && this.locked <= 0 && (this.ping = (this.ping || 0) - dt) <= 0) {
      this.ping = 0.12 + this.rng() * 0.5 * (1.3 - this.heat);
      this.G.audio.play('tick', { vol: 0.18 * this.heat, rate: 1.8 + this.rng() * 0.7, pan: this.rng() - 0.5 });
    }
  }

  // ---- getting up ---------------------------------------------------------------------------------------------------------------------
  result(won) {
    const { shots, hits } = this;
    return {
      won,
      score: Math.round(this.score),
      hits,
      shots,
      accuracy: shots ? Math.min(1, hits / shots) : 0,
      streak: this.longest,
      kills: this.kills,
      lost: this.lost.size,
      dark: [...this.lost].map((id) => STREETS[id].name),
      wave: this.run.k,
      fails: this.run.fails + (this.failed || 0),
      helped: !!this.helps,
    };
  }
  async end(won) {
    if (this.leaving) return;
    const r = this.result(won);
    this.event('over', r);
    this.leaving = true;
    this.helper = null;
    this.locked = 0;
    this.mount.jam = null;
    this.mount.manned = false;
    this._markers();
    this.tags.clear();
    this.worst = this.near = null;
    const { player } = this.G;
    player.yaw = this.was.yaw;
    player.pitch = this.was.pitch;
    this.view = new View(this.G);
    this.G.audio.play('clamp_release', { vol: 0.5 });
    await this.view.back(this.o.leave ?? 0.9);
    this.finish(r);
  }

  // ---- hands off ------------------------------------------------------------------------------------------------------------------------
  /** The test pilot: the same handles as anybody else. */
  auto(dt, bot) {
    const I = this.G.input;
    if (this.seat < 1 || this.leaving) return;
    this.pilot ||= new Gunner(this, bot?.o?.aim ?? 0.8);
    const o = this.pilot.think(dt);
    const k = lerp(0.85, 0.42, this.zoom) * (I.sens || 1);
    const turn = 1 - Math.exp(-9 * dt);
    const cap = 2.3 * dt;
    const dy = clamp(angleDelta(this.aim.yaw, o.yaw) * turn, -cap, cap);
    const dp = clamp((o.pitch - this.aim.pitch) * turn, -cap, cap);
    I.addLook(-dy / k, (-dp / k) * (I.invert ? -1 : 1));
    I.press('fire', o.fire, 'bot');
    I.press('reload', o.vent, 'bot');
    I.press('use', o.free, 'bot');
  }

  dispose() {
    if (this.gone) return;
    this.gone = true;
    const { G, mount, sky } = this;
    for (const f of this.foes) f.leave?.();
    this.foes.length = this.flocks.length = 0;
    sky.clear();
    sky.begin(0);
    sky.end();
    this.marks.clear();
    for (const [id, s] of Object.entries(STREETS)) this.six.light(s.i, this.lost.has(id) ? 0 : 1);
    mount.manned = false;
    mount.held = false;
    mount.jam = mount.clink = null;
    this.six.inUse = false;
    this.loop?.stop?.(0.3);
    const H = G.hud;
    H.reticle(null);
    H.gauge('battery', null);
    H.gauge('streets', null);
    H.prompt(null);
    H.hint(null);
    this._markers();
    G.touch?.layout?.('walk');
    if (this.hushed) G.audio?.mix?.('play');
    if (this.run.state === 'fail') G.engine.post.u.fade.value = 0;
    if (!this.leaving) {
      G.player.yaw = this.was.yaw;
      G.player.pitch = this.was.pitch;
    }
    if (this.o.house) return;
    this.L.remove(this.six);
    this.six.dispose();
  }
}
