// Keyframes for things held in the hands: curves through time, hands that travel from one hold to another, and clips.
import * as THREE from 'three';
import { POSES, lerpPose } from '../../gfx/hands.js';
import { clamp } from '../../core/util.js';

const RAD = Math.PI / 180;
const V = () => new THREE.Vector3();
const Q = () => new THREE.Quaternion();

/**
 * Curve through keys [t, a, b, c, ...]. It flows through a key without stopping, comes to rest at the first and last, and
 * at any key whose last entry is the word 'stop'. Repeated values hold still without overshooting.
 */
export class Track {
  constructor(keys) {
    this.k = keys.map((k) => {
      const stop = k[k.length - 1] === 'stop';
      return { t: k[0], v: k.slice(1, stop ? -1 : undefined), stop };
    });
    const K = this.k;
    this.n = K[0].v.length;
    for (let i = 0; i < K.length; i++) {
      const a = K[i - 1];
      const b = K[i];
      const c = K[i + 1];
      b.m = b.v.map((v, j) => {
        if (!a || !c || b.stop) return 0;
        const p = (v - a.v[j]) / (b.t - a.t);
        const q = (c.v[j] - v) / (c.t - b.t);
        // harmonic mean of the slopes either side: smooth, and never past the keys
        return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
      });
    }
    this.end = K[K.length - 1].t;
  }
  sample(t, out) {
    const K = this.k;
    if (t <= K[0].t) return copy(out, K[0].v);
    if (t >= this.end) return copy(out, K[K.length - 1].v);
    let i = 0;
    while (K[i + 1].t < t) i++;
    const a = K[i];
    const b = K[i + 1];
    const h = b.t - a.t;
    const s = (t - a.t) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    for (let j = 0; j < this.n; j++)
      out[j] = (2 * s3 - 3 * s2 + 1) * a.v[j] + (s3 - 2 * s2 + s) * h * a.m[j] + (3 * s2 - 2 * s3) * b.v[j] + (s3 - s2) * h * b.m[j];
    return out;
  }
}
function copy(out, v) {
  for (let i = 0; i < v.length; i++) out[i] = v[i];
  return out;
}

/** Rotation of a hand whose fingers point along f and whose palm faces p. */
export function handQuat(f, p, out = Q()) {
  const z = V().fromArray(f).normalize().negate();
  const y = V().fromArray(p).negate();
  y.addScaledVector(z, -y.dot(z)).normalize();
  const x = V().crossVectors(y, z);
  return out.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

/**
 * Prepare a hold: { at or grip, f, p, pose, on } into something quick to use.
 *   on    'gun', 'view', 'key', 'clapper' or the name of a moving part; places on a part are still written in gun space
 *   at    where the wrist goes, or
 *   grip  [x, y, z, r]: the middle and the radius of the thing in the palm, from which the wrist follows
 */
export function hold(h, rest = null) {
  const q = handQuat(h.f, h.p);
  const pos = V();
  if (h.grip) {
    const [x, y, z, r] = h.grip;
    pos.set(0, r + 0.011, h.deep ?? 0.078).applyQuaternion(q);
    pos.x += x;
    pos.y += y;
    pos.z += z;
  } else pos.fromArray(h.at);
  const n = rest?.[h.on];
  if (n) {
    const inv = n.q.clone().invert();
    pos.sub(n.pos).applyQuaternion(inv);
    q.premultiply(inv);
  }
  const pose = typeof h.pose === 'string' ? POSES[h.pose] : Float32Array.from(h.pose);
  return { on: h.on || 'gun', pos, q, pose };
}

/**
 * A hand's journey. keys: [{ t, hold, arc, ease }]. The hold 'home' is wherever the hand rests on this gun.
 * Between two keys the hand is blended from one hold to the next, each of them moving with the thing it is on.
 */
export class HandTrack {
  constructor(keys, holds, rest) {
    const seen = {};
    this.k = keys.map((k) => {
      const h = k.hold === 'home' ? null : (seen[k.hold] ||= hold(holds[k.hold], rest));
      return { t: k.t, h, arc: k.arc || null, ease: k.ease || 'both' };
    });
  }
  /** Fills out = { pos, q, pose } in view space. frame(on) gives a { pos, q } for a named thing. */
  sample(t, home, frame, out) {
    const K = this.k;
    let i = 0;
    while (i < K.length - 1 && K[i + 1].t <= t) i++;
    const a = K[i];
    const b = K[i + 1];
    place(a.h || home, frame, _a);
    if (!b || t <= a.t) {
      out.pos.copy(_a.pos);
      out.q.copy(_a.q);
      out.pose.set((a.h || home).pose);
      return out;
    }
    place(b.h || home, frame, _b);
    const s = EASE[b.ease]((t - a.t) / (b.t - a.t));
    out.pos.lerpVectors(_a.pos, _b.pos, s);
    if (b.arc) {
      const w = 4 * s * (1 - s);
      out.pos.x += b.arc[0] * w;
      out.pos.y += b.arc[1] * w;
      out.pos.z += b.arc[2] * w;
    }
    out.q.slerpQuaternions(_a.q, _b.q, s);
    // fingers open early and close late, as they do when they let go of one thing and take another
    lerpPose(out.pose, (a.h || home).pose, (b.h || home).pose, clamp(s * 1.25 - 0.1));
    return out;
  }
}
const _a = { pos: V(), q: Q() };
const _b = { pos: V(), q: Q() };
/** A hold in view space. */
export function place(h, frame, out) {
  const f = frame(h.on);
  out.pos.copy(h.pos).applyQuaternion(f.q).add(f.pos);
  out.q.copy(f.q).multiply(h.q);
  return out;
}
const EASE = {
  both: (t) => t * t * (3 - 2 * t),
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) * (1 - t),
  linear: (t) => t,
};

/**
 * A clip: { dur, gun, abs, left, right, parts, path, prop, cues, stay }.
 *   gun    keys [t, x, y, z, pitch, yaw, roll] added to wherever the gun would be; metres and degrees
 *          with abs: true they are places in view space instead, for swinging the pitch key about
 *   left, right   keys for a HandTrack
 *   parts  { name: keys [t, x, y, z, pitch, yaw, roll] } in the part's own space
 *   prop, path    a thing in the left hand ('key' or 'clapper') and its keys in view space
 *   cues   [[t, name, value], ...] handed to the owner once each as time passes them
 *   stay   wait at the end instead of finishing
 */
export class Clip {
  constructor(o, holds, rest) {
    this.dur = o.dur;
    this.abs = !!o.abs;
    this.stay = !!o.stay;
    this.gun = o.gun ? new Track(o.gun) : null;
    this.left = o.left ? new HandTrack(o.left, holds, rest) : null;
    this.right = o.right ? new HandTrack(o.right, holds, rest) : null;
    this.parts = Object.entries(o.parts || {}).map(([name, keys]) => [name, new Track(keys)]);
    this.prop = o.prop || null;
    this.path = o.path ? new Track(o.path) : null;
    this.cues = o.cues || [];
  }
}

const _six = new Float32Array(6);
const _e = new THREE.Euler();
/** Read six numbers of a track as a position and a rotation. */
export function readPose(track, t, pos, q) {
  track.sample(t, _six);
  pos.set(_six[0], _six[1], _six[2]);
  q.setFromEuler(_e.set(_six[3] * RAD, _six[4] * RAD, _six[5] * RAD, 'YXZ'));
}
