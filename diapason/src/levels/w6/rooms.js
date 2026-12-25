// What is in the rooms of the Echo, still. Each fills in its own places on F for whoever hangs the moving things.
import { bench, chair, sign, floorSign } from '../../gfx/kit.js';
import {
  brigDesk, cot, deskLamp, guardDesk, hoodedLamp, keyBoard, ladder, notationWall, recordShelves, silentEar, slipperRack, stationClock, wedges,
} from '../../gfx/decks/works.js'; // prettier-ignore
import {
  bentChair, bookRow, cardTable, coatRow, corkBoard, cup, filingCabinet, jar, kettle, messTable, newspaper, parcel, plates as dishes, posterFrame,
  shelfOfThings, sink, stove, teapot, urn,
} from '../../gfx/decks/front.js'; // prettier-ignore
import { makeRng } from '../../core/util.js';
import { CELLS, HATCH, ROOMS, UP } from './map.js';
import { mat } from './floors.js';
import { LOOK } from './lamps.js';
import { ringPlan, trolley } from './props.js';

const [N, W, S, E] = [0, Math.PI / 2, Math.PI, -Math.PI / 2]; // facing into the room from the south, east, north and west walls
const SMALL = { style: 'plate', px: 230 };
const box = (b, m, at, size, o) => b.box(m, { at, size, bevel: 0.012, ...o });
/** Something that blocks people and shots but not much light. */
const solid = (b, at, size, o) => b.wall({ at, size, noBake: true, ...o });

// ---- upstairs -------------------------------------------------------------------------------------------------------------
export function canteen(b, L, F) {
  const { x, z } = ROOMS.canteen;
  F.table = messTable(b, { at: [-16.2, UP, 28.3], ry: W, laid: true, seed: 3, paper: false });
  messTable(b, { at: [-16.4, UP, 24.4], ry: W, laid: true, seed: 8 });
  // the counter, shut, with an urn that is never off
  box(b, 'enamel', [-12.5, UP, 23.02], [2.6, 0.95, 0.62], { tint: 'celadon' });
  box(b, 'walnut', [-12.5, UP + 0.95, 23.05], [2.7, 0.045, 0.72], {});
  solid(b, [-12.5, UP, 23.02], [2.6, 0.99, 0.66]);
  urn(b, { at: [-13.2, UP + 0.995, 23], s: 1.1 });
  dishes(b, { at: [-12.3, UP + 0.995, 23], n: 9 });
  jar(b, { at: [-11.8, UP + 0.995, 22.95], r: 0.05, h: 0.16 });
  sign(b, 'THURSDAY|carrot .. 2|carrot, again .. 2|the other soup .. off', {
    at: [-12.5, UP + 1.45, z[0] + 0.03],
    h: 0.8,
    w: 1.1,
    style: 'menu',
    px: 230,
  });
  sign(b, 'STAFF CORNER\nWHAT IS SAID HERE STAYS WARM', { at: [-17.6, UP + 1.75, z[0] + 0.03], h: 0.3, w: 1.5, ...SMALL });
  coatRow(b, { at: [x[0] + 0.02, UP, 25.2], ry: W, n: 4 });
  corkBoard(b, { at: [x[0] + 0.03, UP + 1.35, 28.4], ry: W, w: 1.5, h: 0.9, seed: 4 });
  stationClock(b, { at: [-15.3, UP + 2.2, z[1] - 0.05], ry: S, r: 0.2 });
  shelfOfThings(b, { at: [-17.8, UP, z[1] - 0.02], ry: S, w: 1.8, ys: [1.5], seed: 5 });
  // the way back to the canteen proper is shut: they have gone home
  b.at({ x: -13.2, y: UP, z: z[1] - 0.04, ry: S }, () => {
    box(b, 'enamel', [0, 0, 0.03], [1.5, 2.15, 0.06], { tint: 'oxide', skip: 'z-' });
    for (const s of [-1, 1]) box(b, 'enamel', [s * 0.37, 0.18, 0.07], [0.6, 1.8, 0.02], { tint: 'rust', skip: 'z-' });
    box(b, 'brass', [0.08, 1.0, 0.09], [0.05, 0.22, 0.03]);
    sign(b, 'CANTEEN\nCLOSED FOR ANSWERS', { at: [0, 1.5, 0.082], h: 0.28, w: 0.8, ...SMALL });
  });
  sign(b, 'SERVICE HATCH\nTROLLEYS ONLY. NO, REALLY', { at: [x[1] - 0.03, HATCH.y + 1.42, HATCH.z], ry: E, h: 0.24, w: 1.1, ...SMALL });
}

