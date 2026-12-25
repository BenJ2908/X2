// The bridge of Diapason, laid out in one call. 46 wide, 54 deep, 17 high: a theatre with one window for a stage.
// Room frame: x across (positive on your right as you come in), -z toward the window, y = 0 on the stage.
import { frameOf, lod, polished } from './util.js';
import { DIM, ceiling, flight, floors, giants, panelling, pilaster, pipeBay, promenade, proscenium, roofAt, tierFront } from './shell.js';
import { arcRail, sconce } from './parts.js';
import { plotTable, stationDesk } from './desks.js';
import { strikeDesk } from './strike.js';
import { organConsole, tuningPipe } from './organ.js';
import { orrery } from './orrery.js';
import { banquette, chartCabinet, commandChair, picture, rug, sheetedGlobe, teaTrolley, torchere, trumpetClock } from './decor.js';
import './signs.js';

const PI = Math.PI;
const { W, back, cz, R, H, spring, arch, ribs } = DIM;
/** Where the tiers are, for anyone placing things by hand: heights and lip radii about (0, cz). */
export const BRIDGE = { W, back, cz, R, H, top: DIM.top, door: { w: 3.2, h: 3.4, y: H[3], z: back } };

const SCENES = [
  'THE LAYING OF THE KEEL', 'FIRST LIGHT ON THE TINES', 'OTTAVA FROM THE YOKE', 'THE HANGING OF STRING ONE', 'ARRIVAL OF THE LAST PLATE',
  'A CALM MORNING, WITH CHOIR',
];
/** Which floor a side wall stands on at z: the top tier behind, the gallery in front. */
const wallFloor = (z) => (z > 3.4 ? H[3] : H[2]);

function sideWalls(b) {
  const Z = [...ribs, arch];
  for (const s of [-1, 1]) {
    // wall frame: x along the wall, +z into the room
    const X = (z) => (s > 0 ? z : -z);
    b.at({ x: s * W, ry: (-s * PI) / 2 }, () => {
      for (let k = 0; k < Z.length - 1; k++) {
        const zb = Z[k] - 0.42;
        const zf = Z[k + 1] + (k < Z.length - 2 ? 0.42 : 0);
        const y0 = wallFloor((zb + zf) / 2);
        const y1 = y0 === H[3] ? 6.6 : 5.25;
        const xs = [X(zb), X(zf)].sort((p, q) => p - q);
        panelling(b, xs[0], xs[1], { y0, y1, n: 4 });
        // the station's achievements, in oils
        const T = SCENES[(s > 0 ? 3 : 0) + k];
        if (y0 === H[3]) picture(b, { at: [(xs[0] + xs[1]) / 2, y0 + 1.06, 0.03], w: 2.0, h: 1.12, art: 'landscape', name: T, line: T, power: 3.4 });
        // cloth behind the pipes
        b.quad('cloth', { tint: b.paint?.pipes ?? 0x24463a, seg: 1.5, p: [[xs[0], y1 + 0.3, 0], [xs[1], y1 + 0.3, 0], [xs[1], spring, 0], [xs[0], spring, 0]] });
      }
      for (const z of ribs) {
        const y0 = wallFloor(z - 0.6);
        pilaster(b, X(z), y0, spring, 0.84, { d: 0.55, flutes: 5, base: 0.4, cap: 0.42 });
        if (z < 26) sconce(b, { at: [X(z), y0 + 2.15, 0.56], r: 0.19, out: 0.26, power: 7, range: 8 });
        b.wall({ at: [X(z), y0, 0.28], size: [0.9, spring - y0, 0.6] });
      }
    });
    for (let k = 0; k < Z.length - 1; k++) {
      const high = wallFloor((Z[k] + Z[k + 1]) / 2) === H[3];
      pipeBay(b, s, Z[k], Z[k + 1] + (k === Z.length - 2 ? 1.1 : 0), high ? 6.6 : 5.25, { n: lod(b, 14, 11) });
    }
    b.wall({ at: [s * (W + 0.2), -0.4, (back + arch) / 2], size: [0.4, spring + 0.8, back - arch + 0.6] });
  }
}

