// CRANE. The overhead crane, worked from a glazed booth. Two brass levers: one runs the trolley along its rail, the other lets
// go. Nine tonnes hang from it on a long rope, lag behind, overshoot and swing like a bell. Its shadow slides over whoever is
// standing on the deck; keep it on them too long and they look up. Let go, and for a moment nothing happens at all.
// Miss, and the thing is winched up again in two seconds, somewhat shorter.
//
// Prefer to hang the crane yourself, in setup(), so that it is there to be seen before anybody works it:
//
//   import { Crane } from '../modes/crane.js';
//   build:  gantryCrane(b, { at: [0, 0, -14], span: 34, h: 15, rails: 0 });              // legs and girders, from the works kit
//           controlBooth(b, { at: [0, 6, 45.6], ry: Math.PI, w: 9, d: 4, under: 6, desk: false });
//           L.mark('booth', 0, 6, 45, 0);                                             // where the player stands, and which way
//   setup:  S.crane = new Crane(L, { rail: [[-11, 15.6, -14], [11, 15.6, -14]], load: 'cutter' });
//   beat:   const r = await S.mode('crane', { crane: S.crane, booth: 'booth', zone: [[-6, 0, -20, 4, 4, -8]], lesson: true,
//             onMiss: () => S.say('hook_miss'), onIdle: () => S.say('hook_idle') });
//
// ROOM. rail: the two ends of the trolley's travel, at the height of the top of the rails: for a gantryCrane at [x, 0, z] with
// span and h that is [[x - span/2 + 6, h + 0.6, z], [x + span/2 - 6, h + 0.6, z]], six metres short of the legs, because the
// cutter sticks out that far on both sides of the hook. It works best running across the view, 20 to 45 m from the booth and
// 13 to 18 m up: the load hangs about 7 m below the rail and wants as much again to fall. A rail that runs away
// from the booth works too (the lever then goes away and back) but distances are harder to judge. Booth: a floor to stand on,
// ideally 5 to 8 m up, facing the glass and not more than 2.5 m from it (controlBooth with desk: false; the mode brings the desk
// and steps up to the window). The load is 11 m long and 6 wide; nothing is checked on its way, so keep the space under the rail open.
//
// OPTIONS
//   crane     a Crane that hangs there already; or else the options of one, and the mode hangs it:
//   rail      [[x, y, z], [x, y, z]]        load     'cutter' | 'crate' (a piano) | Object3D | (modelBuilder) => build it, long side along x
//   start     0.1: where along the rail the trolley waits, 0 to 1       rope   1.7: metres of rope above the hook
//   booth     mark, its name or [x, y, z, yaw]: where the player stands, looking the way of its yaw. Left out: where he is now
//   zone      [box, …]: a drop that lands in one counts, whoever is there. One box on its own will do
//   targets   () => actors: who is to be dropped on. Left out: every enemy still standing within 9 m of the line of the rail
//   posts     true: those who ran from the shadow drift back to where they stood, so there is always another chance. false: they
//             go wherever their own heads take them
//   drops     1: how many good ones it takes        reload   2: seconds before the next one is fetched after a drop
//   lesson    true: say once what the levers do     blast    8: how far off people are knocked down (m)
//   free      true: for visitors. Nothing counts, everything may be dropped, step back whenever you like with {use}
//   leave     true: the player may step back from it unfinished
//   helper    'Achterberg': who offers to do it after four misses (null: nobody)
//   onDrop    (at, { hit, down, n }) when it has landed; onMiss(n), onHit(down) the same, sorted;  onLet() as it is let go
//   onNotice  (actor) somebody has looked up      onIdle   (n) nothing has been dropped for a long while (first after 14 s)
//   hold      2.6: seconds to enjoy it before the view goes back
//
// RESOLVES { drops, hits, down, time, helped, left }: times it was let go, times that did some good, enemies put out of action.
// The trolley and the wreck stay as they are, the wreck solid enough to hide behind. crane.dispose() takes them away.
import * as THREE from 'three';
import { approach, clamp, damp, Spring } from '../core/util.js';
import { View, promise } from './common.js';
import { Crane, HANG, VMAX } from './crane/rig.js';
import { Stand } from './crane/stand.js';

export { Crane };

const _v = new THREE.Vector3();
const _c = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

