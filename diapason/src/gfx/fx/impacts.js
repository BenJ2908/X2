// What a shot does where it lands. The surface decides what comes off; whose shot it was decides how it sounds and looks:
// the player's notes ring, the Quiet's are swallowed, the Vergers' crack.
import { P, C, KIND, glow, kindOf } from './looks.js';
import { SHED } from './debris.js';
import { RING } from './rings.js';

/** Other names a level or a collider might use for the same stuff. */
const SAME = {
  brass: 'metal',
  steel: 'metal',
  iron: 'metal',
  copper: 'metal',
  enamel: 'enamel',
  grille: 'metal',
  mesh: 'metal',
  terrazzo: 'stone',
  plaster: 'stone',
  concrete: 'stone',
  marble: 'stone',
  brick: 'stone',
  rock: 'stone',
  walnut: 'wood',
  parquet: 'wood',
  burl: 'wood',
  oak: 'wood',
  cork: 'wood',
  carpet: 'cloth',
  velvet: 'cloth',
  canvas: 'cloth',
  leather: 'cloth',
  paper: 'cloth',
  wool: 'felt',
  ceramic: 'tile',
};
const PALE = [0.95, 0.94, 0.9];
const RED_PING = glow(C.red, 4);
const TEAL_PING = glow(C.teal, 1.5);

/** One entry per surface. ring: how much it rings. shed: what flies off. mark: what is left behind. */
const SURFACES = {
  metal: { ring: 1, sparks: 1, dust: 0, mark: 'dent', shed: 'metal', loose: 0.35 },
  enamel: { ring: 0.9, sparks: 0.7, dust: 0.6, mark: 'dent', shed: 'enamel', loose: 1.4, bits: [P.chip, 2, PALE], colour: PALE },
  stone: { ring: 0.55, sparks: 0.35, dust: 1.4, mark: 'chip', shed: 'stone', loose: 1.6, bits: [P.chip, 5, null], grit: 2 },
  wood: { ring: 0.4, sparks: 0.15, dust: 0.8, mark: 'split', shed: 'wood', loose: 2, bits: [P.sliver, 6, null], colour: [0.5, 0.34, 0.2] },
  cloth: { ring: 0, sparks: 0, dust: 1.1, mark: 'scuff', shed: null, loose: 0, bits: [P.thread, 3, null], colour: [0.42, 0.36, 0.33] },
  glass: { ring: 0.9, sparks: 0.3, dust: 0.3, mark: 'crack', shed: 'glass', loose: 2.4, bits: [P.spray, 8, null], colour: [0.8, 0.9, 0.88] },
  rubber: { ring: 0.15, sparks: 0, dust: 0.4, mark: 'scuff', shed: 'rubber', loose: 0.6, bits: [P.crumb, 5, null], colour: [0.12, 0.12, 0.12] },
  felt: { ring: 0, sparks: 0, dust: 0.6, mark: 'scuff', shed: 'felt', loose: 0.5, bits: [P.lint, 5, null], colour: [0.2, 0.2, 0.36] },
  tile: { ring: 0.8, sparks: 0.3, dust: 1, mark: 'crack', shed: 'tile', loose: 2, bits: [P.chip, 4, PALE], colour: PALE, grit: 1 },
  foam: { ring: 0, sparks: 0, dust: 0.8, mark: 'scuff', shed: 'foam', loose: 1.2, bits: [P.crumb, 5, [2.6, 2.6, 2.8]], colour: [0.3, 0.3, 0.33] },
};
export const surfaceOf = (name) => SURFACES[name] || SURFACES[SAME[name]] || SURFACES.metal;

