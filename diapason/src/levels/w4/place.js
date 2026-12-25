// Builds the whole of Watch Four, still, and names the places in it.
import { Plan, caged, sign, floorSign } from '../../gfx/kit.js';
import * as W from '../../gfx/decks/works.js';
import { drape, slates } from './ground.js';
import { hinge } from './slates.js';
import {
  AERIALS,
  AIR,
  CHAMBER,
  DECK,
  DECK_AIR,
  FINS,
  HUT,
  LAMPS,
  LEES,
  LOCK,
  MAST_AT,
  MINES,
  PLATE,
  RIDGES,
  SUITS,
  TRENCHES,
  ground,
  point,
  stand,
} from './map.js';
import { deckchair, paintPot, post, washing } from './props.js';

const { F } = LOCK;
/** Where the lens of every lamp post is, for the lamps that run. */
export const LENSES = LAMPS.map(([x, z]) => point(x, z, 0, [0, 2.28, 0]));

export function build(b, L) {
  const { warmers } = L.G;
  if (warmers && !warmers.includes(warm)) warmers.push(warm);
  // 15 m down and not a metre less: the samples people are lit by are five metres apart, and this puts some inside the lock
  L.cell('hull', { box: [-100, -15, -100, 100, 31, 100], sky: true, reverb: 'hull', probe: [2, 2.6, 34] });
  L.cell('slates', { probe: false, nav: false, sky: true, reverb: 'hull' });
  L.portal('hull', 'slates', [-100, -30, -100, 100, 20, 100]);
  lock(b, L);
  b.inCell('slates', () => slates(b));
  b.inCell('hull', () => roof(b));
  b.inCell('hull', () => things(b));
  L.navBoxes = [
    [-62, -9, -76, 74, 2.2, 71.6],
    // on the same half metres as the first, or the two would not join
    [MAST_AT.x - 4, ground(MAST_AT.x, MAST_AT.z) + 1.5, MAST_AT.z - 4, MAST_AT.x + 4, DECK + 2.4, MAST_AT.z + 4],
    [SUITS.x[0], F, 71.6, SUITS.x[1], F + 2.5, SUITS.z[1]],
  ];
  marks(L);
}

/** Before the shaders are made: the roof opens (slates.js). */
const warm = (G, L) => hinge(L);