export async function create(G, L, o = {}) {
  const crane = o.crane || new Crane(L, { ...o, booth: 1 });
  return new Drop(G, L, o, crane, !o.crane);
}

class Drop {
  constructor(G, L, o, crane, mine) {
    this.G = G;
    this.L = L;
    this.o = o;
    this.crane = crane;
    this.mine = mine;
    this.lock = true;
    this.player = false;
    this.hideHands = true;
    this.plain = true; // no compass across the hook
    [this.done, this.finish] = promise();
    this.hard = G.save?.data?.difficulty ?? 1;
    this.t = this.idle = this.worked = 0;
    this.idles = this.drops = this.hits = this.down = 0;
    this.need = o.drops || 1;
    this.lever = this.latch = this.pull = 0;
    this.state = 'in';
    this.look = [0, 0];
    this.seen = new Map(); // how long the shadow has been on each of them
    this.jolt = new Spring(150, 8.5, 0);
    this.punch = 0;
    crane.busy = true;
    crane.fetch(); // in case somebody has dropped it already
    crane.on.land = (at) => this._landed(at);
    crane.drag = [0.2, 0.1, 0.055][this.hard] ?? 0.1;
    this._stand();
    this.view = new View(G);
    this.view.sway = 0.5;
    this.focus = crane.where(new THREE.Vector3());
    this._aim(0);
    this.view.to(this.eye, this.want.q, this.want.f, 0.9);
    this.stand = new Stand(G, L, this.across ? 0 : Math.PI / 2, crane.load.kind);
    this._controls();
    G.hud?.reticle?.('none');
    G.hud?.prompt?.(null); // the words that brought you here
  }
  /** Where he stands, and how the rail lies from there. */
  _stand() {
    const { G, L, o, crane: c } = this;
    const m = typeof o.booth === 'string' ? L.marks.get(o.booth) : o.booth;
    const p = Array.isArray(m) ? { x: m[0], y: m[1], z: m[2], yaw: m[3] || 0 } : m || { ...G.player.pos, yaw: G.player.yaw };
    const yaw = p.yaw || 0;
    this.yaw = yaw;
    this.eye = new THREE.Vector3(p.x - Math.sin(yaw) * 0.25, p.y + 1.66, p.z - Math.cos(yaw) * 0.25);
    // up to the glass, so that no window post stands in the way
    const wall = L.phys?.ray(this.eye.x, this.eye.y, this.eye.z, -Math.sin(yaw), 0, -Math.cos(yaw), 2.6);
    if (wall) this.eye.addScaledVector(_v.set(-Math.sin(yaw), 0, -Math.cos(yaw)), clamp(wall.t - 0.55, -0.4, 2));
    // the rail's direction, to the right of him and away from him
    const mid = c.world(c.len / 2, 0, 0);
    const to = Math.atan2(-(mid.x - this.eye.x), -(mid.z - this.eye.z));
    const dx = Math.cos(c.yaw);
    const dz = -Math.sin(c.yaw);
    const right = dx * Math.cos(to) - dz * Math.sin(to);
    const away = -dx * Math.sin(to) - dz * Math.cos(to);
    this.across = Math.abs(right) >= Math.abs(away) * 0.8;
    const big = Math.max(Math.abs(right), Math.abs(away));
    this.rail = [Math.abs(right) / big > 0.4 ? right / big : 0, Math.abs(away) / big > 0.4 ? away / big : 0];
    this.right = Math.sign(this.across ? right : away) || 1;
    c.o.booth = Math.sign(c.along(this.eye)[1]) || 1;
  }
  _controls() {
    const o = this.o;
    const buttons = ['fire', 'crouch'];
    if (o.free || o.leave) buttons.push('use');
    this.G.touch?.layout?.('flight', { buttons, labels: { fire: 'Let go', crouch: 'Brake', use: 'Step back' } });
  }