/** The entry point. hit comes from combat; kind is the name of the shot. */
export function impact(fx, hit, name) {
  const k = kindOf(name);
  const h = fx.hit;
  h.x = hit.x;
  h.y = hit.y;
  h.z = hit.z;
  // a shot that starts inside something has no normal worth using
  const l = Math.hypot(hit.nx, hit.ny, hit.nz) || 0;
  h.nx = l ? hit.nx / l : 0;
  h.ny = l ? hit.ny / l : 1;
  h.nz = l ? hit.nz / l : 0;
  h.wait = KIND[name] && hit.t ? Math.min(0.05, hit.t / 400) : 0;
  h.still = !!(hit.actor || hit.target || hit.c?.dyn || hit.c?.move);
  if (hit.player) return;
  fx.at(h.x + h.nx * 0.12, h.y + h.ny * 0.12, h.z + h.nz * 0.12);
  fx.p.delay = h.wait;
  if (name === 'chorus') return touch(fx, h, k, hit.actor);
  if (hit.actor) return body(fx, h, k, hit);
  if (k.team === 'wool') return muffled(fx, h, k);
  surface(fx, h, k, surfaceOf(hit.surf));
}

/** Rings in the plane of whatever was hit. */
function pings(fx, h, k, amount) {
  if (amount <= 0) return;
  const e = (0.55 + k.power * 0.45) * (0.5 + amount * 0.5);
  const col = k.team === 'lacquer' ? RED_PING : k.ping;
  const x = h.x + h.nx * 0.012;
  const y = h.y + h.ny * 0.012;
  const z = h.z + h.nz * 0.012;
  fx.r.put(RING.ping, x, y, z, h.nx, h.ny, h.nz, 0.02, 0.2 * e, 0.011, 0.24, col, 0.5 * amount, 0, 2.8, h.wait);
  if (k.power < 0.8) return;
  fx.r.put(RING.ping, x, y, z, h.nx, h.ny, h.nz, 0.01, 0.36 * e, 0.007, 0.42, k.faint, 0.3 * amount, 0, 2.2, h.wait + 0.045);
}

function surface(fx, h, k, s) {
  const { p } = fx;
  const { x, y, z, nx, ny, nz } = h;
  const e = k.power;
  const red = k.team === 'lacquer';
  const q = 0.75 + e * 0.35;
  pings(fx, h, k, s.ring);
  p.scale = q;
  p.put(P.flash, x + nx * 0.03, y + ny * 0.03, z + nz * 0.03, 0, 0, 0);
  if (s.sparks) {
    p.spray(P.splash, 4 * s.sparks * q, x, y, z, nx, ny, nz, 0.85, 3, 8);
    p.spray(red ? P.redspark : P.spark, (red ? 9 : 7) * s.sparks * e, x, y, z, nx, ny, nz, 0.8, 1.6, 6);
  }
  if (s.bits) {
    p.tint(s.bits[2]);
    p.spray(s.bits[0], s.bits[1] * e, x, y, z, nx, ny, nz, 0.75, 0.9, 3.6);
    p.tint(null);
  }
  if (s.dust) {
    p.tint(s.colour ? tinted(s.colour) : null);
    p.spray(P.dust, 1.6 * s.dust * e, x, y, z, nx, ny, nz, 0.45, 0.8, 2.6);
    p.spray(P.puffet, 2 * s.dust, x, y, z, nx, ny, nz, 0.9, 0.6, 2);
    p.tint(null);
  }
  if (s.grit) p.spray(P.grit, s.grit * e, x, y, z, nx, ny, nz, 0.6, 1, 3);
  if (s.shed) fx.shed(SHED[s.shed], s.loose * e, x, y, z, nx, ny, nz, 0.7, 1, 3.4, h.wait);
  if (red && Math.random() < 0.4) fx.shed(SHED.lacquer, 1, x, y, z, nx, ny, nz, 0.7, 1, 3, h.wait);
  if (!h.still) {
    fx.mark(s.mark, h, q, s.sparks || s.ring > 0.5 ? k.heat : null, 6);
    if (k.figure && s.ring > 0.3) fx.mark('figure', h, k.figure / 0.3, k.heat, 2.4, 9);
  }
  fx.light(x + nx * 0.25, y + ny * 0.25, z + nz * 0.25, red ? 0xff5a26 : 0xffc078, 1.6 + e * 1.6, 3.5, 0.06);
}
const DUST_IS = P.dust.hot;
const scratch = [1, 1, 1];
/** Particle styles already have a dust colour; this turns it into the wanted one. */
function tinted(c) {
  for (let i = 0; i < 3; i++) scratch[i] = c[i] / DUST_IS[i];
  return scratch;
}

