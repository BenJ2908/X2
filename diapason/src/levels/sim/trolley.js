// EVERY THIRD WAVE: everything goes back into the floor, the kitchen hatch opens, and it is Pell. Thirty seconds, something to drink,
// something to throw, and one thing to keep for the rest of the go.
import { ModelBuilder } from '../../gfx/builder.js';
import * as THREE from 'three';
import T from '../../story/lines/sim.js';
import { UPGRADES } from '../../actors/weapons.js';
import { spawnPickup } from '../../actors/pickups.js';
import { teaTrolley } from '../../gfx/decks/front/decor.js';
import { addUse } from '../../world/script.js';
import { HALL, HATCH } from './map.js';

/** Things that are not for sale upstairs. */
const ODD = {
  elastic: { name: 'Elastic', line: 'A run lasts half as long again.', fx: (R) => (R.score.stretch *= 1.5) },
  strong: { name: 'Stronger tea', line: 'Thirty wind back after every wave.', fx: (R) => (R.tea += 30) },
  soles: { name: 'Cork insoles', line: 'You are an eighth faster.', fx: (R) => (R.G.player.speedK = 1.125) },
  mop: { name: "Mr Pocock's mop", line: 'You get up again, once. He always did.', again: true, fx: (R) => R.lives++ },
  clerk: { name: 'A kind clerk', line: 'Everything counts for a quarter more. He is new.', fx: (R) => (R.score.k *= 1.25) },
  pockets: { name: 'Deep pockets', line: 'Two clappers at the start of every wave.', fx: (R) => (R.clappers += 2) },
  binns: { name: 'Binns', line: 'He comes with you. He is average.', fx: (R) => helper(R) },
};
const COUNTER = ['carbine', 'gun', 'ring', 'vest'];

/** What Pell has lent for this go. The person's own things are put back when the go is over. */
export class Kit {
  constructor(R) {
    this.R = R;
    this.G = R.G;
    this.lent = {};
    this.had = new Set();
  }
  /** Three to choose from: at least one that is not from the counter upstairs, never the same three as last time if it can be helped. */
  offers() {
    const { up } = this.G.save.data;
    const real = [];
    for (const c of COUNTER) {
      const id = c === 'gun' ? this.R.gun : c;
      const i = this.lent[id] ?? (up?.[id] || 0);
      const t = UPGRADES[id]?.tiers[i];
      if (t) real.push({ id: `up:${id}`, name: t.name, line: t.line, fx: () => this._lend(id, i, t) });
    }
    const odd = Object.entries(ODD)
      .filter(([id, o]) => o.again || !this.had.has(id))
      .map(([id, o]) => ({ id, name: o.name, line: o.line, fx: () => (this.had.add(id), o.fx(this.R)) }));
    const mix = (list) => list.map((v) => [Math.random() + (this.shown?.includes(v.id) ? 1 : 0), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); // prettier-ignore
    const a = mix(real);
    const b = mix(odd);
    const out = [...a.slice(0, 2), ...b, ...a.slice(2)].slice(0, 3);
    this.shown = out.map((o) => o.id);
    return out;
  }
  _lend(id, i, t) {
    const W = this.G.weapons;
    const P = this.G.player;
    this.lent[id] = i + 1;
    W.def('carbine'); // so that what was bought upstairs has been counted
    W.defs[id] = { ...W.defs[id], ...t.fx };
    if (id !== 'vest') return;
    const { shield, hp } = W.defs.vest;
    P.maxShield = shield;
    P.maxHp = hp;
    P.shield = shield;
  }
  undo() {
    const W = this.G.weapons;
    this.G.player.speedK = 1;
    if (!Object.keys(this.lent).length) return;
    W.fittedFor = null;
    W._fit();
  }
}

function helper(R) {
  const { S, L } = R;
  const b = S.npc('binns', { x: 0, y: 0, z: HALL.z + 2, yaw: 0 }, { do: 'stand' });
  S.door('in').unlock();
  b.fight(true, { gun: 'carbine', radius: 26, immortal: true });
  b.follow(true, { near: 2.6, far: 8 });
  L.G.hud.toast('Binns is with you');
}

/** The trolley goes where Pell goes, and stays where it is put. */
class Trolley {
  constructor(L, pell) {
    this.L = L;
    this.pell = pell;
    const { mats } = L.G.engine;
    const b = new ModelBuilder();
    teaTrolley(b, { at: [0, 0, 0], ry: 0 });
    this.u = mats.actorUniforms();
    this.root = new THREE.Mesh(b.geometry(), mats.actor(this.u, {}));
    this.root.position.set(HATCH.x, 0, HALL.z + 1.5);
    this.c = L.phys.addDynamic({ type: 'box', c: [HATCH.x, 0.5, HALL.z + 1.5], h: [0.55, 0.5, 0.35], ax: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], surf: 'metal', vel: [0, 0, 0] }); // prettier-ignore
    L.add(this);
  }
  update(dt) {
    const p = this.root.position;
    const want = this.pell.pos.z - 1.05;
    const z = Math.max(HALL.z - 2, Math.min(HALL.z + 1.6, want));
    p.z += (z - p.z) * Math.min(1, dt * 8);
    this.c.c[2] = p.z;
    this.L.light(this.u, p.x, 0.9, p.z);
  }
  get out() {
    return this.root.position.z < HALL.z - 1.8;
  }
  dispose() {
    this.root.geometry.dispose();
    this.root.material.dispose();
    this.L.phys.removeDynamic?.(this.c);
  }
}

