// Test level for the front-of-house decks. Pick what to build with a query on the module path:
//   node tools/shot.mjs --mod "../tools/frontroom.js?room=bridge" --out /tmp/x --tier low --cam door:0,5.7,25,0,-0.05
// rooms: swatch
import { Plan } from '../src/gfx/kit.js';
import { buildBridge } from '../src/gfx/decks/front/bridge.js';
import '../src/gfx/decks/front/console.js';
import { grandStair, medallion, mezzanine } from '../src/gfx/decks/front/hall.js';
import { shopfront } from '../src/gfx/decks/front/shops.js';
import { banquette, picture } from '../src/gfx/decks/front/decor.js';
import { polished } from '../src/gfx/decks/front/util.js';
import { makeBackdrop } from '../src/gfx/backdrop.js';
import { skyCard } from './frontsky.js';

const ask = new URL(import.meta.url).searchParams;
const want = ask.get('room') || 'swatch';
const ROOMS = {};

/** Surface samples: one panel a metre and a half across per material, under a plain lamp. */
ROOMS.swatch = {
  ambient: [0.05, 0.05, 0.05],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('main', { x: [-6, 6], z: [-6, 0], h: 4, style: 'service', pipes: false, bare: 'n' });
    p.build();
    b.inCell('main', () => {
      const list = [
        ['burl', null],
        ['parquet', null],
        ['tufted', 'oxblood'],
        ['lino', 'celadon'],
        ['walnut', null],
        ['carpet', null],
        ['leather', 'oxblood'],
        ['cloth', 'oxblood'],
      ];
      list.forEach(([m, t], i) => {
        const x = -4.4 + (i % 4) * 2.9;
        const y = i < 4 ? 1.9 : 0.1;
        b.box(m, { at: [x, y, -5.5], size: [2.6, 1.7, 0.1], tint: t, seg: 0.4 });
      });
      b.light({ at: [-3, 3, -2.4], power: 9, range: 12, color: 0xfff0dc });
      b.light({ at: [3, 3, -2.4], power: 9, range: 12, color: 0xfff0dc });
    });
  },
};

ROOMS.bridge = {
  ambient: [0.028, 0.022, 0.024],
  sky: [0.6, 0.38, 0.3],
  build(b, L) {
    // the real outside, or ?sky=card for the quick painted one
    L.backdrop = ask.get('sky') === 'card' || !L.G ? skyCard() : makeBackdrop(L.G, L, { view: 'bridge' });
    // the antechamber is an ordinary Plan room in the same style; the bridge brings its own door
    const p = new Plan(b, L);
    p.room('ante', { x: [-5.5, 5.5], z: [27.1, 40], y: 4.05, h: 4.6, style: 'console', runner: 'z', runnerW: 3.4, label: 'Antechamber' });
    p.cut('ante', 'n', { at: 0, w: 3.2, h: 3.4 });
    p.build();
    dressAnte(b);
    const F = buildBridge(b, L, { from: { cell: 'ante', gap: 0.5, door: { type: 'louvre', tint: 'oxblood' } } });
    if (want === 'bridge') console.log('frames', Object.keys(F).join(' '));
  },
};
function dressAnte(b) {
  b.inCell('ante', () =>
    polished(b, () => {
      const y = 4.05;
      const row = [
        ['PRECENTOR MARCHBANKS', 'beard'],
        ['PRECENTOR LUCIA VANE', 'bun'],
        ['PRECENTOR ORM', 'glasses'],
        ['PRECENTOR AMBRY', 'plain'],
      ];
      for (const s of [-1, 1])
        b.at({ x: s * 5.5, z: 33.55, ry: (-s * Math.PI) / 2 }, () => {
          for (const k of [-1, 1]) {
            const [n, look] = row[(s > 0 ? 2 : 0) + (k > 0 ? 1 : 0)];
            picture(b, { at: [k * 3.6, y + 1.35, 0.04], w: 1.15, h: 1.55, name: n, line: n, look });
          }
          if (s < 0) picture(b, { at: [0, y + 1.35, 0.04], w: 1.15, h: 1.55, missing: true, line: 'CAESURA. On loan.' });
          banquette(b, { at: [0, y, 0.12], w: 2.2 });
        });
    }),
  );
}

/** The concourse at its real width, two thirds of its length. */
ROOMS.great = {
  ambient: [0.03, 0.03, 0.032],
  sky: [0.6, 0.45, 0.4],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-10, 10], z: [-64, 0], h: 9, rise: 5, ceil: 'vault', style: 'great', skirt: { w: 4.2 }, label: 'The Great' });
    p.build();
    b.inCell('hall', () => {
      medallion(b, { at: [0, 0, -32], r: 3 });
      mezzanine(b, { at: [-10, 0, -35], ry: Math.PI / 2, w: 50, gaps: [[22.6, 25]], ends: [true, true] });
      grandStair(b, { at: [-5.66, 0, -3.2], rise: 4.2, landing: 2.4, open: 'left' });
    });
  },
};

/** Every shop in two facing rows, for close looks. ?room=shops */
ROOMS.shops = {
  ambient: [0.03, 0.03, 0.032],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-8, 8], z: [-42, 0], h: 7, style: 'great', ceil: 'vault', rise: 3, skirt: { w: 4.2, e: 4.2 } });
    p.build();
    b.inCell('hall', () => {
      const west = [['canteen', 10], ['barber'], ['buns'], ['hats']];
      const east = [['post'], ['umbrellas'], ['boots'], ['tickets'], ['workbench']];
      for (const [list, s] of [[west, -1], [east, 1]]) {
        let z = -0.6;
        for (const [kind, w = 7.7] of list) {
          shopfront(b, { at: [s * 8, 0, z - w / 2], ry: (-s * Math.PI) / 2, kind, w });
          z -= w + 0.3;
        }
        mezzanine(b, { at: [s * 8, 0, -21], ry: (-s * Math.PI) / 2, w: 41, lamps: false, every: 8.2 });
      }
      shopfront(b, { at: [-8, 0, -38.2], ry: Math.PI / 2, kind: 'stores', w: 5, closed: true, chalk: 'GONE TO THE TINES FOR A BIT' });
    });
  },
};

export default { id: 'front', ambient: [0.03, 0.028, 0.026], ...ROOMS[want] };
