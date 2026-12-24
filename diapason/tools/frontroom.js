// Test level for the front-of-house decks. Pick what to build with a query on the module path:
//   node tools/shot.mjs --mod "../tools/frontroom.js?room=bridge" --out /tmp/x --tier low --cam door:0,5.7,25,0,-0.05
// rooms: swatch
import { Plan } from '../src/gfx/kit.js';

const want = new URL(import.meta.url).searchParams.get('room') || 'swatch';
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

export default { id: 'front', ambient: [0.03, 0.028, 0.026], ...ROOMS[want] };
