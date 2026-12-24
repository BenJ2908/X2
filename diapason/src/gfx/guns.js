// Gun models shared by the first-person view and everyone who carries one.
// GUNS[kind] = { build(b), muzzle, left, sight, body(b), parts }
//   build(b)  the whole gun with its moving parts at rest, for a ModelBuilder (this is what characters use)
//   muzzle    where the sound comes out          left   where the other hand holds on
//   sight     the point that sits at the centre of the screen when aiming
//   body, parts   the same gun in pieces: parts[name] = { at, rot | dir, build(b) }, used by the first-person view
// Gun space: metres, right-hand grip at the origin, y up, barrel along -z.
import { carbine } from './guns/carbine.js';
import { clapper } from './guns/clapper.js';
import { key } from './guns/key.js';
import { shutter } from './guns/shutter.js';

/** Rotation [rx, ry, rz] for a part: either given, or the one that points its y axis along `dir`. */
export function partRot(p) {
  if (p.rot) return p.rot;
  if (!p.dir) return [0, 0, 0];
  const [x, y, z] = p.dir;
  const l = Math.hypot(x, y, z) || 1;
  return [Math.acos(y / l), Math.atan2(x, z), 0];
}
const whole = (g) => ({
  ...g,
  build(b) {
    g.body(b);
    for (const p of Object.values(g.parts || {})) {
      if (p.fpOnly) continue;
      const r = partRot(p);
      b.at({ x: p.at[0], y: p.at[1], z: p.at[2], rx: r[0], ry: r[1], rz: r[2] }, () => p.build(b));
    }
  },
});

export const GUNS = {
  key: whole(key),
  carbine: whole(carbine),
  shutter: whole(shutter),
  clapper: whole(clapper),
};
