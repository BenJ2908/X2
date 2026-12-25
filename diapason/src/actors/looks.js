// Who is who: builds and keeps the sculptures, and paints them for whoever asks.
import { steps } from './body/plainer.js';
import { Sculpt, paintOver } from './looks/shape.js';
import { I, makeRig } from './body/rig.js';
import { buildHead } from './looks/head.js';
import { weights } from './looks/parts.js';
import { ambry, caesura, obuya, stroud } from './looks/choir.js';
import { achterberg, dunnock, pell } from './looks/named.js';
import { clerk, cook, gunner, medic, pilot, rigger, tuner } from './looks/crew.js';
import { officer, timpanist, verger } from './looks/company.js';
import { hush, muffler, stopper } from './looks/quiet.js';

/** Every look by name: fn(seed) -> definition. */
export const LOOKS = {
  ...{ dunnock, pell, achterberg, stroud, ambry, obuya, caesura },
  ...{ tuner, gunner, clerk, rigger, cook, pilot, medic },
  ...{ verger, officer, timpanist },
  ...{ hush, stopper, muffler },
};
export const JOBS = ['tuner', 'gunner', 'clerk', 'rigger', 'cook', 'pilot', 'medic'];
/** How many different people wear a look. Everything else comes in one. */
export const SEEDS = { tuner: 4, gunner: 4, clerk: 4, rigger: 4, cook: 3, pilot: 4, medic: 4, verger: 3, officer: 2, timpanist: 2 };

/** People with a name in story/cast.js but no sculpture of their own: which look, and who is wearing it. */
export const ALSO = {
  mabbutt: ['tuner', 3],
  teale: ['tuner', 1],
  binns: ['tuner', 2],
  wicks: ['clerk', 3],
  threlkeld: ['gunner', 0],
  merriweather: ['gunner', 1],
  bao: ['gunner', 2],
  helm: ['pilot', 1],
  signals: ['clerk', 2],
  wind: ['clerk', 1],
  hone: ['clerk', 0],
  averill: ['medic', 2],
  cobb: ['verger', 1],
  lightowler: ['verger', 2],
  pruett: ['officer', 1],
  nine: ['hush', 0],
  quiet: ['hush', 0],
  linnet: ['hush', 0],
};

const cache = new Map();
const turn = new WeakMap(); // level -> { look: how many have been handed out }

/** Sculpt a definition. Returns { model, rig, head, def }. */
export function sculpt(def, detail) {
  const g = def.face;
  const rig = makeRig({ ...def.rig, face: g && { eyeX: g.eye.x, eyeY: g.eye.y, eyeZ: g.eye.z, browY: g.brow.y } });
  const K = new Sculpt({ detail, thrift: def.thrift ?? 0.25 });
  const W = weights(rig);
  const head = g ? buildHead(K, rig, g, def.style) : null;
  def.build(K, rig, W, head?.F);
  return { model: K.finish(), rig, head, def };
}
/** Finished look: { geometry, rig, head, def, tris }. Same name, seed and detail give the same geometry. */
export function getLook(name, seed = 0, detail = 1) {
  const make = LOOKS[name];
  if (!make) return null;
  const key = `${name}|${seed}|${detail}`;
  let look = cache.get(key);
  if (!look) {
    const s = sculpt(make(seed), detail);
    look = { ...s, model: null, geometry: paintOver(s.model, s.def.paints), tris: s.model.tris, verts: s.model.verts, name, seed };
    Object.assign(look, measure(look.geometry, s.rig));
    cache.set(key, look);
  }
  return look;
}
/** Nobody is on stage: the card forgets every body, and is sent those it needs when they are next drawn. */
export function restLooks() {
  for (const look of cache.values()) {
    look.geometry.dispose();
    for (const [, g] of look.steps || []) g.dispose();
  }
}
/** front: how far the belly comes forward (folded arms have to go round it); hem: how low the coat hangs. Metres. */
function measure(g, rig) {
  const p = g.attributes.position;
  const b = g.attributes.skinIndex;
  const lo = rig.J.spine[1] + 0.02 * rig.t;
  const hi = lo + 0.17 * rig.t;
  let front = 0;
  let hem = 9;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (Math.abs(p.getX(i)) < 0.09 && y > lo && y < hi) front = Math.max(front, -p.getZ(i));
    if (b.getX(i) >= I.skFL && b.getX(i) <= I.skBR) hem = Math.min(hem, y);
  }
  return { front, hem };
}
/** Somebody has to be next: 0, 1, 2… per level and look, from the top again when a level restarts. */
function next(L, name) {
  if (!L) return 0;
  let t = turn.get(L);
  if (!t || !L.actors?.length) turn.set(L, (t = {}));
  const n = t[name] ?? 0;
  t[name] = n + 1;
  return n;
}
/**
 * The look for a new body. name: a look, a name from ALSO, or 'crew' for anybody. o.seed picks who; left out, people take turns.
 * Returns the near sculpture with `steps`, the plainer ones for the distance (body/plainer.js), or null if nobody goes by that name.
 */
export function castLook(G, name, o = {}, detail = 1) {
  const L = G.level;
  let [look, seed] = ALSO[name] || [name, undefined];
  if (o.seed !== undefined) seed = o.seed;
  if (!LOOKS[look]) {
    if (look !== 'crew') console.warn(`No look called "${name}"; sending one of the crew`);
    look = JOBS[next(L, 'crew') % JOBS.length];
  }
  const n = SEEDS[look] || 1;
  const s = (seed ?? next(L, look)) % n;
  const near = getLook(look, s, detail);
  near.steps ??= steps(near.geometry, detail ? getLook(look, s, 0).geometry : near.geometry);
  return near;
}
