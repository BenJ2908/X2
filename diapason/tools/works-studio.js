// Studio for close-ups of the working-deck props. Driven by tools/works-studio.mjs, which measures the props and passes the layout in the URL.
import { STYLES, Plan, face, rail } from '../src/gfx/kit.js';
import { Mover } from '../src/world/mover.js';
import { pairs } from '../src/gfx/decks/works.js';

const here = new URL(import.meta.url).searchParams;
const mod = await import(here.get('samples'));
const layout = JSON.parse(here.get('layout') || '[]'); // [index, x, floor, width, height, depth, model]
const samples = mod.samples;

STYLES.studio = {
  surf: 'stone',
  floor(b, r) {
    const { x, z } = r;
    b.quad('terrazzo', { tint: 0x8d8576, p: [[x[0], 0, z[1]], [x[1], 0, z[1]], [x[1], 0, z[0]], [x[0], 0, z[0]]], seg: 1 }); // prettier-ignore
    b.wall({ at: [(x[0] + x[1]) / 2, -0.4, (z[0] + z[1]) / 2], size: [r.w, 0.4, r.d] });
  },
  wall(b, w) {
    face(b, 'foam', 0, w.len, 0, w.h, { tint: 0x9a9484, seg: 1.6 });
    rail(b, 'iron', w, 0, pairs([0.06, 0, 0.06, 0.18, 0.02, 0.22, 0, 0.22]), { tint: 'ink' });
  },
  ceiling() {},
  lamps() {},
};

export default {
  id: 'works-studio',
  ambient: [0.05, 0.05, 0.052],
  fog: { color: [0.02, 0.022, 0.024], density: 0.001 },
  build(b, L) {
    const p = new Plan(b, L);
    const last = layout[layout.length - 1] || [0, 0, 0, 6, 3, 3];
    const h = Math.max(6, ...layout.map((e) => e[2] + e[4] + 3));
    const back = Math.max(3, ...layout.map((e) => e[5])) / 2 + 2.6;
    p.room('studio', { x: [-9, last[1] + last[3] / 2 + 9], z: [-back, back + 14], h, style: 'studio', bare: 'esw' });
    p.build();
    b.inCell('studio', () => {
      for (const [i, x, y, w, hh, d, model] of layout) {
        const r = Math.max(w, hh, d) + 2.4;
        const pw = r * r * 0.62;
        b.light({
          type: 'spot',
          at: [x + r * 0.5, y + hh * 0.75 + r * 0.55, r * 0.75],
          dir: [-0.5, -0.62, -0.75],
          angle: 0.72,
          soft: 0.5,
          color: 0xffd9a8,
          power: pw * 1.5,
          range: r * 3.2,
          size: 0.4,
        });
        b.light({
          type: 'spot',
          at: [x - r * 0.8, y + hh * 0.5 + r * 0.3, r * 0.6],
          dir: [0.8, -0.35, -0.6],
          angle: 0.75,
          soft: 0.6,
          color: 0x9fc4d4,
          power: pw * 0.42,
          range: r * 3,
          size: 0.6,
        });
        b.light({
          type: 'spot',
          at: [x + r * 0.15, y + hh + r * 0.6, -back + 0.5],
          dir: [-0.1, -0.8, 0.5],
          angle: 0.8,
          soft: 0.6,
          color: 0xffb070,
          power: pw * 0.5,
          range: r * 3,
          size: 0.4,
        });
        b.light({
          at: [x - w * 0.3, y + hh * 0.6 + 0.6, -back + 1.6],
          color: 0xffd2a0,
          power: 5 + r * 1.2,
          range: r * 2.4 + 4,
          size: 0.8,
          noShadow: true,
        });
        if (!model) b.at([x, y, 0], () => samples[i][1](b, L));
      }
    });
  },
  lab(G, L) {
    for (const [i, x, y, , , , model] of layout) if (model) new Mover(L, { at: [x, y, 0], build: (b) => samples[i][1](b, L) });
  },
};