// ---- the lock --------------------------------------------------------------------------------------------------------
function lock(b, L) {
  const p = new Plan(b, L);
  p.room('suits', { x: SUITS.x, z: SUITS.z, y: F, h: 2.9, style: 'battery', reverb: 'room', lamp: 6, dress: suits });
  p.room('chamber', { x: CHAMBER.x, z: CHAMBER.z, y: F, h: 2.7, style: 'battery', reverb: 'booth', lamp: 0.6, floor: 'tread', dress: chamber });
  p.link('chamber', 'suits', { at: 0, w: 1.5, h: 2.2, id: 'inner', door: { type: 'heavy', locked: true, auto: false } });
  p.cut('chamber', 'n', { at: 0, w: 2.4, h: 2.5 });
  p.build();
  L.portal('chamber', 'hull', [-1.2, F, 71.8, 1.2, F + 2.5, 72.7], 'outer');
  b.inCell('hull', () => {
    W.lockHouse(b, { at: [0, F - 0.04, LOCK.z], ry: Math.PI, w: 8, h: 4.1, d: 13.4, n: '4' });
    W.shutterFrame(b, { at: [0, F, LOCK.z + 0.04], ry: Math.PI, w: 2.4, h: 2.5, look: 'blast', lamps: true });
  });
  b.inCell('chamber', () => {
    sign(b, 'AIR GOES OUT.\nTHEN YOU GO OUT.\nNOT THE OTHER WAY ROUND.', {
      at: [CHAMBER.x[0] + 0.012, F + 1.55, 74.6],
      ry: Math.PI / 2,
      h: 0.5,
      w: 1.1,
      style: 'plate',
    });
    sign(b, 'HAVE YOU BEEN?', { at: [CHAMBER.x[1] - 0.012, F + 1.62, 74.4], ry: -Math.PI / 2, h: 0.26, w: 1.0, style: 'note' });
  });
}
/** Lit from the sides: the samples people are lit by would sit right under a lamp in the middle, and they would shine like lamps too. */
function chamber(b, r) {
  for (const z of [73.7, 76.2])
    for (const s of [0, 1])
      caged(b, { at: [r.x[s] - (s - 0.5) * 0.04, r.y + 1.95, z], wall: true, ry: ((1 - 2 * s) * Math.PI) / 2, power: 1.8, range: 6 });
}
/** The room where the suits hang. Everybody has a peg. Somebody has two. */
function suits(b, r) {
  const y = r.y;
  const [w, e] = [r.x[0] + 0.02, r.x[1] - 0.02];
  // light for the walls: the lamp in the ceiling only cares about the floor
  for (const z of [79.7, 83.3])
    for (const s of [-1, 1]) caged(b, { at: [s < 0 ? w : e, y + 2.3, z], wall: true, ry: (-s * Math.PI) / 2, power: 3.2, range: 7 });
  W.lockerBay(b, {
    at: [w, y, 81.4],
    ry: Math.PI / 2,
    n: 5,
    first: 41,
    open: { 43: 1.1 },
    names: { 41: 'WICKS', 42: 'A. HOE', 44: 'NOT WICKS', 45: 'SPARE' },
  });
  W.coatPegs(b, { at: [w, y + 1.72, 79.0], ry: Math.PI / 2, w: 1.4, coats: ['mustard', null, 'slate'] });
  b.box('walnut', { at: [e - 0.24, y + 0.42, 81.6], size: [0.42, 0.05, 2.6], bevel: 0.014 });
  for (const z of [80.5, 81.6, 82.7]) b.box('iron', { at: [e - 0.24, y, z], size: [0.34, 0.42, 0.06], tint: 'ink', bevel: 0.01, skip: 'y+ y-' });
  b.wall({ at: [e - 0.24, y, 81.6], size: [0.44, 0.46, 2.6] });
  // prettier-ignore
  for (const [z, t] of [[80.8, 'oxblood'], [81.2, 'oxblood'], [82.4, 'slate']]) b.box('leather', { at: [e - 0.26, y, z],
    size: [0.3, 0.26, 0.13], tint: t, bevel: 0.05, ry: 0.08 });
  sign(b, 'SUITS\nONE EACH. BUTTON IT TO THE TOP.\nIF IT HISSES, IT IS NOT DONE UP.', {
    at: [e, y + 1.75, 81.6],
    ry: -Math.PI / 2,
    h: 0.62,
    w: 1.5,
    style: 'plate',
  });
  sign(b, 'THE HULL IS NOT A SHORT CUT', { at: [0, y + 2.45, r.z[0] + 0.02], h: 0.26, w: 2.1, style: 'station' });
  sign(b, 'PROVING PULSE\nEVERY 75 SECONDS\nLAMPS, THEN THE WAVE.\nBE IN A LEE BY THE WAVE.\nBE IN A LEE BY THE LAMPS, IDEALLY.', {
    at: [1.95, y + 1.55, r.z[0] + 0.02],
    h: 0.9,
    w: 1.15,
    style: 'plate',
  });
  // the speaker she talks out of
  b.at({ x: -1.95, y: y + 1.7, z: r.z[0] }, () => {
    b.box('walnut', { at: [0, -0.2, 0.09], size: [0.46, 0.4, 0.18], bevel: 0.03 });
    for (let i = 0; i < 5; i++) b.box('cloth', { at: [0, -0.15 + i * 0.066, 0.183], size: [0.34, 0.05, 0.01], tint: 0x8a7a56, bevel: 0.004 });
    b.glow('sphere', { at: [0.18, -0.16, 0.19], r: 0.014, tint: 0xffb050, power: 6, seg: 8, rings: 5 });
    sign(b, 'SIGNALS', { at: [0, 0.27, 0.02], h: 0.1, w: 0.4, style: 'small' });
  });
}
export const PEG = [2.55, F + 2.42, 78.35];