  // ---- looking -------------------------------------------------------------------------------------------------------
  /** Look at the load and at its shadow, whichever way it goes, with a lens that suits the distance. */
  _aim(dt) {
    const c = this.crane;
    const p = c.where(_v);
    const falling = c.state === 'falling' || c.state === 'down';
    const lead = c.state === 'hung' ? c.v * 0.35 : 0;
    const k = dt ? 1 - Math.exp(-dt * (falling ? 5 : 3.4)) : 1;
    this.focus.x += (clamp(p.x + lead, -4, c.len + 4) - this.focus.x) * k;
    this.focus.z += (p.z - this.focus.z) * k;
    const floor = c.ground ?? -12;
    const tall = -floor; // from the floor to the rail
    // the desk takes the lower part of the picture, so the middle of it lies below the middle of the drop
    const y = falling ? floor + tall * 0.16 : floor + tall * 0.29;
    this.focus.y = dt ? damp(this.focus.y, y, falling ? 4.5 : 3, dt) : y;
    c.world(this.focus.x, this.focus.y, this.focus.z, _c);
    const d = _c.distanceTo(this.eye);
    const a = innerWidth / innerHeight;
    let span = tall * 1.2 + 1;
    if (a < 1) span = Math.max(span, 15 / a); // upright: enough of the deck to see who is there
    let f = (Math.atan(span / 2 / d) * 360) / Math.PI;
    if (a < 1) f /= 1.25 - a * 0.25;
    this.want ||= { q: new THREE.Quaternion(), f: 50 };
    this.want.q.setFromRotationMatrix(_m.lookAt(this.eye, _c, UP));
    this.want.f = clamp(f * (1 - 0.16 * this.punch), 14, 74);
  }
  _look(dt) {
    const I = this.G.input;
    const z = this.view.now.f / 60;
    if (!I.down('aim')) {
      this.look[0] = clamp(this.look[0] + I.look.x * z, -1.1, 1.1);
      this.look[1] = clamp(this.look[1] - I.look.y * z, -0.5, 0.5);
    }
    this.still = Math.abs(I.look.x) + Math.abs(I.look.y) > 1e-5 ? 0 : (this.still || 0) + dt;
    // eyes go back to the work by themselves
    if (this.still > 0.9 || this.state !== 'work') for (let i = 0; i < 2; i++) this.look[i] = damp(this.look[i], 0, 2.4, dt);
  }
  _view(dt) {
    const { view, G } = this;
    this._aim(dt);
    if (this.state !== 'in' && this.state !== 'out') {
      view.now.q.copy(this.want.q).multiply(_q.setFromEuler(_e.set(0, -this.look[0], 0)));
      view.now.q.multiply(_q.setFromEuler(_e.set(this.look[1], 0, 0)));
      view.now.f = damp(view.now.f, this.want.f, 4, dt);
      view.now.p.copy(this.eye);
    }
    view.update(dt);
    const cam = G.engine.camera;
    const s = G.settings;
    this.jolt.step(dt);
    const j = s.reduce ? 0 : this.jolt.x * (s.shake ?? 1);
    if (Math.abs(j) > 1e-4) {
      cam.position.y += j * 0.1;
      cam.quaternion.multiply(_q.setFromEuler(_e.set(j * 0.012 * (view.now.f / 40), 0, j * 0.02 * Math.sin(this.t * 19))));
    }
    cam.updateMatrixWorld();
  }