function backWall(b, dw, dh) {
  const y0 = H[3];
  b.at({ z: back, ry: PI }, () => {
    for (const s of [-1, 1]) {
      const a = s > 0 ? dw / 2 + 0.75 : -W;
      const c = s > 0 ? W : -dw / 2 - 0.75;
      panelling(b, a, c, { y0, y1: 8, n: 9 });
    }
    tympanum(b);
    b.quad('burl', { p: [[-dw / 2 - 0.75, y0 + dh + 0.3, 0], [dw / 2 + 0.75, y0 + dh + 0.3, 0], [dw / 2 + 0.75, 8, 0], [-dw / 2 - 0.75, 8, 0]] });
    // door surround
    for (const s of [-1, 1]) pilaster(b, s * (dw / 2 + 0.4), y0, y0 + dh + 0.3, 0.7, { d: 0.3, flutes: 4 });
    b.box('walnut', { at: [0, y0 + dh, 0.2], size: [dw + 1.5, 0.3, 0.44], bevel: 0.02, skip: 'z-' });
    for (const s of [-1, 1]) b.wall({ at: [s * (dw / 2 + (W - dw / 2) / 2), -0.4, -0.2], size: [W - dw / 2, 18, 0.4] });
    b.wall({ at: [0, y0 + dh, -0.2], size: [dw + 0.1, 18 - y0 - dh, 0.4], noNav: true });
  });
}
/** The big half-round over the door: cream, with gilt rays running out from behind the clock. */
function tympanum(b) {
  const n = 30;
  const rows = 5;
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= n; i++) {
    const x = -W + (2 * W * i) / n;
    const t = roofAt(x);
    for (let j = 0; j <= rows; j++) {
      const y = 8 + ((t - 8) * j) / rows;
      pos.push(x, y, 0);
      nor.push(0, 0, 1);
      uv.push(x, y);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < rows; j++) {
      const p = i * (rows + 1) + j;
      const q = p + rows + 1;
      idx.push(p, q, q + 1, p, q + 1, p + 1);
    }
  b.mesh('enamel', { pos, nor, uv, idx, tint: 0xe6d8bb, gloss: 1.2 });
  const cy = 11.3;
  const r0 = 2.7;
  for (let i = 0; i < 33; i++) {
    const a = ((i / 32) * 2 - 1) * 1.72;
    const dx = Math.sin(a);
    const dy = Math.cos(a);
    let L = 2;
    while (L < 24 && cy + dy * L < roofAt(dx * L) - 0.35 && Math.abs(dx * L) < W - 0.8 && cy + dy * L > 8.5) L += 0.25;
    if (i % 2) L = Math.min(L, 6.4 + (i % 4));
    if (L - r0 < 0.5) continue;
    b.box('brass', {
      at: [dx * r0, cy + dy * r0, 0.02], rot: [0, 0, -a], size: [i % 2 ? 0.035 : 0.075, L - r0, 0.04], bevel: 0.008, skip: 'z- y- y+', seg: 3,
    });
  }
}
/** A cornice across the back wall with a trough of light behind it, to wash the trumpets from below. */
function cove(b) {
  const y = 8;
  const x = W - 0.6;
  const path = [[-x, y, 0], [x, y, 0]];
  b.sweep('walnut', {
    path,
    profile: [[0, -0.12], [0.06, -0.1], [0.1, -0.02], [0.26, 0.06], [0.3, 0.14], [0.3, 0.26], [0.26, 0.28], [0.22, 0.26], [0.22, 0.12], [0, 0.12]],
    crease: 0.5, seg: 2.2,
  });
  b.sweep('brass', { path, profile: [[0.3, 0.15], [0.312, 0.16], [0.312, 0.2], [0.3, 0.21]], crease: 1.2, seg: 9 });
  b.glow('sweep', { path, profile: [[0.19, 0.124], [0.05, 0.124]], tint: 0xffcf96, power: 2.6, seg: 9 });
  for (let i = 0; i < 4; i++) {
    const a = -x + (2 * x * i) / 4;
    b.light({
      type: 'tube', at: [a + 0.4, y + 0.3, 0.16], to: [a + (2 * x) / 4 - 0.4, y + 0.3, 0.16], color: 0xffc98c, power: 9, range: 10, size: 0.1,
      clear: 0.35,
    });
  }
}
/** Brass stage lamp hung under a rib and aimed at a point. */
export function stageLamp(b, from, to, o = {}) {
  const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const L = Math.hypot(...d);
  const u = d.map((v) => v / L);
  b.at({ x: from[0], y: from[1], z: from[2] }, () => {
    b.cyl('brass', { at: [0, 0.05, 0], r: 0.018, h: o.stem || 0.6, seg: 6, caps: false });
    b.at({ ry: Math.atan2(d[0], d[2]), rx: -Math.asin(u[1]) }, () => {
      b.lathe('brass', {
        at: [0, 0, -0.16], rot: [PI / 2, 0, 0],
        profile: [[0, 0], [0.08, 0.01], [0.11, 0.06], [0.11, 0.26], [0.13, 0.34], [0.12, 0.34], [0.1, 0.28]], seg: lod(b, 12, 8), crease: 0.7,
      });
      b.glow('cyl', { at: [0, 0, 0.1], rot: [PI / 2, 0, 0], r: 0.1, h: 0.012, seg: 10, caps: 'top', tint: 0xffe6bd, power: 4 });
    });
  });
  b.light({
    type: 'spot', at: from.map((v, i) => v + u[i] * 0.3), dir: u, angle: o.angle || 0.3, soft: 0.7, color: o.color || 0xffe0b0,
    power: o.power || 120, range: o.range || 24, size: 0.2, clear: 0.3,
  });
}

