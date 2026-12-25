// Things people do with their arms, faces and seats, as functions that write into a pose.
//   CLIPS[name] = { dur (seconds, 0 = until told otherwise), base (replaces standing: sitting, sleeping…), feet (owns the feet),
//     in (fade), fn(P, b, t, u) }
// b is the puppet: b.hand(P, side, x, y, f, o) puts a wrist somewhere in the body's space (metres for a 1.76 m person, right, up, forward).
import { ARM, C, LEG, bell, snap, soft } from './pose.js';

const { sin, cos, abs, max, min, PI } = Math;
const wob = (t, a, b, c = 0) => sin(t * a + c) * 0.6 + sin(t * b + c * 2.3 + 1) * 0.4;
const lerp = (a, b, t) => a + (b - a) * t;

/** Grip shapes: [curl, index, thumb]. */
const GRIP = { open: [0.05, 0.02, 0.05], easy: [0.35, 0.28, 0.25], fist: [1, 1, 0.9], point: [1, 0, 0.75], cup: [0.55, 0.5, 0.4], flat: [0, 0, 0.2] };
export function grip(P, s, name, k = 1) {
  const o = s > 0 ? ARM : 0;
  const g = GRIP[name];
  P[C.curlL + o] = lerp(P[C.curlL + o], g[0], k);
  P[C.indexL + o] = lerp(P[C.indexL + o], g[1], k);
  P[C.thumbL + o] = lerp(P[C.thumbL + o], g[2], k);
}
function foot(P, s, x, y, f, bow = 0, yaw = 0, knee = 0) {
  const o = s > 0 ? LEG : 0;
  P[C.footXL + o] = x * s;
  P[C.footYL + o] = y;
  P[C.footFL + o] = f;
  P[C.footBowL + o] = bow;
  P[C.footYawL + o] = -yaw * s;
  P[C.kneeL + o] = knee;
}

