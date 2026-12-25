// How the place feels about you. Up to the fifth evening it does not feel anything: you are one of eleven hundred.
//
//   the loyal road    people stand up when you come near, and two places are empty with something left on the table
//   the dissent road  you are wanted. People find something interesting on the ceiling. Vergers who get a good look at you say
//                     "Excuse me", and if they get a better one somebody pulls you out of the way. You are never caught here:
//                     this is the one place on the station where everybody is on your side and nobody will say so.
import * as THREE from 'three';
import T from '../../story/lines/hub.js';
import { addUse } from '../../world/script.js';
import { clamp } from '../../core/util.js';
import { FRIENDS, SPOTTED } from './words.js';

export function mood(S, L) {
  const { n, path, hidden } = L.tonight;
  if (path === 'loyal') {
    L.add(new Courtesy(S, L));
    if (n === 7) leftBehind(S, L);
  }
  if (!hidden) return;
  L.add(new Manners(S, L));
  if (L.coats.length) L.add(new Watching(S, L));
  if (n === 6) ringing(S, L);
}

// ---- loyal ------------------------------------------------------------------------------------------------------------------
/** Up off the bench as you come past, and down again when you have gone. Nobody has told them when to stop doing it. */
class Courtesy {
  constructor(S, L) {
    this.S = S;
    this.t = 0;
    this.who = L.crowd.filter((c) => !c.q.keeper && !c.q.route && c.q.do !== 'sleep');
  }
  update(dt) {
    if ((this.t -= dt) > 0) return;
    this.t = 0.3;
    const p = this.S.G.player.pos;
    for (const c of this.who) {
      if (c.gone || Math.abs(c.pos.y - p.y) > 2) continue;
      const d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z);
      if (!c.stood && d < 4.4) this._rise(c);
      else if (c.stood && d > 9) this._sit(c);
    }
  }
  _rise(c) {
    const bench = c.q.seat !== undefined && !c.q.at && !c.q.table;
    c.stood = { ...c.place };
    if (bench) {
      const { yaw } = c.stood;
      c.set('idle', { at: { x: c.stood.x - Math.sin(yaw) * 0.55, y: 0, z: c.stood.z - Math.cos(yaw) * 0.55, yaw } });
    } else c.play(c.q.do === 'sit' ? 'nod' : 'salute');
    c.bench = bench;
  }
  _sit(c) {
    if (c.bench) c.set('sit', { at: c.stood, seat: 0.45 });
    c.stood = null;
  }
}
/** A pie that is paid for, and a napkin with six years on it. */
function leftBehind(S, L) {
  const look = (t, dx, dz, label, lines) => {
    const f = L.F.tables[t];
    const u = addUse(L, {
      pos: { x: f.x + dx, y: 0.8, z: f.z + dz }, label, reach: 2.2, cone: 0.84, thru: true, when: () => !S.G.mode && !S.G.talk.now,
      fn: async () => {
        u.off = true;
        S.sound('paper');
        await S.talk(lines);
        u.off = false;
      },
    }); // prettier-ignore
  };
  look('post', -0.05, -0.05, 'A note, under the plate', T.achterberg_7_loyal);
  look('obuya', -0.05, 0.08, 'A napkin', T.obuya_7_loyal);
}

// ---- dissent ------------------------------------------------------------------------------------------------------------------
/** Friends who look the other way: whoever is standing about turns round as you come up behind them. */
class Manners {
  constructor(S, L) {
    this.S = S;
    this.t = 0;
    this.who = L.crowd.filter((c) => c.q.do === 'idle' && !c.q.route && !c.q.keeper);
  }
  update(dt) {
    if ((this.t -= dt) > 0) return;
    this.t = 0.35;
    const p = this.S.G.player.pos;
    for (const c of this.who) {
      if (c.gone || Math.abs(c.pos.y - p.y) > 2) continue;
      const d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z);
      if (!c.shy && d < 3.6) {
        c.shy = c.yaw;
        c.face(Math.atan2(p.x - c.pos.x, p.z - c.pos.z));
      } else if (c.shy !== undefined && c.shy !== null && d > 7) {
        c.face(c.shy);
        c.shy = null;
      }
    }
  }
}

