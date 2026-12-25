// Small things in the rings that make a noise, or stop one, or can be blamed on somebody else.
//
//   lamps     a switch in each passage of ring B and in the guard room. In the dark nobody sees far. Somebody comes to put them on again
//   kettle    twelve seconds and it whistles, and a card player has to get up. The other one has his back to the sergeant
//   ears      two in ring C, where there are no guards because there is nobody there. They hear what you hear. They can be turned round
//   smoke     every minute and a half the lamp by the grille starts to buzz, and the man from ring B goes and keeps it company
//   slippers  in the lobby, for visitors
import { silentEar } from '../../gfx/decks/works.js';
import { Mover } from '../../world/mover.js';
import { addUse } from '../../world/script.js';
import { placeCard } from '../../world/card.js';
import T from '../../story/lines/w6.js';
import { STEPS } from './floors.js';

const [W, E, S_] = [Math.PI / 2, -Math.PI / 2, Math.PI];
const UPWARD = { x: 0.15, y: 1, z: 0.35 };
const SOFT = { ...STEPS, metal: 0.75, grate: 0.5, wood: 0.45, carpet: 0.45 };

export function toys(S, L, D) {
  L.def.steps = STEPS;
  D.lamps = [
    new Switch(S, L, D, { cell: 'bs', at: [2, 1.02, 10.74], ry: S_ }),
    new Switch(S, L, D, { cell: 'be', at: [12.36, 1.02, -1.2], ry: W }),
    new Switch(S, L, D, { cell: 'bw', at: [-12.36, 1.02, -3.4], ry: E }),
    new Switch(S, L, D, { cell: 'guard', at: [16.26, 1.06, -0.45], ry: W, mine: true }),
  ];
  D.kettle = new Kettle(S, L, D);
  D.ears = L.F.ears.map(([x, z, ry]) => new Ear(S, L, D, x, z, ry));
  D.smoke = new Smoke(S, L, D);
  slippers(S, L);
  drawer(S, L);
}
/** The first of these who has nothing better to do goes to see about it. */
function send(men, task) {
  return men.find((e) => e && !e.down && !e.dead && errand(e, task)) || null;
}
/** Off the chair and onto the floor behind it, and then wherever it is. Chairs are solid, and there is no way anywhere from on top of one. */
export function errand(e, task) {
  if (e.state !== 'unaware' || e.asleep) return false;
  if (e.o.clip === 'sit' && e.pos.y > 0.2) {
    e.pos.x += Math.sin(e.yaw) * 0.75;
    e.pos.z += Math.cos(e.yaw) * 0.75;
    e.pos.y = 0;
  }
  return e.send(task);
}
const nth = (list, n) => list[n % list.length];

class Switch {
  constructor(S, L, D, o) {
    Object.assign(this, { S, L, D, o, on: true, wait: 0, n: 0 });
    this.m = new Mover(L, { at: o.at, ry: o.ry, build: plate });
    this.knob = new Mover(L, { at: o.at, ry: o.ry, build: (b) => b.box('brass', { at: [0, 0.02, 0.03], size: [0.018, 0.05, 0.04], bevel: 0.004 }) });
    const out = { x: o.at[0] + Math.sin(o.ry) * 0.1, y: o.at[1] + 0.03, z: o.at[2] + Math.cos(o.ry) * 0.1 };
    this.at = { x: o.at[0] + Math.sin(o.ry) * 0.7, y: 0, z: o.at[2] + Math.cos(o.ry) * 0.7, yaw: o.ry };
    addUse(L, { pos: out, label: () => (this.on ? 'Lamps out' : 'Lamps on'), reach: 1.9, cone: 0.86, fn: () => this.set(!this.on) });
    L.add(this);
  }
  set(on) {
    this.on = on;
    this.wait = 6;
    this.knob.root.rotation.x = on ? 0 : 0.9;
    this.S.sound('switch', this.m.pos, { range: 9 });
    this.L.setPower(this.o.cell, on ? 1 : 0.08);
  }
  update(dt) {
    if (this.on || (this.wait -= dt) > 0) return;
    this.wait = 5;
    const { men } = this.D;
    if (!men) return;
    const who = this.o.mine ? men.cards : [men.lone, men.lightowler];
    send(who, { at: this.at, wait: 0.8, line: nth(T.lamps, this.n++), there: () => this.on || this.set(true) });
    this.wait = 25;
  }
}
function plate(b) {
  b.box('brass', { at: [0, -0.06, 0.006], size: [0.09, 0.15, 0.012], bevel: 0.004 });
  b.at({ y: 0.02, z: 0.01, rx: Math.PI / 2 }, () => b.lathe('walnut', { profile: [[0.034, 0], [0.032, 0.014], [0.02, 0.02], [0, 0.02]], seg: 14 })); // prettier-ignore
}

class Kettle {
  constructor(S, L, D) {
    Object.assign(this, { S, L, D, t: 0, state: 'cold', n: 0, puff: null });
    const k = L.F.stove.kettle;
    this.pos = { x: k.x, y: k.y + 0.16, z: k.z };
    addUse(L, { pos: this.pos, label: 'Put the kettle on', reach: 2, cone: 0.8, when: () => this.state === 'cold', fn: () => this.start() });
    L.add(this);
  }
  start() {
    this.state = 'warming';
    this.t = 12;
    this.S.sound('kettle', this.pos, { range: 9 });
  }
  whistle(call = true) {
    const { men } = this.D;
    this.state = 'singing';
    this.t = 34;
    this.loop = this.S.G.audio.loop('kettle', 'kettle_whistle', this.pos, { gain: 1 });
    this.puff = this.S.G.fx.steam(this.pos, UPWARD, { rate: 9, size: 0.45 });
    if (men && call) send(men.cards, { at: 'kettle', wait: 5, line: nth(T.kettle, this.n++), there: () => this.stop() });
  }
  stop() {
    this.loop?.stop(0.5);
    this.puff?.stop();
    this.loop = this.puff = null;
    this.state = 'cold';
    this.S.sound('pour', this.pos, { range: 9 });
  }
  update(dt) {
    if (this.state === 'cold') return;
    this.t -= dt;
    if (this.state === 'warming' && this.t <= 0) this.whistle();
    else if (this.t <= 0) this.stop(); // boiled dry, and nobody came
  }
  dispose() {
    this.loop?.stop(0);
  }
}

