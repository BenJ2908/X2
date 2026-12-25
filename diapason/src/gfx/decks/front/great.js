// The whole of the Great laid out as one room, 20 x 96 x 14, ready to have doors put in it and people walk about.
//
//   lifts z 0  ......  board z -36, note z -48  ......  window z -96        port is -x (shops under the mezzanine), starboard is +x
//
//   port       stairs | boots | HONE | buns | MOTHER PELL'S | hats | umbrellas | free wall | stairs
//   starboard  bench alcove | free | post | free | stores | kiosk | tickets | trams | free wall
import { banquette } from './decor.js';
import { grandStair, medallion, mezzanine } from './hall.js';
import { shopfront } from './shops.js';
import { departureBoard, hallClock, liftBank, promenadeWindow, tramStop } from './station.js';
import {
  banner, bunting, corkBoard, dutyBoard, hallBench, kiosk, letterBox, litterBin, lostProperty, planter, posterFrame, posterPillar, sentryBox,
  telescope,
} from './furniture.js'; // prettier-ignore

const HALF = Math.PI / 2;
/** Where each shop stands: side, middle, width. */
const ROW = {
  boots: ['w', -17.85],
  barber: ['w', -25.85],
  buns: ['w', -33.85],
  canteen: ['w', -45.8, 15.6],
  hats: ['w', -57.85],
  umbrellas: ['w', -65.85],
  workbench: ['e', -12.35],
  post: ['e', -28.35],
  stores: ['e', -42.35],
  tickets: ['e', -55.85],
};
const TRAM = { z: -68.5, w: 15, h: 4.7 };
/** Stretches of bare wall where a door can go. [side, from, to] in world z. Doors want to be under 3.4 m high. */
export const GREAT_FREE = [['w', -71, -81], ['e', -17.4, -23.4], ['e', -33.2, -37.6], ['e', -78, -95], ['e', -1, -7.6]]; // prettier-ignore

/**
 * Add the concourse to a Plan. Call it before p.link() and p.build(); the returned object fills up during p.build().
 *
 *   const p = new Plan(b, L);
 *   const F = concourse(p, { cards, menu, posters, papers, shops: { boots: { closed: true, chalk: 'EATEN' } } });
 *   p.room('bunk', { x: [10.5, 14], z: [-37, -33], h: 2.7, style: 'crew' });
 *   p.link('hall', 'bunk', { at: -35.4, w: 1.1, h: 2.2, door: { type: 'louvre' } });
 *   p.build();      // F.lifts, F.board, F.shops.canteen.counter ... are there now
 *
 * o: name ('hall'), shops { kind: options for shopfront() | false }, menu (slate text), cards (duty board), posters [{ text, art }],
 *    papers ['HEAD|body'], drawing (a crayon caption), lost [lines], dim (1: how bright the lamps are), window (power of the light
 *    from outside), lifts (options for liftBank), live (leave out what the level will animate: needles, gate, telescope),
 *    bunting (how many strings, 0), banners (true), tram (name on the wall), seats (true), room (more Plan room options), marks (true)
 */
export function concourse(p, o = {}) {
  const F = { shops: {}, posters: [], seats: [] };
  const name = o.name || 'hall';
  const dim = o.dim ?? 1;
  const skirt = { w: [[-6, -90, 4.2]], e: [], s: [[-9.9, 9.9, 3.62]] };
  for (const [side, z, w = 7.7] of Object.values(ROW)) if (side === 'e') skirt.e.push([z - w / 2, z + w / 2, 3.72]);
  p.room(name, {
    x: [-10, 10],
    z: [-96, 0],
    h: 9,
    rise: 5,
    ceil: 'vault',
    style: 'great',
    label: 'The Great',
    reverb: 'hall',
    sky: true,
    bare: 'n',
    openEnds: 'n',
    bay: 4.8,
    lampsAt: [-12, -24, -48, -60, -72, -84], // the departure board has the place of the third
    lamp: 15 * dim,
    strip: dim,
    foot: 2.6 * dim,
    mouth: 2.2 * dim,
    bell: 26 * dim,
    skirt,
    ...o.room,
    dress: (b, r, ctx) => {
      dress(b, p.L, o, F, dim);
      o.room?.dress?.(b, r, ctx);
    },
  });
  p.cut(name, 'e', { at: TRAM.z, w: TRAM.w, h: TRAM.h, kind: 'arch' });
  return F;
}

