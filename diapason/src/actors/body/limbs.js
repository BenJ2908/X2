// From a pose to bones: trunk, head, arms that reach, legs that stand, fingers that close.
import { clamp } from '../../core/util.js';
import { I } from './rig.js';
import { ARM, C, LEG, soft } from './pose.js';
import { restAxes, turnAbout, turnFrom, turnTo } from './skeleton.js';

/** Everything about a build that the solver needs again and again. */
export function limbInfo(rig) {
  const { B, d, palm, J } = rig;
  const at = (i) => [B[i * 3], B[i * 3 + 1], B[i * 3 + 2]];
  const sides = [-1, 1].map((s) => {
    const L = s < 0;
    const n = (k) => I[k + (L ? 'L' : 'R')];
    // the model has been turned round since it was sculpted, so the left side is -x now
    const down = [d[0] * s, d[1], 0];
    const pad = [palm[0] * s, palm[1], 0]; // out of the palm
    const back = [0, 0, 1];
    const curl = cross(down, pad);
    const thumb = J.thumbL;
    const td = norm([d[0] * 0.62 + palm[0] * 0.32, d[1] * 0.62 + palm[1] * 0.32, 0.72]);
    const tg = [td[0] * s, td[1], -td[2]];
    const across = norm(cross(tg, [pad[0] * 0.75 + down[0] * 0.55, pad[1] * 0.75 + down[1] * 0.55, 0.25]));
    const knee = I['shin' + (L ? 'L' : 'R')];
    const hip = I['thigh' + (L ? 'L' : 'R')];
    const k = at(knee);
    const h = at(hip);
    return {
      s,
      clav: n('clav'),
      arm: n('arm'),
      elb: n('elb'),
      fore: n('fore'),
      wrist: n('wrist'),
      hand: n('hand'),
      thumb: n('thumb'),
      f: [n('f1'), n('f2'), n('f3'), n('f4')],
      thigh: hip,
      shin: knee,
      foot: I['foot' + (L ? 'L' : 'R')],
      down,
      pad,
      curl,
      across,
      thumbAt: thumb,
      armRest: restAxes(down, back),
      handRest: restAxes(down, pad),
      legRest: restAxes([k[0] - h[0], k[1] - h[1], k[2] - h[2]], [0, 0, -1]),
      // middle of the palm from the wrist, in the rest pose
      palm: [0, 1, 2].map((i) => (down[i] * 0.078 + pad[i] * 0.03) * rig.hand),
    };
  });
  return { L: sides[0], R: sides[1], len: rig.L1 + rig.L2 };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
  const l = Math.hypot(...a);
  return a.map((v) => v / l);
};

export function trunk(b, F) {
  const { sk } = b;
  const { P, R } = sk;
  P[0] = F[C.hipX] + b.nudge[0];
  P[1] = b.hipH + F[C.hipY] + b.nudge[1];
  P[2] = -F[C.hipF] + b.nudge[2];
  turnFrom(R, I.hips, -1, F[C.hipBow], F[C.hipYaw], F[C.hipRoll]);
  sk.joint(I.spine, F[C.spBow], F[C.spYaw], F[C.spRoll]);
  sk.joint(I.chest, F[C.chBow], F[C.chYaw], F[C.chRoll]);
}

/** Neck and head turn toward (yaw, bow) in the body's space, 40 / 60, over whatever the pose asks for. */
export function head(b, F, yaw, bow, roll) {
  const { sk } = b;
  const R = sk.R;
  const c = I.chest * 9;
  const cy = Math.atan2(R[c + 2], R[c + 8]);
  const cb = Math.asin(clamp(R[c + 5], -1, 1));
  const cr = Math.asin(clamp(R[c + 3], -1, 1)); // right side up = negative roll
  let dy = yaw - cy;
  if (dy > Math.PI) dy -= Math.PI * 2;
  if (dy < -Math.PI) dy += Math.PI * 2;
  dy = clamp(dy, -1.25, 1.25);
  const db = clamp(bow - cb, -0.85, 0.75);
  const dr = roll + cr * 0.8;
  sk.joint(I.neck, db * 0.42 + F[C.nkBow], dy * 0.38 + F[C.nkYaw], dr * 0.4 + F[C.nkRoll]);
  sk.joint(I.head, db * 0.58 + F[C.hdBow], dy * 0.62 + F[C.hdYaw], dr * 0.6 + F[C.hdRoll]);
}

