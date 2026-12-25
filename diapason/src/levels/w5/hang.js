// Everything in Watch Five that moves, hung up afresh at every start.
import { Breach } from '../../world/breach.js';
import { placeCard } from '../../world/card.js';
import { addUse } from '../../world/script.js';
import { placeDesk } from '../../modes/strike.js';
import { placeTable } from '../../modes/command.js';
import { Car } from './lift.js';
import { Trim } from './trim.js';
import { ASTRAY, Helm } from './helm.js';
import { Signals } from './signals.js';
import { WindDesk } from './wind.js';
import { Cloth, PlotBoard } from './plot.js';
import { Manuals } from './manuals.js';
import { Chairs, People } from './people.js';
import { Live, Mood, pointOf } from './live.js';
import { tuningCollar } from '../../gfx/decks/front/organ.js';
import T from '../../story/lines/w5.js';

export function hang(S, L) {
  const was = L.W5; // what build() left: the frames
  const W = (L.W5 = { F: was.F, ante: was.ante, lift: was.lift, little: was.little, cloth: was.cloth });
  W.mood = new Mood(L, 'bridge'); // first, so that everybody is lit by what it says
  W.car = new Car(S, L, W.lift);
  W.trim = new Trim(S, L, W.F);
  W.helm = new Helm(S, L, W);
  W.signals = new Signals(S, L, W);
  W.wind = new WindDesk(S, L, W);
  W.table = placeTable(L, { frame: W.F.plot.chart });
  W.plot = new PlotBoard(S, L, W);
  W.clothy = new Cloth(S, L, W);
  W.organ = new Manuals(S, L, W);
  W.chairs = new Chairs(S, L);
  placeDesk(S.G, L, W.F.strike, { as: 'shut', tea: true });
  W.pod = new Breach(S, L, 'pod');
  S.G.weapons.stow(true); // not in here. Not until somebody else does
  collar(L, W);
  W.people = new People(S, L, W);
  bench(S, L, W);
  L.offBridge = () => {};
  // the way she lies before anybody has told you about it: not much, and nobody has mentioned it
  W.trim.put(ASTRAY.roll * 0.5, ASTRAY.pitch * 0.5);
}

/** The slide on the flat pipe, for whenever nobody is tuning it: the mode brings its own. */
function collar(L, W) {
  const c = new Live(L);
  W.collar = c.part((b) => tuningCollar(b), W.F.pipe);
}

/** There is something in the organ bench. You cannot get at it while he is sitting on it. */
function bench(S, L, W) {
  const F = W.F.organ.bench;
  const at = pointOf(F, 0.06, -0.12, 0.2);
  W.card = placeCard(S, L, at, { ry: W.F.organ.seat.ry, onFound: () => found(S, W) });
  if (W.card.use) W.card.use.off = true;
  W.card.root.visible = false;
  const free = () => {
    const a = W.people.ambry;
    return Math.hypot(a.pos.x - W.F.organ.seat.x, a.pos.z - W.F.organ.seat.z) > 0.9 && !S.G.mode;
  };
  W.benchUse = addUse(L, {
    pos: pointOf(F, 0, 0.1, 0.24),
    label: () => (W.organ.openTo ? 'Shut the lid' : 'Lift the lid of the bench'),
    reach: 2.1,
    cone: 0.8,
    keep: true,
    when: () => free() && !(W.organ.openTo && W.card.use && !W.card.use.off && W.card.leaf?.visible),
    fn: () => {
      W.organ.openTo = W.organ.openTo ? 0 : 1;
      S.sound(W.organ.openTo ? 'locker' : 'footlocker', W.F.organ.seat, { vol: 0.6 });
      W.card.root.visible = true;
      if (W.card.use) W.card.use.off = !W.organ.openTo;
    },
  });
}
async function found(S, W) {
  await S.wait(3);
  await S.until(() => !S.G.talk.now);
  const a = W.people.ambry;
  if (a.pos.y > 3 && a.pos.distanceTo(S.G.player.pos) < 14) await S.talk(T.bench_card);
}