export function shaft(b) {
  const { x, z } = ROOMS.shaft;
  ladder(b, { at: [x[0] + 0.01, 0, HATCH.z], ry: W, h: HATCH.y - 0.08 });
  for (const [px, r, tint] of [
    [-9.9, 0.07, 'cream'],
    [-9.62, 0.045, 'rust'],
    [-9.4, 0.045, 'celadon'],
  ])
    // prettier-ignore
    b.cyl('iron', { at: [px, 0, z[1] - 0.12], r, h: ROOMS.shaft.h, tint, seg: 10, caps: false });
  for (const y of [2.9, 5.6]) hoodedLamp(b, { at: [-9, y, 26.55], stem: 0.4, power: 7, spill: 0.6, color: 0xffd9a0 });
  hoodedLamp(b, { at: [-9.2, 9, 27.2], stem: 0.5, power: 9, spill: 0.6, color: 0xffd9a0 });
  sign(b, 'PLEASE SEND THE BOWLS\nBACK UP', { at: [x[1] - 0.03, 2.45, 27.2], ry: E, h: 0.2, w: 0.8, ...SMALL });
}

// ---- the front of the house -------------------------------------------------------------------------------------------------
export function lobby(b, L, F) {
  const { x, z } = ROOMS.lobby;
  brigDesk(b, { at: [0, 0, 24.6], lamp: 9 });
  F.desk = { x: 0, y: 0, z: 24.35 };
  b.at({ x: 0.55, y: 1.085, z: 25.95, ry: 0.35 }, () => sign(b, 'BACK IN|five minutes. (Tuesday.)', { at: [0, 0.005, 0], rot: [-0.35, 0, 0], h: 0.17, w: 0.24, style: 'notice', px: 500 })); // prettier-ignore
  sign(b, 'BEYOND THIS POINT\nYOU WILL HEAR YOURSELF', { at: [0, 2.98, z[0] + 0.02], h: 0.42, w: 2.4, style: 'plate' });
  ringPlan(b, { at: [3.6, 1.42, z[0] + 0.01] });
  slipperRack(b, { at: [-3.7, 1.42, z[0] + 0.02], cols: 6 });
  bench(b, { at: [-3.7, 0, z[0] + 0.55], w: 1.9 });
  F.slippers = { x: -3.7, y: 1.75, z: z[0] + 0.3 };
  // four stout piers hold the station off
  for (const [px, pz] of [[-4.6, 23.4], [4.6, 23.4], [-4.6, 28.4], [4.6, 28.6]]) pier(b, px, pz, 4.3); // prettier-ignore
  for (const [px, pz, ry] of [
    [-6.6, 25.6, W],
    [6.9, 25.8, E],
  ])
    bench(b, { at: [px, 0, pz], ry, w: 2.2 });
  for (const [px, pz, w] of [
    [-2.1, 28.7, 1.7],
    [2.2, 27.9, 1.5],
    [-3.2, 22, 1.7],
    [3.4, 22, 1.7],
  ])
    counterBox(b, px, pz, w);
  filingCabinet(b, { at: [7.96, 0, 21.4], ry: E, drawers: 4, label: 'LOST SOUNDS' });
  filingCabinet(b, { at: [7.96, 0, 22.05], ry: E, drawers: 4, open: 1, label: 'FOUND' });
  corkBoard(b, { at: [x[0] + 0.03, 1.5, 24.2], ry: W, w: 1.6, h: 1, seed: 12 });
  posterFrame(b, { at: [x[0] + 0.03, 1.55, 29.4], ry: W, w: 0.8, h: 1.1, text: 'QUIET\nIS FREE' });
  sign(b, 'ALL VISITORS|are asked to leave by the way they were not brought in.', {
    at: [-1.6, 1.6, z[1] - 0.02],
    ry: S,
    h: 0.7,
    w: 0.9,
    style: 'notice',
  });
  sign(b, 'STAIRS\nMIND THE NOISE', { at: [4, 2.95, z[1] - 0.02], ry: S, h: 0.3, w: 1.3, ...SMALL });
}
function pier(b, x, z, h) {
  b.at({ x, z }, () => {
    box(b, 'enamel', [0, 0, 0], [0.7, 1.35, 0.7], { tint: 'deepgreen', bevel: 0.03 });
    box(b, 'walnut', [0, 1.35, 0], [0.8, 0.06, 0.8], {});
    for (let i = 0; i < 4; i++) b.at({ ry: (i * Math.PI) / 2, z: 0 }, () => b.at({ z: 0.22 }, () => wedges(b, -0.22, 0.22, 1.42, h - 0.3, { tile: 0.44, n: 2, depth: 0.18, lost: 0 }))); // prettier-ignore
    solid(b, [0, 0, 0], [0.78, h, 0.78]);
  });
}
/** Chest-high box of drawers with a top, to stand at with a form or crouch behind with a clear conscience. */
function counterBox(b, x, z, w) {
  b.at({ x, z }, () => {
    box(b, 'enamel', [0, 0, 0], [w, 1.02, 0.5], { tint: 'bone', bevel: 0.02 });
    box(b, 'walnut', [0, 1.02, 0], [w + 0.08, 0.045, 0.58], {});
    for (let i = -1; i <= 1; i++) box(b, 'brass', [(i * w) / 3, 0.62, 0.255], [0.16, 0.03, 0.02], {});
    solid(b, [0, 0, 0], [w, 1.06, 0.54]);
  });
}

