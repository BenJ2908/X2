// What Eight Bells adds to the bridge. The room is walnut and brass from end to end, and so is what gets up in it; so the stage has a pale
// floor for this Watch, there is cold light from the window against the warm lamps, and there are footlights. Big, quiet, pale things.
import { banner } from '../../gfx/decks/front/furniture.js';
import { fan, radial } from '../../gfx/decks/front/util.js';
import { DESK } from './map.js';

const PI = Math.PI;
const TAU = PI * 2;
const COLD = 0x8fb6f2;

export function dressBridge(b) {
  b.inCell('bridge', () => {
    b.at({ z: DESK[2] }, () => {
      rose(b);
      // small shells along the foot of the first tier, throwing light up the front of whoever is performing
      for (const a of [0.16, 0.62, 0.95, 1.22, 1.46]) for (const s of [-1, 1]) footlight(b, a * s, 11.1);
    });
    cold(b);
    for (const s of [-1, 1])
      for (const z of [9.5, 0, -9.5])
        banner(b, { at: [s * 15.4, 12.9, z], w: 1.9, h: 5.4, drop: 1.6, text: z ? 'ONE\nNOTE' : 'FORTY\nONE', bg: '#9db8a6', fg: '#24463c' });
  });
}

/** Cream and celadon, in thirty-two points, about the desk; and a cream apron between it and the window. */
function rose(b) {
  const n = 32;
  for (let i = 0; i < n; i++) {
    const a0 = ((i - 0.5) / n) * TAU - PI;
    fan(b, 'terrazzo', { r0: 2.8, r1: 8.12, a0, a1: a0 + TAU / n, y: 0.006, seg: 1.2, rseg: 1, tint: i % 2 ? 'cream' : 0xbfd0c2, gloss: 0.85 });
    radial(b, a0, () => b.quad('brass', { p: [[2.8, 0.01, 0.012], [8.12, 0.01, 0.022], [8.12, 0.01, -0.022], [2.8, 0.01, -0.012]], seg: 1.6 })); // prettier-ignore
  }
  for (const s of [-1, 1])
    fan(b, 'terrazzo', { r0: 8.62, r1: 11.4, a0: s > 0 ? PI / 2 : -PI, a1: s > 0 ? PI : -PI / 2, y: 0.006, seg: 1, rseg: 1, tint: 'cream', gloss: 0.8, rim: (a) => Math.min(11.4, 8.9 / Math.max(0.01, -Math.cos(a)))}); // prettier-ignore
}

function footlight(b, a, r) {
  const x = Math.sin(a) * r;
  const z = Math.cos(a) * r;
  b.at({ x, z, ry: a + PI }, () => {
    const shell = [[0.02, 0], [0.2, 0.02], [0.25, 0.12], [0.23, 0.26], [0.15, 0.36]]; // prettier-ignore
    b.lathe('gilt', { arc: [PI / 2, (3 * PI) / 2], profile: shell, seg: 7 });
    b.lathe('enamel', { arc: [PI / 2, (3 * PI) / 2], profile: shell.map(([p, y]) => [Math.max(0.01, p - 0.012), y]).reverse(), seg: 7, tint: 'ivory' }); // prettier-ignore
    b.glow('sphere', { at: [0, 0.15, 0.05], r: 0.075, seg: 8, rings: 5, tint: 0xfff0d6, power: 5 });
  });
  const l = Math.hypot(x, z + 6.4) || 1;
  b.light({ type: 'spot', at: [x * 0.985, 0.42, z * 0.985], dir: [-x / l, 0.34, -(z + 6.4) / l], angle: 0.72, soft: 0.8, color: 0xfff0dc, power: 20, range: 24, size: 0.25, clear: 0.3 }); // prettier-ignore
}

/** The last night of the week, lying across the floor. And a lamp of his own for whoever is at the organ. */
function cold(b) {
  b.light({ type: 'spot', at: [-6.4, 13.6, 13.6], dir: [-0.24, -0.86, 0.45], angle: 0.36, soft: 0.7, color: 0xffe6c0, power: 210, range: 20, size: 0.3, clear: 0.3 }); // prettier-ignore
  b.light({ type: 'rect', at: [0, 8, -26.2], dir: [0, -0.16, 1], u: [1, 0, 0], w: 32, h: 11, color: COLD, power: 105, range: 60, clear: 0.6 });
  for (const [x, tx, tz] of [[-11, 3, -9], [0, 0, -14], [11, -3, -9]]) { // prettier-ignore
    const d = [tx - x, -12.6, tz + 26.2];
    const l = Math.hypot(...d);
    b.light({ type: 'spot', at: [x, 12.6, -26.2], dir: d.map((v) => v / l), angle: 0.42, soft: 0.6, color: 0xb4d0fa, power: 125, range: 44, size: 0.5, clear: 0.4 }); // prettier-ignore
  }
}