function dress(b, L, o, F, dim) {
  const live = o.live;
  // ---- the two ends
  F.window = promenadeWindow(b, { at: [0, 0, -96], w: 20, h: 9, rise: 5, light: (o.window ?? 1) * 44 });
  const bank = liftBank(b, { ry: Math.PI, live, ...o.lifts });
  F.lifts = bank.lifts;
  F.liftClock = hallClock(b, { at: [0, 0, -0.02], ry: Math.PI, wall: 6.1, r: 0.85, flat: true, out: 0.62 });
  F.duty = dutyBoard(b, { at: [7.6, 0, 0], ry: Math.PI, cards: o.cards });
  F.notice = corkBoard(b, { at: [-7.6, 0.95, 0], ry: Math.PI, w: 3.6, h: 1.5, title: 'NOTICES', items: notices(o) });

  // ---- upstairs, and the way up
  mezzanine(b, {
    at: [-10, 0, -48],
    ry: HALF,
    w: 84,
    posts: [-41.7, -34.1, -26.1, -18.1, -10.1, 5.8, 13.85, 21.9, 29.6, 41.7], // none in front of Pell's sign
    lamps: [-38, -31, 25.6, 32.5, 39],
    power: 5 * dim,
    gaps: [[-38, -35.6], [35.6, 38]], // prettier-ignore
  });
  const stair = { rise: 4.2, landing: 2.4, light: 4 * dim };
  grandStair(b, { ...stair, at: [-5.66, 0, -3.2], open: 'left' });
  grandStair(b, { ...stair, at: [-5.66, 0, -92.8], ry: Math.PI, open: 'right' });

  // ---- shops
  for (const [kind, [side, z, w = 7.7]] of Object.entries(ROW)) {
    const q = o.shops?.[kind];
    if (q === false) continue;
    const s = side === 'w' ? -1 : 1;
    const extra = kind === 'canteen' ? { menu: o.menu } : null;
    F.shops[kind] = shopfront(b, { at: [s * 10, 0, z], ry: -s * HALF, kind, w, roof: s > 0, power: 9 * dim, ...extra, ...q });
  }
  F.kiosk = kiosk(b, { at: [7.2, 0, -49.2], ry: -HALF, papers: o.mastheads });
  letterBox(b, { at: [7.0, 0, -23.7], ry: -HALF });

  // ---- trams
  F.tram = tramStop(b, { at: [10, 0, TRAM.z], ry: -HALF, w: TRAM.w, name: o.tram, live });
  F.lost = lostProperty(b, { at: [9.62, 0, -80.4], ry: -HALF, list: o.lost && `HANDED IN|${o.lost.join(' ')}` });
  sentryBox(b, { at: [8.9, 0, -59.95 - 0.95], ry: -HALF });
  F.sentry = [sentryBox(b, { at: [8.9, 0, -4.4], ry: -HALF })];

  // ---- the middle of the floor
  medallion(b, { at: [0, 0, -48], r: 3 });
  const board = departureBoard(b, { at: [0, 5.05, -36], both: true, hang: 3.1 });
  F.board = board.faces;
  F.clocks = [board.clock, F.liftClock];
  if (o.seats !== false)
    for (const [x, z] of [[4.1, -21], [-3.7, -24], [4.1, -38], [-3.7, -60], [3.6, -76], [3.8, -88]]) seats(b, F, x, z); // prettier-ignore
  F.clocks.push(hallClock(b, { at: [4.7, 0, -59.6], ry: 0.0, text: 'NOT THIS ONE' }));
  F.posters.push(
    ...posterPillar(b, { at: [3.9, 0, -9.6], items: o.posters }), ...posterPillar(b, { at: [-3.5, 0, -73.5], ry: 0.5, items: o.posters })
  );
  F.telescope = telescope(b, { at: [5.2, 0, -93.1], live });
  for (const [x, z] of [[-6.4, -37.9], [6.7, -37.6], [6.9, -84.5], [-6.4, -70.8]]) litterBin(b, { at: [x, 0, z] }); // prettier-ignore

  // ---- walls between the shops
  const P = o.posters || [];
  const wall = (side, z, i, y = 1.55) => {
    if (!P.length) return;
    const s = side === 'w' ? -1 : 1;
    const q = P[i % P.length];
    F.posters.push(posterFrame(b, { at: [s * (10 - (s > 0 ? 0.3 : 0.02)), y, z], ry: -s * HALF, text: q.text, art: q.art, w: 1.05, h: 1.5 }));
  };
  // the end walls of the shops that stand by themselves, and the two ends of the row under the gallery
  const ENDS = { boots: [1], umbrellas: [-1] };
  Object.entries(ROW).forEach(([kind, [side, z, w = 7.7]], i) => {
    if (!P.length || o.shops?.[kind] === false) return;
    for (const s of side === 'e' ? [-1, 1] : ENDS[kind] || []) {
      const q = P[(i + (s > 0 ? 2 : 0)) % P.length];
      F.posters.push(posterFrame(b, {
        at: [side === 'e' ? 8.75 : -8.75, 1.3, z + s * (w / 2 + 0.004)], ry: s > 0 ? 0 : Math.PI,
        text: q.text, art: q.art, w: 1.05, h: 1.5, lamp: false,
      }));
    }
  });
  wall('w', -8.1, 0, 1.1);
  wall('w', -11.2, 1, 1.1);
  wall('w', -84.2, 2, 1.1);
  wall('w', -87.4, 3, 1.1);
  for (const z of [-8, -86]) banquette(b, { at: [-9.9, 0, z - 1.6], ry: HALF, w: 1.9 });

  // ---- overhead
  if (o.banners !== false)
    for (const [i, z] of [-14.4, -28.8, -57.6, -72, -86.4].entries())
      for (const s of [-1, 1]) {
        // to port they hang clear of the gallery; the rods go up to the vault (a circle of radius 12.5 about y 1.5)
        const x = s > 0 ? 8.4 : -6.3;
        const text = (i + (s > 0 ? 1 : 0)) % 2 ? 'ONE\nNOTE' : 'FORTY\nONE\nWORLDS';
        banner(b, { at: [x, 8.6, z], text, bg: s > 0 ? undefined : '#1f4a3f', drop: 1.5 + Math.sqrt(156.25 - x * x) - 8.6 });
      }
  for (let i = 0; i < (o.bunting || 0); i++) {
    const z = -14 - ((i * 37) % 72);
    bunting(b, { from: [-7, 5.4 + (i % 2) * 0.5, z], to: [9.6, 6.6, z - 3 + (i % 3) * 3], sag: 1.3 });
  }
  if (o.marks !== false) marks(L, F);
}