/** Lining and door spec between the bridge and the room outside it. */
function wayIn(b, L, name, at, f, w, h) {
  const gap = f.gap ?? 0.5;
  const y = H[3];
  const z0 = back;
  const z1 = back + gap;
  const q = (p, o) => b.quad('walnut', { p, nu: 1, nv: 1, ...o });
  q([[-w / 2, y, z1], [-w / 2, y, z0], [-w / 2, y + h, z0], [-w / 2, y + h, z1]]);
  q([[w / 2, y, z0], [w / 2, y, z1], [w / 2, y + h, z1], [w / 2, y + h, z0]]);
  q([[-w / 2, y + h, z0], [w / 2, y + h, z0], [w / 2, y + h, z1], [-w / 2, y + h, z1]]);
  b.quad('brass', { p: [[-w / 2, y + 0.004, z1], [w / 2, y + 0.004, z1], [w / 2, y + 0.004, z0], [-w / 2, y + 0.004, z0]], nu: 2, nv: 1 });
  b.wall({ at: [0, y - 0.4, (z0 + z1) / 2], size: [w + 0.4, 0.4, gap + 0.2], surf: 'wood' });
  const id = f.id || `${name}-door`;
  const X = [at[0], at[1] + y, at[2] + (z0 + z1) / 2];
  L.portal(name, f.cell, [X[0] - w / 2, X[1], at[2] + z0 - 0.05, X[0] + w / 2, X[1] + h, at[2] + z1 + 0.05], f.door ? id : null);
  if (f.door) L.doorSpecs = [...(L.doorSpecs || []), { id, x: X[0], y: X[1], z: X[2], ry: 0, w, h, dep: gap, cells: [name, f.cell], ...f.door }];
}

/**
 * Builds the whole bridge and tells you where everything is. Full list of options, frames and marks: docs/KIT-FRONT.md.
 * o: at [x, y, z], cell ('bridge'), live (leave out the parts a level animates), organ (true), orrery (true), props (true),
 *    from { cell, gap, id, door } joins it to the room outside, marks ('b.' prefix, or false), motto,
 *    windowLight false or { color, power (300), range }, playable (organ.js), paint { field, vault, pipes }: tints for the wall panels, the
 *    coffers and the cloth behind the pipes, which are otherwise burl, brass and green
 */
