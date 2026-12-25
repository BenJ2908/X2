// Who is who: builds and keeps the sculptures, and paints them for whoever asks.
import { Sculpt, paintOver } from './looks/shape.js';
import { makeRig } from './body/rig.js';
import { buildHead } from './looks/head.js';
import { weights } from './looks/parts.js';
import * as NAMED from './looks/named.js';

const NAMES = ['dunnock', 'pell', 'achterberg', 'stroud', 'ambry', 'obuya', 'caesura'];
/** Every look by name: fn(seed) -> definition. */
export const LOOKS = Object.fromEntries(NAMES.map((n) => [n, NAMED[n]]));

const cache = new Map();

/** Sculpt a definition. Returns { model, rig, head, def }. */
export function sculpt(def, detail) {
  const g = def.face;
  const rig = makeRig({ ...def.rig, face: g && { eyeX: g.eye.x, eyeY: g.eye.y, eyeZ: g.eye.z, browY: g.brow.y } });
  const K = new Sculpt({ detail });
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
    look = { ...s, geometry: paintOver(s.model, s.def.paints), tris: s.model.tris, name };
    cache.set(key, look);
  }
  return look;
}
/** The look for a new body: resolves nicknames, picks a face for people who have not been given one. */
export function castLook(G, name, o, detail) {
  return getLook(LOOKS[name] ? name : 'dunnock', o.seed ?? 0, detail);
}
