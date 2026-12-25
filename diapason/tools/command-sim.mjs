// Plays the command table without a page, hundreds of times, to see whether it is fair.
//   node tools/command-sim.mjs [games=200] [--all] [--static] [--log skill [shift [seed]]]
// idle never touches anything; "fixed" sets the wind once and leaves it (with and without calling the guns); the rest play.
import { Battle } from '../src/modes/command/battle.js';
import { Pilot } from '../src/modes/command/pilot.js';

const args = process.argv.slice(2);
const GAMES = +(args.find((a) => /^\d+$/.test(a)) || 200);
const DT = 1 / 20;
const HAND = 0.8; // seconds to move a slider or to tap two things, during which nobody thinks about anything else

/** One whole battle, trying each phase again until it is won or six tries have gone. */
export function play(make, { hard = 1, seed = 0, phases, tries = 6, log } = {}) {
  const b = new Battle({ hard, seed: `g${seed}`, phases });
  const p = make && make(b, `p${seed}`);
  const first = []; // was each phase won first time?
  let acts = 0;
  let fails = 0;
  let held = null; // what the hand is on its way to do
  let busy = 0;
  b.start(0);
  for (let n = 0; n < 60000; n++) {
    b.step(DT);
    if (!held) {
      const thought = p?.next(DT);
      if (thought) held = { ...thought };
      busy = HAND;
    }
    const a = held && (busy -= DT) <= 0 ? held : null;
    if (a) {
      held = null;
      acts++;
      if (a.do !== 'order' || b.contacts.includes(a.c)) p.apply(a);
      if (log)
        console.log(
          '   ',
          b.t.toFixed(1),
          a.do,
          a.do === 'give'
            ? `${['guns', 'shutters', 'repair', 'trim'][a.use]} ${a.n} -> ${b.wind}`
            : a.do === 'order'
              ? `${a.b.word} on ${a.c.kind} ${a.c.id}`
              : a.d?.name || '',
        );
    }
    for (const e of b.take()) {
      if (log && !['shot', 'hit', 'contact', 'lamp', 'ship', 'aim', 'free'].includes(e.what))
        console.log(
          b.t.toFixed(1),
          e.what,
          JSON.stringify(e, (k, v) => (k === 'c' || k === 'b' || k === 'thing' || k === 'what' ? undefined : v)),
        );
      if (e.what === 'phase_won') first[e.index] = b.ease === 0;
    }
    if (b.over === 'won') break;
    if (b.over === 'failed') {
      first[b.index] = false;
      if (++fails >= tries) break;
      b.retry();
    } else if (b.done) b.next();
  }
  return {
    won: b.over === 'won',
    first,
    fails,
    lost: b.lost.length,
    stars: b.over === 'won' ? b.stars : 0,
    time: b.time,
    acts,
    index: b.index,
    clean: b.over === 'won' && !fails,
  };
}
export function many(name, make, o = {}) {
  const N = o.games || GAMES;
  const R = Array.from({ length: N }, (_, i) => play(make, { ...o, seed: i }));
  const pct = (f) => `${Math.round((R.filter(f).length / N) * 100)}%`.padStart(5);
  const avg = (f) => R.reduce((n, r) => n + f(r), 0) / N;
  const ph = [0, 1, 2].map((i) => pct((r) => r.first[i])).join('');
  const s = [1, 2, 3].map((k) => pct((r) => r.stars === k)).join('');
  console.log(
    `${name.padEnd(26)} clean ${pct((r) => r.clean)}  in six ${pct((r) => r.won)}  phases${ph}  lost ${avg((r) => r.lost).toFixed(1)}  stars${s}  fails ${avg((r) => r.fails).toFixed(2)}  ${avg((r) => r.time).toFixed(0)} s  ${(
      avg((r) => r.time) /
      Math.max(
        1,
        avg((r) => r.acts),
      )
    ).toFixed(1)} s/act`,
  );
  return R;
}
const fixed = (w, marks) => (b, seed) => new Pilot(b, { seed, fixed: w, marks, skill: 0.7 });
const hand = (skill) => (b, seed) => new Pilot(b, { seed, skill });

const at = args.indexOf('--log');
if (at >= 0) console.log(play(+args[at + 1] < 0 ? null : hand(+args[at + 1]), { log: true, hard: +(args[at + 2] ?? 1), seed: +(args[at + 3] ?? 1) }));
else if (args.includes('--static')) {
  // every split of twelve, in steps of two and three, to look for one that never needs touching
  const out = [];
  for (let g = 0; g <= 12; g++) for (let s = 0; s <= 12 - g; s++) for (let r = 0; r <= 12 - g - s; r++) out.push([g, s, r, 12 - g - s - r]);
  const N = Math.min(GAMES, 40);
  for (const marks of [false, true]) {
    const T = out.map((w) => {
      const R = Array.from({ length: N }, (_, i) => play(fixed(w, marks), { seed: i, tries: 1 }));
      return { w, clean: R.filter((r) => r.clean).length / N, stars: R.reduce((n, r) => n + r.stars, 0) / N };
    });
    T.sort((a, b) => b.clean - a.clean || b.stars - a.stars);
    console.log(marks ? 'set once, guns called by hand:' : 'set once, never touched again:');
    for (const t of T.slice(0, 8)) console.log(`  ${t.w.join('-').padEnd(12)} wins ${Math.round(t.clean * 100)}%  stars ${t.stars.toFixed(2)}`);
    console.log(`  median of ${T.length} splits: ${Math.round(T[T.length >> 1].clean * 100)}%`);
  }
} else if (import.meta.url === `file://${process.argv[1]}`) {
  for (const hard of args.includes('--all') ? [1, 0, 2] : [1]) {
    console.log(['DAY', 'EVENING', 'GRAVEYARD'][hard]);
    many('idle', null, { hard });
    many('guns 12', fixed([12, 0, 0, 0], false), { hard });
    many('guns 12, called', fixed([12, 0, 0, 0], true), { hard });
    many('6-3-2-1', fixed([6, 3, 2, 1], false), { hard });
    many('6-0-4-2, called', fixed([6, 0, 4, 2], true), { hard });
    many('clumsy (0.15)', hand(0.15), { hard });
    many('ordinary (0.45)', hand(0.45), { hard });
    many('good (0.7)', hand(0.7), { hard });
    many('sharp (1.0)', hand(1), { hard });
  }
}
