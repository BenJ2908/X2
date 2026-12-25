// Pell's cat, asleep on the counter. It is down in the accounts as a tea cosy, and has never been asked to be anything else.
import { addUse } from '../../world/script.js';
import { still } from './moving.js';
import { CAT } from './words.js';

const AT = { x: -7.44, y: 1.02, z: -45.22, q: [0, Math.sin(0.5), 0, Math.cos(0.5)] };
const R = 0.112; // of the curl, along the backbone
const NECK = -0.5;
const RUMP = 3.95;

export function cat(S, L) {
  const m = still(L, AT, build);
  let t = 0;
  let glad = 0;
  L.add({
    update(dt) {
      t += dt;
      glad = Math.max(0, glad - dt * 0.5);
      // breathing, and what happens to a back when it is stroked
      m.scale.y = 1 + 0.022 * Math.sin(t * 1.9) + 0.09 * Math.sin(Math.PI * Math.min(1, glad));
    },
  });
  let n = 0;
  addUse(L, {
    pos: { x: AT.x, y: AT.y + 0.12, z: AT.z },
    label: 'Stroke the cat',
    reach: 1.9,
    fn() {
      glad = 1;
      S.sound('purr', AT);
      if (n < CAT.length) S.toast(CAT[n++]);
    },
  });
}

/** Curled round to the left with its chin on its tail. The middle of the curl is at 0, 0. */
export function build(b) {
  const thick = (k) => 0.052 + 0.052 * Math.sin(Math.PI * (0.12 + 0.76 * k)) ** 1.5 + 0.012 * k;
  const N = 30;
  for (let i = 0; i < N; i++) {
    const dark = i > 2 && i < N - 1 && i % 4 === 0;
    band(b, i / N, (i + 1) / N, (k) => ({ a: NECK + (RUMP - NECK) * k, R, r: thick(k), y: thick(k) * 0.8, flat: 0.86 }), dark ? 'rust' : 'ochre');
  }
  end(b, RUMP, thick(1), 'ochre');
  // the tail comes all the way round the outside to the nose
  for (let i = 0; i < 22; i++) {
    const tail = (k) => ({ a: RUMP - 0.5 + 2.35 * k, R: R + 0.075 + 0.022 * Math.sin(k * 3), r: 0.021 - 0.006 * k, y: 0.021, flat: 1 });
    band(b, i / 22, (i + 1) / 22, tail, i > 18 ? 'cream' : i % 4 === 1 ? 'rust' : 'ochre', 8);
  }
  end(b, RUMP + 1.85, 0.015, 'cream', R + 0.078, 0.021);
  const at = [Math.cos(NECK - 0.42) * (R + 0.012), 0.012, Math.sin(NECK - 0.42) * (R + 0.012)];
  b.at({ at, ry: 0.35 }, () => head(b));
}
/** The head, from the ground under it, looking toward -z. */
function head(b) {
  b.sphere('cloth', { r: 0.055, sy: 0.88, seg: 18, rings: 12, tint: 'ochre' });
  b.sphere('cloth', { at: [0, 0.012, -0.038], r: 0.026, sy: 0.78, seg: 12, rings: 8, tint: 'cream' });
  b.sphere('cloth', { at: [0, 0.036, -0.0635], r: 0.0045, seg: 8, rings: 6, tint: 'coral' });
  for (const s of [-1, 1]) {
    b.cyl('cloth', { at: [s * 0.032, 0.076, 0.004], rot: [0.1, 0, -s * 0.34], r: 0.019, r2: 0.002, h: 0.04, seg: 10, bevel: 0.001, tint: 'ochre' });
    b.cyl('cloth', { at: [s * 0.031, 0.079, -0.007], rot: [0.02, 0, -s * 0.34], r: 0.011, r2: 0.001, h: 0.028, seg: 8, bevel: 0.001, tint: 'coral' });
    // eyes shut, corners up
    const eye = [[s * 0.013, 0.056, -0.0495], [s * 0.021, 0.0525, -0.0475], [s * 0.029, 0.0555, -0.0425]]; // prettier-ignore
    b.tube('cloth', { path: eye, r: 0.0016, radial: 6, bend: 0.004, tint: 'ink' });
    b.box('cloth', { at: [s * 0.012, 0.087, -0.022], rot: [0.5, 0, 0], size: [0.006, 0.004, 0.026], bevel: 0.0015, tint: 'rust' });
  }
}

/** A piece of something long and round lying in a curl: from k0 to k1 along it, f(k) -> { a: angle, R, r, y: height of its middle, flat }. */
function band(b, k0, k1, f, tint, seg = 16) {
  const pos = [];
  const nor = [];
  const idx = [];
  for (const k of [k0, k1]) {
    const { a, R: far, r, y, flat } = f(k);
    for (let j = 0; j <= seg; j++) {
      const p = (j / seg) * Math.PI * 2;
      const out = far + Math.cos(p) * r;
      pos.push(Math.cos(a) * out, Math.max(0.001, y + Math.sin(p) * r * flat), Math.sin(a) * out);
      nor.push(Math.cos(a) * Math.cos(p), Math.sin(p), Math.sin(a) * Math.cos(p));
    }
  }
  for (let j = 0; j < seg; j++) idx.push(j, j + 1, j + seg + 2, j, j + seg + 2, j + seg + 1);
  b.mesh('cloth', { pos, nor, idx, tint });
}
/** What closes the end of one. */
function end(b, a, r, tint, far = R, y = r * 0.8) {
  b.sphere('cloth', { at: [Math.cos(a) * far, Math.max(0, y - r * 0.86), Math.sin(a) * far], r, sy: 0.86, seg: 16, rings: 10, tint });
}
