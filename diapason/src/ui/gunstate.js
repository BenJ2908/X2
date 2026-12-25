// One place that knows how to read the weapons system, so the crosshair, the rack and the touch buttons agree.
import { clamp } from '../core/util.js';

const state = {
  name: null, // key of the gun in hand, or null
  label: '',
  mag: 0,
  size: 0,
  spare: 0,
  endless: false,
  uses: 'none', // 'pins' | 'heat' | 'none'
  heat: 0,
  spread: 0,
  winding: false, // reloading
  up: false, // hands are visible and ready
  aiming: 0,
  scoped: false, // eye to the telescope
  idle: false, // a hands-on mode is running (set by the HUD)
  clappers: 0,
  hasClappers: false,
  ring: 1, // 0..1, ready at 1
  hasRing: true,
  list: [],
};
const LABELS = {
  key: 'Pitch key',
  carbine: 'Pressure carbine',
  shutter: 'Shutter gun',
  bell: 'Bell-caster',
  reed: 'Long reed',
  chorus: 'Chorus',
};
export const gunLabel = (G, name) => G.weapons?.def?.(name)?.label || LABELS[name] || name || '';

/** Refreshed in place: read it, do not keep it. */
export function readGun(G) {
  const W = G.weapons;
  const s = state;
  const name = W?.cur || null;
  const d = (name && W.def?.(name)) || {};
  const a = (name && W.ammo?.[name]) || null;
  s.name = name;
  s.label = gunLabel(G, name);
  s.size = d.mag || 0;
  s.mag = a?.mag ?? 0;
  s.spare = a?.spare ?? 0;
  s.endless = a?.spare === Infinity;
  s.uses = d.heat ? 'heat' : s.size > 0 && a ? 'pins' : 'none';
  s.heat = clamp(W?.heat || 0);
  s.spread = W?.spread || 0;
  s.winding = !!(W?.reloading ?? W?.reload > 0);
  s.up = !!W?.visible;
  s.aiming = G.player?.aiming || 0;
  s.scoped = !!W?.scoped;
  s.clappers = W?.grenades ?? 0;
  s.hasClappers = !!W?.hasClappers || s.clappers > 0;
  s.hasRing = W?.hasRing !== false;
  s.ring = clamp(W?.ringReady ?? 1);
  s.list = Array.isArray(W?.list) ? W.list : [];
  return s;
}