/** A bench both ways with a tub of green at each end. */
function seats(b, F, x, z) {
  hallBench(b, { at: [x, 0, z], ry: HALF });
  for (const s of [-1, 1]) planter(b, { at: [x, 0, z + s * 1.85], kind: s > 0 ? 'palm' : 'aspidistra', r: 0.46 });
  for (const s of [-1, 1]) for (const k of [-0.65, 0.05, 0.7]) F.seats.push({ x: x + s * 0.3, y: 0.44, z: z + k, yaw: -s * HALF });
}

/** Turn a list of papers into a board: two rows, a little crooked, a rota and a crayon drawing among them. */
function notices(o) {
  const N = (o.papers || []).slice(0, 7);
  if (!N.length && !o.drawing) return undefined;
  const out = N.map((text, i) => {
    const big = text.length > 120;
    return {
      text, x: 0.42 + (i % 5) * 0.5, y: i < 5 ? 0.62 : 0.1, w: big ? 0.52 : 0.46, h: big ? 0.78 : 0.62,
      bg: ['#efe6d2', '#e2e6d4', '#f0dcc4'][i % 3],
    };
  });
  out.push({ x: 3.05, y: 0.72, w: 0.86, h: 0.66, style: 'drawing', text: o.drawing || 'OUR TRAM' });
  out.push({ x: 3.0, y: 0.08, w: 0.7, h: 0.56, style: 'rota', text: 'CHOIR|Bunks,Time|600 to 619,Six|620 to 639,Six|640,See us' });
  return out;
}

/** Marks, all with the prefix g. */
function marks(L, F) {
  const put = (n, f, dx = 0) => f && L.mark(`g.${n}`, f.x + dx, 0, f.z, Math.atan2(f.n[0], f.n[2]));
  const M = {
    window: [0, 0, -92.6, 0],
    middle: [0, 0, -48, Math.PI],
    lifts: [0, 0, -4.2, Math.PI],
    duty: [7.6, 0, -1.5, Math.PI],
    notice: [-7.6, 0, -1.5, Math.PI],
    tram: [8.2, 0, -68.5, -HALF],
    'stair.s': [-5.66, 0, -2.2, 0],
    'stair.n': [-5.66, 0, -93.9, Math.PI],
    'mezz.s': [-8.6, 4.2, -14.5, 0],
    'mezz.mid': [-7.6, 4.2, -46, -HALF],
    'mezz.n': [-8.6, 4.2, -88.6, 0],
    telescope: [5.2, 0, -92, 0],
  };
  for (const [k, q] of Object.entries(M)) L.mark(`g.${k}`, ...q);
  F.lifts.forEach((q, i) => L.mark(`g.lift.${i}`, q.stand.x, 0, q.stand.z, Math.PI));
  for (const [k, q] of Object.entries(F.shops)) {
    put(k, q.front);
    if (q.keeper) L.mark(`g.${k}.in`, q.keeper.x, 0, q.keeper.z, Math.atan2(-q.keeper.n[0], -q.keeper.n[2]));
  }
  put('kiosk', F.kiosk.counter);
  put('lost', F.lost.stand);
}