export function buildBridge(b, L, o = {}) {
  const at = o.at || [0, 0, 0];
  const name = o.cell || 'bridge';
  const { w: dw, h: dh } = BRIDGE.door;
  const live = o.live;
  L.cell(name, {
    box: [at[0] - W, at[1] - 2, at[2] - 30.2, at[0] + W, at[1] + 17.2, at[2] + back],
    sky: true,
    probe: [at[0], at[1] + 4.2, at[2] - 6],
    reverb: 'hall',
    label: o.label || 'The Bridge',
  });
  const F = { at };
  const pt = (a, r, y) => [Math.sin(a) * r, y, cz + Math.cos(a) * r];
  const room = () => {
    floors(b);
    tierFront(b, 1, { to: -25.05 });
    tierFront(b, 2);
    tierFront(b, 3);
    for (const [k, a, half] of DIM.steps) flight(b, k, a, half);
    const win = proscenium(b, { light: o.windowLight, motto: o.motto });
    promenade(b, win, 0.85);
    ceiling(b);
    sideWalls(b);
    backWall(b, dw, dh);
    for (const s of [-1, 1]) giants(b, s);
    b.at({ z: cz }, () => {
      // rails wherever nothing else stands on the lip
      for (const s of [-1, 1]) {
        const q = (r, a0, a1, y) => arcRail(b, { r, a0: s * a0, a1: s * a1, y });
        q(R[2] + 0.12, 0.1, 0.62, H[3]);
        q(R[2] + 0.12, 0.74, 0.9, H[3]);
        q(R[1] + 0.12, 0.89, PI / 2, H[2]);
        q(R[0] + 0.12, 1.02, PI / 2, H[1]);
      }
      arcRail(b, { r: R[0] + 0.12, a0: -0.29, a1: 0.29, y: H[1] });
      F.helm = stationDesk(b, { kind: 'helm', r: R[0] + 0.02, a: -0.78, y: H[1], live });
      F.guns = stationDesk(b, { kind: 'guns', r: R[0] + 0.02, a: 0.78, y: H[1], live });
      F.signals = stationDesk(b, { kind: 'signals', r: R[1] + 0.02, a: -0.46, y: H[2], live, len: 8.6 });
      F.wind = stationDesk(b, { kind: 'wind', r: R[1] + 0.02, a: 0.46, y: H[2], live, len: 8.6 });
      F.strike = strikeDesk(b, { live, slot: o.slot });
    });
    // clear of the middle steps, which come down behind it: there has to be room to walk round
    F.plot = plotTable(b, { at: [0, H[1], 0] });
    F.plot.stand = frameOf(b, [0, H[1], 1.8]);
    if (o.orrery !== false) F.orrery = orrery(b, { at: [0, 11.5, 3.7], up: 4.95, pitch: 0.36, live });
    if (o.organ !== false) F.organ = organConsole(b, { at: [-8.6, H[3], 18.6], ry: 0.3, live, playable: o.playable });
    F.pipe = tuningPipe(b, { at: [-11.6, H[3], 17.4], ry: 0.7, live });
    rug(b, { at: [8.6, H[3], 18.9], ry: -0.3, w: 4.6, d: 4.4 });
    F.chair = commandChair(b, { at: [8.6, H[3], 18.4], ry: -0.3 });
    b.at({ z: back, ry: PI }, () => {
      F.clock = trumpetClock(b, { at: [0, 11.3, 0], r: 1.75, n: lod(b, 29, 21), reach: 4.6 });
      cove(b);
      if (o.props === false) return;
      const P = [['PRECENTOR HALE', 'beard'], ['PRECENTOR WANE', 'bun'], ['PRECENTOR THRING', 'glasses'], ['PRECENTOR IVO', 'cap']];
      P.forEach(([n, look], i) => picture(b, {
        at: [[-13.5, -9.2, 9.2, 13.5][i], H[3] + 1.35, 0.03], w: 1.25, h: 1.65, name: n, line: n, look, power: 2.6,
      }));
      for (const x of [-11.3, 11.3]) banquette(b, { at: [x, H[3], 0.05], w: 3.4 });
      chartCabinet(b, { at: [-17.6, H[3], 0.42], w: 1.7 });
      teaTrolley(b, { at: [6.1, H[3], 0.6], ry: 0.2 });
      sheetedGlobe(b, { at: [17.2, H[3], 0.9], ry: -0.4 });
    });
    for (const s of [-1, 1]) {
      torchere(b, { at: [s * 3.3, H[3], back - 0.95] });
      torchere(b, { at: [s * 3.3, H[3], cz + R[2] + 1.0], h: 1.8 });
      // stage lamps on the ribs, one for each pool of work
      stageLamp(b, [s * 9.5, 14.6, 3.7], pt(s * 0.78, 12.8, H[1] + 1), { power: 150 });
      stageLamp(b, [s * 9.5, 14.6, 11.2], pt(s * 0.46, 19.8, H[2] + 1), { power: 150, angle: 0.36 });
      stageLamp(b, [s * 5, 15.9, 18.7], [s * 8.6, H[3] + 1, 18.7], { power: 170, angle: 0.24 });
    }
    stageLamp(b, [1.2, 16.1, -5.1], [0, 1.6, cz + 0.4], { power: 260, angle: 0.17, color: 0xfff0d6 });
    if (o.from) wayIn(b, L, name, at, o.from, dw, dh);
    F.door = frameOf(b, [0, H[3], back], { w: dw, h: dh });
    F.window = frameOf(b, [0, 5, DIM.glass], { w: 38, h: 14 });
    // where a pod would come through: the port gallery wall, third bay
    F.breach = frameOf(b, [-W, H[2] + 1.4, -9.5], { side: 'port' });
  };
  b.paint = o.paint;
  b.inCell(name, () => polished(b, () => b.at({ x: at[0], y: at[1], z: at[2] }, room)));
  b.paint = null;
  if (o.marks !== false) marks(L, F, o.marks || 'b.', at, pt);
  return F;
}