// ---- the rings ----------------------------------------------------------------------------------------------------------------
export function ringA(b) {
  for (const [a, c] of [[-26, -19.4], [-18, -9.2], [-7.8, -1.7], [1.7, 7.8], [9.4, 17], [18.6, 26]]) mat(b, a, c, 12.05, 13.05); // prettier-ignore
  b.inCell('aw', () => { for (const [a, c] of [[-15, -8], [-6.6, 0.4], [3, 10.4]]) mat(b, -26.1, -25, a, c); }); // prettier-ignore
  b.inCell('ae', () => { for (const [a, c] of [[-15, -9], [-7.4, -1], [0.6, 10.4]]) mat(b, 25, 26.1, a, c); }); // prettier-ignore
  b.inCell('an', () => { for (const [a, c] of [[-26, -15], [-13, -7.4], [-4.6, 5], [6.6, 14], [15.4, 26]]) mat(b, a, c, -18.4, -17.4); }); // prettier-ignore
  b.inCell('sill', () => mat(b, -1.2, 1.2, 15.8, 16.8));
  hung(b, 'as', 'A', [1.75, 2.75, 11.96], N, '  B  C  ');
}
/** A little enamel plate on two rods, over where the ways part. */
function hung(b, cell, letter, at, ry, more) {
  b.inCell(cell, () =>
    b.at({ x: at[0], y: at[1], z: at[2], ry }, () => {
      box(b, 'enamel', [0, -0.24, 0.05], [1.15, 0.3, 0.02], { tint: 'bone', bevel: 0.006 });
      for (const s of [-1, 1]) b.cyl('iron', { at: [s * 0.45, 0.05, 0.05], r: 0.008, h: 0.35, tint: 'soot', seg: 5 });
      sign(b, more ? `RING ${letter}\n${more}` : `RING ${letter}`, { at: [0, -0.22, 0.062], h: 0.25, w: 1.05, style: 'small', px: 260 });
    }),
  );
}
export function ringB(b, L, F) {
  for (const [a, c] of [[-15, -10.6], [-9.2, -5.4], [-4, -1.4], [1.4, 4.6], [6, 9.6], [11, 15]]) mat(b, a, c, 8.2, 9.2); // prettier-ignore
  b.inCell('be', () => { for (const [a, c] of [[-11, -6.6], [-5.2, -1.2], [1.8, 6.4]]) mat(b, 13.1, 14.1, a, c); }); // prettier-ignore
  b.inCell('bw', () => { for (const [a, c] of [[-11, -7.4], [-5, -0.6], [0.8, 6.4]]) mat(b, -14.1, -13.1, a, c); }); // prettier-ignore
  b.inCell('bn', () => { for (const [a, c] of [[-15, -9.4], [-8, -4], [-2.6, 3], [4.4, 9], [10.4, 15]]) mat(b, a, c, -14.6, -13.6); }); // prettier-ignore
  sign(b, 'RING C\nBY APPOINTMENT ONLY\nNO APPOINTMENTS', { at: [0, 1.55, 7.62 + 0.45], h: 0.5, w: 1.3, ...SMALL });
  box(b, 'enamel', [0, 1.45, 7.62 + 0.4], [1.5, 0.7, 0.05], { tint: 'bone' });
  b.inCell('be', () => sign(b, 'THIS DOOR SQUEAKS\nPLEASE HOLD IT', { at: [12.33, 0.72, 1.62], ry: W, h: 0.3, w: 0.8, ...SMALL }));
  b.inCell('ae', () => {
    sign(b, 'NO SMOKING\nIT HAS NOWHERE TO GO', { at: [26.2, 1.6, -11.6], ry: E, h: 0.26, w: 0.9, ...SMALL });
    bentChair(b, { at: [25.75, 0, -12.7], ry: -2.2 });
  });
}
export function ringC(b, L, F) {
  for (const x of [-6.4, -3.9, -1.2, 1.6, 4.4, 6.6]) mat(b, x - 0.55, x + 0.55, 4.7, 5.8);
  b.inCell('ce', () => { for (const c of [-1.4, 0.3, 2.2]) mat(b, 7.3, 8.5, c - 0.5, c + 0.5); }); // prettier-ignore
  b.inCell('cw', () => { for (const c of [-0.4, 1.8]) mat(b, -8.5, -7.3, c - 0.5, c + 0.5); }); // prettier-ignore
  F.ears = [[4.9, 4.55, 0], [-4.9, 6.05, S]]; // prettier-ignore
  sign(b, 'C 11', { at: [0, 2.42, 3.74], h: 0.3, w: 0.62, style: 'plate' });
  box(b, 'enamel', [-1.7, 1.38, 3.7 + 0.47], [1.1, 0.46, 0.04], { tint: 'bone' });
  sign(b, 'NO GUARD REQUIRED\nNOBODY HERE', { at: [-1.7, 1.42, 3.7 + 0.495], h: 0.36, w: 1, ...SMALL });
}

