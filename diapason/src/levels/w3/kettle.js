// The gun ticks as it cools. Behind them a kettle begins to whistle.
import T from '../../story/lines/w3.js';
import { angleDelta, clamp, smooth } from '../../core/util.js';
import { TABLE } from './map.js';

export const kettle = {
  id: 'kettle',
  at: 'foot',
  save: false,
  async run(S, L) {
    const W = L.w3;
    S.music('silence');
    W.kettle.boil = 1;
    // both of them by the door, where they are the first thing to be seen by somebody who turns round
    W.threl.goToMark('t-kettle', { do: 'idle' });
    W.bao.goToMark('b-kettle', { do: 'idle' });
    await S.wait(2);
    await W.seat.up();
    S.G.weapons.stow(true);
    W.threl.watchFor(S.G.player);
    W.bao.watchFor(S.G.player);
    await round(S, { x: 0.35, y: 1.5, z: 5.3 });
    await S.talk(T.kettle);
    S.music('calm');
    // he gets the cups out; she lets him go first, because the way in is one gunner wide
    W.bao.goToMark('b-mess', { do: 'work', low: false });
    S.wait(1.8).then(() => W.threl.goToMark('t-tea', { do: 'idle' }));
    W.blank.root.visible = false; // it has been a good day, and somebody has written it down
    past(S, L);
    await S.use({
      at: { x: TABLE.at[0] + 0.3, y: 0.85, z: TABLE.at[2] },
      label: 'Take your tea',
      text: 'Go and get your tea.',
      reach: 2,
      cone: 0.3,
      sound: 'cup',
    });
    W.kettle.boil = 0.3;
    await S.talk(T.kettle_sugar);
    W.threl.goToMark('t-door', { do: 'idle' });
    S.objective('Go and get your tea.', 'messdoor', { up: 1.4, sound: false });
    await S.reach('messdoor', { r: 1.6 });
    S.done();
    await S.talk(T.kettle_out);
    S.end({ next: 'hub', rank: 3 });
  },
};

/** Only Forty turns round. Whoever is already looking about is left to it. */
async function round(S, at) {
  const { player: P, input: I, settings } = S.G;
  const t = S.time;
  const { yaw, pitch } = P;
  const sec = settings.reduce ? 0.05 : 1.5;
  await S.until(() => {
    if (Math.abs(I.look?.x || 0) + Math.abs(I.look?.y || 0) > 6) return true;
    const k = smooth(clamp((S.time - t) / sec));
    const { x, y, z } = P.eye;
    P.yaw = yaw + angleDelta(yaw, Math.atan2(x - at.x, z - at.z)) * k;
    P.pitch = pitch + (Math.atan2(at.y - y, Math.hypot(at.x - x, at.z - z)) - pitch) * k;
    return k >= 1;
  });
}

async function past(S, L) {
  const m = L.marks.get('sleeper');
  await S.until(() => Math.hypot(S.G.player.pos.x - m.x, S.G.player.pos.z - m.z) < 2.8 && !S.G.talk.now);
  S.talk(T.kettle_sleeper);
}
