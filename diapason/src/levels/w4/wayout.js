// The first two beats: into the suit, out of the lock, and the first of six.
import T from '../../story/lines/w4.js';
import { CHAMBER_MID } from './things.js';
import { CHAMBER, LOCK } from './map.js';
import { PEG } from './place.js';
import { dawdle } from './slow.js';

const { F } = LOCK;

export const lock = {
  id: 'lock',
  at: 'start',
  async run(S, L) {
    const W = L.w4;
    const P = S.G.player;
    S.alert('green');
    S.music('calm');
    S.G.weapons.stow(true);
    S.wait(1.2).then(() => S.talk(T.lock));
    const on = S.use({
      at: [PEG[0] - 0.1, F + 1.35, PEG[2]],
      label: 'Put the suit on',
      text: 'Put the suit on.',
      hold: 0.7,
      reach: 2.6,
      cone: 0.6,
      sound: 'latch',
    });
    dawdle(S, T.lock_slow, 26);
    await on;
    await dress(S, W);
    const told = S.talk(T.lock_suit);
    S.objective('Go outside.', 'chamber');
    W.inner.force(true);
    S.nag(T.lock_idle, 24);
    const within = () => P.pos.z < CHAMBER.z[1] - 0.6 && Math.abs(P.pos.x) < 1.7;
    await S.until(within);
    W.inner.force(false);
    W.inner.lock(true);
    await told;
    await cycle(S, L, W);
    S.objective('Go outside.', 'outside', { sound: false });
    await S.wait(5);
    const said = S.talk(T.lock_open);
    await S.reach('outside', { r: 3.5 });
    S.done();
    S.G.weapons.stow(false);
    await said;
  },
  skip(S, L) {
    L.w4.dressed();
  },
};

async function dress(S, W) {
  await S.fade(1, 0.25, [0.02, 0.014, 0.01]);
  W.peg.show(false);
  W.suit.wear(true);
  S.sound('breath_suit');
  await S.wait(0.5);
  await S.fade(0, 0.7);
}

/** Air goes out. Then you go out. */
async function cycle(S, L, W) {
  const [x, y, z] = CHAMBER_MID;
  S.sound('airlock', { x, y: y + 1, z });
  S.G.fx?.burst?.('steam_burst', { x: x - 1.4, y: y + 0.3, z }, { r: 1.2, dir: { x: 1, y: 0.4, z: 0 } });
  S.G.fx?.burst?.('steam_burst', { x: x + 1.4, y: y + 0.3, z }, { r: 1.2, dir: { x: -1, y: 0.4, z: 0 } });
  S.music('silence');
  await S.wait(2.4);
  S.G.audio?.mix?.('suit');
  await S.wait(0.7);
  S.sound('shutter_big', { x: 0, y: F + 1, z: LOCK.z });
  await W.outer.to(1, 4.2);
  S.music('suit');
}

export const first = {
  id: 'first',
  at: 'outside',
  async run(S, L) {
    const W = L.w4;
    S.G.audio?.mix?.('suit');
    S.music('suit');
    S.talk(T.first_mine);
    const one = W.mines.deal(0, { text: 'Unscrew the mine.' });
    dawdle(S, T.first_idle, 26);
    await one;
    await S.wait(0.8);
    await S.talk(T.first_mine_done);
    const past = W.pulse.call({ lead: 15 });
    S.talk(T.first_pulse);
    S.objective('Get into the lee.', 'lee1', { up: 2.6 });
    await past;
    S.done();
    // "what if I'm not in one?" is not a question for somebody who was not in one
    await S.talk(T.first_pulse_done.slice(W.thrown ? 2 : 0));
    W.pulse.start();
  },
  skip(S, L) {
    const W = L.w4;
    W.mines.clear(0);
    W.pulse.start(50);
  },
};