/** Jaw, lids, eyes and brows. */
export function face(b, F, eyeYaw, eyeBow) {
  const { sk, faceInfo: f } = b;
  if (!f) {
    for (const i of [I.jaw, I.lids, I.eyeL, I.eyeR, I.browL, I.browR]) sk.joint(i, 0, 0, 0);
    return;
  }
  sk.joint(I.jaw, F[C.jaw], 0, 0);
  const shut = clamp(F[C.lids] + b.blink);
  // the upper lid rides on the eye: it drops a little when the eyes look down
  sk.joint(I.lids, shut * f.shut + clamp(eyeBow, -0.2, 0.4) * 0.55 * (1 - shut) + b.squint * 0.12, 0, 0);
  sk.joint(I.eyeL, eyeBow, eyeYaw, 0);
  sk.joint(I.eyeR, eyeBow, eyeYaw, 0);
  const u = 0.55 * b.rig.c;
  const w = F[C.worry];
  sk.joint(I.browL, 0, 0, w * 0.35, 0, F[C.browL] * u + w * u * 0.3, 0);
  sk.joint(I.browR, 0, 0, -w * 0.35, 0, F[C.browR] * u + w * u * 0.3, 0);
}

/** Where a hand is wanted, in the body's space, from the pose's shoulder-relative numbers. */
export function handAim(b, F, S, out) {
  const { sk, limbs } = b;
  const { P, R } = sk;
  const q = S.s > 0 ? ARM : 0;
  const x = F[C.outL + q] * S.s * limbs.len;
  const y = F[C.upL + q] * limbs.len;
  const z = -F[C.fwdL + q] * limbs.len;
  const c = I.chest * 9;
  const a = S.arm * 3;
  out[0] = P[a] + R[c] * x + R[c + 1] * y + R[c + 2] * z;
  out[1] = P[a + 1] + R[c + 3] * x + R[c + 4] * y + R[c + 5] * z;
  out[2] = P[a + 2] + R[c + 6] * x + R[c + 7] * y + R[c + 8] * z;
  return out;
}
export function shoulder(b, F, S) {
  const up = F[S.s > 0 ? C.shrugR : C.shrugL];
  const push = F[S.s > 0 ? C.pushR : C.pushL];
  b.sk.joint(S.clav, 0, S.s * push, -S.s * up);
  b.sk.place(S.arm);
}

/**
 * Reach for t. grip = { w, R (nine numbers) } turns the hand toward a given orientation (holding something).
 */
