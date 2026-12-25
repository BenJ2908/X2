// Builds the whole of the Echo, still, and names the places in it. What the rooms have in them is in rooms.js.
import { Plan, sign } from '../../gfx/kit.js';
import { breachPoint } from '../../world/breach.js';
import { CELL, CELLS, DOORS, HATCH, ROOMS, UP } from './map.js';
import { mat, plates } from './floors.js';
import { LOOK, over, ringLamps, warning, wayOut } from './lamps.js';
import { canteen, deepCell, guardRoom, littleCells, lobby, records, ringA, ringB, ringC, scullery, shaft, windingPost } from './rooms.js';

const SILENT = { style: 'echo', reverb: 'echo', ambience: 'brig' };
const CORNER = { w: 2.3, h: 2.75 };

export function build(b, L) {
  const p = new Plan(b, L);
  const room = (name, o) => p.room(name, { ...ROOMS[name], ...SILENT, ...o });

  // upstairs, where there is still a station
  room('canteen', { style: 'crew', scheme: 'green', y: UP, reverb: 'room', ambience: 'mess', label: 'Staff canteen', lampPower: 7, bay: 4 });
  room('shaft', {
    style: 'crew',
    scheme: 'cream',
    lamp: 'none',
    pipes: false,
    border: false,
    bay: 9,
    reverb: 'corridor',
    ambience: 'corridor',
    label: 'Service hatch',
  });
  // the front of the house: half of it is a respectable office
  room('lobby', { deck: 'lino', dado: 1.35, dadoTint: 'deepgreen', plain: 's', lamps: [[-4.6, 21.6], [4.6, 21.6], [-4.6, 28], [4.6, 28], [0, 24.6]], lamp: 12, spill: 1.5, ...LOOK.lobby, reverb: 'room', ambience: 'offices', label: 'The Echo' }); // prettier-ignore
  room('stairs', {
    deck: 'lino',
    dado: 1.35,
    dadoTint: 'deepgreen',
    plain: 'nesw',
    lamps: [[4, 34]],
    lamp: 11,
    spill: 1.2,
    ...LOOK.lobby,
    reverb: 'corridor',
    ambience: 'corridor',
    label: 'Stairs',
  });
  room('sill', { floorFn: plates, lamps: [[0, 17.4]], lamp: 6, spill: 1, ...LOOK.A, label: 'The threshold' });

  // ring A: wire, a run of foam down one side, and cells
  const A = { lamp: 10, spill: 1.2, glow: 0, ...LOOK.A, label: 'Ring A' };
  const front = (side, at, n, name, o) => ({ side, at, n, name, lit: 0, ...o });
  const behind = Object.values(CELLS).map((c) => front('s', c.at, c.n, c.name, { door: false }));
  room('as', { ...A, lamps: xs([-25.1, -11.6, 0, 11.4, 25.1], 13.1), cells: [...behind, front('s', -20.8, 'A 3', 'WHISTLED\nTWICE'), front('s', 13.4, 'A 7', 'ASKED'), front('n', -10.4, 'A 21', 'HUMMED'), front('n', 9.4, 'A 19', 'HUMMED\nALONG')] }); // prettier-ignore
  room('an', {
    ...A,
    lamps: xs([-25.1, -9.6, 5.4, 25.1], -17.9),
    cells: [front('n', -17.5, 'A 12', 'CLAPPED'), front('n', -1.8, 'A 13', 'SANG\nIN BATH'), front('n', 14.6, 'A 14', 'EMPTY\nWE HOPE')],
  });
  room('aw', { ...A, lamps: zs(-25.1, [-2, 6.6]), cells: [front('w', -7, 'A 10', 'KNEW THE\nWORDS')] });
  room('ae', { ...A, lamps: zs(25.1, [-13, 3]), cells: [front('e', -8.4, 'A 16', 'TAPPED\nFOOT')] });
  // ring B: where people work, so somebody has painted it
  const B = { dado: 1.25, dadoTint: 'bottle', floorFn: plates, lamp: 10, spill: 1.2, ...LOOK.B, label: 'Ring B' };
  room('bs', { ...B, lamps: xs([-13.9, -6.6, 0, 6.6, 13.9], 9.2) });
  room('bn', { ...B, lamps: xs([-13.9, -5, 4.4, 13.9], -14) });
  room('bw', { ...B, lamps: zs(-13.9, [-8, -1, 5]) });
  room('be', { ...B, lamps: zs(13.9, [-8, -1.4, 5]) });
  room('crawl', { depth: 0.18, tile: 0.5, lamps: 3.2, lamp: 1.6, lampY: 1.42, spill: 1, glow: 4, deep: 0.5, label: 'Between the wedges' });
  // ring C: nobody works here, because nobody is here
  const C = { ...LOOK.C, floorFn: plates, lamp: 9, spill: 1.2, label: 'Ring C' };
  room('cs', { ...C, lamps: xs([-7.9, -3.4, 0.9, 7.9], 5.3) });
  room('cw', { ...C, lamps: zs(-7.9, [-0.6]) });
  room('ce', { ...C, lamps: zs(7.9, [-0.6]) });
  room('deep', {
    ...LOOK.deep,
    tile: 0.95,
    depth: 0.55,
    plain: 'e',
    lamps: [[-0.1, -2.9]],
    lamp: 13,
    spill: 1.3,
    lampY: 3.9,
    glow: 1.6,
    deep: 1.5,
    label: 'C 11',
  });

  const office = { deck: 'lino', dado: 1.25, spill: 1.3, ...LOOK.B };
  room('guard', { ...office, plain: 'nws', lamps: [[19.4, -2.2], [20.8, -5.2]], lamp: 13, label: 'Guard room' }); // prettier-ignore
  room('scullery', { ...office, plain: 'nesw', lamps: [[19.5, 4.4]], lamp: 11, label: 'Kettle' });
  room('records', {
    ...office,
    plain: 'nesw',
    lamps: [
      [-19.5, -4.6],
      [-19.5, 1.4],
    ],
    lamp: 14,
    label: 'Records',
  });
  for (const [k, c] of Object.entries(CELLS))
    room(k, { x: [c.at - CELL.w / 2, c.at + CELL.w / 2], z: CELL.z, h: 2.7, deck: 'lino', tile: 0.6, depth: 0.25, lamps: k === 'asleep' ? 9 : [[c.at + 0.5, 17.2]], lamp: k === 'asleep' ? 1.2 : 5, spill: 0.4, label: c.n }); // prettier-ignore

  p.link('lobby', 'shaft', { at: 27.2, w: 1.1, h: 2.15, trim: 'bone' });
  p.link('shaft', 'canteen', { at: HATCH.z, w: 1.1, h: 1.25, y0: HATCH.y - UP, trim: 'cream' });
  p.link('lobby', 'stairs', { at: 4, w: 2.4, h: 2.7, door: { type: 'heavy', locked: true, auto: false }, id: 'front' });
  p.link('sill', 'lobby', { w: 2.4, h: 2.7, trim: 'bone' });
  p.link('as', 'sill', { w: 2.2, h: 2.6, trim: 'ink' });
  for (const [a, c, at] of [
    ['as', 'aw', -25.1],
    ['as', 'ae', 25.1],
    ['an', 'aw', -25.1],
    ['an', 'ae', 25.1],
    ['bs', 'bw', -13.9],
    ['bs', 'be', 13.9],
    ['bn', 'bw', -13.9],
    ['bn', 'be', 13.9],
    ['cs', 'cw', -7.9],
    ['cs', 'ce', 7.9],
  ])
    // prettier-ignore
    p.link(a, c, { ...CORNER, at, trim: a[0] === 'a' ? 'oxide' : a[0] === 'b' ? 'bottle' : 'bone' });
  p.link('as', 'bs', { at: DOORS.spoke.x, w: DOORS.spoke.w, h: 2.4, trim: 'bone' });
  p.link('an', 'bn', { at: -6, w: 1.5, h: 2.4, trim: 'bone' });
  p.link('be', 'ce', { at: DOORS.east.z, w: DOORS.east.w, h: 2.4, trim: 'bone' });
  p.link('bw', 'crawl', { at: -6.2, w: 1.15, h: 1.3, trim: 'ink' });
  p.link('crawl', 'cw', { at: 0.9, w: 1.15, h: 1.3, trim: 'ink' });
  p.link('be', 'guard', { at: 0.5, w: 1.3, h: 2.3, trim: 'bottle' });
  p.link('be', 'guard', { at: -3.1, w: 1.9, h: 0.95, y0: 1.36, trim: 'bottle' }); // their window. It is the brightest thing in ring B
  p.link('guard', 'ae', { at: -4.8, w: 1.3, h: 2.3 });
  p.link('guard', 'scullery', { at: 18.2, w: 1.2, h: 2.3, trim: 'bottle' });
  p.link('scullery', 'ae', { at: 4.6, w: 1.2, h: 2.3 });
  p.link('bw', 'records', { at: -4.6, w: 1.3, h: 2.3, trim: 'bottle' });
  p.link('records', 'aw', { at: 1.6, w: 1.3, h: 2.3 });
  p.link('cs', 'deep', { at: 0, w: 1.3, h: 2.3, trim: 'bone' });
  for (const k in CELLS) p.link('as', k, { at: CELLS[k].at, w: 1.14, h: 2.2, trim: 'bone' });
  p.build();
  // where they will come through: there is nothing behind either but foam
  breachPoint(b, L, 'north', { cell: 'deep', at: [0, 0, -8], ry: 0, shutter: false });
  breachPoint(b, L, 'west', { cell: 'deep', at: [-5.6, 0, -5], ry: Math.PI / 2, shutter: false });

  const F = (L.F = {}); // frames and places the furniture hands on to whatever moves
  for (const [cell, fn] of [
    ['canteen', canteen],
    ['shaft', shaft],
    ['sill', windingPost],
    ['lobby', lobby],
    ['as', ringA],
    ['bs', ringB],
    ['cs', ringC],
    ['guard', guardRoom],
    ['scullery', scullery],
    ['records', records],
    ['deep', deepCell],
    ['as', littleCells],
  ])
    // prettier-ignore
    b.inCell(cell, () => fn(b, L, F));
  lights(b);
  marks(L);
}
/** Strips over the cells, cages along the mats, green over the ways out, and what the alarm turns on. */
function lights(b) {
  const S = Math.PI;
  const W = S / 2;
  const strips = (cell, list) => b.inCell(cell, () => list.forEach(([x, z, ry, n]) => over(b, { at: [x, z], ry, n })));
  const south = Object.values(CELLS).map((c) => [c.at, 14.15, S, c.n]);
  strips('as', [...south, [-20.8, 14.15, S, 'A 3'], [13.4, 14.15, S, 'A 7'], [-10.4, 12.05, 0, 'A 21'], [9.4, 12.05, 0, 'A 19']]);
  strips('an', [[-17.5, -18.95, 0, 'A 12'], [-1.8, -18.95, 0, 'A 13'], [14.6, -18.95, 0, 'A 14']]); // prettier-ignore
  strips('aw', [[-26.15, -7, W, 'A 10']]);
  strips('ae', [[26.15, -8.4, -W, 'A 16']]);
  ringLamps(b);
  const out = (cell, at, ry, text) => b.inCell(cell, () => wayOut(b, { at, ry, text }));
  out('as', [0, 2.72, 14.2], S);
  out('bs', [0, 2.52, 10.75], S, 'RING A');
  out('bn', [-6, 2.52, -15.55], 0, 'RING A');
  out('ce', [9.45, 2.52, DOORS.east.z], -W, 'RING B');
  out('lobby', [4, 3.35, 31.05], S, 'STAIRS');
  for (const [cell, x, y, z] of [
    ['as', -5, 2.7, 13.1],
    ['as', 16, 2.7, 13.1],
    ['bs', 3.4, 2.7, 9.2],
    ['cs', 0, 2.7, 5.4],
    ['lobby', -4.6, 3.5, 24.8],
    ['lobby', 4.6, 3.5, 24.8],
    ['deep', -2.6, 3.9, -2.6],
  ])
    // prettier-ignore
    b.inCell(cell, () => warning(b, x, y, z));
  // the bone of the walls gives back more than three bounces' worth
  for (const [x, z] of [[4.1, -6], [4.1, -3.4], [4.1, -0.8], [-3.4, -5.6], [-3.6, -1.2], [2.6, 1.7], [-2.6, 1.7]]) b.inCell('deep', () => b.light({ at: [x, 2.5, z], color: LOOK.deep.lampColor, power: 3, range: 6, size: 1, noShadow: true })); // prettier-ignore
  // what falls out of the guards' window
  b.inCell('be', () => b.light({ type: 'spot', at: [16.3, 2.15, -3.1], dir: [-1, -0.62, 0], angle: 0.95, soft: 0.6, color: LOOK.B.lampColor, power: 16, range: 8, size: 0.4, noShadow: true })); // prettier-ignore
}
const xs = (list, z) => list.map((x) => [x, z]);
const zs = (x, list) => list.map((z) => [x, z]);

