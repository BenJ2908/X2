// The skeleton everybody shares: names, parents, and where the joints sit for a given build.
// Models are sculpted facing +z (left hand at +x, like a figure on a stand) and turned round when they are finished,
// because the game walks toward -z. `J` holds joints in sculpting space, `B` the same joints in game space.
export const BONES = [
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'jaw',
  'lids',
  'eyeL',
  'eyeR',
  'browL',
  'browR',
  'clavL', // left arm: collar bone, upper arm (half its twist), elbow end (all of it), forearm, wrist end, hand, digits
  'armL',
  'elbL',
  'foreL',
  'wristL',
  'handL',
  'thumbL',
  'f1L',
  'f2L',
  'f3L',
  'f4L',
  'clavR',
  'armR',
  'elbR',
  'foreR',
  'wristR',
  'handR',
  'thumbR',
  'f1R',
  'f2R',
  'f3R',
  'f4R',
  'thighL',
  'shinL',
  'footL',
  'thighR',
  'shinR',
  'footR',
  'skFL', // coat and apron panels: front left, front right, back left, back right
  'skFR',
  'skBL',
  'skBR',
  'tail1', // braid, cape or scarf end
  'tail2',
  'tail3',
  'hat', // rides on the head until it is knocked off
];
export const NB = BONES.length;
/** Bone numbers by name: I.head, I.handR, … */
export const I = Object.fromEntries(BONES.map((n, i) => [n, i]));

const PARENT = {
  spine: 'hips',
  chest: 'spine',
  neck: 'chest',
  head: 'neck',
  jaw: 'head',
  lids: 'head',
  eyeL: 'head',
  eyeR: 'head',
  browL: 'head',
  browR: 'head',
  hat: 'head',
  skFL: 'hips',
  skFR: 'hips',
  skBL: 'hips',
  skBR: 'hips',
  tail1: 'chest',
  tail2: 'tail1',
  tail3: 'tail2',
};
for (const s of 'LR') {
  const chain = ['clav', 'arm', 'elb', 'fore', 'wrist', 'hand'];
  chain.forEach((n, i) => (PARENT[n + s] = i ? chain[i - 1] + s : 'chest'));
  PARENT['elb' + s] = 'clav' + s;
  PARENT['wrist' + s] = 'elb' + s;
  for (const d of ['thumb', 'f1', 'f2', 'f3', 'f4']) PARENT[d + s] = 'hand' + s;
  Object.assign(PARENT, { ['thigh' + s]: 'hips', ['shin' + s]: 'thigh' + s, ['foot' + s]: 'shin' + s });
}
export const UP = Int8Array.from(BONES, (n) => (PARENT[n] ? I[PARENT[n]] : -1));

/**
 * Joints for a build. o: { tall (1 = 1.76 m to the crown), leg, arm, shoulder, hip, chest (heights and widths, 1 = ordinary),
 *   neck, head (size of the head), hand, splay (how far the arms stand off while sculpting), face:{ eyeX, eyeY, eyeZ, jawY, jawZ, browY } }
 */
