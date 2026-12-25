// Test level for src/modes/strike.js: the strike desk on its dais, a stage to stand it on and the real view down the Gap.
//   node tools/play.mjs --mod ../../tools/strikeroom.js --sec 260 [--beat proving|strike|mute|turn|few|away]
//   node tools/shot.mjs --mod ../tools/strikeroom.js --out /tmp/x --cam front:0,2.1,-12.3,0,-0.3
//   ?room=bridge on the module path builds the whole bridge instead of the small stage.
import { buildBridge } from '../src/gfx/decks/front/bridge.js';
import { strikeDesk } from '../src/gfx/decks/front/strike.js';
import { makeBackdrop } from '../src/gfx/backdrop.js';

const where = new URL(import.meta.url).searchParams;
const BRIDGE = where.get('room') === 'bridge';
const PI = Math.PI;

/** A round stage under a coffered ring, open to the window, lit like the bridge. */
function stage(b, L) {
  L.cell('stage', { box: [-9, -1, -24, 9, 9, 2], sky: true, probe: [0, 2.4, -12], reverb: 'hall', label: 'The Desk' });
  let frames;
  b.inCell('stage', () => {
    b.box('parquet', { at: [0, -0.2, -11], size: [18, 0.2, 26], solid: true, seg: 0.8, surf: 'wood' });
    for (const s of [-1, 1]) {
      b.box('walnut', { at: [s * 8.9, 0, -11], size: [0.2, 3.4, 26], solid: true, seg: 1 });
      b.box('enamel', { at: [s * 8.95, 3.4, -11], size: [0.1, 5.6, 26], tint: 'bottle', solid: true, seg: 1.4 });
      for (let i = 0; i < 6; i++) b.box('brass', { at: [s * 8.76, 0, -21 + i * 4], size: [0.08, 9, 0.22], bevel: 0.02 });
    }
    b.box('walnut', { at: [0, 0, 1.9], size: [18, 3.4, 0.2], solid: true, seg: 1 });
    b.box('enamel', { at: [0, 3.4, 1.95], size: [18, 5.6, 0.1], tint: 'cream', solid: true, seg: 1.4 });
    b.box('enamel', { at: [0, 9, -11], size: [18, 0.2, 26], tint: 'cream', seg: 1.6, solid: true });
    // the sill and mullions of the window
    b.box('brass', { at: [0, 0, -23.8], size: [18, 0.7, 0.3], bevel: 0.03, solid: true });
    for (const x of [-9, -4.5, 4.5, 9]) b.box('brass', { at: [x, 0, -23.8], size: [0.16, 9, 0.22], bevel: 0.03 });
    b.wall({ at: [0, 0, -24], size: [18, 9, 0.2], noNav: true, see: true });
    b.at({ z: -14 }, () => (frames = strikeDesk(b, { live: true })));
    for (const x of [-5.5, 5.5]) {
      b.glow('sphere', { at: [x, 6.6, -9], r: 0.32, tint: 0xffe2b4, power: 5 });
      b.light({ at: [x, 6.6, -9], color: 0xffd9a6, power: 60, range: 18, size: 0.3 });
    }
    b.light({ type: 'spot', at: [1.2, 8.6, -8], dir: [-0.14, -0.72, -0.68], angle: 0.32, soft: 0.7, color: 0xfff0d6, power: 190, range: 18, size: 0.2 });
    // what comes in through the window
    b.light({ at: [3, 5, -25], color: 0xffb98a, power: 90, range: 24, size: 2 });
  });
  return frames;
}

export default {
  id: 'strikeroom',
  start: 'start',
  ambient: [0.03, 0.024, 0.024],
  sky: [0.6, 0.38, 0.3],
  build(b, L) {
    L.backdrop = makeBackdrop(L.G, L, { view: 'bridge' });
    L.desk = BRIDGE ? buildBridge(b, L, { live: true }).strike : stage(b, L);
    L.mark('start', 0, 0, -9.5, 0);
  },
  async setup() {},
  beats: [{ id: 'stand', at: 'start', async run(S) { await S.wait(1); S.end({ next: null }); } }], // prettier-ignore
  async lab(G, L) {
    if (!where.get('still')) return;
  },
};
