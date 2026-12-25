// The little organ at the back of the Choir. The top key has been stuck for six years, because there is a card under it, and it is waiting for
// four notes: the ones that are missing from the tune. Whoever has listened knows them. Whoever has not is told, a little at a time.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { organKey } from '../../gfx/decks/front/crewprops.js';
import { Cursor, View, promise } from '../../modes/common.js';
import { FOUR, plays } from '../../audio/score.js';
import { MODES, WATCHES } from '../index.js';
import { addUse } from '../../world/script.js';
import { damp } from '../../core/util.js';
import tones from '../../story/tones.js';
import { ORGAN, Y } from './map.js';

const LOW = 48; // midi number of the bottom key
const TOP = 36; // the last key
const HINTS = [8, 20, 36]; // seconds at the keys, or half that after a wrong go, before the next hint
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const ONE = new THREE.Vector3(1, 1, 1);

/** The keys themselves: they are not part of the building, because they go down. */
export class Keys {
  constructor(S, L) {
    this.L = L;
    this.S = S;
    this.at = L.W.choir.organ.keys;
    this.down = this.at.map(() => 0);
    this.want = this.at.map(() => 0);
    this.lift = 0; // how far the last key has sprung up
    this.root = new THREE.Group();
    const { mats } = L.G.engine;
    this.u = mats.actorUniforms();
    this.mat = mats.actor(this.u, { weave: false });
    this.sets = [false, true].map((black) => {
      const b = new ModelBuilder();
      organKey(b, { black });
      const list = this.at.map((k, i) => (!!k.black === black ? i : -1)).filter((i) => i >= 0);
      const mesh = new THREE.InstancedMesh(b.geometry(), this.mat, list.length);
      mesh.frustumCulled = false;
      this.root.add(mesh);
      return { mesh, list };
    });
    // a brass bead that sits on the key to be played next, for whoever has asked for it by waiting
    const bead = new ModelBuilder();
    bead.sphere('glowing', { at: [0, 0, 0], r: 0.007, tint: 0xffc56a, seg: 12, rings: 8 });
    this.bead = new THREE.Mesh(bead.geometry(), mats.actor(mats.actorUniforms(), { weave: false }));
    this.bead.visible = false;
    this.root.add(this.bead);
    this.stale = true;
    L.add(this);
  }
  press(i, on = true) {
    this.want[i] = on ? 1 : 0;
  }
  spot(i, up = 0, out = [0, 0, 0]) {
    const k = this.at[i];
    const s = Math.sin(k.ry);
    const c = Math.cos(k.ry);
    const z = k.black ? 0.06 : 0.115;
    out[0] = k.x + s * z;
    out[1] = k.y + up;
    out[2] = k.z + c * z;
    return out;
  }
  update(dt) {
    let moved = this.stale;
    for (let i = 0; i < this.down.length; i++) {
      const v = damp(this.down[i], this.want[i], 30, dt);
      if (Math.abs(v - this.down[i]) > 1e-4) moved = true;
      this.down[i] = v;
    }
    if (moved) {
      this.stale = false;
      for (const { mesh, list } of this.sets) {
        list.forEach((i, n) => {
          const k = this.at[i];
          _e.set(this.down[i] * 0.06 - (i === TOP ? this.lift * 0.5 : 0), k.ry, 0, 'YXZ');
          mesh.setMatrixAt(n, _m.compose(_p.set(k.x, k.y, k.z), _q.setFromEuler(_e), ONE));
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
    const k = this.at[18];
    this.L.light(this.u, k.x, k.y + 0.4, k.z);
  }
  dispose() {
    for (const { mesh } of this.sets) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.mat.dispose();
    this.bead.geometry.dispose();
    this.bead.material.dispose();
  }
}

/** Sitting at it. Resolves with { card: true } when the card has been taken, or {} when they have got up again. */
class Playing {
  constructor(G, L, o) {
    Object.assign(this, { G, L, S: L.script, keys: L.keys8, o });
    [this.done, this.finish] = promise();
    this.lock = false;
    this.player = false;
    this.played = [];
    this.t = 0;
    this.hinted = 0;
    this.wrong = 0;
    this.on = -1;
    const mid = this.keys.spot(18, 0.02);
    const f = [Math.sin(ORGAN.ry), Math.cos(ORGAN.ry)];
    this.view = new View(G);
    this.view.sway = 0.4;
    this.view.to([mid[0] + f[0] * 0.5, mid[1] + 0.6, mid[2] + f[1] * 0.5], [mid[0] - f[0] * 0.02, mid[1] - 0.02, mid[2] - f[1] * 0.02], 50, 1.1);
    this.cur = new Cursor(G);
    this.cur.targets = this.keys.at.map((k, i) => ({ i, at: this.keys.spot(i, k.black ? 0.02 : 0), r: 0.011, px: 13 }));
    this.away = { away: true, at: [mid[0] + f[0] * 0.24, mid[1] - 0.07, mid[2] + f[1] * 0.24], r: 0.05, px: 46 };
    this.cur.targets.push(this.away);
    G.hud.prompt('Play. To get up, press lower down');
    G.music.prepare?.('stop/flute');
  }
  update(dt) {
    const { cur, G, S } = this;
    this.t += dt;
    this.view.update(dt);
    cur.update(dt);
    if (this.leaving) return;
    const t = cur.held;
    if (cur.hit?.away || G.input.hit('crouch') || G.input.hit('jump')) return void this.leave({});
    if (cur.hit?.i !== undefined) this.note(cur.hit.i);
    if (this.on >= 0 && (!cur.down || !t)) this.off();
    if (this.solved || this.card) return;
    // the longer it takes, the more it says
    const patience = HINTS[this.hinted];
    if (patience !== undefined && this.t > patience * (this.wrong > 1 ? 0.6 : 1)) this.tell(this.hinted++);
    if (this.hinted > 2 && !S.G.settings.noHints) this._bead();
  }
  note(i) {
    const { G } = this;
    this.off();
    this.on = i;
    this.keys.press(i);
    if (i === TOP) return this.last();
    G.music.noteOn?.(LOW + i, 'flute', 0.85);
    this.played.push(LOW + i);
    if (this.played.length > 8) this.played.shift();
    if (this.solved) return;
    if (plays(this.played)) this.open();
    else if (this.played.length % 4 === 0) this.wrong++;
  }
  off() {
    if (this.on < 0) return;
    this.keys.press(this.on, false);
    this.G.music.noteOff?.(LOW + this.on, 'flute');
    this.on = -1;
  }
  /** The key that does not play anything. */
  last() {
    const { G, S } = this;
    if (this.solved) return this.take();
    G.audio.play('latch', { vol: 0.5 });
    if (!this.said) S.hint('It is not stuck. It is waiting for four notes.', 5);
    this.said = true;
  }
  tell(n) {
    const { S } = this;
    if (n === 0) S.hint('Four notes would let the top key go. You have heard where they are missing.', 6);
    if (n === 1) {
      S.hint('Listen', 3);
      this.sing();
    }
    if (n === 2) S.hint('C sharp, D, F sharp, E', 8);
  }
  /** Fipple knows it. Fipple has always known it. */
  async sing() {
    const { G, S } = this;
    L_emote(this.L, 'proud');
    for (const m of FOUR) {
      if (this.leaving) return;
      G.music.noteOn?.(m, 'flute', 0.4);
      await S.wait(0.42);
      G.music.noteOff?.(m, 'flute');
    }
  }
  _bead() {
    // which of the four comes next, going by what has just been played
    let n = 0;
    for (let k = 3; k > 0 && !n; k--) if (this.played.length >= k && plays(this.played, FOUR.slice(0, k))) n = k;
    const i = this.keys.at.findIndex((_, q) => (LOW + q) % 12 === FOUR[n] % 12 && LOW + q >= 60);
    const s = this.keys.spot(i, this.keys.at[i].black ? 0.026 : 0.012);
    this.keys.bead.position.set(s[0], s[1] + Math.abs(Math.sin(this.t * 4)) * 0.006, s[2]);
    this.keys.bead.visible = true;
  }
  open() {
    const { G, keys } = this;
    this.solved = true;
    keys.bead.visible = false;
    keys.lift = 1;
    keys.stale = true;
    G.audio.play('goal_done');
    G.audio.play('latch', { rate: 0.8 });
    this.S.hint('The top key has come up', 5);
  }
  take() {
    if (this.card) return;
    this.card = true;
    award(this.S, this.L);
    this.S.wait(1.6).then(() => this.leave({ card: true }));
  }
  async leave(r) {
    if (this.leaving) return;
    this.leaving = true;
    this.off();
    this.keys.bead.visible = false;
    this.G.hud.prompt(null);
    await this.view.back(0.8);
    this.finish(r);
  }
  /** The test pilot plays the four notes, then the last key. */
  auto(dt) {
    this.bt = (this.bt || 0) + dt;
    if (this.bt < 1.5 || this.leaving) return;
    const k = Math.floor((this.bt - 1.5) / 0.5);
    if (k === this.bk) return;
    this.bk = k;
    if (k < 4) this.note(FOUR[k] - LOW);
    else if (k > 6) this.note(TOP);
  }
  dispose() {
    this.off();
    this.keys.bead.visible = false;
    this.G.hud.prompt(null);
    this.cur.dispose();
  }
}
const L_emote = (L, mood) => L.fipple?.emote?.(mood, 3);
MODES.keys8 ??= async () => ({ create: (G, L, o) => new Playing(G, L, o) });

/** The eighth tone card. It is played, not found. */
function award(S, L) {
  const { G } = S;
  const have = G.save.data.tones;
  if (have.includes('w8') || G.touring) return;
  have.push('w8');
  G.save.write();
  G.audio.play('tone_card');
  G.music.card?.(WATCHES.indexOf('w8'));
  G.hud.toast(`Tone card ${have.length} of ${WATCHES.length}`, { icon: 'card', sec: 5 });
  const log = tones.find((t) => t.level === 'w8')?.log || [];
  S.wait(2.4).then(() => S.talk(log.map(([who, text, o]) => [who, text, { radio: true, ...o }])));
}

/** Put the keys on it and let it be played. */
export function littleOrgan(S, L) {
  L.keys8 = new Keys(S, L);
  const c = L.keys8.spot(20, 0.05);
  L.organUse = addUse(L, {
    pos: { x: c[0], y: Y + 1.05, z: c[2] },
    label: 'Play the little organ',
    reach: 2.4,
    keep: true,
    when: () => !S.G.mode,
    fn: () => S.mode('keys8'),
  });
}
