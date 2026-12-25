// An engine is lit indoors. Three clamps, one tender, one shutter; then nobody says anything for a while.
import T from '../../story/lines/w2.js';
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
    S.alert('amber');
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
      S.hush();
      S.talk(said[n - 1]);
      W.coats.rock(0.5);
      if (n < 3)
        siege.wave(
          [
            ['hush', 'hush'],
            ['hush', 'hush', 'tick'],
          ][n - 1],
          0.8,
        );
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
    W.back(true);
    S.alert('green');
  },
};

/** Down the hall at head height, into the tender with the bow, and out with it, tail first, through its own door. */
async function shove(S, L, W) {
  const { hers, whale, shutters } = W;
  W.trouble.tidy();
  const film = S.camera(FILM(W));
  await S.wait(1.5);
  await hers.dash(whale.nose - 0.3);
  thump(S, W);
  shutters[1].glide(1, 1, 0.8);
  await lean(S, W);
  whale.press = 0;
  whale.v = 15;
  // what is left of them would rather not be here
  for (const g of ['ramp', 'rails', 'gallery']) for (const e of S.groups.get(g) || []) if (!e.down && !e.dead) e.hurt({ dmg: 9999, kind: 'blast' });
  await S.until(() => whale.nose < -52.5);
  await slam(S, L, W);
  await quiet(S, W, film);
  await plug(S, W);
}

/** Where to look from: under her as she goes over, from beside the tender's nose, and then at a bench. */
const FILM = (W) => {
  const her = () => W.hers.pos;
  return [
    { t: 0, pos: [8, 1.2, 4], look: her, fov: 56 },
    { t: 3.05, pos: [8, 1.5, 2], look: her, fov: 62 },
    { t: 3.05, cut: true, pos: [11.8, 3, -24.6], look: [0.4, 3.4, -33], fov: 58 },
    { t: 5.2, pos: [11.4, 3, -24.2], look: [0.2, 3.6, -34.5], fov: 54 },
    { t: 8.4, pos: [10.4, 3.3, -22.4], look: [0, 5.4, -48], fov: 52 },
    { t: 11, pos: [10.3, 3.3, -22.2], look: [0, 5.4, -48], fov: 51 },
    { t: 11, cut: true, pos: [6.5, 1.28, -18.5], look: [4.82, 0.84, -20.08], fov: 34 },
    { t: 14.2, pos: [6.35, 1.26, -18.62], look: [4.86, 0.72, -20.02], fov: 32 },
  ];
};

/** It is a cushion the size of a house, so nothing breaks. */
function thump(S, W) {
  const { whale } = W;
  const at = { x: 0, y: 3.4, z: whale.nose };
  whale.press = 1;
  S.sound('impact_felt', at, { vol: 1, range: 120, rate: 0.45 });
  S.sound('explosion_far', at, { vol: 0.8, range: 160 });
  S.shake(0.5);
  W.coats.rock(1);
  S.G.fx?.burst?.('dust', { x: 0, y: 1, z: LIP }, { r: 5 });
  S.G.fx?.ring?.({ x: 0, y: 0.1, z: LIP }, { r: 7, color: 0xffd9b0, life: 0.6, normal: { x: 0, y: 1, z: 0 } });
  spill(S, W);
}

/** For a second nothing happens at all, very loudly. Then it goes, and once it is going it goes. */
async function lean(S, W) {
  const { hers, whale } = W;
  const BOW = 5.4;
  hers.state = 'lean';
  hers.ship.burn(1.3);
  hers.loop?.set?.({ rate: 2.1, vol: 1 });
  S.hush();
  S.wait(0.35).then(() => S.talk(T.close_push));
  const t0 = S.time;
  await S.until(() => {
    const t = S.time - t0;
    const going = Math.max(0, t - 1.25);
    if (going && whale.state !== 'out') whale.shove(0);
    whale.press = going ? 0.45 : 1;
    whale.v = Math.min(10.5, going * 5.5);
    hers.pos.z = whale.bow + BOW + (going ? 0 : Math.sin(t * 40) * 0.02);
    return hers.pos.z - BOW < -47.3;
  });
}

/** And down it comes, with nothing in the way of it. */
async function slam(S, L, W) {
  const { hers, shutters } = W;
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
  hers.settle();
  S.alert('green');
}

/** One of those who were waiting falls out of it, on to the ramp marks. Its lamp stays on. */
function spill(S, W) {
  const e = one(S, 'last', 'hush', { x: 1.4, y: 1.1, z: -31, yaw: 0.4 }, { keep: true, silent: true, asleep: true, drops: false });
  e.hurt({ dmg: 9999, kind: 'blast', dir: { x: 0.25, y: 0.35, z: 0.9 }, push: 7, from: { x: 0, y: 1, z: -36 }, part: 'body' });
  W.last = { e, on: 1 };
  let t = 0;
  S.until((dt = 1 / 60) => {
    const u = e.body?.u?.uGlow;
    if (!u || (t += dt) < 1) return !u;
    // like a wireless with a loose valve
    const k = W.last.on;
    u.value = k * (0.75 + 0.2 * Math.sin(t * 7) + (Math.sin(t * 31) > 0.93 ? -0.5 : 0));
    return k <= 0;
  });
}

/** Nothing. Then one spanner makes up its mind. */
async function quiet(S, W, film) {
  W.wicks.getUp?.();
  W.wicks.goTo({ x: 6.2, y: 0, z: -23.6 }, { near: 0.8 });
  const m = W.spanner;
  await S.wait(2.6);
  W.back(); // while you are looking at a bench
  // it has been thinking about it since the bang
  const t0 = S.time;
  await S.until(() => {
    const t = S.time - t0;
    m.root.rotation.z = -Math.sin(t * 9) * 0.05 * t;
    return t > 1.2;
  });
  await m.moveTo([5.03, 0.01, -19.55], 0.42, { ease: 'fall', ry: 0.6 });
  m.root.rotation.z = 0;
  S.sound('metal_crash', m.pos, { vol: 0.9, range: 120, rate: 1.7 });
  await S.wait(0.35);
  S.sound('click', m.pos, { vol: 0.6, range: 60 });
  await film;
  await S.wait(0.6);
}

/** One of them is still talking. */
async function plug(S, W) {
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
    const at = { x: 4.34, y: 0.93, z: -20.4 };
    W.wicks.goTo({ x: 5.6, y: 0, z: -21.6 }, { near: 0.6 });
    W.form.lay(at.x, at.y, at.z, Math.PI + 0.3); // the right way up from the north side
    W.form.sign(0);
    await S.talk(T.sign);
    S.nag(T.sign_idle, 14);
    await S.use({
      at,
      label: 'Sign for everything',
      text: 'Sign for everything.',
      hold: 1.3,
      reach: 2.6,
      cone: 0.4,
      sound: 'stamp',
      onHold: (k) => W.form.sign(k),
    });
    W.form.sign(1);
    await S.wait(0.4);
    W.form.countersign();
    S.sound('stamp', at, { vol: 0.8 });
    await S.talk(T.sign_done);
    S.end({ next: 'hub', rank: 2 });
  },
};