// ---- the roof ----------------------------------------------------------------------------------------------------------
function on(b, x, z, ry, fn) {
  b.at(stand(x, z, ry), () => fn(b));
}
function roof(b) {
  for (const t of TRENCHES) drape(b, () => W.trench(b, t.r, { planks: t.planks, steps: t.steps, lamps: 11 }));
  for (const [x, z, ry, n] of LEES) on(b, x, z, ry, () => W.lee(b, { at: [0, 0.02, 0], n, text: LEE_NOTES[n] }));
  for (const [x, z, ry, len, h, w] of RIDGES) on(b, x, z, ry, () => W.ventRidge(b, { len, h, w }));
  for (const [x, z, ry, w, h, d] of FINS) on(b, x, z, ry, () => W.radiatorFins(b, { w, h, d }));
  for (const [x, z, ry] of AIR) on(b, x, z, ry, () => W.airPost(b, {}));
  for (const [x, z] of LAMPS) on(b, x, z, 0, () => W.lampPost(b, {}));
  on(b, HUT.x, HUT.z, HUT.ry, () => W.hullHut(b, { at: [0, 0.02, 0] }));
  // plumb, whatever the hull is doing: they had a spirit level and nowhere to put it
  b.at({ x: MAST_AT.x, y: ground(MAST_AT.x, MAST_AT.z), z: MAST_AT.z }, () => W.signalMast(b, {}));
  b.at({ x: MAST_AT.x, y: DECK, z: MAST_AT.z }, () => {
    windScreen(b);
    W.airPost(b, { at: [DECK_AIR[0], 0, DECK_AIR[1]], ry: DECK_AIR[2] });
  });
  for (const [x, z] of AERIALS) on(b, x, z, 0, () => aerial(b));
  const lines = [
    [[-2.3, 70], [-2.6, 58], [-9, 45], [-19, 37], [-28, 36]],
    [[2.4, 70], [2.6, 62]],
    [[-24, -3], [-20, -14], [-13, -30], [-11.9, -41]],
    [[-5, -42], [6, -38], [20, -27]],
  ]; // prettier-ignore
  for (const l of lines) drape(b, () => W.lifeline(b, l, 0));
  rail(b);
}
function aerial(b) {
  const top = 37;
  b.lathe('iron', { tint: 'soot', seg: 10, profile: [[0.5, -0.1], [0.5, 0.12], [0.2, 0.3]] }); // prettier-ignore
  b.cyl('enamel', { at: [0, 0.2, 0], r: 0.2, h: top * 0.45, seg: 8, tint: 'oxide' });
  b.cyl('enamel', { at: [0, top * 0.45, 0], r: 0.14, h: top * 0.35, seg: 7, tint: 'cream' });
  b.cyl('brass', { at: [0, top * 0.8, 0], r: 0.07, h: top * 0.2, seg: 6 });
  b.glow('sphere', { at: [0, top + 0.1, 0], r: 0.11, tint: 0xff5a3a, power: 9, seg: 8, rings: 6, pulse: 0.6 });
  for (const y of [top * 0.45, top * 0.8]) b.torus('iron', { at: [0, y, 0], R: 0.26, r: 0.05, seg: 10, tubeSeg: 5, tint: 'ink' });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    b.tube('steel', { r: 0.012, radial: 3, path: [[0, top * 0.8, 0], [Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5]] }); // prettier-ignore
  }
  b.wall({ at: [0, 0, 0], size: [0.5, top, 0.5], noBake: true });
}
/** The handrail right round the edge. After that you are on your own. */
function rail(b) {
  const at = [];
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const k = 1.27 / ((Math.abs(c) / 62) ** 4 + (Math.abs(s) / 74) ** 4) ** 0.25;
    at.push([c * k, s * k]);
  }
  drape(b, () => {
    for (let i = 0; i < 96; i += 16) W.lifeline(b, at.slice(i, i + 17), 0, { step: 5.6 });
  });
}
const LEE_NOTES = {
  2: 'THIS LEE WAS HERE FIRST.',
  3: 'NEXT WAVE: SOON.\nTHE ONE AFTER: ALSO SOON.',
  4: 'DO NOT WRITE ON THE LEE.\nwho reads this',
  5: 'WAITING FOR THE WAVE COUNTS AS A BREAK.\nIT DOES NOT. SIGNED, ROTA.',
  6: 'IF YOU CAN READ THIS\nYOU ARE FACING THE WRONG WAY.',
  7: 'LOST: ONE GLOVE. LEFT.\nLAST SEEN GOING THAT WAY.',
};