/** The Quiet's shots do not ring. The surface goes dark, breathes out some felt, and that is all. */
function muffled(fx, h, k) {
  const { p } = fx;
  const { x, y, z, nx, ny, nz } = h;
  const e = k.power;
  p.scale = 0.7 + e * 0.4;
  fx.r.put(RING.thud, x + nx * 0.015, y + ny * 0.015, z + nz * 0.015, nx, ny, nz, 0.04, 0.24 + e * 0.16, 0.035, 0.5, TEAL_PING, 1, 0, 3, h.wait);
  p.spray(P.hushpuff, 3 + e * 2, x, y, z, nx, ny, nz, 0.95, 0.5, 2);
  p.spray(P.lint, 3 + e * 2.5, x, y, z, nx, ny, nz, 0.9, 0.8, 2.6);
  p.spray(P.seed, 3 * e, x, y, z, nx, ny, nz, 1, 0.6, 2.2);
  if (Math.random() < 0.3 * e) fx.shed(SHED.felt, 1, x, y, z, nx, ny, nz, 0.7, 0.7, 1.8, h.wait);
  if (!h.still) fx.mark('felt', h, 0.75 + e * 0.4, C.teal, 5);
  fx.light(x + nx * 0.3, y + ny * 0.3, z + nz * 0.3, 0x35e0c4, 1.2 * e, 3, 0.07);
}