const SEES = 8; // metres
/** What the pairs on patrol can see of you. Far off, behind something, or low down behind a bench, they cannot. */
class Watching {
  constructor(S, L) {
    Object.assign(this, { S, L, k: 0, t: 0, said: 0, busy: false });
    this.eye = new THREE.Vector3();
  }
  update(dt) {
    const { G } = this.S;
    const P = G.player;
    if (this.busy) return;
    let best = 0;
    let who = null;
    if (P.active && !P.frozen && !G.mode)
      for (const { lead, mate } of this.L.coats)
        for (const v of [lead, mate]) {
          const s = this._sees(v, P);
          if (s > best) [best, who] = [s, v];
        }
    this.k = clamp(this.k + (best ? best * 0.85 : -0.4) * dt);
    this._show();
    if (!who) {
      if (!this.k) this.said = 0;
      return;
    }
    if (this.k > 0.3) who.face(P);
    if (this.k > 0.42 && !this.said) {
      this.said = 1;
      this.S.bark('verger', SPOTTED[Math.floor(G.time) % SPOTTED.length]);
    }
    if (this.k >= 1) this._saved();
  }
  _sees(v, P) {
    if (!v.pos || Math.abs(v.pos.y - P.pos.y) > 2) return 0;
    const dx = P.pos.x - v.pos.x;
    const dz = P.pos.z - v.pos.z;
    const d = Math.hypot(dx, dz);
    const far = P.crouched ? SEES * 0.55 : SEES;
    if (d > far) return 0;
    const ahead = (-Math.sin(v.yaw) * dx - Math.cos(v.yaw) * dz) / (d || 1);
    if (ahead < 0.45 && d > 1.4) return 0;
    if (!this.L.phys.sees(v.pos.x, v.pos.y + 1.6, v.pos.z, P.pos.x, P.pos.y + P.height * 0.85, P.pos.z)) return 0;
    return 0.35 + 0.65 * (1 - d / far);
  }
  _show() {
    const on = this.k > 0.02;
    if (!on && !this.shown) return;
    this.shown = on;
    this.S.G.hud.gauge('noticed', on ? { label: 'Noticed', value: this.k, warn: this.k > 0.5 } : null);
  }
  /** Out of sight, by the collar, and no harm done. */
  async _saved() {
    const { S, L } = this;
    this.busy = true;
    const P = S.G.player;
    P.frozen = true;
    S.sound('pat');
    await S.fade(1, 0.3);
    const [x, z, yaw, text] = FRIENDS[(L.saves = (L.saves || 0) + 1) % FRIENDS.length];
    P.spawn({ x, y: 0, z, yaw });
    this.k = 0;
    this._show();
    await S.wait(0.7);
    P.frozen = false;
    S.hint(text, 6);
    await S.fade(0, 0.7);
    await S.wait(2.5);
    this.busy = false;
  }
}

/** The telephone on the wall by your door. It is for you. */
async function ringing(S, L) {
  const f = L.F.phone;
  if (!f || L.heard.has('phone')) return;
  const P = S.G.player;
  await S.until(() => Math.hypot(P.pos.x - f.x, P.pos.z - f.z) < 6 && P.pos.x < 10 && !S.G.talk.now);
  let on = true;
  const u = addUse(L, {
    pos: { x: f.x - 0.1, y: f.y + 0.12, z: f.z }, label: 'Answer it', reach: 2.6, cone: 0.8, thru: true, once: true, when: () => !S.G.mode,
    fn: async () => {
      on = false;
      L.heard.add('phone');
      S.sound('telephone_up', f);
      await S.wait(0.5);
      await S.talk(T.ambry_6_dissent_phone);
      S.sound('telephone_up', f, { rate: 0.8 });
    },
  }); // prettier-ignore
  for (let i = 0; on && i < 9; i++) {
    S.sound('telephone', f);
    await S.wait(3.4);
  }
  if (on) u.remove();
}
