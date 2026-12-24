// How Fipple acts. A mood fills in the pose it wants for time t since it began; springs in fipple.js do the rest, so
// a change of mood always overshoots a little and settles.
//
// Channels
//   yaw pitch roll   turn of the kettle against the way the actor faces; pitch up is nose up
//   rise             metres above the usual hover;  bob: how much it floats about;  shake: trembling;  puff: how fat
//   lidU lidL        0 open, 1 shut to the middle, a lower lid past 1 is a smile;  slant: brow angle;  pupil: 0.4 pinprick … 1 huge
//   gazeX gazeY      where the eye points on top of `stare` (0/1: follow the look point);  wander: idle eye movement
//   bail             the handle, which does the work of ears: 0 up, 1 forward over the eye, -1 laid back
//   lid rattle       the lid on top: metres open, and how much it chatters
//   spout steam      spout droop (negative is lifted), steam 0..1
//   per arm R/L      x (outward) y z of the wrist, h fingers up 1 / down -1, t palm turn, g grip (negative spreads)
import { clamp, noise1, smooth } from '../../core/util.js';

export const REST = {
  yaw: 0,
  pitch: 0,
  roll: 0,
  rise: 0,
  bob: 1,
  shake: 0,
  puff: 1,
  lidU: 0.12,
  lidL: 0.02,
  slant: 0,
  pupil: 0.86,
  gazeX: 0,
  gazeY: 0,
  stare: 1,
  wander: 1,
  bail: 0.05,
  lid: 0,
  rattle: 0,
  spout: 0,
  steam: 0.12,
  xR: 0.142,
  yR: -0.105,
  zR: -0.112,
  hR: -0.35,
  tR: 0,
  gR: 0.45,
  xL: 0.142,
  yL: -0.105,
  zL: -0.112,
  hL: -0.35,
  tL: 0,
  gL: 0.45,
};

const arm = (g, s, x, y, z, h = 0, grip = 0.4, t = 0) => {
  g['x' + s] = x;
  g['y' + s] = y;
  g['z' + s] = z;
  g['h' + s] = h;
  g['g' + s] = grip;
  g['t' + s] = t;
};
const arms = (g, ...a) => {
  arm(g, 'R', ...a);
  arm(g, 'L', ...a);
};
/** 0..1..0 bump between a and b seconds, repeating every `every`. */
const bump = (t, a, b, every = 1e9) => {
  const u = ((t % every) - a) / (b - a);
  return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0;
};

