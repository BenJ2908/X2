// EIGHT BELLS, the Choir. Every forty seconds the horns clear their throats, from the far end to the near one. Then the case with the chorus
// in it, the little organ, and Captain Stroud.
import { CASE, ChoirTone, Hinged, caseDoor, nicheOf } from '../../gfx/decks/works.js';
import { layGun, spawnPickup } from '../../actors/pickups.js';
import { littleOrgan } from './organ.js';
import { CASE_AT, HORN, PIERS, Y } from './map.js';
import { T, on } from './say.js';

const TEXT = 'Get to the far end of the Choir';
const EVERY = 40;
const ROLL = 5.4; // seconds from one end to the other
const OPEN = [57, 95]; // z between which there is nothing to stop it but a niche

export function setupChoir(S, L) {
  L.tone = new Tone(S, L);
  L.box = new Hinged(L, {
    at: [CASE_AT.at[0], Y + CASE.sill, CASE_AT.at[2] + CASE.z],
    ry: CASE_AT.ry,
    w: CASE.w,
    h: CASE.h,
    build: caseDoor,
    label: 'Open the case',
    onUse: (d) => {
      d.use.off = true;
      d.to(1);
      S.sound('case_door', d.m.pos);
    },
  });
  if (!S.G.weapons.has('chorus')) {
    const g = layGun(S.G, 'chorus', { x: CASE_AT.at[0], y: Y + 1.12, z: CASE_AT.at[2], yaw: Math.PI / 2 }, { onTake: () => S.talk(T.choir_chorus) });
    g.use.when = () => L.box.open > 0.5;
  }
  littleOrgan(S, L);
}

/** The warm-up tone, on its rounds. */
class Tone {
  constructor(S, L) {
    this.S = S;
    this.L = L;
    this.show = new ChoirTone(L, { throats: L.W.choir.throats, dir: [0, 0, 1], glow: { at: [0, Y + 3], power: 34, range: 15 } });
    this.safe = PIERS.map(nicheOf);
    this.state = 'quiet'; // quiet, coming, rolling
    this.front = 0;
    this.n = 0;
  }
  /** Is there something between this place and the noise? */
  spared(p) {
    return p.z < OPEN[0] || p.z > OPEN[1] || this.safe.some((f) => f(p.x, p.z));
  }
  /** On its rounds until stop(). first: seconds until the first one. */
  async rounds(first = 6) {
    const { S } = this;
    this.on = true;
    let wait = first;
    for (;;) {
      await S.wait(wait);
      if (!this.on) return;
      await this.once();
      wait = EVERY - ROLL - 4;
    }
  }
  stop() {
    this.on = false;
  }
  async once() {
    const { S, L } = this;
    const { G } = S;
    const P = G.player;
    this.n++;
    this.state = 'coming';
    // the great horn draws breath: dust comes off everything at that end
    S.sound('lung_in', { x: 0, y: Y + 3, z: HORN[2] }, { range: 90, vol: 0.8 });
    S.sound('horn_draw', { x: 0, y: Y + 3, z: HORN[2] }, { range: 90, vol: 1 });
    for (const x of [-4, 0, 4]) G.fx.smoke({ x, y: Y + 1, z: 56 }, { n: 6, size: 1.4, soft: true, life: 3, dir: { x: 0, y: 0.2, z: 1 } });
    await S.wait(this.n === 1 ? 6 : 4);
    this.state = 'rolling';
    S.sound('choir_tone', { x: 0, y: Y + 4, z: 70 }, { range: 120 });
    let hit = false;
    let puff = 0;
    await this.show.roll(ROLL, (front) => {
      this.front = front;
      const d = Math.abs(front - P.pos.z);
      if (d < 7) P.shake(0.12);
      if ((puff -= 1) <= 0) {
        puff = 4;
        for (const x of [-1.8, 1.8, 0])
          G.fx.smoke({ x, y: Y + 0.15, z: front }, { n: 2, size: 0.9, soft: true, life: 1.6, dir: { x: 0, y: 0.5, z: 1 } });
      }
      if (hit || front < P.pos.z - 0.4 || d > 2.6) return;
      hit = true;
      if (this.spared(P.pos)) return;
      P.hurt({ dmg: 38, kind: 'tone', dir: { x: 0, y: 0, z: 1 }, from: { x: P.pos.x, y: Y + 1.5, z: P.pos.z - 6 } });
      P.vel.z += 6;
      P.shake(0.8);
      G.hud.hint('The niches are there for a reason', 4);
    });
    this.state = 'quiet';
  }
  /** The nearest niche to somebody. */
  nearest(p) {
    let best = null;
    let bd = 1e9;
    for (let i = 0; i < PIERS.length; i++) {
      const m = this.L.marks.get(`niche${i}`);
      const d = Math.hypot(m.x - p.x, m.z - p.z);
      if (d < bd) [best, bd] = [m, d];
    }
    return best;
  }
}

export const choir = [
  {
    id: 'choir',
    at: 'lobby',
    async run(S, L) {
      const P = S.G.player;
      L.clock.window(900, 660);
      S.music('silence');
      L.lift.put('up');
      const go = () => {
        const p = P.pos;
        const t = L.tone;
        if (p.z < OPEN[0]) return L.marks.get('crossing');
        // while it is coming, the marker is on the nearest niche
        if (t.state !== 'quiet' && !(t.state === 'rolling' && t.front > p.z + 3)) return p.z < 95 ? t.nearest(p) : L.marks.get('choir');
        return L.marks.get('crossing');
      };
      S.objective(TEXT, go);
      // the first one starts as you come in among them, so that everybody has to stand in a niche once
      await S.until(() => P.pos.z < 91);
      L.tone.rounds(0);
      await S.wait(0.7);
      S.talk(on(S, 'choir_tone'));
      await S.until(() => P.pos.z < 61.5);
    },
    skip(S, L) {
      L.lift.put('up');
      L.tone.rounds(20);
    },
  },
];
/** Something to drink before the last door. */
export function comfort(S) {
  spawnPickup(S.G, { x: 2.75, y: Y + 0.9, z: 59.1 }, 'tea', {});
}
export { TEXT as CHOIR_TEXT };
