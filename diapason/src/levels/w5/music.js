// He plays five notes, and the fourth is flat. Then you mend it, and he tells you why he does this for a living. Then he plays, and the
// whole of the bridge stops to listen, and for half a minute there is nothing whatever for you to do.
import T from '../../story/lines/w5.js';
import { teller } from '../../story/say.js';
import { clamp, smooth } from '../../core/util.js';

const FIVE = [72, 74, 76, 77, 79];
const ADVICE = /^(Up a little|A hair more)/;
const FLAT = -42; // cents: enough for anybody to hear and for nobody to mention

export const organ = {
  id: 'organ',
  at: 'b.landing',
  async run(S, L) {
    const W = L.W5;
    const { G } = S;
    const { people } = W;
    S.music('silence');
    people.sit('round');
    G.music?.prepare?.('stop/principal', 'bridge');
    await S.talk(T.organ.slice(0, 1));
    W.hands_off = true;
    S.objective('Go up to the organ. Mend the F.', 'b.organ');
    await S.reach('b.organ', { r: 3 });
    S.done();
    people.sit('keys');
    people.hands.play(true);
    await S.wait(1.3);
    await five(S, W);
    await S.wait(0.7);
    people.ambry.watchFor(true);
    await S.talk(T.organ.slice(1, 3));
    people.ambry.watchFor(null);
    people.still(true); // somewhere below a pencil stops, and then all of them do
    await S.talk(T.organ.slice(3, 7));
    people.still(false);
    S.talk(T.organ.slice(7));
    const at = { x: W.F.pipe.x, y: W.F.pipe.y - 0.5, z: W.F.pipe.z };
    await S.use({ at, label: 'Climb up to the pipe', text: 'Go up to the organ. Mend the F.', reach: 2.6, cone: 0.5, sound: 'ladder' });
    S.done();
    await mend(S, L);
    await S.talk(T.organ_true);
    await evening(S, L);
  },
  skip(S, L) {
    L.W5.people.sit('round');
    L.W5.hands_off = true; // the desks have work to do from here on
  },
};

/** One finger, slowly. */
async function five(S, W, cents = FLAT) {
  const { G } = S;
  for (const [i, m] of FIVE.entries()) {
    const sec = i === 3 ? 1.5 : 0.62;
    W.people.hands.note(0, m, sec, 'tune');
    W.organ.press(0, m, sec);
    G.music?.noteOn?.(m, 'principal', 0.62, i === 3 ? cents : 0);
    await S.wait(sec);
    G.music?.noteOff?.(m, 'principal');
    await S.wait(i === 3 ? 0.28 : 0.07);
  }
}

/** The tuning, with everything he says over it. If the F comes true first, he finishes what he was saying, less the advice. */
async function mend(S, L) {
  const W = L.W5;
  let tuned = false;
  W.collar.visible = false;
  W.organ.press(0, 65);
  W.people.hands.note(0, 65, 1e6, 'tenor');
  const said = (async () => {
    await S.wait(3);
    for (const l of T.organ_tune) {
      if (tuned && ADVICE.test(l[1])) continue;
      await S.say(...l);
      await S.wait(0.9);
    }
  })();
  const good = teller(S, [['ambry', 'Nearly.']], 30);
  await S.mode('tuning', { kind: 'pipe', string: 'F', hz: 174.61, frame: W.F.pipe, partials: 2, drift: 0.4, on: (what) => what === 'slip' && good() });
  tuned = true;
  W.collar.visible = true;
  await said;
  W.organ.release(0, 65);
  W.people.hands.hands[0].notes.length = 0;
}

/** The best minute in the game, and there is nothing in it to do. The lamps go down by themselves; the window comes up, by comparison. */
async function evening(S, L) {
  const W = L.W5;
  const { people } = W;
  const P = S.G.player;
  await lookTo(S, () => people.ambry.eye || people.ambry.pos, 1.4);
  await S.wait(0.3);
  S.sound('radio_on', people.ambry.pos, { vol: 0.6 });
  await S.wait(0.5);
  await S.talk(T.organ_play);
  await S.wait(1.1);
  people.play(true);
  S.music('bridge');
  people.still(true);
  W.wind.dim(0.78, 9);
  S.G.music?.duck?.(0, 0);
  const t0 = S.time;
  // out over the bridge, if they have not gone for a look themselves: it is all still down there
  await S.wait(9);
  if (P.pos.y > 3.6 && still(S)) await lookTo(S, { x: -3, y: 7.5, z: -20 }, 5);
  await S.until(() => S.time - t0 > 34);
  W.wind.dim(1, 6);
}
const still = (S) => {
  const { x, z } = S.G.player.vel;
  return Math.hypot(x, z) < 0.2;
};

/** Turn the player's head, the way anybody's turns when somebody has touched their sleeve. Any movement of their own ends it. */
export async function lookTo(S, at, sec = 1.2) {
  const { player: P, input: I } = S.G;
  const t0 = S.time;
  const yaw = P.yaw;
  const pitch = P.pitch;
  await S.until(() => {
    if (P.dead || Math.abs(I.look?.x || 0) + Math.abs(I.look?.y || 0) > 6) return true;
    const k = clamp((S.time - t0) / sec);
    const q = typeof at === 'function' ? at() : at;
    const e = P.eye;
    const [dx, dy, dz] = [q.x - e.x, q.y - e.y, q.z - e.z];
    const turn = Math.atan2(-dx, -dz) - yaw;
    P.yaw = yaw + (turn - Math.round(turn / 6.2832) * 6.2832) * smooth(k);
    P.pitch = pitch + (Math.atan2(dy, Math.hypot(dx, dz)) - pitch) * smooth(k);
    return k >= 1;
  });
}