class Ear {
  constructor(S, L, D, x, z, ry) {
    Object.assign(this, { S, L, D, x, z, deaf: false, rest: 0, n: 0 });
    this.m = new Mover(L, { at: [x, 0.02, z], ry, build: (b) => silentEar(b, { h: 1.5, lamp: false }) });
    this.use = addUse(L, { pos: { x, y: 1.35, z }, label: 'Turn it to the wall', hold: 1, reach: 1.8, cone: 0.8, thru: true, when: () => !this.deaf, fn: () => this.turn() }); // prettier-ignore
    L.add(this);
  }
  turn() {
    this.deaf = true;
    this.S.sound('valve', this.m.pos, { range: 5, vol: 0.4 });
    void this.m.moveTo(this.m.pos.toArray(), 0.9, { ry: this.m.ry + Math.PI });
  }
  update(dt) {
    this.rest -= dt;
    if (this.deaf || this.rest > 0 || !this.D.sneak.steps || !this.D.men) return;
    const P = this.S.G.player;
    if (P.noise < 0.9 || Math.hypot(P.pos.x - this.x, P.pos.z - this.z) > P.noise * 1.3) return;
    this.rest = 16;
    this.S.sound('notice', { x: this.x, y: 1.5, z: this.z }, { range: 30 });
    this.S.G.fx?.ring?.({ x: this.x, y: 0.05, z: this.z }, { r: 2.2, color: 0xff5a38, life: 0.8, waves: 2 });
    if (!this.D.toldEar) this.S.hint('The ear heard that. Somebody will be along to ask it what.', 5);
    this.D.toldEar = true;
    const { men } = this.D;
    send([men.lone, men.lightowler], { at: { x: this.x * 0.7, y: 0, z: 5.3, yaw: 0 }, run: true, wait: 5, line: nth(T.ears, this.n++) });
  }
}

/** He has it at the same time every time, because the lamp does. */
class Smoke {
  constructor(S, L, D) {
    Object.assign(this, { S, L, D, t: 38, n: 0, buzz: 0 });
    this.at = L.marks.get('smoke');
    L.add(this);
  }
  update(dt) {
    const { men, passed } = this.D;
    if (!men || !passed) return;
    this.t -= dt;
    if (this.t < 5 && this.t > 0 && (this.buzz -= dt) <= 0) {
      this.buzz = 0.45;
      this.S.sound('lamp_on', { x: this.at.x, y: 2.6, z: this.at.z }, { range: 34, vol: 0.5 });
      this.L.setPower('ae', this.L.cells.get('ae').power === 1 ? 0.72 : 1);
    }
    if (this.t > 0) return;
    this.L.setPower('ae', 1);
    const off = send([men.lone], { at: 'smoke', wait: 20, clip: 'lean', line: nth(T.smoke, this.n) });
    this.t = off ? 90 : 7; // the lamp nags until somebody comes
    if (off) this.n++;
  }
}

function slippers(S, L) {
  addUse(L, {
    pos: L.F.slippers,
    label: 'Borrow some slippers',
    reach: 2.2,
    cone: 0.8,
    once: true,
    fn: () => {
      L.def.steps = SOFT;
      S.sound('pat', L.F.slippers);
      S.toast('Felt slippers, visitors, one pair. Plate is a good deal quieter in these.');
    },
  });
}

/** Everything in Records is in its right place, including what somebody wanted found by a person who looks under C. */
function drawer(S, L) {
  const at = L.F.drawer;
  const m = new Mover(L, {
    at: [at.x, at.y, at.z],
    ry: E,
    build: (b) => {
      b.box('walnut', { at: [0, 0, 0.012], size: [0.42, 0.24, 0.024], bevel: 0.006 });
      b.box('walnut', { at: [0, 0.01, -0.2], size: [0.38, 0.012, 0.38], bevel: 0 });
      for (const s of [-1, 1]) b.box('walnut', { at: [s * 0.185, 0.02, -0.2], size: [0.012, 0.15, 0.38], bevel: 0 });
      b.box('brass', { at: [0, 0.06, 0.036], size: [0.11, 0.022, 0.024], bevel: 0.004 });
      b.box('enamel', { at: [0, 0.13, 0.027], size: [0.12, 0.07, 0.006], tint: 'bone', bevel: 0.002 });
      letterC(b);
    },
  });
  addUse(L, {
    pos: { x: at.x - 0.06, y: at.y + 0.1, z: at.z },
    label: 'Look under C',
    reach: 2,
    cone: 0.84,
    once: true,
    fn: async () => {
      S.sound('locker', at, { range: 8, vol: 0.5 });
      await m.moveTo([at.x - 0.36, at.y, at.z], 0.7);
      placeCard(S, L, [at.x - 0.24, at.y + 0.02, at.z], { ry: E });
    },
  });
}
function letterC(b) {
  for (const [x, y, w, h] of [[-0.018, 0.15, 0.008, 0.034], [0, 0.178, 0.034, 0.008], [0, 0.148, 0.034, 0.008]]) b.box('rubber', { at: [x, y, 0.031], size: [w, h, 0.002], tint: 'ink', bevel: 0 }); // prettier-ignore
}
