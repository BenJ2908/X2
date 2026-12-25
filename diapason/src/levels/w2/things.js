// Everything on the deck that moves or can be worked. L.w2 holds it all: setup() builds it fresh at every start, and the beats and
// their skips put it the way it should be.
import { Mover } from '../../world/mover.js';
import { Wheel } from '../../world/toys.js';
import { placeCard } from '../../world/card.js';
import { slice, specks, thin } from '../../world/slices.js';
import { Chest } from '../../modes/valves.js';
import { Crane } from '../../modes/crane.js';
import { Car } from './shaft.js';
import { Coats, Hers } from './cutters.js';
import { Daylight, Shutter } from './shutters.js';
import { Fort } from './fort.js';
import { Whale } from './whale.js';
import { Form } from './form.js';
import { people } from './people.js';
import { Trouble } from './trouble.js';
import { CHEST, CRANKS, NAMES, RUN, WALK } from './map.js';

export function hang(S, L) {
  const W = (L.w2 = { S, L, home: [false, false, false] });
  W.car = new Car(L);
  W.form = new Form(L, W.car);
  // One and Two stand open with their blades level; Three is stuck half way, and crooked
  W.shutters = [0, 1, 2].map((i) => new Shutter(L, i, i === 2 ? { up: 0.34, open: 0.55, crook: 1 } : {}));
  W.day = new Daylight(L, W.shutters);
  W.wheels = CRANKS.map(([x, z], i) => wheel(L, W, i, x, z));
  W.chest = new Chest(L, {
    at: CHEST,
    ry: -Math.PI / 2,
    size: [4, 3],
    seed: 'hazard',
    labels: ['SHUTTER\nTHREE'],
    others: ['LAVATORIES', 'TEA URN'],
    title: 'SWELL WIND',
  });
  W.coats = new Coats(L);
  W.hers = new Hers(L);
  W.crane = S.crane = new Crane(L, { rail: [[RUN.x, RUN.y, RUN.z0], [RUN.x, RUN.y, RUN.z1]], load: 'cutter', start: 0.1 }); // prettier-ignore
  W.whale = new Whale(L);
  W.fort = new Fort(L); // out of sight until they dig in, but made now: later it would be a hitch
  placeCard(S, L, [WALK.x + 0.9, WALK.y + 0.02, WALK.z1 - 1.9], { ry: 0.6 });
  W.trouble = new Trouble(L, W);
  W.spanner = new Mover(L, { at: [4.766, 0.922, -20.231], ry: -1.27, build: spanner });
  people(S, L, W);
  lighten(L, W);
  return W;
}

/** On the edge of the bench with HANDLES, ASSORTED on it. It has been there for years. It is about to have an afternoon. */
function spanner(b) {
  b.box('steel', { at: [0, 0, 0], size: [0.34, 0.03, 0.05], bevel: 0.01 });
  for (const e of [-1, 1]) {
    b.box('steel', { at: [e * 0.18, 0, 0.032], size: [0.09, 0.035, 0.036], bevel: 0.012 });
    b.box('steel', { at: [e * 0.18, 0, -0.032], size: [0.09, 0.035, 0.036], bevel: 0.012 });
    b.box('steel', { at: [e * 0.15, 0, 0], size: [0.04, 0.035, 0.09], bevel: 0.012 });
  }
}

/** A hall this long is half behind you, and nobody can see a rivet at the far end of it. */
function lighten(L, W) {
  slice(L, 'deck');
  thin(W.coats.root, { edge: 0.34, far: 20 });
  const all = L.things.filter((t) => t.root && t !== W.fort); // the fort has no size yet
  for (const t of all) if (t !== W.coats) thin(t.root);
  specks(L, all);
  for (const s of W.shutters) thin(s.root, { edge: 0.25, far: 12 });
}

function wheel(L, W, i, x, z) {
  const s = W.shutters[i];
  const w = new Wheel(L, {
    at: [x, 1.12, z + 0.24],
    r: 0.44,
    turns: 7,
    hold: 9,
    label: `Crank Shutter ${NAMES[i]} down`,
    reach: 2.4,
    onTurn: (k) => W.onCrank?.(i, k, s),
    onDone: () => W.onHome?.(i),
  });
  w.use.off = true;
  return w;
}

/** The lift is at the bottom, open, and the form is signed. */
export function arrived(L, W) {
  W.car.set(0, 1);
  W.form.sign(1);
  const d = L.doors.get('lift');
  d.unlock();
  d.force(true);
  W.her.warp(L.marks.get('chest-her'), L.marks.get('chest-her').yaw);
  W.her.set('idle');
}
