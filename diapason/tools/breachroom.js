// Test room for src/world/breach.js: they come in through the north wall, are pulled out again, and the shutter drops.
//   node tools/shot.mjs --mod ../tools/breachroom.js --eval "at('cut')" --cam …     looks at one moment
//   node tools/play.mjs --mod ../../tools/breachroom.js                              plays it
import { Plan } from '../src/gfx/kit.js';
import { breachPoint, Breach } from '../src/world/breach.js';

const run = (br, o) => br.open(o);
export default {
  id: 'breach',
  start: 'start',
  ambient: [0.03, 0.028, 0.026],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-9, 9], z: [-9, 9], h: 5.6, style: 'service' });
    p.build();
    breachPoint(b, L, 'north', { cell: 'hall', at: [0, 0, -9], ry: 0 });
    L.mark('start', 0, 0, 7, 0);
    for (const x of [-5, 5]) b.inCell('hall', () => b.box('enamel', { at: [x, 0, 0], size: [2.4, 1.1, 0.8], tint: 'bottle', solid: true }));
  },
  lab(G, L) {
    const br = new Breach({}, L, 'north');
    // seconds after the start at which each picture is taken
    const T = { frost: 1.2, cut: 3.6, knock: 6.3, fall: 7.72, slam: 8.0, nose: 8.9, bloom: 9.75, open: 13 };
    window.at = (name) => {
      br.set('whole');
      if (name === 'sealed' || name === 'hole') return br.set(name) && name;
      run(br);
      // promises settle between frames, so step in small bites
      return new Promise((ok) => {
        let t = 0;
        const go = () => {
          for (let i = 0; i < 2 && t < T[name]; i++, t += 1 / 30) lab.step(1 / 30);
          t < T[name] ? setTimeout(go) : ok(name);
        };
        go();
      });
    };
  },
  async setup(S, L) {
    L.br = new Breach(S, L, 'north');
  },
  beats: [
    {
      id: 'in',
      at: 'start',
      async run(S, L) {
        S.objective('Mind the wall', null);
        await L.br.open();
        await L.br.send('a', ['hush', 'hush', 'hush']);
        await S.clear('a', { text: 'See them out' });
        await L.br.drag();
        await L.br.seal();
        await S.wait(1);
        S.end({ next: null });
      },
    },
  ],
};