/** x, z, ry, what it says, width, height */
export const SIGNS = [
  [-3.9, 67.5, 0.35, 'YOU ARE NOW OUTSIDE.\nPLEASE STAY ON.', 1.25],
  [-17.5, 18.6, 0.2, 'MIND THE GAP.\nNOT THAT ONE.', 1.05],
  [-14.8, -39.4, 0.35, 'SIGNALS. ONE AT A TIME.\nDO NOT WAVE AT SHIPS. THEY WAVE BACK.', 1.5],
  [22.5, -20, -0.7, 'RADIATORS.\nNOT FOR SOCKS.', 1.05],
  [-51, 30, 1.2, 'THIS IS THE EDGE.\nIT DOES NOT LOOK LIKE ONE.', 1.3],
  [68, 6, -1.3, 'THIS IS ALSO THE EDGE.', 1.3, 0.3],
  [20.6, 27.2, -0.6, 'LOCK 4 \u2193   TEA \u2190', 1.2, 0.3],
];

// ---- things people have left -----------------------------------------------------------------------------------------------
function things(b) {
  for (const [x, z, ry, text, w, h] of SIGNS) on(b, x, z, ry, () => post(b, { at: [0, 0, 0], text, w, h }));
  on(b, 9.9, 24.6, 0.9, () => deckchair(b, { at: [0, 0, 0] }));
  on(b, 2.2, 32.6, 0.4, () => washing(b, { at: [0, 0, 0] }));
  on(b, -18.6, 58.2, 0.8, () => paintPot(b, { at: [0, 0, 0] }));
  drape(b, () => {
    floorSign(b, 'WET PAINT', { at: [-15.4, 0.045, 65.6], h: 0.5, w: 3, style: 'paint', fg: '#e8dcc0', ry: 0.1 });
    floorSign(b, 'LOOSE. WE KNOW.', { at: [PLATE[0] + 0.7, 0.045, PLATE[1] + 1.75], h: 0.42, w: 2.1, style: 'paint', fg: '#e8dcc0', ry: PLATE[2] });
    floorSign(b, 'LOOK UP', { at: [0, 0.045, 67.4], h: 0.62, w: 2.6, style: 'paint', fg: '#e6b34a' });
  });
}