export async function breath(S, L, R) {
  const { G } = S;
  const P = G.player;
  R.kit ||= new Kit(R);
  S.music('calm');
  await L.blocks.become(null);
  const pell = (R.pell ||= S.npc('pell', 'pell', { do: 'stand' }));
  const trolley = (R.trolley ||= new Trolley(L, pell));
  S.door('hatch').force(true);
  R.show(['TEA', ''], [['', ''], ['THE EXERCISE IS RESTING', ''], ['SO MAY YOU', ''], ['', ''], ...R._tally()]);
  pell.goToMark('counter');
  S.objective('Choose something from the trolley', 'counter', { kind: 'reach', up: 1.2 });
  await S.until(() => trolley.out);
  R.tell.shop();
  const spots = [-1.7, -1.05, 1.05, 1.7, 2.35];
  const goods = ['tea', 'carbine', R.gun, 'clapper', 'tea'].map((k, i) => spawnPickup(G, { x: HATCH.x + spots[i], y: 0, z: HALL.z - 1.9 }, k)); // prettier-ignore
  const clock = S.timer('Tea', 30);
  const near = () => Math.hypot(P.pos.x - HATCH.x, P.pos.z - (HALL.z - 2)) < 2.3;
  await S.until(() => clock.left <= 0 || near());
  if (near()) {
    const offers = R.kit.offers();
    const id = await S.choose('One of these. To borrow.', offers.map((o) => ({ id: o.id, text: `${o.name}. ${o.line}` }))); // prettier-ignore
    const o = offers.find((v) => v.id === id);
    if (o) {
      o.fx();
      G.audio?.play?.('upgrade');
      G.hud.toast(o.name);
    }
  }
  const stop = addUse(L, { pos: { x: 0, y: 1.4, z: HALL.z - 0.1 }, label: 'Stop here and keep the score', hold: 0.7, reach: 2.2, fn: () => ((R.over = true), stop.remove()) }); // prettier-ignore
  if (clock.left > 0 && !R.over) {
    S.objective('Stand on the plate when you are ready', 'plate', { note: 'Or stop here, by the door' });
    const on = L.marks.get('plate');
    await S.until(() => R.over || clock.left <= 0 || Math.hypot(P.pos.x - on.x, P.pos.z - on.z) < 0.95);
  }
  clock.stop();
  stop.remove();
  S.done();
  G.audio?.play?.('clamp_release', { vol: 0.8 });
  for (const p of goods) if (p) p.simOld = true;
  pell.goToMark('pell').then?.(() => {
    if (S.dead) return;
    S.door('hatch').force(false);
    S.door('hatch').lock();
  });
}