export const MOODS = {
  calm: {
    pose(g, t) {
      g.roll = noise1(t * 0.31, 4) * 0.09;
      g.pitch = noise1(t * 0.27, 6) * 0.05;
      // small business while nothing happens: drums its fingers together, then gives the spout a wipe
      const drum = smooth(bump(t, 6, 9, 17) * 2);
      if (drum > 0) {
        const d = Math.sin(t * 17) * 0.012;
        arm(g, 'R', 0.142 + (0.03 - 0.142) * drum, -0.105 + 0.02 * drum, -0.112 - 0.09 * drum, 0.2, 0.3 + d * 20);
        arm(g, 'L', 0.142 + (0.03 - 0.142) * drum, -0.105 + 0.02 * drum, -0.112 - 0.09 * drum, 0.2, 0.3 - d * 20);
        g.gazeX = noise1(t * 1.2, 3) * 0.5;
      }
      const wipe = smooth(bump(t, 13, 15, 17) * 2);
      if (wipe > 0) {
        arm(g, 'R', 0.142 - 0.105 * wipe, -0.105 - 0.01 * wipe, -0.112 - 0.125 * wipe + Math.sin(t * 12) * 0.018 * wipe, 0.1, 0.8);
        g.gazeY = -0.4 * wipe;
        g.stare = 1 - wipe;
        g.lidU = 0.16 + 0.25 * wipe;
      }
    },
  },
  attention: {
    sec: 2.6,
    pose(g, t) {
      g.rise = 0.075;
      g.bail = 0.32;
      g.lidU = -0.1;
      g.lidL = -0.1;
      g.pupil = 0.78;
      g.pitch = 0.06;
      g.roll = t > 0.45 ? 0.3 : 0; // first it straightens, then the head goes over, like a dog's
      g.bob = 0.5;
      g.wander = 0;
      g.spout = -0.25;
      arms(g, 0.088, -0.07, -0.168, -1, 0.7);
    },
  },
  delight: {
    sec: 2.8,
    pose(g, t) {
      const b = Math.abs(Math.sin(t * 6.4));
      g.rise = 0.02 + b * 0.13;
      g.yaw = smooth(clamp((t - 0.12) / 0.95)) * Math.PI * 2;
      g.roll = Math.sin(t * 6.4) * 0.2;
      g.pitch = 0.12;
      g.lidU = 0.05;
      g.lidL = 0.92;
      g.pupil = 1;
      g.bail = Math.sin(t * 12.8) * 0.35;
      g.lid = 0.008 + b * 0.014;
      g.rattle = 1;
      g.spout = -0.7;
      g.steam = 0.95;
      g.puff = 1.02 + b * 0.04;
      const w = Math.sin(t * 12.8) * 0.03;
      arm(g, 'R', 0.215 + w, 0.155 + b * 0.02, -0.06, 1, -0.15);
      arm(g, 'L', 0.215 - w, 0.155 + b * 0.02, -0.06, 1, -0.15);
    },
  },
  alarm: {
    sec: 2.2,
    pose(g, t) {
      const jump = Math.exp(-t * 3.2);
      g.rise = 0.05 + 0.2 * jump;
      g.pitch = 0.2 * jump + 0.08;
      g.lidU = -0.16;
      g.lidL = -0.06;
      g.pupil = 0.42;
      g.shake = 1;
      g.bail = -1;
      g.lid = 0.012 + 0.03 * jump;
      g.rattle = 1.2;
      g.spout = -0.5;
      g.steam = 0.9;
      g.puff = 1.03;
      g.wander = 0;
      g.gazeX = t > 0.5 ? Math.sign(noise1(t * 2.4, 9)) * 0.42 : 0;
      g.stare = t > 0.5 ? 0 : 1;
      arms(g, 0.172, 0.07, -0.13, 1, -0.35);
    },
  },
  sulk: {
    sec: 9,
    pose(g, t) {
      // shows you its back, arms folded. Now and then it looks round to see whether you have noticed
      const peek = smooth(bump(t, 2.6, 4, 4.4) * 1.7);
      g.yaw = 2.55 - 0.95 * peek;
      g.rise = -0.09 + 0.02 * peek;
      g.pitch = -0.17 + 0.08 * peek;
      g.roll = 0.07;
      g.bob = 0.45;
      g.lidU = 0.82 - 0.22 * peek;
      g.lidL = 0.3;
      g.slant = -0.16;
      g.pupil = 0.8;
      g.stare = 0;
      g.wander = 0.2;
      g.gazeY = -0.2 + 0.22 * peek;
      g.gazeX = -0.62 * peek;
      g.bail = -0.7;
      g.spout = 0.85 - 0.3 * peek;
      g.steam = t % 4.4 > 4 ? 1 : 0.05; // hmph
      arm(g, 'R', -0.035, -0.095, -0.186, 0.05, 0.9);
      arm(g, 'L', -0.035, -0.12, -0.178, 0.05, 0.9);
    },
  },
  bravado: {
    sec: 4.5,
    pose(g, t) {
      const jab = Math.pow(Math.max(0, Math.sin(t * 7)), 6);
      const cross = Math.pow(Math.max(0, Math.sin(t * 7 + 2.4)), 6);
      g.puff = 1.075;
      g.rise = 0.05 + Math.abs(Math.sin(t * 7)) * 0.03;
      g.pitch = 0.05 - 0.08 * (jab + cross);
      g.roll = Math.sin(t * 3.5) * 0.12;
      g.yaw = (cross - jab) * 0.35;
      g.lidU = 0.7;
      g.lidL = 0.5;
      g.slant = 0.3;
      g.pupil = 0.62;
      g.wander = 0;
      g.bail = 0.85;
      g.spout = -0.35;
      g.steam = 0.7;
      g.rattle = 0.4;
      arm(g, 'R', 0.115 - 0.05 * jab, -0.055 + 0.03 * jab, -0.155 - 0.08 * jab, 0.45, 1.25);
      arm(g, 'L', 0.125 - 0.05 * cross, -0.03, -0.14 - 0.09 * cross, 0.45, 1.25);
    },
  },
  sleep: {
    sec: 0,
    pose(g, t) {
      const br = Math.sin(t * 1.45);
      g.rise = -0.17;
      g.bob = 0.3;
      g.pitch = -0.13 + br * 0.015;
      g.roll = 0.15 + Math.sin(t * 0.72) * 0.035;
      g.puff = 1.005 + br * 0.018;
      g.lidU = 1.05;
      g.lidL = 0.97;
      g.stare = g.wander = 0;
      g.bail = -0.95;
      g.lid = Math.max(0, br) * 0.007;
      g.rattle = Math.max(0, br) * 0.35;
      g.spout = 0.45 - Math.max(0, br) * 0.3;
      g.steam = br > 0.4 ? 0.3 : 0.02;
      arms(g, 0.168, -0.2, -0.035, -1, 0.3);
    },
  },
  curious: {
    sec: 3,
    pose(g, t) {
      g.roll = t < 1.4 ? 0.34 : -0.3;
      g.pitch = -0.1;
      g.rise = 0.02;
      g.lidU = 0;
      g.lidL = 0.42;
      g.pupil = 0.98;
      g.wander = 0.3;
      g.bail = 0.5;
      g.spout = -0.15;
      arm(g, 'R', 0.035, -0.115, -0.2, 0.5, 0.85);
      arm(g, 'L', 0.02, -0.15, -0.14, 0, 0.6);
    },
  },
  no: {
    sec: 1.3,
    pose(g, t) {
      const k = clamp(1.3 - t);
      g.yaw = Math.sin(t * 13) * 0.62 * k;
      g.lidU = 0.55;
      g.slant = 0.1;
      g.bail = -0.3;
      arm(g, 'R', 0.085 + Math.sin(t * 13 + 1) * 0.05, 0.03, -0.19, 1, 0.1);
    },
  },
  yes: {
    sec: 1.1,
    pose(g, t) {
      const n = Math.max(0, Math.sin(t * 11));
      g.pitch = 0.1 - n * 0.5;
      g.rise = -n * 0.025;
      g.lidL = 0.6;
      g.bail = 0.3 * n;
      g.pupil = 0.95;
    },
  },
  proud: {
    sec: 2.6,
    pose(g, t) {
      g.pitch = 0.3;
      g.puff = 1.08;
      g.rise = 0.06;
      g.roll = Math.sin(t * 2.2) * 0.07;
      g.lidU = 0.78;
      g.lidL = 0.45;
      g.stare = 0.4;
      g.bail = 0.15;
      g.spout = -0.45;
      g.steam = t % 1.3 < 0.25 ? 1 : 0.2;
      arms(g, 0.185, -0.12, -0.045, -0.2, 1.1);
    },
  },
  sad: {
    sec: 5,
    pose(g, t) {
      const sniff = bump(t, 1.7, 1.95, 2.3) * 0.02;
      g.rise = -0.12 + sniff;
      g.pitch = -0.24;
      g.roll = -0.06;
      g.bob = 0.45;
      g.lidU = 0.66;
      g.lidL = 0.25;
      g.slant = -0.34;
      g.pupil = 1;
      g.stare = t % 3.4 > 2.6 ? 1 : 0;
      g.gazeY = t % 3.4 > 2.6 ? 0.12 : -0.36;
      g.wander = 0.2;
      g.bail = -0.85;
      g.spout = 0.8;
      g.steam = 0.02;
      arm(g, 'R', 0.03, -0.14, -0.165, -0.6, 0.7);
      arm(g, 'L', 0.03, -0.15, -0.155, -0.6, 0.7);
    },
  },
  hide: {
    sec: 0,
    pose(g, t) {
      const peek = smooth(bump(t, 1.5, 2.5, 3.1) * 1.8);
      g.rise = -0.13;
      g.pitch = -0.06;
      g.roll = 0.12 * peek;
      g.shake = 0.55 * (1 - peek * 0.6);
      g.bob = 0.4;
      g.puff = 0.975;
      g.lidU = 0.85 - 0.8 * peek;
      g.lidL = 0.7 - 0.6 * peek;
      g.pupil = 0.5;
      g.wander = 0.6;
      g.bail = -1.05;
      g.spout = 0.3;
      g.steam = 0.02;
      arm(g, 'R', 0.04 + 0.08 * peek, 0.0 - 0.07 * peek, -0.222 + 0.05 * peek, 1, 0.05);
      arm(g, 'L', 0.034, 0.012 - 0.03 * peek, -0.216, 1, 0.05);
    },
  },
  wave: {
    sec: 2,
    pose(g, t) {
      const w = Math.sin(t * 11);
      g.roll = 0.16;
      g.rise = 0.03;
      g.lidL = 0.62;
      g.lidU = 0;
      g.pupil = 0.95;
      g.bail = 0.2;
      g.spout = -0.3;
      arm(g, 'R', 0.215 + w * 0.045, 0.14, -0.075, 1, -0.2);
    },
  },
  point: {
    sec: 2.4,
    pose(g, t, me, a) {
      const at = me.pointAt || a.look;
      let x = 0;
      let y = 0;
      let z = -1;
      if (at) {
        const dx = at.x - a.pos.x;
        const dz = at.z - a.pos.z;
        const c = Math.cos(a.yaw);
        const s = Math.sin(a.yaw);
        const dy = at.y - a.pos.y - me.hover;
        const l = Math.hypot(dx, dy, dz) || 1;
        x = (dx * c - dz * s) / l;
        y = dy / l;
        z = (dx * s + dz * c) / l;
      }
      const s = x >= 0 ? 'R' : 'L';
      const k = 0.225 + Math.sin(t * 9) * 0.012;
      arm(g, s, 0.168 + Math.abs(x) * k, -0.02 + y * k, -0.015 + Math.min(z, 0.3) * k, 0, 0.1);
      g.roll = -Math.sign(x || 1) * 0.12;
      g.lidU = 0;
      g.bail = 0.4;
      g.pupil = 0.9;
      g.spout = -0.2;
    },
  },
  laugh: {
    sec: 2.2,
    pose(g, t) {
      const h = Math.sin(t * 19);
      g.pitch = 0.16 + h * 0.07;
      g.roll = Math.sin(t * 3.1) * 0.16;
      g.puff = 1.02 + h * 0.025;
      g.rise = 0.01 + Math.abs(h) * 0.015;
      g.lidU = 0.34;
      g.lidL = 1.28;
      g.bail = -0.25 + h * 0.15;
      g.lid = 0.006;
      g.rattle = 1.5;
      g.spout = -0.4 + h * 0.2;
      g.steam = 0.85;
      arms(g, 0.055, -0.125, -0.188, 0, 0.6);
    },
  },
};