// ---- where they work ---------------------------------------------------------------------------------------------------------------
export function guardRoom(b, L, F) {
  const { x, z } = ROOMS.guard;
  F.cards = cardTable(b, { at: [19.6, 0, -1.7], ry: 0, chairs: 3, game: true });
  guardDesk(b, { at: [16.75, 0, -3.1], ry: W });
  keyBoard(b, { at: [18.4, 1.42, z[0] + 0.03], missing: 10 });
  chair(b, { at: [17.2, 0, -5.75], ry: 0.5 });
  F.pruett = { x: 17.2, y: 0, z: -5.75, yaw: Math.PI + 0.5 };
  filingCabinet(b, { at: [20.4, 0, z[0] + 0.02], drawers: 3, label: 'GRUDGES', top: 'mug' });
  coatRow(b, { at: [21.7, 0, z[0] + 0.02], n: 3 });
  shelfOfThings(b, { at: [22.78, 0, -1.6], ry: E, w: 1.8, ys: [1.5], seed: 11 });
  sign(b, 'NIGHT RETURN|occupied,none|quiet,yes|too quiet,also yes', { at: [21.2, 1.5, z[1] - 0.02], ry: S, h: 0.62, w: 0.9, style: 'rota' });
  F.phoneG = [x[0] + 0.03, 1.35, -1.2];
}
export function scullery(b, L, F) {
  const { x, z } = ROOMS.scullery;
  F.stove = stove(b, { at: [21.3, 0, z[0] + 0.02], h: 3 });
  sink(b, { at: [19.4, 0, z[0] + 0.02], w: 1.1 });
  shelfOfThings(b, { at: [17, 0, z[1] - 0.02], ry: S, w: 1.4, ys: [1.35, 1.75], seed: 7, things: ['cup', 'cup', 'plates', 'kettle', 'jar'] });
  // where one bowl lives
  box(b, 'walnut', [19.3, 1.2, z[1] - 0.14], [0.7, 0.03, 0.26], {});
  b.at({ x: 19.2, y: 1.23, z: z[1] - 0.14 }, () => b.lathe('enamel', { tint: 'bone', seg: 14, profile: [[0, 0.004], [0.05, 0], [0.115, 0.05], [0.13, 0.075], [0.1, 0.05], [0, 0.02]] })); // prettier-ignore
  sign(b, 'BOWL, ONE|for the door with nobody behind it. It comes back washed. Do not ask it how.', { at: [19.3, 1.45, z[1] - 0.02], ry: S, h: 0.55, w: 0.6, style: 'notice', px: 300 }); // prettier-ignore
  box(b, 'walnut', [17, 0.78, 2.95], [1.1, 0.04, 0.6], {});
  solid(b, [17, 0, 2.95], [1.1, 0.8, 0.6]);
  for (const s of [-1, 1]) box(b, 'walnut', [17 + s * 0.48, 0, 2.95], [0.06, 0.78, 0.5], {});
  teapot(b, { at: [16.9, 0.82, 2.9], cosy: 'mustard' });
  cup(b, { at: [17.25, 0.82, 3.05], tea: true });
}