export function makeRig(o = {}) {
  const t = o.tall ?? 1;
  const leg = t * (o.leg ?? 1);
  const arm = t * (o.arm ?? 1);
  const wide = t * (o.shoulder ?? 1);
  const hip = t * (o.hip ?? 1);
  const up = t * (o.chest ?? 1);
  const headS = o.head ?? 1.15;
  const splay = o.splay ?? 0.4;
  const J = {};
  const ankle = 0.095 * t;
  const knee = ankle + 0.385 * leg;
  const hipY = knee + 0.4 * leg;
  J.hips = [0, hipY + 0.045 * t, 0];
  J.spine = [0, J.hips[1] + 0.12 * up, -0.005];
  J.chest = [0, J.spine[1] + 0.15 * up, -0.012];
  J.neck = [0, J.chest[1] + 0.262 * up, -0.022];
  J.head = [0, J.neck[1] + 0.082 * t * (o.neck ?? 1), -0.01];
  const f = { eyeX: 3.3, eyeY: 0, eyeZ: 6.4, jawY: -3, jawZ: 0.6, browY: 2.6, ...o.face };
  const c = 0.01 * headS; // faces are sculpted in centimetres round the middle of the skull
  const O = [0, J.head[1] + 7.4 * c, J.head[2] + 1.4 * c];
  const face = (x, y, z) => [O[0] + x * c, O[1] + y * c, O[2] + z * c];
  J.face = O;
  J.jaw = face(0, f.jawY, f.jawZ);
  J.lids = face(0, f.eyeY, f.eyeZ);
  J.eyeL = face(f.eyeX, f.eyeY, f.eyeZ);
  J.browL = face(f.eyeX, f.browY, f.eyeZ + 1.6);
  J.hat = face(0, 7, -1);
  const d = [Math.sin(splay), -Math.cos(splay), 0];
  const step = (p, l) => [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l];
  J.clavL = [0.03 * wide, J.chest[1] + 0.205 * up, 0.01];
  J.armL = [0.178 * wide, J.chest[1] + 0.198 * up, -0.012];
  const L1 = 0.277 * arm;
  const L2 = 0.25 * arm;
  J.elbL = step(J.armL, L1);
  J.foreL = J.elbL;
  J.wristL = step(J.elbL, L2);
  J.handL = J.wristL;
  const h = (o.hand ?? 1.12) * t;
  // digits spread fore and aft across the end of the palm; the palm itself looks at the thigh
  const palm = [d[1], -d[0], 0]; // toward the body
  const digit = (l, z, m = 0) => {
    const p = step(J.handL, l * h);
    return [p[0] + palm[0] * m * h, p[1] + palm[1] * m * h, z * h + J.handL[2]];
  };
  J.f1L = digit(0.088, 0.03);
  J.f2L = digit(0.092, 0.01);
  J.f3L = digit(0.089, -0.01);
  J.f4L = digit(0.081, -0.029);
  J.thumbL = digit(0.026, 0.026, 0.008);
  J.thighL = [0.092 * hip, hipY, 0];
  J.shinL = [0.096 * hip, knee, 0.008];
  J.footL = [0.1 * hip, ankle, -0.012];
  J.skFL = [0.085 * hip, J.hips[1] + 0.03 * t, 0.06];
  J.skBL = [0.085 * hip, J.hips[1] + 0.03 * t, -0.06];
  J.tail1 = o.tail ? o.tail[0] : [0, J.chest[1] + 0.2 * up, -0.12];
  J.tail2 = o.tail ? o.tail[1] : [0, J.chest[1], -0.15];
  J.tail3 = o.tail ? o.tail[2] : [0, J.chest[1] - 0.2 * up, -0.17];
  for (const n of BONES) if (n.endsWith('L') && !J[n.slice(0, -1) + 'R']) J[n.slice(0, -1) + 'R'] = [-J[n][0], J[n][1], J[n][2]];
  const B = new Float32Array(NB * 3);
  BONES.forEach((n, i) => {
    B[i * 3] = -J[n][0];
    B[i * 3 + 1] = J[n][1];
    B[i * 3 + 2] = -J[n][2];
  });
  return {
    J,
    B,
    t,
    c, // metres per sculpting centimetre in the face
    d, // which way the left arm points while sculpting
    palm,
    splay,
    L1,
    L2,
    hand: h,
    legLen: hipY - ankle,
    T1: Math.hypot(J.shinL[1] - J.thighL[1], J.shinL[2] - J.thighL[2], J.shinL[0] - J.thighL[0]),
    T2: Math.hypot(J.footL[1] - J.shinL[1], J.footL[2] - J.shinL[2], J.footL[0] - J.shinL[0]),
    ankle,
    crown: O[1] + 12.5 * c,
    face: f,
  };
}