  // ---- every frame ----------------------------------------------------------------------------------------------------
  update(dt) {
    this.t += dt;
    const c = this.crane;
    const work = this.state === 'work' && !this.G.talk?.choice;
    if (work) this._hands(dt);
    else if (this.state === 'help') this._helping(dt);
    else this._wheel(dt, 0, false, false);
    this._look(dt);
    this._view(dt);
    this._watching(dt);
    this[`_${this.state}`]?.(dt);
    if (this.gone) return;
    const st = this.stand;
    st.place(this.G.engine.camera);
    const now = (this.now ||= { look: this.look });
    now.lever = this.lever * this.right;
    now.brake = c.brake;
    now.letting = this.pull > 0;
    now.at = clamp(c.s / c.len);
    now.right = this.right;
    now.swing = c.swing.x;
    now.state = c.state;
    now.falling = c.state === 'falling' && c.drop.t > HANG;
    now.slip = c.drop ? clamp(((c.at.x - c.s) / c.len) * 0.2, -0.12, 0.12) : 0;
    st.update(dt, now);
  }
  /** What the hands are doing. */
  _hands(dt) {
    const I = this.G.input;
    const pad = I.device === 'pad';
    this.worked += dt;
    let x = I.move.x * this.rail[0] + I.move.y * this.rail[1];
    if (Math.abs(x) < 0.08) x = 0;
    // the wheel of a mouse moves the lever a notch and leaves it there; so does dragging with the other button
    if (x) this.latch = 0;
    if (I.scroll) this.latch = clamp(Math.round((this.latch - Math.sign(I.scroll) * 0.25 * this.right) * 4) / 4, -1, 1);
    if (I.down('aim')) this.latch = clamp(this.latch + I.look.x * 1.7 * this.right, -1, 1);
    const brake = I.down('crouch') || (!pad && I.down('jump')) || (!this.rail[1] && I.move.y < -0.55 && Math.abs(I.move.x) < 0.5);
    if (brake) this.latch = 0;
    const go = I.hit('fire') || I.hit('skip') || (pad ? I.hit('jump') : false) || (!this._mayLeave() && I.hit('use'));
    this._wheel(dt, clamp(x + this.latch, -1, 1), brake, go);
    if (this._mayLeave() && (I.hit('use') || (this.o.free && I.hit('melee')))) return this._go({ left: true });
    this.idle += dt;
    if (this.idle > 14 + this.idles * 6 && this.crane.state === 'hung') {
      this.idle = 0;
      this.o.onIdle?.(++this.idles);
    }
    return undefined;
  }
  _mayLeave() {
    return this.o.free || this.o.leave;
  }
  /** Lever, brake and release, whoever is holding them. */
  _wheel(dt, x, brake, go) {
    const c = this.crane;
    const was = Math.round(this.lever * 4);
    this.lever = approach(this.lever, x, dt * (x ? 3.4 : 5.5));
    if (Math.round(this.lever * 4) !== was) this.G.audio?.play?.('switch', { vol: 0.16, rate: 0.8 + Math.abs(this.lever) * 0.3 });
    if (x && !this.moved) this.G.audio?.play?.('lever', { vol: 0.4 });
    this.moved = !!x;
    c.lever = c.state === 'hung' || c.state === 'down' ? this.lever : 0;
    if (brake && !c.brake && Math.abs(c.v) > 0.8) this.G.audio?.play?.('steam_burst', { vol: clamp(Math.abs(c.v) / VMAX) * 0.35, rate: 1.4 });
    c.brake = brake ? 1 : 0;
    this.pull = Math.max(0, this.pull - dt);
    if (!go || this.pull > 0) return;
    this.pull = 0.4;
    this.G.audio?.play?.('lever', { vol: 0.8, rate: 0.75 });
    if (c.state === 'hung') this.letIn = 0.09; // the lever has some way to go before anything opens
  }

  _in() {
    if (this.t < 0.9) return;
    this.state = 'work';
    if (!this.o.lesson && !this._mayLeave()) return;
    const touch = this.G.input.device === 'touch';
    const run = this.across ? 'runs it along the rail' : 'runs it out and back';
    const pad = this.G.input.device === 'pad';
    const keys = pad ? '{move}' : this.across ? '{sl} {sr}' : '{fwd} {back}';
    const back = this._mayLeave() ? ' {use} steps back.' : '';
    const stop = pad ? '{crouch}' : '{jump}';
    const say = touch ? `Left thumb ${run}. {fire} lets go. {crouch} is the brake.` : `${keys} ${run}. {fire} lets go. ${stop} is the brake.`;
    this.G.hud?.hint?.(say + back, 9);
  }
  _work(dt) {
    this._opening(dt);
  }
  _opening(dt) {
    if (!(this.letIn > 0) || (this.letIn -= dt) > 0) return;
    if (!this.crane.letGo()) return;
    this.drops++;
    this.idle = 0;
    this.latch = 0;
    this.state = 'fall';
    this.still = 1;
    this.stand.rattle.kick(3);
    this.G.input.rumble?.(0.5, 0.2, 120);
    // for a moment there is nothing to hear
    this.hushed = true;
    this.G.audio?.mix?.('silence');
    this.o.onLet?.();
    this._gasp();
  }
  _fall() {
    const d = this.crane.drop;
    if (this.hushed && d.t > HANG * 0.9) this._sound();
    if (!this.G.settings.reduce) this.punch = smoothUp(d.t / d.sec) * 0.6;
  }
  /** Let the world be heard again. */
  _sound() {
    if (!this.hushed) return;
    this.hushed = false;
    this.G.audio?.mix?.('play');
  }