function marks(L) {
  const m = (name, x, z, yaw = 0, y = 0) => L.mark(name, x, y, z, yaw);
  const [N, W, S, E] = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  // the beats
  m('start', -15.3, 28.3, W, UP);
  m('ask', -15.3, 28.3, W, UP);
  m('down', -11.8, 27.2, E, UP);
  m('foot', -9.4, 27.2, E);
  m('rings', 0, 18.6, N);
  m('find', 18.1, -4.7, S);
  m('cell', 0, 5.6, N);
  m('choice', 0.4, -0.4, N);
  m('out', 0, 2.4, S);
  m('lobby', 0, 17.2, S);
  m('stand', 0, -0.4, N);
  m('sillmid', 0, 16.9, N);
  m('first', 0, 13.1, N);
  m('hold', CELLS.hold.at, 17.2, N);
  // ring A, clockwise from the threshold
  for (const [i, x] of [-24.6, -13.8, 0.6, 13.4, 24.8].entries()) m(`as${i}`, x, 12.6, W);
  for (const [i, x] of [24.8, 10, -6, -24.8].entries()) m(`an${i}`, x, -17.4, W);
  m('aw0', -25.4, -10, S);
  m('aw1', -25.4, 0, S);
  m('ae0', 25.4, 5, N);
  m('ae1', 25.4, -6, N);
  m('smoke', 25.6, -11.6, E);
  // ring B
  for (const [i, x] of [-13.6, -5, 5, 13.6].entries()) m(`bs${i}`, x, 9.2, N);
  for (const [i, x] of [13.6, 3, -6, -13.6].entries()) m(`bn${i}`, x, -14, S);
  m('bw0', -13.9, -6, S);
  m('bw1', -13.9, 3, S);
  m('be0', 13.9, 3.4, N);
  m('be1', 13.9, -7, N);
  // the offices
  m('desk', 0, 24.4, S);
  m('callA', 2.6, 14.2, S);
  m('callB', 13.4, 6.2, E);
  m('callG', 16.7, -1.6, W);
  m('kettle', 21.4, 3.2, N);
  m('mug', 20, 5.6, S);
  m('post', -19.5, 2.4, N);
  // ring C
  m('c0', 5, 5.3, W);
  m('c1', -5, 5.3, W);
  m('c2', -7.9, 0.4, N);
  m('c3', 7.9, 0.4, N);
  m('trolley', 2.9, 4.3, N);
  m('e_sing', 9.5, 1.2, E);
  m('b_ear', 13.3, 2.5, N);
  m('sp_out', 0.2, 12.9, S);
  m('sp_out2', -0.7, 12.7, S);
  m('sp_w', -5.4, 12.2, N);
  m('sp_w2', -7.2, 12.2, N);
  // hers. She has rehearsed where to stand
  m('h_in', 1.5, -2.4, S);
  m('h_near', 1.9, -3.2, 1.85);
  m('h_lamp', 0.8, -4.4, 2.4);
  m('h_bed', 3.3, -5.7, 2.3);
  m('h_cot', 3.75, -6.83, S);
  m('h_up', 3.5, -5.8, S);
  m('h_wall', 4.7, -4.6, E);
  m('h_wall2', 4.7, -1.4, E);
  // who comes for her
  m('c_door', 0.3, 5, N);
  m('c_two', -1, 5.7, N);
  m('c_three', 1.2, 5.9, N);
  m('c_far', -8, 5.4, W);
  m('c_far2', -7.4, 4.6, W);
  m('s_in', 2.4, 0.3, N);
  m('s_two', 2.9, 1.9, N);
  m('s_three', -2.6, 1.7, N);
  m('s_note', 2.6, -1.4, W);
  m('s_wall2', 4.4, -3.4, E);
  m('s_wall', -0.72, 16.7, W);
  // the lobby
  m('l_officer', 0.4, 27, N);
  m('l_1', -4.6, 26.6, N);
  m('l_2', -2.1, 29.5, N);
  m('l_3', 5.2, 26.6, N);
  m('l_4', 2.6, 25.9, N);
  m('l_drum', 0.2, 30, N);
  m('l_5', 6.4, 29.3, N);
  m('l_n1', -2.6, 19.9, S);
  m('l_n2', 2.6, 19.9, S);
  m('l_cobb', -1.7, 26.3, N);
  m('l_light', -2.7, 26.1, N);
  m('l_under', 0, 23.85, S);
  m('l_stairs', 3.4, 34.6, N);
  m('l_stairs2', 4.8, 34.9, N);
}