/** Named spots, all on their floor and facing something sensible. Yaw 0 looks at the window. */
function marks(L, F, pre, at, pt) {
  const m = (n, x, y, z, yaw = 0) => L.mark(pre + n, at[0] + x, at[1] + y, at[2] + z, yaw);
  const on = (n, f, turn = 0) => L.mark(pre + n, f.x, f.y, f.z, f.ry + turn);
  m('door', 0, H[3], back - 2.2);
  m('aisle', 0, H[3], cz + R[2] + 2);
  m('landing', 0, H[2], cz + 24);
  for (const k of ['helm', 'signals', 'wind', 'guns']) on(k, F[k].stand);
  on('plot', F.plot.stand);
  on('strike', F.strike.stand);
  on('chair', F.chair.stand);
  if (F.organ) on('organ', F.organ.stand);
  m('pipe', -11.0, H[3], 18.9, 0.3);
  m('window', 0, 0, -23.6);
  // crew standing about: beside each desk, never in the walking route
  m('crew.helm', ...pt(-0.98, 13.6, H[1]), -0.98);
  m('crew.guns', ...pt(0.98, 13.6, H[1]), 0.98);
  m('crew.signals', ...pt(-0.62, 20.6, H[2]), -0.62);
  m('crew.wind', ...pt(0.3, 20.6, H[2]), 0.3);
  m('crew.plot', -1.75, H[1], -0.3, -1.5);
  m('ambry', -4.2, H[3], 16.4, 0.2);
  m('stroud', 3.6, H[3], 20.4, 0.4);
  // fight: way in from the galleries, cover on every tier
  m('breach', -20.6, H[2], -9.5, -PI / 2);
  m('gallery.port', -21, H[2], -17);
  m('gallery.starboard', 21, H[2], -17);
  m('wing.port', -15.5, H[1], -19);
  m('wing.starboard', 15.5, H[1], -19);
  m('stage.port', -7, 0, -18);
  m('stage.starboard', 7, 0, -18);
  m('tier2.port', ...pt(-1.1, 23, H[2]), -1.1);
  m('tier2.starboard', ...pt(1.1, 23, H[2]), 1.1);
  m('top.port', -17, H[3], 14, -0.4);
  m('top.starboard', 17, H[3], 14, 0.4);
}
