// An engine is lit indoors. Three clamps, one tender, one shutter; then nobody says anything for a while.
import T from '../../story/lines/w2.js';
import { Mover } from '../../world/mover.js';
import { Siege, one } from './siege.js';
import { LIP } from './map.js';

export const close = {
  id: 'close',
  at: 'booth-door',
  async run(S, L) {
    const W = L.w2;
    const { hers } = W;
    W.T = T;
    S.G.weapons.stow(false);
    S.alert('red');
    S.music('fight');
    W.slip();
    let off = 0;
    const siege = (W.siege ||= new Siege(S, L, W));
    siege.on = true;
    const said = [T.close_one, T.close_two, T.close_three];
    hers.board();
    const talk = S.talk(T.close.slice(0, 2));
    await S.wait(2.5);
    hers.start((n) => {
      off = n;
      S.talk(said[n - 1]);
      W.coats.rock(0.5);
      if (n < 3) siege.wave([['hush', 'hush'], ['hush', 'hush', 'tick']][n - 1], 0.8);
    });
    await talk;
    S.talk(T.close.slice(2));
    siege.wave(['hush', 'hush'], 1);
    for (const c of hers.clamps) S.G.hud.marker(`clamp${c.i}`, () => (c.on ? c.at : null), { minor: true });
    S.objective('Shoot the three clamps off the rail.', () => hers.clamps.find((c) => c.on)?.at, { kind: 'shoot', up: 0, note: '0 of 3' });
    S.nag(T.close_idle, 18);
    let told = 0;
    S.until(() => {
      if (off !== told && off < 3) S.G.hud.objective('Shoot the three clamps off the rail.', `${(told = off)} of 3`);
      return off >= 3;
    });
    await S.until(() => off >= 3);
    S.done();
    await S.wait(0.7);
    await shove(S, L, W);
  },
  skip(S, L) {
    const W = L.w2;
    W.whale.gone();
    for (const c of W.whale.cols) L.phys.remove(c);
    W.whale.cols.length = 0;
    W.hers.park();
    for (const s of W.shutters) s.put(0, 0);
    W.home[1] = true;
    W.wicks.warp(L.marks.get('spot'), 0.5);
    W.wicks.set('idle');
    S.alert('green');
  },
};

/** Down the hall at head height, into the tender with the bow, and out with it, tail first, through its own door. */
async function shove(S, L, W) {
  const { hers, whale, shutters } = W;
  W.trouble.tidy();
  for (const g of ['ramp', 'rails', 'gallery']) for (const e of S.groups.get(g) || []) e.o.keep = false;
  await hers.dash(whale.nose - 0.6);
  S.sound('impact_felt', whale.pos, { vol: 1, range: 120, rate: 0.5 });
  S.sound('explosion_far', whale.pos, { vol: 0.8, range: 160 });
  S.shake(0.5);
  W.coats.rock(1);
  S.G.fx?.burst?.('dust', { x: 0, y: 1, z: LIP }, { r: 5 });
  spill(S, W);
  shutters[1].glide(1, 1, 0.8);
  whale.shove(11);
  S.talk(T.close_push);
  S.until(() => {
    if (whale.state === 'out' && hers.state === 'push') whale.v = hers.v;
    return hers.state !== 'push';
  });
  await hers.push(9.5, -47.4);
  whale.v = 15;
  // what is left of them would rather not be here
  for (const g of ['ramp', 'rails', 'gallery']) for (const e of S.groups.get(g) || []) if (!e.down && !e.dead) e.hurt({ dmg: 9999, kind: 'blast' });
  await S.until(() => whale.nose < -52.5);
  // and down it comes
  const s = shutters[1];
  await s.glide(0, 0.1, 0.62, 'fall');
  s.put(0, 0);
  W.home[1] = true;
  S.sound('shutter_big', { x: 0, y: 4, z: -49 }, { vol: 1, range: 200, rate: 0.7 });
  S.sound('breach_slam', { x: 0, y: 1, z: -49 }, { vol: 1, range: 200 });
  S.shake(0.7);
  W.coats.rock(1.2);
  S.G.fx?.burst?.('dust', { x: 0, y: 0.1, z: -48 }, { r: 6 });
  S.music('silence');
  hers.ship.burn(0);
  hers.loop?.stop?.(1.4);
  hers.state = 'parked';
  S.alert('green');
  await quiet(S, L, W);
}