const SACK = [[0, 0], [0.3, 0.02], [0.36, 0.16], [0.35, 0.4], [0.27, 0.62], [0.1, 0.74], [0.07, 0.78], [0.13, 0.9], [0.1, 0.93], [0, 0.9]]; // prettier-ignore
export function records(b, L, F) {
  const { x, z } = ROOMS.records;
  recordShelves(b, { at: [-19.5, 0, z[0] + 0.02], w: 6, h: 2.7, letters: 'STUVWXYZ' });
  recordShelves(b, { at: [x[1] - 0.02, 0, 1], ry: E, w: 5.4, h: 2.7, ladder: true, letters: 'JKLMNOPQR' });
  recordShelves(b, { at: [x[0] + 0.02, 0, -3], ry: W, w: 5.4, h: 2.7, letters: 'DEFGHABB' });
  // the desk, a stamp and the register
  b.at({ x: -19.6, z: -0.2 }, () => {
    box(b, 'walnut', [0, 0.74, 0], [2.3, 0.05, 1.05], { bevel: 0.016 });
    for (const sx of [-1, 1]) box(b, 'walnut', [sx * 0.95, 0, 0], [0.36, 0.74, 0.92], {});
    solid(b, [0, 0, 0], [2.3, 0.79, 1.05]);
    deskLamp(b, 9, { at: [-0.75, 0.79, -0.1] });
    bookRow(b, { at: [0.95, 0.79, -0.32], w: 0.3, d: 0.2, seed: 3 });
  });
  chair(b, { at: [-19.5, 0, -1.15], ry: Math.PI });
  F.records = { stamp: [-19.1, 0.79, 0], register: [-19.65, 0.79, 0.12] };
  // not received, not received, not received
  const rnd = makeRng('held post');
  for (const [px, pz] of [[-22, 0.4], [-22.1, 3.2], [-21.3, 3.4], [-20.5, 3.3], [-19.6, 3.45], [-18.6, 3.4], [-17.7, 3.4], [-22, -6], [-17, -6.1], [-17.2, -2.2]]) // prettier-ignore
    b.at({ x: px, z: pz, ry: rnd() * 6, s: 0.86 + rnd() * 0.3 }, () => b.lathe('cloth', { tint: rnd() < 0.4 ? 0xb9a27c : 0xa28e6c, seg: 12, crease: 1.2, profile: SACK })); // prettier-ignore
  solid(b, [-19.6, 0, 3.45], [6, 0.9, 0.8]);
  sign(b, 'HELD POST\nTACET', { at: [-19.6, 1.55, z[1] - 0.02], ry: S, h: 0.42, w: 1.3, style: 'plate' });
  for (const [i, px] of [-21.6, -20.4, -18.8, -17.6].entries()) {
    box(b, 'walnut', [px, 1.3, z[1] - 0.09], [0.72, 0.03, 0.18], {});
    for (let k = 0; k < 7; k++) parcel(b, { at: [px - 0.27 + k * 0.085, 1.33, z[1] - 0.1], size: [0.02, 0.1 + ((k * 7 + i) % 3) * 0.02, 0.14], ry: 0.06 * ((k % 3) - 1) }); // prettier-ignore
  }
  // C has a cabinet to itself. Nobody has noticed
  b.at({ x: x[1] - 0.24, z: -5.2, ry: E }, () => {
    box(b, 'walnut', [0, 0, 0], [0.56, 1.32, 0.44], { bevel: 0.014 });
    for (const y of [0.16, 0.44, 1.0]) {
      box(b, 'walnut', [0, y, 0.225], [0.44, 0.24, 0.016], { tint: 'rust' });
      box(b, 'brass', [0, y + 0.06, 0.24], [0.11, 0.022, 0.02], {});
    }
    solid(b, [0, 0, 0], [0.56, 1.32, 0.46]);
  });
  F.drawer = { x: x[1] - 0.24 - 0.225, y: 0.72, z: -5.2 };
  F.letters = [-21.6, -20.4, -18.8, -17.6].map((px) => [px, 1.4, z[1] - 0.24]);
}