export function arm(b, F, S, t, grip) {
  const q = S.s > 0 ? ARM : 0;
  // the elbow hangs down, back and a little out, however far the chest is bowed; `swing` lifts it sideways
  const sw = F[C.swingL + q];
  const ox = S.s * (0.28 + sw * 1.15);
  const py = -0.8 + sw * 0.55;
  const cy = Math.cos(b.chestYaw);
  const sy = Math.sin(b.chestYaw);
  const px = cy * ox + sy * 0.62;
  const pz = -sy * ox + cy * 0.62;
  _pole[0] = px;
  _pole[1] = py;
  _pole[2] = pz;
  armTo(b, F, S, t, _pole, grip);
}
/** The same with the elbow leaning toward a given pole; k = how much of its length the arm still has. */
export function armTo(b, F, S, t, pole, grip, k1 = 1) {
  const { sk, rig } = b;
  const { P, R } = sk;
  const q = S.s > 0 ? ARM : 0;
  const L2 = rig.L2 * k1;
  sk.reach(S.arm, S.fore, t[0], t[1], t[2], pole[0], pole[1], pole[2], rig.L1 * k1, L2, S.armRest);
  // full turn at the elbow, half of it at the shoulder
  sk.copy(S.elb, S.arm);
  for (let k = 0; k < 3; k++) P[S.elb * 3 + k] = P[S.fore * 3 + k];
  halfTwist(R, S.arm, S.arm, S.clav, S);
  // hand
  const f = S.fore * 9;
  const h = S.hand * 3;
  for (let k = 0; k < 3; k++) {
    P[h + k] = P[S.fore * 3 + k] + (R[f + k * 3] * S.down[0] + R[f + k * 3 + 1] * S.down[1]) * L2;
    P[S.wrist * 3 + k] = P[h + k];
  }
  const d = S.down;
  turnAbout(R, S.hand, S.fore, d[0], d[1], d[2], -F[C.twistL + q] * S.s);
  if (F[C.bendL + q]) turnAbout(R, S.hand, S.hand, S.curl[0], S.curl[1], S.curl[2], F[C.bendL + q]);
  if (F[C.tiltL + q]) turnAbout(R, S.hand, S.hand, S.pad[0], S.pad[1], S.pad[2], -F[C.tiltL + q] * S.s);
  if (grip && grip.w > 0.001) mixTurn(R, S.hand * 9, grip.R, grip.w);
  halfTwist(R, S.wrist, S.fore, S.hand, S);
  fingers(b, F, S, q);
}
/** m[i] = the turn of limb `along`, twisted half way toward how `to` is twisted about it. */
function halfTwist(R, i, along, to, S) {
  const o = along * 9;
  const t = to * 9;
  const d = S.down;
  // direction of the limb, its own back, and the other bone's back squared to it
  const dx = R[o] * d[0] + R[o + 1] * d[1];
  const dy = R[o + 3] * d[0] + R[o + 4] * d[1];
  const dz = R[o + 6] * d[0] + R[o + 7] * d[1];
  let px = R[t + 2];
  let py = R[t + 5];
  let pz = R[t + 8];
  const k = px * dx + py * dy + pz * dz;
  px -= dx * k;
  py -= dy * k;
  pz -= dz * k;
  const l = Math.hypot(px, py, pz);
  let bx = R[o + 2];
  let by = R[o + 5];
  let bz = R[o + 8];
  if (l > 0.05) {
    px /= l;
    py /= l;
    pz /= l;
    if (px * bx + py * by + pz * bz > -0.92) {
      bx += px;
      by += py;
      bz += pz;
      const n = Math.hypot(bx, by, bz);
      bx /= n;
      by /= n;
      bz /= n;
    }
  }
  turnTo(R, i, dx, dy, dz, bx, by, bz, S.armRest);
}
/** Blend a turn toward another and square it up again. */
export function mixTurn(R, o, T, w) {
  let ax = R[o] + (T[0] - R[o]) * w;
  let ay = R[o + 3] + (T[3] - R[o + 3]) * w;
  let az = R[o + 6] + (T[6] - R[o + 6]) * w;
  let bx = R[o + 1] + (T[1] - R[o + 1]) * w;
  let by = R[o + 4] + (T[4] - R[o + 4]) * w;
  let bz = R[o + 7] + (T[7] - R[o + 7]) * w;
  let l = Math.hypot(ax, ay, az) || 1;
  ax /= l;
  ay /= l;
  az /= l;
  const k = ax * bx + ay * by + az * bz;
  bx -= ax * k;
  by -= ay * k;
  bz -= az * k;
  l = Math.hypot(bx, by, bz) || 1;
  bx /= l;
  by /= l;
  bz /= l;
  R[o] = ax;
  R[o + 3] = ay;
  R[o + 6] = az;
  R[o + 1] = bx;
  R[o + 4] = by;
  R[o + 7] = bz;
  R[o + 2] = ay * bz - az * by;
  R[o + 5] = az * bx - ax * bz;
  R[o + 8] = ax * by - ay * bx;
}
function fingers(b, F, S, q) {
  const { sk } = b;
  const R = sk.R;
  const curl = F[C.curlL + q];
  const play = b.play4;
  for (let i = 0; i < 4; i++) {
    const c = i === 0 ? F[C.indexL + q] : curl * (1 + (i - 2) * 0.06);
    const a = -0.28 + 1.5 * c + (play ? play[i + (S.s > 0 ? 4 : 0)] : 0);
    sk.place(S.f[i]);
    turnAbout(R, S.f[i], S.hand, S.curl[0], S.curl[1], S.curl[2], a);
  }
  sk.place(S.thumb);
  turnAbout(R, S.thumb, S.hand, S.across[0], S.across[1], S.across[2], -0.15 + 0.95 * F[C.thumbL + q]);
}