  // ---- landing ------------------------------------------------------------------------------------------------------------
  _landed(at) {
    const { G, crane: c } = this;
    this._sound();
    const before = this._targets().filter((a) => !out(a));
    const down = this._crush(at, before);
    const inZone = this._inZone(at);
    const hit = down > 0 || inZone || (!this.o.zone && !this.met && !before.length); // an empty deck: any drop will do
    this.down += down;
    if (hit) this.hits++;
    this.G.freeze?.(0.07);
    this.jolt.kick(-26);
    this.punch = G.settings.reduce ? 0 : 1;
    this.stand.rattle.kick(22);
    G.input.rumble?.(1, 1, 700);
    if (!G.settings.reduce) G.fx?.pulse?.(0.5, 0.55, 0.6);
    this.o.onDrop?.(at, { hit, down, n: this.drops });
    this.last = hit;
    this.state = 'after';
    this.wait = hit && this.hits >= this.need && !this.o.free ? (this.o.hold ?? 2.6) + 1.2 : Math.max(0.5, (this.o.reload ?? 2) * 0.55);
    if (hit) this.o.onHit?.(down);
    else if (!this.o.free) this.o.onMiss?.(this.drops - this.hits);
    c.drag += 0.05; // a little kinder each time
  }
  /** Those underneath, those beside it, and those who only thought they were safe. */
  _crush(at, list) {
    const { G, crane: c } = this;
    const [x0, z0] = c.along(at);
    const [hx, hz] = c.load.half;
    const kind = 'blast';
    for (const a of list) {
      const [x, z] = c.along(a.pos);
      if (Math.abs(x - x0) > hx + 0.8 || Math.abs(z - z0) > hz + 0.8 || Math.abs(a.pos.y - at.y) > 4) continue;
      _v.set(a.pos.x - at.x, 2.4, a.pos.z - at.z).normalize();
      a.hurt?.({
        dmg: 4000,
        dir: _v.clone(),
        by: G.player,
        team: 'player',
        kind,
        push: 9,
        from: at,
        at: a.center?.() || a.pos,
        part: 'body',
        blast: true,
      });
      if (out(a)) G.events.emit('hit', { actor: a, part: 'body', dmg: 4000, kill: true });
    }
    G.combat?.blast?.({
      at: { x: at.x, y: at.y + 1.5, z: at.z },
      r: this.o.blast ?? 8,
      dmg: 190,
      push: 15,
      team: 'player',
      by: G.player,
      kind,
      quiet: true,
    });
    // everybody else on the deck is off his feet for a moment
    for (const a of this.L.actors)
      if (!out(a) && a.stagger && a.pos.distanceTo(at) < 26 && a.team !== 'player') a.stagger(0.5 + Math.random() * 0.5);
    return list.filter(out).length;
  }
  _inZone(at) {
    const z = this.o.zone;
    if (!z) return false;
    const m = 1.5;
    for (const b of Array.isArray(z[0]) ? z : [z]) if (at.x > b[0] - m && at.x < b[3] + m && at.z > b[2] - m && at.z < b[5] + m) return true;
    return false;
  }
  _after(dt) {
    const c = this.crane;
    this.punch = damp(this.punch, this.G.settings.reduce ? 0 : 0.35, 1.6, dt);
    this.wait -= dt;
    if (this.wait > 0) return;
    if (!this.o.free && (this.hits >= this.need || (this.hits && !this._targets().some((a) => !out(a)) && !this.o.zone))) return void this._go({});
    if (c.state === 'down') return c.fetch();
    if (c.state !== 'hung') return;
    this.state = 'work';
    this.punch = 0;
    this.idle = 0;
    const missed = this.drops - this.hits;
    if (!this.o.free && missed >= 4 && missed % 3 === 1) this._offer();
  }
  async _offer() {
    const who = this.o.helper === undefined ? 'Achterberg' : this.o.helper;
    if (!who || !this.G.talk?.choose) return;
    const id = await this.G.talk.choose(`${who} would like a word with the lever.`, [
      { id: 'mine', text: 'I have it' },
      { id: 'help', text: `Let ${who} do it` },
    ]);
    if (this.gone || this.state !== 'work' || id !== 'help') return;
    this.helped = true;
    this.state = 'help';
  }
  _helping(dt) {
    const s = this._steer(0);
    this._wheel(dt, s.x, false, s.go);
  }
  _help(dt) {
    this._opening(dt);
  }

