// Gun models shared by the first-person view and everyone who carries one.
// GUNS[kind] = { build(b), muzzle, left, sight, body(b), parts }
//   build(b)  the whole gun with its moving parts at rest, for a ModelBuilder (this is what characters use)
//   muzzle    where the sound comes out          left   where the other hand holds on
//   sight     the point that sits at the centre of the screen when aiming
//   body, parts   the same gun in pieces: parts[name] = { at, rot | dir, parent, build(b) }, used by the first-person view
// Gun space: metres, right-hand grip at the origin, y up, barrel along -z.
import { bellGun } from './guns/bell.js';
import { carbine } from './guns/carbine.js';
import { chorus } from './guns/chorus.js';
import { clapper } from './guns/clapper.js';
import { mortar, officer, verger } from './guns/company.js';
import { key } from './guns/key.js';
import { hush, muffler, stopper } from './guns/quiet.js';
import { reed } from './guns/reed.js';
import { shutter } from './guns/shutter.js';

/** Rotation [rx, ry, rz] for a part: either given, or the one that points its y axis along `dir`. */
export function partRot(p) {
  if (p.rot) return p.rot;
  if (!p.dir) return [0, 0, 0];
  const [x, y, z] = p.dir;
  const l = Math.hypot(x, y, z) || 1;
  return [Math.acos(y / l), Math.atan2(x, z), 0];
}
/** Do something in the space of a part, inside its parent's if it has one. */
export function inPart(b, parts, p, fn) {
  const r = partRot(p);
  const here = () => b.at({ x: p.at[0], y: p.at[1], z: p.at[2], rx: r[0], ry: r[1], rz: r[2] }, fn);
  if (p.parent) inPart(b, parts, parts[p.parent], here);
  else here();
}
const whole = (g) => ({
  ...g,
  build(b) {
    g.body(b);
    for (const p of Object.values(g.parts || {})) if (!p.fpOnly) inPart(b, g.parts, p, () => p.build(b));
  },
});

export const GUNS = {
  key: whole(key),
  carbine: whole(carbine),
  shutter: whole(shutter),
  bell: whole(bellGun),
  reed: whole(reed),
  chorus: whole(chorus),
  clapper: whole(clapper),
  // the Quiet
  hush: whole(hush),
  stopper: whole(stopper),
  muffler: whole(muffler),
  // the Vergers
  verger: whole(verger),
  officer: whole(officer),
  mortar: whole(mortar),
};
