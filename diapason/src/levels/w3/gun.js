// What comes out of the dust, and what is shouted about it. Four beats in the same seat: the drogues, the moths, the
// tenders and the Long Rest. Which line belongs to which thing: docs/SCRIPT.md, Watch Three.
import T from '../../story/lines/w3.js';
import { teller } from '../../story/say.js';

/** Sit down in Sprake's seat. */
async function sit(S, L, W) {
  if (W.seat.on) return;
  S.objective('Sit down.', { x: 0, y: 1.0, z: 2.5 }, { kind: 'use', up: 0.5 });
  await S.use({ at: { x: 0, y: 1.0, z: 2.5 }, label: 'Sit down', reach: 2.2, cone: 0.3, sound: 'impact_leather' });
  S.done();
  W.seated = true;
}

export const seat = {
  id: 'seat',
  at: 'foot',
  async run(S, L) {
    const W = L.w3;
    W.atGun();
    await sit(S, L, W);
    S.talk(T.seat);
    const miss = teller(S, T.seat_miss, 9);
    let n = 0;
    S.objective('Hit three drogues.');
    await W.seat.play(
      'drill',
      (name) => {
        if (name === 'down') S.bark(...T.seat_hit[n++]);
        if (name === 'miss' || name === 'again') miss();
        if (name === 'moon' && !W.moon) {
          W.moon = true;
          S.talk(T.seat_moon);
        }
      },
      { lesson: true },
    );
    S.done();
  },
  skip(S, L) {
    L.w3.moon = L.w3.seated = true;
  },
};

export const moths = {
  id: 'moths',
  at: 'foot',
  async run(S, L) {
    const W = L.w3;
    const good = teller(S, T.moths_good, 9);
    const bad = teller(S, T.moths_bad, 10);
    const idle = teller(S, T.moths_idle, 12);
    let heat = false;
    let calls = 0;
    S.objective('Shoot down the raiders.');
    await W.seat.play('moths', (name) => {
      if (name === 'wave') return S.talk(T.moths_call);
      if (name === 'call' && calls++ === 0) S.talk(T.moths_lead);
      if (name === 'call' && calls === 3) S.talk(T.moths_count);
      if (name === 'multi' || name === 'streak') good();
      if (name === 'hurt') bad();
      if (name === 'idle') idle();
      if (name === 'pink' && !heat) {
        heat = true;
        S.bark(...T.moths_heat[0]);
      }
      return undefined;
    });
    S.done();
    await S.talk(T.moths_done);
  },
  skip() {},
};

export const tenders = {
  id: 'tenders',
  at: 'foot',
  async run(S, L) {
    const W = L.w3;
    await sit(S, L, W);
    S.objective('Stop the tenders before they land.');
    const by = { candlewick: 0, tallow: 1, reedham: 2 };
    const dark = [T.tenders_dark_1, T.tenders_dark_2, T.tenders_dark_3];
    const r = await W.seat.play('tenders', (name, info) => {
      if (name === 'wave') return S.talk(T.tenders);
      if (name === 'near') S.bark(...T.tenders_near[by[info.street]]);
      if (name === 'dark') S.talk(dark[by[info.street]]);
      return undefined;
    });
    S.done();
    S.flag('dark', r.lost);
    if (!r.lost) await S.talk(T.tenders_lit);
  },
  skip(S, L) {
    const n = S.flag('dark') || 0;
    L.w3.seat.lost = ['reedham', 'tallow', 'candlewick'].slice(0, n);
  },
};

export const rest = {
  id: 'rest',
  at: 'foot',
  async run(S, L) {
    const W = L.w3;
    const miss = teller(S, T.rest_miss, 9);
    let n = 0;
    await W.seat.play('rest', (name, info) => {
      if (name === 'wave') return S.talk(T.rest);
      if (name !== 'rest') return undefined;
      if (info.phase === 'silence') S.talk(T.rest_silence);
      if (info.phase === 'breathe') S.objective('Hit the six lids as they open.');
      if (info.phase === 'lid' && n < 5) S.bark(...T.rest_hit[n++]);
      if (info.phase === 'lidmiss') miss();
      if (info.phase === 'done') {
        S.done();
        S.talk(T.rest_done);
      }
      return undefined;
    });
    await W.seat.up();
  },
  skip() {},
};