  // ---- the people underneath -------------------------------------------------------------------------------------------------
  _targets() {
    if (this.o.targets) return this.o.targets() || [];
    const { G, L, crane: c } = this;
    return L.actors.filter((a) => a.pos && !a.isPlayer && G.combat?.hostile?.('player', a.team) && Math.abs(c.along(a.pos)[1]) < 9);
  }
  /** Four times a second is soon enough to notice nine tonnes. */
  _watching(dt) {
    this.watchT = (this.watchT || 0) - dt;
    const c = this.crane;
    if (this.watchT > 0 || c.state !== 'hung' || this.state === 'in') return;
    this.watchT = 0.25;
    // everybody gets a little slower to believe it
    const patience = ([3.2, 2, 1.2][this.hard] ?? 2) * (1 + 0.2 * Math.min(5, this.drops - this.hits));
    let left = 0;
    for (const a of this._targets()) {
      if (out(a)) continue;
      left++;
      if (!a.job?.start) continue;
      let s = this.seen.get(a);
      if (!s) this.seen.set(a, (s = { t: 0, nerve: 0.75 + Math.random() * 0.7, home: this._under(a.pos) ? a.pos.clone() : null, off: 0 }));
      this._habit(a, s);
      const k = c.shade(a.pos);
      s.t = k > 0.3 ? s.t + 0.25 * k : Math.max(0, s.t - 0.15);
      if (s.t < patience * s.nerve || s.busy > this.t) continue;
      s.t = 0;
      s.busy = this.t + 6;
      this._scatter(a, s.home);
    }
    this.met = Math.max(this.met || 0, left);
    // somebody else has seen to them all: nothing left to do up here
    if (!left && this.met && !this.o.zone && !this.o.free && this.state === 'work') this._go({});
  }
  _under(p) {
    return Math.abs(this.crane.along(p)[1]) < this.crane.load.half[1] + 1;
  }
  /** People go back to where they were, once it seems to have been nothing. */
  _habit(a, s) {
    if (this.o.posts === false || !s.home || a.spec?.solid) return;
    s.off = a.pos.distanceTo(s.home) > 3.5 && this.t > (s.busy || 0) ? s.off + 0.25 : 0;
    if (s.off < 4.5) return;
    s.off = 0;
    s.busy = this.t + 4;
    a.job.start('shadow', back(a, s.home));
  }
  _scatter(a, home) {
    const c = this.crane;
    const [x, z] = c.along(a.pos);
    const side = Math.sign(z - c.at.z) || (Math.random() < 0.5 ? 1 : -1);
    const away = c.world(x + (Math.random() - 0.5) * 6, 0, z + side * (c.load.half[1] + 4.5));
    away.y = a.pos.y;
    this.G.audio?.at?.('notice', a.pos, { vol: 0.7 });
    this.o.onNotice?.(a);
    a.job.start('shadow', run(a, away, this.o.posts === false ? null : home));
  }
  /** It is on its way: those who are under it look up, and think about it. */
  _gasp() {
    const c = this.crane;
    let n = 0;
    for (const a of this._targets()) {
      if (out(a) || !a.job?.start || a.spec?.solid || c.shade(a.pos) < 0.2) continue;
      if (n++ < 2) this.G.audio?.at?.('notice', a.pos, { vol: 0.5 });
      a.job.start('shadow', stare(a));
    }
  }
  /** Whoever stands in the shadow is darker for it. Runs after everything has moved, just before the picture. */
  draw() {
    const c = this.crane;
    const list = this.L.actors;
    this.dim ||= new Map();
    for (const a of list) {
      const sh = a.body?.u?.uSH?.value;
      if (!sh) continue;
      const k = c.state === 'down' ? 0 : c.shade(a.pos) * 0.62;
      let d = this.dim.get(a);
      if (!d) {
        if (k < 0.02) continue;
        this.dim.set(a, (d = { was: sh.map((v) => v.clone()), put: sh.map((v) => v.clone()), sh }));
      }
      for (let i = 0; i < 4; i++) {
        if (!sh[i].equals(d.put[i])) d.was[i].copy(sh[i]); // the room has lit him again
        d.put[i].copy(d.was[i]).multiplyScalar(1 - k);
        sh[i].copy(d.put[i]);
      }
    }
  }

  // ---- the end ------------------------------------------------------------------------------------------------------------------
  async _go(r) {
    if (this.state === 'out') return;
    this.state = 'out';
    this.crane.hush();
    this.G.hud?.hint?.(null);
    this.view.home = false;
    await this.view.back(0.9);
    if (this.gone) return;
    this.finished = true;
    this.finish({ drops: this.drops, hits: this.hits, down: this.down, time: this.worked, helped: !!this.helped, left: !!r.left });
  }