/** Lower the hips just enough for both planted feet to be reached. Returns the drop in metres. */
export function sink(b, F) {
  const { rig } = b;
  const { P } = b.sk;
  const max = (rig.T1 + rig.T2) * 0.996;
  let drop = 0;
  for (const S of [b.limbs.L, b.limbs.R]) {
    const q = S.s > 0 ? LEG : 0;
    const f = S.s > 0 ? b.gait.R : b.gait.L;
    // a foot in the air lets go of the hips and takes hold of them again gradually
    const k = f.air ? Math.max(b.feetHeld, 1 - soft(0, 0.4, f.s), soft(0.6, 1, f.s)) : 1;
    b.sk.place(S.thigh);
    const h = S.thigh * 3;
    const dx = F[C.footXL + q] - P[h];
    const dz = -F[C.footFL + q] - P[h + 2];
    const flat = Math.min(dx * dx + dz * dz, max * max * 0.9);
    drop = Math.max(drop, (P[h + 1] - (F[C.footYL + q] + Math.sqrt(max * max - flat))) * k);
  }
  return Math.min(drop, 0.3);
}
export function leg(b, F, S) {
  const q = S.s > 0 ? LEG : 0;
  const yaw = F[C.footYawL + q];
  _to[0] = F[C.footXL + q];
  _to[1] = F[C.footYL + q];
  _to[2] = -F[C.footFL + q];
  b.sk.place(S.thigh);
  // knees point where the toes and the hips agree
  const a = yaw * 0.6 + F[C.hipYaw] * 0.4 - S.s * (0.06 + F[C.kneeL + q]);
  _pole[0] = -Math.sin(a);
  _pole[1] = 0.12;
  _pole[2] = -Math.cos(a);
  legTo(b, S, _to, _pole);
  turnFrom(b.sk.R, S.foot, -1, F[C.footBowL + q], yaw, 0);
}
/** Thigh and shin to an ankle, the knee leaning toward a pole. */
export function legTo(b, S, t, pole, k = 1) {
  const { sk, rig } = b;
  const { P, R } = sk;
  sk.reach(S.thigh, S.shin, t[0], t[1], t[2], pole[0], pole[1], pole[2], rig.T1 * k, rig.T2 * k, S.legRest);
  const s = S.shin * 9;
  const f = S.foot * 3;
  // the ankle is where the shin ends, even when the target was out of reach
  const { B } = sk;
  const lx = (B[f] - B[S.shin * 3]) * k;
  const ly = (B[f + 1] - B[S.shin * 3 + 1]) * k;
  const lz = (B[f + 2] - B[S.shin * 3 + 2]) * k;
  P[f] = P[S.shin * 3] + R[s] * lx + R[s + 1] * ly + R[s + 2] * lz;
  P[f + 1] = P[S.shin * 3 + 1] + R[s + 3] * lx + R[s + 4] * ly + R[s + 5] * lz;
  P[f + 2] = P[S.shin * 3 + 2] + R[s + 6] * lx + R[s + 7] * ly + R[s + 8] * lz;
}
const _pole = [0, 0, 0];
const _to = [0, 0, 0];