/** Somebody was hit. */
function body(fx, h, k, hit) {
  const a = hit.actor;
  if (a.team === 'quiet') return hit.part === 'shield' ? baffled(fx, h, k) : empty(fx, h, k, hit.part);
  if (a.team === 'verger') return lacquered(fx, h, k, hit.part);
  if (a.surf && a.surf !== 'cloth') return surface(fx, h, k, surfaceOf(a.surf));
  const { p } = fx;
  p.spray(P.down, 2, h.x, h.y, h.z, h.nx, h.ny, h.nz, 0.8, 0.5, 1.6);
  p.spray(P.splash, 2 * k.power, h.x, h.y, h.z, h.nx, h.ny, h.nz, 0.9, 2, 5);
}
/** There is nobody in the suit. It is packed with kapok, and some of it comes out. */
function empty(fx, h, k, part) {
  const { p } = fx;
  const { x, y, z, nx, ny, nz } = h;
  const e = Math.min(2, k.power);
  const wool = k.team === 'wool';
  p.scale = 0.8 + e * 0.25;
  p.spray(P.fluff, 3 + e * 4, x, y, z, nx, ny + 0.25, nz, 0.8, 0.9, 3.2);
  p.spray(P.lint, 1 + e * 2, x, y, z, nx, ny + 0.1, nz, 0.9, 0.8, 2.6);
  p.spray(P.down, 1.5 + e, x, y, z, nx, ny, nz, 0.7, 0.6, 2);
  p.spray(P.thread, e, x, y, z, nx, ny, nz, 0.9, 0.8, 2);
  if (e > 1.1) fx.shed(SHED.stuffing, 1, x, y, z, nx, ny, nz, 0.6, 1, 2.4, h.wait);
  if (!wool) {
    p.put(P.wink, x, y, z, 0, 0, 0);
    fx.r.put(RING.hoop, x + nx * 0.05, y + ny * 0.05, z + nz * 0.05, nx, ny, nz, 0.03, 0.13 + e * 0.05, 0.014, 0.24, k.ping, 0.2, 0, 2.4, h.wait);
  }
  if (part === 'head') {
    // the one glass eye
    p.tint(C.teal);
    p.spray(P.spray, 5, x, y, z, nx, ny, nz, 0.9, 1.5, 4.5);
    p.tint(null);
    p.spray(P.seed, 4, x, y, z, nx, ny, nz, 1, 0.8, 2.6);
  } else if (part === 'tank') {
    p.spray(P.steam, 5, x, y, z, nx, ny + 0.3, nz, 0.3, 2.5, 4.5);
    p.spray(P.spark, 5 * e, x, y, z, nx, ny, nz, 0.8, 2, 5);
  }
}
/** A shot into a quilted shield: a dull thump, and it stays there. The eye should say "that did nothing". */
function baffled(fx, h, k) {
  const { p } = fx;
  const { x, y, z, nx, ny, nz } = h;
  fx.r.put(RING.thud, x + nx * 0.03, y + ny * 0.03, z + nz * 0.03, nx, ny, nz, 0.03, 0.2 + k.power * 0.06, 0.03, 0.3, C.indigo, 1, 0, 3, h.wait);
  p.spray(P.lint, 2, x, y, z, nx, ny, nz, 0.9, 0.6, 1.8);
  p.spray(P.hushpuff, 2, x, y, z, nx, ny, nz, 0.9, 0.4, 1.2);
}
/** Lacquered armour over a greatcoat. It strikes sparks, and now and then a button goes. */
function lacquered(fx, h, k, part) {
  const { p } = fx;
  const { x, y, z, nx, ny, nz } = h;
  const e = Math.min(2, k.power);
  p.scale = 0.85 + e * 0.2;
  p.put(P.flash, x, y, z, 0, 0, 0);
  p.spray(P.splash, 4, x, y, z, nx, ny, nz, 0.9, 3, 8);
  p.spray(P.spark, 5 + 5 * e, x, y, z, nx, ny + 0.2, nz, 0.8, 1.8, 5.5);
  p.spray(P.puffet, 2, x, y, z, nx, ny, nz, 0.8, 0.5, 1.6);
  fx.r.put(RING.ping, x + nx * 0.04, y + ny * 0.04, z + nz * 0.04, nx, ny, nz, 0.02, 0.15 + e * 0.06, 0.009, 0.2, k.ping, 0.4, 0, 2.6, h.wait);
  fx.shed(SHED.lacquer, 0.6 + e, x, y, z, nx, ny, nz, 0.7, 1, 3, h.wait);
  if (part === 'head') p.spray(P.spray, 5, x, y, z, nx, ny, nz, 0.9, 1.4, 4);
  if (Math.random() < 0.12 + e * 0.16) {
    fx.shed(SHED.button, 1, x, y, z, nx, ny + 0.7, nz, 0.5, 2.2, 3.6, h.wait, true);
    fx.say('button_ting', x, y, z, 0.35, 0.3);
  }
  fx.light(x + nx * 0.3, y + ny * 0.3, z + nz * 0.3, 0xffb070, 1.4 + e, 3, 0.05);
}

/** Where a held chord rests. Called many times a second, so each call adds only a little. */
function touch(fx, h, k, actor) {
  const { p } = fx;
  const { x, y, z, nx, ny, nz } = h;
  p.spray(P.glint, 1.6, x, y, z, nx, ny, nz, 1, 1, 3.4);
  p.spray(P.splash, 1.4, x, y, z, nx, ny, nz, 1.1, 2, 6);
  p.put(P.wink, x + nx * 0.02, y + ny * 0.02, z + nz * 0.02, 0, 0, 0);
  if (fx.p.now - fx.touched < 0.09) return;
  fx.touched = fx.p.now;
  fx.r.put(RING.ping, x + nx * 0.012, y + ny * 0.012, z + nz * 0.012, nx, ny, nz, 0.02, 0.16, 0.01, 0.26, k.ping, 0.2, 0, 1.6);
  if (actor) p.spray(actor.team === 'quiet' ? P.fluff : P.spark, 1.5, x, y, z, nx, ny, nz, 0.9, 0.8, 2.6);
  else if (!h.still && Math.random() < 0.25) fx.mark('burn', h, 0.3, k.heat, 3, 7);
  fx.light(x + nx * 0.3, y + ny * 0.3, z + nz * 0.3, 0xffb060, 2, 4, 0.12);
}