  // ---- for the machine that plays it ---------------------------------------------------------------------------------------------
  /** Which way to push and whether to let go. sloppy: metres by which the hand is out. */
  _steer(sloppy) {
    const c = this.crane;
    if (c.state !== 'hung') return { x: 0, go: false };
    if (this.goal === undefined || this.goalFor !== this.drops) {
      this.goalFor = this.drops;
      this.goal = this._best() + (Math.random() - 0.5) * 2 * sloppy;
    }
    const goal = clamp(this.goal, 0, c.len);
    const e = goal - c.s;
    // as fast as can still be stopped in time, and a little against the swing
    const want = Math.sign(e) * Math.min(VMAX, Math.sqrt(3.6 * Math.abs(e))) - c.swing.v * 1.5;
    const x = clamp((want - c.v) * 0.6, -1, 1);
    const near = 0.6 + Math.max(0, this.idle - 8) * 0.12; // and less particular as time goes by
    return { x: Math.abs(x) < 0.12 ? 0 : x, go: Math.abs(goal - c.predict()) < near && Math.abs(e) < 8 };
  }
  /** Where along the rail a drop does the most good. */
  _best() {
    const c = this.crane;
    const xs = [];
    for (const a of this._targets()) {
      if (out(a)) continue;
      const [x, z] = c.along(a.pos);
      if (Math.abs(z) < c.load.half[1] + 2) xs.push(x);
    }
    let best = null;
    for (const x of xs) {
      const near = xs.filter((q) => Math.abs(q - x) < 4);
      if (!best || near.length > best.length) best = near;
    }
    if (best) return best.reduce((a, b) => a + b, 0) / best.length;
    const z = this.o.zone && (Array.isArray(this.o.zone[0]) ? this.o.zone[0] : this.o.zone);
    return z ? c.along({ x: (z[0] + z[3]) / 2, z: (z[2] + z[5]) / 2 })[0] : c.len * 0.6;
  }
  auto(dt) {
    const I = this.G.input;
    const off = () => ['sl', 'sr', 'fwd', 'back', 'fire', 'use'].forEach((a) => I.press(a, false, 'bot'));
    off();
    if (this.state !== 'work' || this.G.talk?.choice) return;
    if (this.o.free && this.drops >= 2) return void I.press('use', true, 'bot');
    const s = this._steer(1.2);
    const x = s.x * this.right;
    if (!this.o.free && !this.o.zone && !this._targets().some((a) => !out(a) && this._under(a.pos)) && this.idle < 12) s.go = false; // wait for them
    if (Math.abs(x) > 0.12) I.press(this.across ? (x > 0 ? 'sr' : 'sl') : x > 0 ? 'fwd' : 'back', true, 'bot');
    if (s.go && this.pull <= 0) I.press('fire', true, 'bot');
  }

  dispose() {
    this.gone = true;
    const c = this.crane;
    c.on.land = null;
    c.busy = false;
    c.hush();
    this._sound();
    for (const d of this.dim?.values() || []) for (let i = 0; i < 4; i++) if (d.sh[i].equals(d.put[i])) d.sh[i].copy(d.was[i]);
    this.stand.dispose();
    this.G.touch?.layout?.('walk');
    this.G.hud?.reticle?.(null);
    for (const a of ['sl', 'sr', 'fwd', 'back', 'fire', 'use']) this.G.input.press(a, false, 'bot');
    if (this.finished) c.solid();
    else {
      this.G.hud?.hint?.(null);
      if (this.mine) c.dispose();
    }
  }
}
const UP = new THREE.Vector3(0, 1, 0);
const out = (a) => !!(a.down || a.dead);
const smoothUp = (k) => clamp(k) * clamp(k);

/** Look up; think; run, and stay away for a while. */
function* run(a, to, home) {
  a.stop?.();
  yield 0.45;
  if (a.go) yield* a.go(to, { run: true, near: 0.9, sec: 2.6 });
  yield 1.2 + Math.random() * 1.6;
  if (home) yield* back(a, home);
}
function* back(a, home) {
  if (a.go) yield* a.go(home, { near: 0.8, sec: 7 });
}
function* stare(a) {
  a.stop?.();
  yield 1.6;
}