/** One of those who were waiting falls out of it, on to the ramp marks. Its lamp stays on. */
function spill(S, W) {
  const e = one(S, 'last', 'hush', { x: 1.4, y: 1.1, z: -31, yaw: 0.4 }, { keep: true, silent: true, asleep: true, drops: false });
  e.hurt({ dmg: 9999, kind: 'blast', dir: { x: 0.25, y: 0.35, z: 0.9 }, push: 7, from: { x: 0, y: 1, z: -36 }, part: 'body' });
  W.last = { e, on: 1 };
  let t = 0;
  S.until(() => {
    const u = e.body?.u?.uGlow;
    if (!u || (t += 1 / 60) < 1) return !u;
    // like a wireless with a loose valve
    const k = W.last.on;
    u.value = k * (0.75 + 0.2 * Math.sin(t * 7) + (Math.sin(t * 31) > 0.93 ? -0.5 : 0));
    return k <= 0;
  });
}

/** Nothing. Then one spanner makes up its mind. */
async function quiet(S, L, W) {
  W.wicks.getUp?.();
  W.wicks.goTo({ x: 6.2, y: 0, z: -23.6 }, { near: 0.8 });
  await S.wait(3.4);
  const m = new Mover(L, {
    at: [4.9, 0.95, -20.1],
    build: (b) => {
      b.box('steel', { at: [0, 0, 0], size: [0.34, 0.03, 0.05], bevel: 0.01 });
      for (const e of [-1, 1]) b.box('steel', { at: [e * 0.17, 0, 0], size: [0.08, 0.035, 0.11], bevel: 0.012 });
    },
  });
  await m.moveTo([5.4, 0.02, -19.7], 0.42, { ease: 'fall', ry: 2 });
  S.sound('metal_crash', m.pos, { vol: 0.9, range: 120, rate: 1.7 });
  await S.wait(0.35);
  S.sound('click', m.pos, { vol: 0.6, range: 60 });
  await S.wait(2);
  await plug(S, L, W);
}

/** One of them is still talking. */
async function plug(S, L, W) {
  const { wicks, last } = W;
  const at = last.e.pos;
  const P = S.G.player.pos;
  S.sound('radio_on', at, { vol: 0.5, range: 60 });
  S.objective('See who is still talking.', at, { up: 0.9 });
  const beside = wicks.goTo({ x: at.x + 0.9, y: 0, z: at.z + 0.5 }, { near: 0.5 });
  await S.until(() => Math.hypot(P.x - at.x, P.z - at.z) < 6.5);
  S.done();
  // it says its piece; he listens to that much of it, and then sees to it
  await S.talk(T.close_empty.slice(0, 1));
  await Promise.race([beside, S.wait(3)]);
  wicks.face?.(at);
  wicks.emote?.('kneel');
  await S.wait(0.5);
  last.on = 0;
  S.sound('radio_off', at, { vol: 0.9, range: 50 });
  await S.talk(T.close_empty.slice(1));
}

// ---- the paperwork ---------------------------------------------------------------------------------------------------------------------

export const sign = {
  id: 'sign',
  at: 'spot',
  save: false,
  async run(S, L) {
    const W = L.w2;
    S.G.weapons.stow(true);
    S.alert('green');
    S.music('calm');
    const at = { x: 4.4, y: 0.99, z: -20.4 };
    W.wicks.goTo({ x: 5.6, y: 0, z: -21.6 }, { near: 0.6 });
    W.form.lay(at.x, at.y, at.z, 0.3);
    W.form.sign(0);
    await S.talk(T.sign);
    S.nag(T.sign_idle, 14);
    await S.use({ at, label: 'Sign for everything', text: 'Sign for everything.', hold: 1.3, reach: 2.6, cone: 0.4, sound: 'stamp', onHold: (k) => W.form.sign(k) });
    W.form.sign(1);
    await S.wait(0.4);
    W.form.countersign();
    S.sound('stamp', at, { vol: 0.8 });
    await S.talk(T.sign_done);
    S.end({ next: 'hub', rank: 2 });
  },
};