export const CLIPS = {
  // ---- until told otherwise ---------------------------------------------------------------------------------------------
  sit: {
    base: true,
    feet: true,
    dur: 0,
    in: 0.7,
    fn(P, b, t) {
      seated(P, b, b.seat);
      const y = b.seat + 0.2 * b.t;
      const f = 0.27;
      P[C.spBow] = 0.1 + 0.015 * sin(t * 0.4);
      P[C.chBow] = 0.05;
      b.lap = 1;
      if (b.armed) return;
      for (const s of [-1, 1]) {
        if (s === b.steady) continue;
        b.hand(P, s, s * 0.14, y, f + s * 0.02, { abs: true, twist: 0.9, bend: -0.1, swing: 0.25 });
        grip(P, s, 'easy');
      }
    },
  },
  lean: {
    base: true,
    feet: true,
    dur: 0,
    in: 0.7,
    fn(P, b, t) {
      // shoulders on the wall behind, one foot out in front, arms folded
      const k = b.t;
      const a = b.ankle;
      foot(P, -1, 0.09 * k, a, 0.2 * k, 0, 0.1);
      foot(P, 1, 0.03 * k, a, 0.31 * k, 0, 0.35, 0.1);
      P[C.hipX] = -0.02 * k;
      P[C.hipY] = -0.035 * k;
      P[C.hipF] = -0.02 * k;
      P[C.hipBow] = -0.1;
      P[C.spBow] = -0.02 + 0.02 * sin(t * 0.3);
      P[C.chBow] = 0.03;
      if (!b.armed) folded(P, b, t);
    },
  },
  sleep: {
    base: true,
    feet: true,
    dur: 0,
    in: 1.4,
    fn(P, b, t) {
      const slow = sin(t * 1.15);
      if (b.onSeat) seated(P, b, b.seat, 0.06);
      else {
        // on the floor, back against whatever is there, legs out in front
        const k = b.t;
        P[C.hipY] = 0.125 * k - b.hipH;
        P[C.hipF] = -0.02;
        P[C.hipBow] = -0.24;
        P[C.hipX] = P[C.hipYaw] = P[C.hipRoll] = 0;
        foot(P, -1, 0.14 * k, b.ankle * 0.75, 0.7 * k, -0.35, 0.35, 0.2);
        foot(P, 1, 0.12 * k, b.ankle, 0.42 * k, 0, 0.3, 0.45);
        P[C.spYaw] = P[C.chYaw] = P[C.spRoll] = 0;
      }
      P[C.spBow] = 0.2 + 0.012 * slow;
      P[C.chBow] = 0.22 + 0.02 * slow;
      P[C.chRoll] = 0.07;
      P[C.nkBow] = 0.38;
      P[C.hdBow] = 0.3 - 0.02 * slow;
      P[C.hdRoll] = 0.2;
      P[C.shrugL] = P[C.shrugR] = 0.02 * slow;
      const y = b.onSeat ? b.seat + 0.21 * b.t : 0.27 * b.t;
      P[C.lids] = 1;
      P[C.jaw] = 0.1 + 0.05 * max(0, slow);
      b.lap = 1;
      if (b.armed) return;
      b.hand(P, -1, 0.03, y, 0.2, { abs: true, twist: 0.6, swing: 0.3 });
      b.hand(P, 1, -0.02, y + 0.035, 0.19, { abs: true, twist: 0.6, swing: 0.3 });
      grip(P, -1, 'easy');
      grip(P, 1, 'easy');
    },
  },
  kneel: {
    base: true,
    feet: true,
    dur: 1.7,
    in: 0.35,
    fn(P, b, t) {
      const k = b.t;
      foot(P, -1, 0.12 * k, b.ankle, 0.27 * k, 0, 0.1);
      foot(P, 1, 0.12 * k, b.ankle * 1.35, -0.3 * k, 1.1, 0);
      P[C.hipY] = 0.47 * k - b.hipH;
      P[C.hipF] = 0;
      P[C.hipX] = P[C.hipYaw] = P[C.hipRoll] = 0;
      P[C.hipBow] = 0.12;
      P[C.spBow] = 0.25;
      P[C.chBow] = 0.2;
      P[C.hdBow] += 0.2;
      b.hand(P, -1, -0.14, 0.62, 0.3, { twist: 0.9, swing: 0.4 });
      b.hand(P, 1, 0.06 + 0.03 * wob(t, 5, 7.3), 0.42 + 0.03 * wob(t, 6, 4.1, 2), 0.42, { twist: 0.7 });
      grip(P, -1, 'cup');
      grip(P, 1, 'cup');
    },
  },
  type: {
    dur: 0,
    in: 0.45,
    fn(P, b, t) {
      const y = b.o.height ?? lerp(1.05, b.seat + 0.37, b.seatW || 0);
      for (const s of [-1, 1]) {
        const burst = soft(0.25, 0.6, 0.5 + 0.5 * wob(t, 0.9, 1.7, s));
        const tap = max(0, sin(t * (17 + s * 2) + s)) * burst;
        b.hand(P, s, s * (0.12 + 0.05 * wob(t, 1.3, 2.9, s * 3)), y + 0.012 * tap, 0.37 + 0.03 * wob(t, 1.9, 0.8, s), {
          abs: true,
          twist: 1.35,
          bend: 0.12 - 0.12 * tap,
          swing: 0.3,
        });
        const o = s > 0 ? ARM : 0;
        P[C.curlL + o] = 0.42 + 0.2 * sin(t * 13 + s) * burst;
        P[C.indexL + o] = 0.35 + 0.3 * tap;
        P[C.thumbL + o] = 0.3;
      }
      P[C.chBow] += 0.1;
      P[C.hdBow] += 0.24;
    },
  },
  crank: {
    dur: 1.2,
    in: 0.18,
    fn(P, b, t, u) {
      if (!b.o.loop) {
        // one good pull on a lever
        const d = soft(0.28, 0.72, u);
        const y = lerp(1.52, 1.02, d);
        b.hand(P, 1, 0.1, y, 0.5 - 0.08 * d, { twist: 0.5, swing: 0.2 });
        b.hand(P, -1, -0.02, y - 0.02, 0.5 - 0.08 * d, { twist: 0.5, swing: 0.2 });
        P[C.spBow] += 0.3 * d;
        P[C.chBow] += 0.16 * d;
        P[C.hipY] -= 0.07 * d;
      } else {
        const a = t * 3.6;
        const x = 0.15 * cos(a);
        const y = 1.12 + 0.15 * sin(a);
        b.hand(P, 1, 0.06 + x, y, 0.43, { twist: 0.9, swing: 0.45 });
        b.hand(P, -1, -0.06 + x, y - 0.01, 0.43, { twist: 0.9, swing: 0.45 });
        P[C.chRoll] += 0.09 * cos(a);
        P[C.spBow] += 0.12 + 0.07 * sin(a);
        P[C.hipX] += 0.03 * cos(a);
      }
      grip(P, 1, 'fist');
      grip(P, -1, 'fist');
    },
  },
  carry: {
    dur: 0,
    in: 0.4,
    fn(P, b) {
      const sway = b.gait.walk * 0.012 * sin(b.gait.phase * 4 * PI);
      for (const s of [-1, 1]) {
        b.hand(P, s, s * (b.o.wide ?? 0.2), 1.02 + sway, 0.36, { twist: 0.15, bend: 0.05, swing: 0.22 });
        grip(P, s, 'cup');
      }
      P[C.spBow] -= 0.07;
      P[C.chBow] -= 0.05;
    },
  },
  talk: {
    dur: 0,
    in: 0.35,
    fn(P, b, t) {
      gestures(P, b, t, 1);
    },
  },

  // ---- and done -----------------------------------------------------------------------------------------------------------
  drink: {
    dur: 3.4,
    in: 0.4,
    prop: 'mug',
    fn(P, b, t, u) {
      const up = bell(u, 0.1, 0.34, 0.66, 0.9);
      const tip = bell(u, 0.3, 0.42, 0.6, 0.7);
      const s = b.armed ? -1 : b.propHand || 1;
      const o = s > 0 ? ARM : 0;
      const k = b.t;
      b.hand(P, s, s * lerp(0.17, 0.075, up) * k, lerp(1.06 * k, b.chinH - 0.045 + 0.02 * tip, up), lerp(0.27, 0.2, up) * k, {
        scaled: true,
        twist: 0.05,
        tilt: 0.1 + 0.55 * tip,
        swing: 0.3 + 0.35 * tip,
      });
      grip(P, s, 'cup');
      P[C.thumbL + o] = 0.6;
      P[C.hdBow] -= 0.24 * tip;
      P[C.nkBow] -= 0.08 * tip;
      P[C.lids] = 0.35 * tip;
    },
  },
  wave: {
    dur: 2.1,
    in: 0.22,
    fn(P, b, t, u) {
      const s = b.free;
      const k = sin(t * 11) * bell(u, 0.05, 0.2, 0.75, 0.95);
      b.hand(P, s, s * (0.36 + 0.07 * k), 1.74, 0.14, { bend: -0.15, tilt: 0.25 * k * s, twist: 1.3, swing: 0.5 });
      grip(P, s, 'open');
      P[C.chRoll] -= 0.06 * s;
      P[C.hdRoll] += 0.08 * s;
      P[s > 0 ? C.shrugR : C.shrugL] = 0.12;
      P[C.browL] = P[C.browR] = 0.5;
    },
  },
  salute: {
    dur: 1.7,
    in: 0.14,
    fn(P, b, t, u) {
      const s = b.free;
      const e = snap(min(1, u * 7), 1.1) * (1 - soft(0.82, 1, u));
      b.hand(P, s, s * lerp(0.24, 0.115, e), lerp(1.0, b.eyeH + 0.045, e), lerp(0.1, 0.13, e), {
        scaled: true,
        twist: 1.0,
        bend: -0.05,
        tilt: 0.12,
        swing: 0.75,
      });
      grip(P, s, 'flat');
      P[C.spBow] -= 0.05;
      P[C.chBow] -= 0.06;
      P[C.hdBow] -= 0.03;
    },
  },
  point: {
    dur: 1.5,
    in: 0.16,
    fn(P, b, t, u) {
      const s = b.free;
      const e = snap(min(1, u * 5), 1.6);
      const a = b.pointYaw * 0.8; // toward whatever is being looked at
      b.hand(P, s, s * 0.17 - sin(a) * 0.5 * e, lerp(1.1, 1.45, e) + b.pointBow * -0.4, 0.12 + 0.5 * e * cos(a), {
        twist: 0.9,
        bend: -0.05,
        swing: 0.2,
      });
      grip(P, s, 'point');
      P[C.chYaw] += 0.18 * s * e + a * 0.3;
      P[C.spBow] += 0.05 * e;
    },
  },
  shrug: {
    dur: 1.25,
    in: 0.18,
    fn(P, b, t, u) {
      const e = bell(u, 0, 0.28, 0.55, 1);
      P[C.shrugL] += 0.34 * e;
      P[C.shrugR] += 0.34 * e;
      for (const s of [-1, 1]) {
        if (s > 0 && b.armed) continue;
        b.arms(P, s, e, () => {
          b.hand(P, s, s * 0.33, 1.1, 0.25, { twist: -1.35, bend: -0.3, swing: 0.1 });
          grip(P, s, 'open');
        });
      }
      P[C.hdRoll] += 0.16 * e;
      P[C.hdBow] += 0.05 * e;
      P[C.browL] = P[C.browR] = 0.9 * e;
      P[C.worry] = 0.4 * e;
    },
  },
  nod: {
    dur: 0.95,
    in: 0.12,
    fn(P, b, t, u) {
      const e = sin(u * PI * 4) * (1 - u) * 0.24;
      P[C.hdBow] += max(-0.06, e);
      P[C.nkBow] += max(-0.03, e) * 0.5;
    },
  },
  look: {
    dur: 2.6,
    in: 0.3,
    fn(P, b, t, u) {
      const e = bell(u, 0, 0.12, 0.88, 1);
      const a = sin(u * PI * 2) * e;
      P[C.chYaw] += 0.3 * a;
      P[C.nkYaw] += 0.35 * a;
      P[C.hdYaw] += 0.4 * a;
      P[C.eyeYaw] += 0.3 * a;
      P[C.nkBow] += 0.12 * e;
      P[C.spBow] += 0.06 * e;
      if (b.armed) return;
      const s = b.free;
      b.arms(P, s, bell(u, 0.05, 0.2, 0.8, 0.95), () => {
        b.hand(P, s, s * 0.09, b.eyeH + 0.075, 0.17, { scaled: true, twist: 1.45, bend: 0.1, swing: 0.7 });
        grip(P, s, 'flat');
      });
    },
  },
  alert: {
    dur: 0.75,
    in: 0.06,
    fn(P, b, t, u) {
      const e = bell(u, 0, 0.14, 0.35, 1);
      P[C.shrugL] += 0.2 * e;
      P[C.shrugR] += 0.2 * e;
      P[C.spBow] -= 0.14 * e;
      P[C.nkBow] -= 0.1 * e;
      P[C.hipY] += 0.012 * e - 0.04 * bell(u, 0.2, 0.45, 0.6, 1);
      P[C.browL] = P[C.browR] = e;
      P[C.jaw] = max(P[C.jaw], 0.12 * e);
      for (const s of [-1, 1]) {
        const o = s > 0 ? ARM : 0;
        P[C.outL + o] += 0.1 * e;
        P[C.upL + o] += 0.12 * e;
        P[C.fwdL + o] += 0.14 * e;
      }
    },
  },
  stagger: {
    dur: 0.85,
    in: 0.05,
    fn(P, b, t, u) {
      const e = bell(u, 0, 0.12, 0.3, 1);
      const w = sin(u * PI * 3) * (1 - u);
      P[C.hipY] -= 0.09 * e;
      P[C.hipF] -= 0.05 * e;
      P[C.hipX] += 0.05 * w;
      P[C.spBow] += 0.32 * e;
      P[C.spRoll] += 0.18 * w;
      P[C.chYaw] += 0.26 * w;
      P[C.hdBow] += 0.3 * e;
      P[C.hdRoll] -= 0.25 * w;
      P[C.lids] = 0.8 * e;
      P[C.jaw] = 0.15 * e;
      for (const s of [-1, 1]) {
        if (b.armed && s > 0) continue;
        const o = s > 0 ? ARM : 0;
        P[C.outL + o] += (0.28 + 0.2 * s * w) * e;
        P[C.upL + o] += 0.3 * e;
        P[C.fwdL + o] += 0.22 * e;
        grip(P, s, 'open', e);
      }
    },
  },
  throw: {
    dur: 0.8,
    in: 0.07,
    fn(P, b, t) {
      // the arm is already back when it starts; the thing leaves the hand after 0.18 s
      const s = 1;
      const go = soft(0.02, 0.24, t);
      const after = soft(0.24, 0.75, t);
      const x = lerp(lerp(0.36, 0.16, go), 0.08, after);
      const y = lerp(lerp(1.62, 1.72, sin(go * PI)), lerp(1.45, 0.95, after), go);
      const f = lerp(lerp(-0.18, 0.52, go), 0.3, after);
      b.hand(P, s, x, y, f, { force: true, twist: 0.9, bend: lerp(-0.6, 0.5, go), swing: 0.7 });
      grip(P, s, go < 0.75 ? 'cup' : 'open');
      P[C.chYaw] += lerp(-0.55, 0.45, go) * (1 - after);
      P[C.spBow] += lerp(-0.14, 0.3, go) * (1 - after);
      P[C.hipF] += lerp(-0.03, 0.06, go) * (1 - after);
      b.arms(P, -1, 1 - after, () => b.hand(P, -1, lerp(-0.2, -0.3, go), lerp(1.4, 1.05, go), lerp(0.42, 0.05, go), { twist: 0.8, swing: 0.4 }));
    },
  },
  melee: {
    dur: 0.95,
    in: 0.1,
    fn(P, b, t) {
      const back = soft(0, 0.3, t) * (1 - soft(0.36, 0.44, t));
      const hit = soft(0.36, 0.45, t) * (1 - soft(0.55, 0.95, t));
      P[C.chYaw] += -0.5 * back + 0.42 * hit;
      P[C.spYaw] += -0.25 * back + 0.2 * hit;
      P[C.spBow] += -0.05 * back + 0.26 * hit;
      P[C.hipF] += -0.05 * back + 0.13 * hit;
      P[C.hipY] -= 0.05 * hit + 0.02 * back;
      b.shove = back * -1 + hit;
      if (b.armed) return;
      for (const s of [-1, 1]) {
        b.hand(P, s, s * lerp(0.2, 0.13, hit), 1.28 + 0.06 * hit, 0.2 - 0.08 * back + 0.36 * hit, { bend: -0.9, twist: 1.0, swing: 0.35 });
        grip(P, s, 'open');
      }
    },
  },
  reload: {
    dur: 1.7,
    in: 0.14,
    fn(P, b, t, u) {
      b.loading = bell(u, 0, 0.16, 0.84, 1);
      // out to the belt, up to the gun, twice; then a slap
      const pull = bell(u, 0.12, 0.3, 0.34, 0.5) + bell(u, 0.5, 0.62, 0.64, 0.76);
      b.loadPull = pull;
      P[C.hdBow] += 0.2 * b.loading;
      P[C.chBow] += 0.08 * b.loading;
      P[C.spRoll] += 0.04 * sin(u * PI * 4);
    },
  },
  getup: {
    dur: 1.15,
    in: 0.3,
    fn(P, b, t, u) {
      // through a crouch, a hand on the knee, and up
      const low = 1 - soft(0.2, 0.95, u);
      P[C.hipY] -= 0.34 * low * b.t;
      P[C.hipF] -= 0.05 * low;
      P[C.hipBow] += 0.5 * low;
      P[C.spBow] += 0.35 * low;
      P[C.hdBow] -= 0.35 * low;
      b.arms(P, -1, low, () => b.hand(P, -1, -0.15, 0.62, 0.3, { twist: 0.8, swing: 0.5 }));
    },
  },
  land: {
    dur: 0.5,
    in: 0.04,
    fn(P, b, t, u) {
      const e = bell(u, 0, 0.18, 0.25, 1);
      P[C.hipY] -= 0.24 * e;
      P[C.hipBow] += 0.25 * e;
      P[C.spBow] += 0.2 * e;
      P[C.hdBow] -= 0.25 * e;
      for (const o of [0, ARM]) {
        P[C.outL + o] += 0.22 * e;
        P[C.upL + o] += 0.18 * e;
      }
    },
  },
  stamp: {
    dur: 1.5,
    in: 0.12,
    fn(P, b, t) {
      const up = soft(0.15, 0.6, t) * (1 - soft(0.72, 0.8, t));
      const down = bell(t, 0.76, 0.81, 0.9, 1.4);
      P[C.footYR] += 0.42 * up * b.t;
      P[C.footFR] += 0.16 * up;
      P[C.kneeR] += 0.25 * up;
      P[C.hipX] -= 0.05 * up;
      P[C.hipRoll] -= 0.12 * up;
      P[C.spBow] += -0.12 * up + 0.3 * down;
      P[C.hipY] -= 0.12 * down;
      for (const s of [-1, 1]) {
        b.arms(P, s, max(up, down), () => {
          b.hand(P, s, s * (0.42 - 0.08 * down), 1.32 * up + 0.85 * (1 - up), 0.1 + 0.1 * down, { twist: 0.4, swing: 0.5 });
          grip(P, s, 'fist');
        });
      }
    },
  },
};
CLIPS.wind = CLIPS.reload;

