// The third beat: three strings, three heights, and one that will not come true. The hall is taught by walking to work in it.
import T from '../../story/lines/w1.js';
import { teller } from '../../story/say.js';
import { CLAMP } from './things.js';
import { GALLERY, LANDING, STAIRS, stringAt } from './map.js';

/** What each string is like to tune. */
const JOBS = {
  4: { lesson: true, partials: 1, helper: 'Dunnock' },
  7: { partials: 2, quick: true, drift: 1.1, helper: 'Dunnock' },
  9: { clamped: CLAMP },
};

/** Run a string, with somebody talking over it. */
async function tune(S, n, o) {
  const W = S.L.w1;
  const miss = teller(S, o.miss || [], 6);
  const r = await S.mode('tuning', { string: n, at: `string${n}`, cable: W.strings[n], strobe: W.strobes[n], ...JOBS[n], on: (what) => (what === 'over' ? miss() : o.on?.(what)) });
  return r;
}

export const strings = {
  id: 'strings',
  at: 'doors',
  async run(S, L) {
    const W = L.w1;
    S.door('strings').unlock();
    S.music('hub');
    S.nag(T.strings_idle, 40);
    await reveal(S, L, W);
    extras(S, L, W);
    await four(S, L, W);
    await seven(S, L, W);
    await nine(S, L, W);
  },
  skip(S, L) {
    const W = L.w1;
    for (const n of [4, 7]) W.strings[n].rest = 0.06;
    W.dunnock.warp(L.marks.get('d-nine'));
    S.door('strings').unlock();
    S.alert('amber');
    W.clamp.lit = true;
  },
};

/** The doors open, and nobody says anything for a while. */
async function reveal(S, L, W) {
  const P = S.G.player;
  W.dunnock.goToMark('d-landing');
  S.objective('Tune string Four.', 'string4', { up: 1.6 });
  await S.until(() => P.pos.z < 34.4, { reach: L.marks.get('landing') });
  S.G.music.sting?.('reveal');
  await S.wait(4.2);
  await S.talk(T.strings_in);
  W.dunnock.goToMark('d-four');
  S.talk(T.strings_4_go);
}

/** Things that happen wherever you happen to be: the ninth step, the window, the card. */
function extras(S, L, W) {
  const P = S.G.player;
  const once = (test, fn) => S.until(test).then(fn);
  // the flight down from the landing: the ninth of its thirteen steps
  const z9 = LANDING.z - (2.4 * 1.35 * 9) / 13;
  once(() => P.pos.z < z9 && P.pos.z > z9 - 1.2 && Math.abs(Math.abs(P.pos.x) - LANDING.steps) < 1 && P.pos.y > 0.2, () => S.talk(T.strings_4_step));
  let still = 0;
  once(
    () => {
      const there = P.pos.x < -11.6 && Math.abs(P.pos.z - 17.5) < 8 && Math.sin(P.yaw) > 0.6 && P.speed < 0.6 && !S.G.talk.now;
      still = there ? still + 1 / 60 : 0;
      return still > 1.4;
    },
    () => S.talk(T.strings_window),
  );
  W.onCard = () => S.wait(9).then(() => !W.fighting && S.talk(T.strings_card));
}

async function four(S, L, W) {
  await S.reach('string4', { r: 0.9 });
  S.done();
  await tune(S, 4, { miss: T.strings_4_miss, on: (what) => what === 'start' && S.talk(T.strings_4) });
  await S.talk(T.strings_4_done);
}

async function seven(S, L, W) {
  const P = S.G.player;
  S.talk(T.strings_7_go);
  W.dunnock.goToMark('d-seven');
  S.objective('Tune string Seven, one level up.', 'string7', { up: 1.6 });
  S.nag(T.strings_idle.slice(1), 38);
  S.until(() => P.pos.y > 4.4).then(() => S.talk(T.strings_hum));
  await S.reach('string7', { r: 0.9 });
  S.done();
  let talk = null;
  await tune(S, 7, { on: (what) => what === 'start' && (talk = S.talk(T.strings_7)) });
  await talk;
  await S.talk(T.strings_7_done);
}

async function nine(S, L, W) {
  const P = S.G.player;
  S.talk(T.strings_9_go);
  W.dunnock.goToMark('d-nine');
  const mouth = L.marks.get('ductwest');
  let there = false; // at the mouth of the duct once: from there on Nine itself is marked, whichever way they go
  const where = () => {
    there ||= P.pos.y < 1.5 && (P.pos.x > -5 || Math.hypot(P.pos.x - mouth.x, P.pos.z - mouth.z) < 1.6);
    return there ? L.marks.get('string9') : wayDown(P, L);
  };
  S.objective('Tune string Nine, through the duct.', where, { up: 1.4 });
  S.until(() => P.pos.x < -5.6 && P.pos.y < 1 && Math.abs(P.pos.z) < 3.4).then(() => S.talk(T.strings_9_duct));
  await S.reach('string9', { r: 0.9 });
  S.done();
  S.music('tense');
  await tune(S, 9, { on: (what) => what === 'near' && S.talk(T.strings_9) });
  await S.until(() => !S.G.talk.now);
  W.clamp.lit = true;
  S.objective('See what is on string Nine.', { x: CLAMP[0], y: CLAMP[1], z: CLAMP[2] }, { up: 0.7, kind: 'info' });
  await S.wait(1.4);
  S.done();
  const talk = S.talk(T.strings_9_clamp);
  await S.until(() => S.G.talk.now?.text === T.strings_9_clamp[3][1] || S.goal);
  S.alert('amber');
  await talk;
}

/** Where to go next on the way down to Nine: the west stairs, then the mouth of the duct. The other way round is the bridge. */
function wayDown(P, L) {
  const s = STAIRS.west5;
  if (P.pos.y > 1.5) return { x: s.x, y: P.pos.y - 0.2, z: P.pos.z < s.z - 5 ? s.z - 4 : s.z + 0.6 };
  return L.marks.get('ductwest');
}
void GALLERY;
void stringAt;
