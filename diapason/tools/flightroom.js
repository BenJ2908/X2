// Test level for src/modes/flight.js.
//   node tools/play.mjs --mod ../../tools/flightroom.js --beat dissent --sec 420 --until loyal --sheet /tmp/x.png
// Beats: dissent, loyal, leave (left half way and begun again, twice), quarry, tour, picket, wait (nothing, so that a test can
// call S.mode('flight', …) itself). Job: picket (tools/play.mjs … --job picket).
//   --eval "G.flight = { from: 'chase', to: 'chase', lesson: true }"      extra options for every flight of the run
//   G.flight.prepare = true    build it behind the loading card        G.flight.ask = 'shoot' or 'spare'    answer 'lined' out loud
// Pictures: tools/flightshot.mjs. Every kind of hand: tools/flighthands.mjs.
import { prepare } from '../src/modes/flight.js';

const said = (globalThis.FLIGHT_SAID = []);
const listen = (S) => (name, info) => {
  said.push([name, S.G.mode?.time || 0]);
  // { ask: 'shoot' } or { ask: 'spare' }: the question is put out loud, and answered after three seconds
  const ask = S.G.flight?.ask;
  if (name === 'lined' && ask) return S.wait(3).then(() => ask);
  if (globalThis.FLIGHT_LOG !== false && !['near', 'hit', 'good', 'idle', 'clamp', 'bomber'].includes(name))
    console.log(`[flight] ${Math.round(S.G.mode?.time || 0)} s ${name} ${JSON.stringify(info, (k, v) => (k === 'pos' ? undefined : v))}`);
};
const report = (name, r) => console.log(`[flight] ${name}: ${JSON.stringify(r, (k, v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v))}`);

async function fly(S, name, o) {
  const r = await S.mode('flight', { ...o, ...S.G.flight, onEvent: listen(S) });
  report(name, r);
  return r;
}
const beat = (id, run) => ({ id, at: 'start', async run(S) { await run(S); } }); // prettier-ignore

export default {
  id: 'flightroom',
  start: 'start',
  ambient: [0.05, 0.04, 0.035],
  sky: [0.5, 0.32, 0.24],
  build(b, L) {
    L.cell('bay', { box: [-6, -1, -8, 6, 5, 8], probe: [0, 1.8, 0], reverb: 'room', label: 'Rail Two' });
    b.inCell('bay', () => {
      b.box('parquet', { at: [0, -0.2, 0], size: [12, 0.2, 16], solid: true, seg: 0.8, surf: 'metal' });
      for (const s of [-1, 1]) b.box('enamel', { at: [s * 6.1, 0, 0], size: [0.2, 4.6, 16], tint: 'bottle', solid: true, seg: 1.2 });
      for (const s of [-1, 1]) b.box('enamel', { at: [0, 0, s * 8.1], size: [12, 4.6, 0.2], tint: 'cream', solid: true, seg: 1.2 });
      b.box('enamel', { at: [0, 4.6, 0], size: [12, 0.2, 16], tint: 'cream', solid: true, seg: 1.2 });
      for (const z of [-4, 4]) b.light({ at: [0, 4, z], color: 0xffd2a0, power: 60, range: 14, size: 0.3 });
    });
    L.mark('start', 0, 0, 3, 0);
  },
  async setup(S, L) {
    const o = S.G.flight || {};
    if (o.prepare) await prepare(S.G, L, o);
  },
  beats: [
    beat('dissent', (S) => fly(S, 'dissent', { path: 'dissent', lesson: true })),
    beat('loyal', (S) => fly(S, 'loyal', { path: 'loyal' })),
    beat('leave', async (S) => {
      // leave half way, twice: the second time round there must be nothing left of the first
      const G = S.G;
      G.left = (G.left || 0) + 1;
      if (G.left < 3) S.wait(7 + G.left * 6).then(() => G.restart());
      await fly(S, `leave ${G.left}`, { path: 'dissent', from: 'open', to: G.left < 3 ? 'coupler1' : 'open' });
    }),
    beat('quarry', (S) => fly(S, 'quarry', { path: 'loyal', from: 'quarry', to: 'quarry', shoot: true })),
    beat('tour', (S) => fly(S, 'tour', { course: 'tour' })),
    beat('picket', async (S) => {
      await fly(S, 'picket', { endless: true });
      S.end({ next: null });
    }),
    beat('wait', (S) => S.wait(1e6)),
  ],
  jobs: {
    async picket(S) {
      const r = await fly(S, 'picket', { endless: true });
      await S.jobDone({ key: 'picket', title: 'Picket', score: r.score, unit: 'points', medal: r.medal });
    },
  },
};