// ---- shared pieces ---------------------------------------------------------------------------------------------------------
/** Hips on a seat at height y, feet on the floor in front. */
function seated(P, b, y, slump = 0) {
  const k = b.t;
  P[C.hipY] = y + 0.13 * k - b.hipH;
  P[C.hipF] = -0.05 * k - slump * 0.2;
  P[C.hipBow] = -0.1 - slump;
  P[C.hipX] = 0;
  P[C.hipYaw] = P[C.hipRoll] = 0;
  P[C.spYaw] = P[C.chYaw] = P[C.spRoll] = P[C.chRoll] = 0;
  const reach = 0.36 * k * min(1.25, 0.62 + y * 0.72);
  foot(P, -1, 0.115 * k, b.ankle, reach + 0.02, 0, 0.14, 0.12);
  foot(P, 1, 0.125 * k, b.ankle, reach + 0.1, 0, 0.18, 0.12);
}
/** Arms crossed on the chest. */
const FOLD_R = { scaled: true, twist: 0.15, bend: 0.75, swing: 0.3 };
const FOLD_L = { scaled: true, twist: 0.1, bend: 0.45, swing: 0.25 };
export function folded(P, b, t) {
  const y = b.shoulderH - 0.25 * b.t;
  const f = max(0.15 * b.t, b.front + 0.05 * b.t);
  // right over left, each hand round the other arm
  b.hand(P, 1, -0.035, y + 0.012, f + 0.035, FOLD_R);
  b.hand(P, -1, 0.03, y - 0.05 + 0.003 * sin(t), f, FOLD_L);
  grip(P, 1, 'cup');
  grip(P, -1, 'cup');
}