// ---- hers ----------------------------------------------------------------------------------------------------------------------------
/** What the shutter's wheel is bolted to. */
export function windingPost(b) {
  box(b, 'enamel', [1.6, 0, 17.3], [0.12, 1.62, 0.66], { tint: 'soot' });
  box(b, 'enamel', [1.53, 0.86, 17.3], [0.03, 0.7, 0.6], { tint: 'cream' });
  b.wall({ at: [1.6, 0.8, 17.3], size: [0.2, 1.62, 0.66] });
}

/** A white room, a red floor, and one wall that has been written on for six years. The chair looks at the wall. */
export function deepCell(b, L, F) {
  const { x, z } = ROOMS.deep;
  cot(b, { at: [3.75, 0, z[0] + 1.02], ry: W, tint: RED });
  F.chair = { x: -1.5, y: 0, z: -2.3, yaw: -1.3 };
  chair(b, { at: [F.chair.x, 0, F.chair.z], ry: F.chair.yaw + Math.PI });
  notationWall(b, { at: [x[1] - 0.015, 0.5, -3.4], ry: E, w: 8.4, h: 3, text: 'sorry about the wall' });
  // a rail of light over it. They come and copy it down on Fridays
  box(b, 'enamel', [x[1] - 0.12, 3.68, -3.4], [0.2, 0.05, 6.4], { tint: 'soot' });
  b.glow('box', { at: [x[1] - 0.12, 3.655, -3.4], size: [0.07, 0.03, 6.2], tint: WHITE, power: 4 });
  const red = (...a) => mat(b, ...a, 0, RED);
  red(-3.2, 4.6, -5.6, -0.4);
  red(-2.7, -1.9, -0.4, 2.6);
  red(1.9, 2.7, -0.4, 2.6);
  // a screen of foam inside the door, for the look of the thing: one is received, not discovered
  b.at({ z: 1.05 }, () => {
    b.at({ z: 0.09 }, () => wedges(b, -1.7, 1.7, 0.08, 2.6, { tile: 0.85, depth: 0.34, lost: 0, tint: LOOK.deep.tint }));
    box(b, 'enamel', [0, 0.05, -0.02], [3.44, 2.58, 0.06], { tint: 'bone' });
    box(b, 'enamel', [0, 2.6, 0], [3.5, 0.08, 0.3], { tint: 'soot' });
    for (const s of [-1, 1]) box(b, 'enamel', [s * 1.73, 0, 0], [0.08, 2.64, 0.3], { tint: 'soot' });
    b.wall({ size: [3.5, 2.66, 0.5] });
  });
  // on the back of it, side by side and lit alike: what lets her go, and what rings upstairs
  for (const [px, text] of [
    [-0.85, 'THE DOOR'],
    [0.85, 'CAPTAIN STROUD'],
  ]) {
    box(b, 'enamel', [px, 0.78, 0.96], [1, 0.96, 0.1], { tint: 'soot' });
    box(b, 'enamel', [px, 0.8, 0.9], [0.94, 0.92, 0.04], { tint: 'cream' });
    sign(b, text, { at: [px, 1.84, 0.975], ry: S, h: 0.2, w: 0.98, style: 'plate', px: 300 });
    box(b, 'enamel', [px, 2.2, 0.9], [1, 0.03, 0.18], { tint: 'soot' });
    b.glow('box', { at: [px, 2.17, 0.88], size: [0.9, 0.03, 0.05], tint: WHITE, power: 4 });
    b.light({ at: [px, 2.05, 0.05], color: WHITE, power: 1.6, range: 4, size: 0.5, noShadow: true });
  }
  // a rod along the floor from the wheel to the door, so that nobody can say they were not told
  b.cyl('brass', { at: [-0.85, 0.05, 0.95], rot: [Math.PI / 2, 0, 0], r: 0.018, h: 2, seg: 8 });
  // folded napkins, six years of them, in order
  for (let i = 0; i < 9; i++)
    box(b, 'cloth', [2.45, 0.02 + i * 0.022, z[0] + 0.85], [0.24, 0.02, 0.24], { tint: i % 3 ? 'cream' : 'bone', bevel: 0.004 });
}
const RED = 0xa63b2b;
const WHITE = 0xfff1de;

export function littleCells(b, L, F) {
  F.cots = {};
  for (const [k, c] of Object.entries(CELLS))
    b.inCell(k, () => {
      cot(b, { at: [c.at - 0.75, 0, 16.85], ry: Math.PI, tint: k === 'chat' ? 'mustard' : 'bottle', made: k !== 'asleep' });
      F.cots[k] = { x: c.at - 0.75, y: 0.5, z: 16.7 };
      if (k === 'hold') sign(b, 'PLEASE DO NOT|put your arm through the hatch and turn the handle on the outside.', { at: [c.at + 0.85, 1.4, 15.42 + 0.0], h: 0.5, w: 0.42, style: 'notice', px: 330 }); // prettier-ignore
      if (k === 'chat') newspaper(b, { at: [c.at + 0.7, 0.005, 16.9], ry: 0.5 });
    });
}