// ---- marks --------------------------------------------------------------------------------------------------------------------
function marks(L) {
  const m = (n, x, z, yaw = 0, y = null) => L.mark(n, x, y ?? ground(x, z) + 0.03, z, yaw);
  m('start', 0.5, 83.2, 0.1, F);
  m('peg', PEG[0] - 0.5, 78.9, -0.7, F);
  m('chamber', 0, 75.6, 0, F);
  m('sill', 0, 73.4, 0, F);
  m('outside', 0, 69.4, 0);
  m('inside', 0, 75.2, Math.PI, F);
  m('achterberg', 0.62, 76.5, 0.1, F);
  MINES.forEach(([x, z], i) => m('mine' + (i + 1), x, z));
  LEES.forEach(([x, z, ry, n]) => {
    const p = point(x, z, ry, [0, 0, 0.05]);
    m('lee' + n, p[0], p[2], ry);
    const o = point(x, z, ry, [0, 0, 2.2]);
    m('atlee' + n, o[0], o[2], ry);
  });
  // beats
  m('first', 2.5, 62, 0.1);
  m('plain', -6, 47, 0.7);
  m('mast', -25, -14, -0.6);
  m('field', -4, -36, -1.4);
  m('back', 40, -56, 2.6);
  m('hut', HUT.x + 0.2, HUT.z + 0.5, HUT.ry);
  // empties
  m('p-a', -25.6, 22.4, 2.4);
  m('p-b', -40, 18.9, 2.2);
  m('p-c', -31, 19.6, 2.6);
  m('p-d', -46, 28.6, 2);
  m('q-a', -23, 2.2, 2.4);
  m('q-b', -40, -17.4, 2.9);
  m('q-c', -28, -22, 3);
  m('q-d', -18.6, -24, 2.6);
  m('q-e', -48, -8, 2.2);
  m('plate', PLATE[0], PLATE[1], PLATE[2]);
  m('h-a', 26, -6, 0.4);
  m('h-b', 9, 12, 0.2);
  m('h-c', 14, 41, 0.3);
  // the field
  m('f-damper', 50, -40.6, 1.2);
  m('f-a', 40, -33, 1.4);
  m('f-b', 56, -35.4, 1.4);
  m('f-c', 42, -55, 1.2);
  m('f-d', 58, -54, 0.9);
  m('f-e', 28, -56, -1.2);
  // the platform
  const deck = (n, x, z, yaw) => L.mark(n, MAST_AT.x + x, DECK + 0.02, MAST_AT.z + z, yaw);
  deck('deck', -1.7, 1.2, 0);
  deck('rack', -1.9, -1.75, 0);
  deck('look', 0.6, -2.3, 0);
  deck('rail', 2.3, -0.6, -1.4);
  m('mastfoot', -11.9, -42.4, 0);
  // on the radiators: the flat of the crossbars, high up
  FINS.forEach(([x, z, ry, w, h], i) => {
    for (const s of [-1, 1]) {
      const p = point(x, z, ry, [s * w * 0.3, h - 0.38, 0]);
      L.mark(`fin${i + 1}${s < 0 ? 'a' : 'b'}`, p[0], p[1], p[2], 1.4);
    }
  });
  L.zone('house', [-4, F - 1, 71.9, 4, F + 4, 86]);
}

/** Along the side of the platform that looks to the radiators: enamel, as high as somebody on their knees. Boxes stand on their `at`. */
function windScreen(b) {
  const [x, y, h, d] = [3.03, 0.05, 1.06, 5.7];
  b.box('enamel', { at: [x, y, 0], size: [0.03, h, d], tint: 'bottle', bevel: 0.008 });
  b.box('enamel', { at: [x - 0.017, y + h * 0.82, 0], size: [0.004, 0.07, d - 0.06], tint: 'cream', bevel: 0 });
  b.box('brass', { at: [x, y + h, 0], size: [0.055, 0.03, d + 0.02], bevel: 0.01 });
  for (const z of [-d / 2, -d / 6, d / 6, d / 2]) b.box('iron', { at: [x - 0.03, y, z], size: [0.04, h, 0.05], tint: 'soot', bevel: 0.008 });
  sign(b, 'WIND SCREEN\nIF IN DOUBT, GET DOWN BEHIND IT', { at: [x - 0.022, y + 0.5, -0.95], ry: -Math.PI / 2, h: 0.24, w: 0.95, style: 'plate' });
  b.wall({ at: [x, y, 0], size: [0.09, h + 0.04, d], noBake: true });
}