/** Hands that help the words along: a new small gesture every second or two. */
export function gestures(P, b, t, k) {
  const g = b.gest;
  if (t >= g.end || t < g.start) {
    g.start = t;
    const r = Math.random;
    g.kind = r() < 0.3 ? 0 : 1 + Math.floor(r() * 5);
    g.end = t + (g.kind ? 0.9 + r() * 1.1 : 0.5 + r() * 1.6);
    g.side = b.armed ? -1 : r() < 0.5 ? -1 : 1;
    g.both = !b.armed && r() < 0.35;
    g.amp = 0.75 + r() * 0.5;
  }
  if (!g.kind) return;
  const u = (t - g.start) / (g.end - g.start);
  const e = bell(u, 0, 0.3, 0.7, 1) * k;
  const beat = abs(sin((t - g.start) * 7.5));
  for (const s of g.both ? [-1, 1] : [g.side])
    b.arms(P, s, e, () => {
      if (g.kind === 1) {
        b.hand(P, s, s * 0.25, 1.12 + 0.03 * beat, 0.33 * g.amp, { twist: -0.9, bend: -0.1, swing: 0.1 }); // here you are
        grip(P, s, 'open');
      } else if (g.kind === 2) {
        b.hand(P, s, s * 0.16, 1.2 - 0.07 * beat, 0.36 * g.amp, { twist: 0.1, swing: 0.15 }); // chop
        grip(P, s, 'flat');
      } else if (g.kind === 3) {
        b.hand(P, s, s * 0.05, 1.3, 0.19, { scaled: true, twist: 0.3, bend: 0.5, swing: 0.45 }); // me
        grip(P, s, 'easy');
      } else if (g.kind === 4) {
        b.hand(P, s, s * 0.2, 1.36 + 0.04 * beat, 0.3, { twist: 0.5, swing: 0.15 }); // one more thing
        grip(P, s, 'point');
      } else {
        b.hand(P, s, s * (0.3 + 0.08 * u), 1.18, 0.28, { twist: 0.9, bend: -0.25, tilt: 0.3 * beat, swing: 0.3 }); // more or less
        grip(P, s, 'open');
      }
    });
  P[C.chYaw] += 0.05 * g.side * e;
}

/** What the arms do when there is nothing to do: everyone has a habit. */
export function habit(P, b, t, k) {
  const m = b.m;
  if (b.armed || b.propHand || k < 0.02) return;
  if (m.behind) {
    // hands clasped behind a straight back
    for (const s of [-1, 1])
      b.arms(P, s, k, () => {
        b.hand(P, s, s * 0.035, b.hipH + 0.045 + s * 0.012, -0.175, { scaled: true, twist: -0.5, bend: 0.35, swing: -0.25 });
        grip(P, s, 'cup');
      });
  } else if (m.clasp) {
    for (const s of [-1, 1])
      b.arms(P, s, k, () => {
        b.hand(P, s, s * 0.055, b.hipH + 0.13 + s * 0.012, max(0.2 * b.t, b.front + 0.045 * b.t), {
          scaled: true,
          twist: 0.7,
          bend: 0.35,
          swing: 0.25,
        });
        grip(P, s, 'cup');
      });
  } else if (m.hip) {
    // one hand on the hip, and now and then the other one through the hair
    b.arms(P, 1, k, () => {
      b.hand(P, 1, 0.185, b.hipH + 0.075, -0.015, { scaled: true, twist: 1.2, bend: 0.9, swing: 0.75 });
      grip(P, 1, 'cup');
    });
  } else if (m.jitter) {
    const e = k * bell((t * 0.13) % 1, 0.1, 0.16, 0.5, 0.56);
    b.arms(P, -1, e, () => {
      b.hand(P, -1, -0.07, b.chinH - 0.03, 0.17, { scaled: true, twist: 0.6, bend: 0.3, swing: 0.2 });
      grip(P, -1, 'point');
      P[C.indexL] = 0.3 + 0.5 * max(0, sin(t * 16));
    });
    b.arms(P, 1, e, () => b.hand(P, 1, -0.08, b.chinH - 0.32, 0.2, { scaled: true, twist: 0.5, swing: 0.3 }));
    P[C.indexR] = 0.3 + 0.3 * max(0, sin(t * 13)) * k;
  } else if (m.fold) {
    const e = k * soft(0.35, 0.5, 0.5 + 0.5 * sin(t * 0.11 + b.seed));
    if (e > 0.01) {
      b.arms(P, -1, e, () => folded(P, b, t));
      b.arms(P, 1, e, () => folded(P, b, t));
    }
  }
}
