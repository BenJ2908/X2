// The third beat: three strings, three heights, and one that will not come true. The hall is taught by walking to work in it.
import T from '../../story/lines/w1.js';
import { teller } from '../../story/say.js';
import { CLAMP } from './things.js';
import { late } from './fight.js';
import { F, LANDING, STAIRS } from './map.js';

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
  const r = await S.mode('tuning', {
    string: n,
    at: `string${n}`,
    cable: W.strings[n],
    strobe: W.strobes[n],
    ...JOBS[n],
    on: (what, info) => {
      if (what === 'start') W.at = n;
      if (what === 'over') miss();
      o.on?.(what, info);
    },
  });
  return r;
}

export const strings = {
  id: 'strings',
  at: 'doors',
  async run(S, L) {
    const W = L.w1;
    S.door('strings').unlock();
    S.music('hub');
    await reveal(S, L, W);
    landing(S, L, W);
    extras(S, W);
    await four(S);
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

/** The doors open. */
async function reveal(S, L, W) {
  const P = S.G.player;
  W.dunnock.goToMark('d-landing');
  S.objective('Tune string Four.', 'string4', { up: 1.6 });
  S.nag(T.strings_idle.slice(0, 2), 40);
  await S.until(() => P.pos.z < 34.4, { reach: L.marks.get('landing') });
  S.G.music.sting?.('reveal');
}

/** Nobody says anything for a while. Then he does, and whoever has walked off by then hears at once where to go first. */
async function landing(S, L, W) {
  const P = S.G.player;
  const t = S.time;
  const off = () => P.pos.y < F - 0.2; // down the steps
  const begun = () => W.at >= 4 || W.fighting; // the key is on the peg
  await S.until(() => off() || S.time - t > 4.2);
  const [first, ...loud] = T.strings_in;
  await S.talk([first], { unless: off });
  if (!off()) {
    W.loud = true;
    await S.talk(loud, { unless: begun });
  }
  W.dunnock.goToMark('d-four');
  await S.talk(T.strings_4_go, { unless: begun });
  // the flight down from the landing: the ninth of its thirteen steps. Or straight after, if they were past it by then
  const z9 = LANDING.z - (2.4 * 1.35 * 9) / 13;
  await S.until(() => begun() || (P.pos.z < z9 && P.pos.y < 1));
  S.talk(T.strings_4_step, { unless: begun });
}

/** Things that happen wherever you happen to be: the window, the card. */
function extras(S, W) {
  const P = S.G.player;
  const unless = () => W.fighting;
  let since = S.time;
  S.until(() => {
    if (P.pos.x > -11.6 || Math.abs(P.pos.z - 17.5) > 8 || Math.sin(P.yaw) < 0.6 || P.speed > 0.6 || S.G.talk.now) since = S.time;
    return W.fighting || S.time - since > 1.4;
  }).then(() => S.talk(T.strings_window, { unless }));
  W.onCard = () => S.wait(9).then(() => S.talk(T.strings_card, { unless }));
}

async function four(S) {
  await S.reach('string4', { r: 0.9 });
  S.done();
  const lesson = () => {
    S.hush(); // whatever they were saying, this is about what is in your hands
    S.talk(T.strings_4);
  };
  await tune(S, 4, { miss: T.strings_4_miss, on: (what) => what === 'start' && lesson() });
  S.hush();
  await S.talk(T.strings_4_done);
}

async function seven(S, L, W) {
  const P = S.G.player;
  const peg = L.marks.get('string7');
  S.talk(T.strings_7_go);
  if (!W.loud) S.talk(T.strings_in.slice(1)); // they had walked off before anybody could ask
  W.dunnock.goToMark('d-seven');
  S.objective('Tune string Seven, one level up.', 'string7', { up: 1.6 });
  S.nag(T.strings_idle.slice(2, 3), 38);
  S.until(() => P.pos.y > 4.4).then(() => S.talk(T.strings_hum));
  await S.reach('string7', { r: 0.9 });
  S.done();
  await tune(S, 7, { on: (what) => what === 'start' && S.talk(T.strings_7) });
  // whoever was quicker than that has the rest of it on the way to Nine
  S.talk(T.strings_7_done, { unless: late(() => P.pos.distanceTo(peg) > 7) });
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
  S.nag(T.strings_idle.slice(3), 45);
  const duct = () => P.pos.x < -5.6 && P.pos.y < 1 && Math.abs(P.pos.z) < 3.4;
  S.until(duct).then(() => S.talk(T.strings_9_duct, { unless: () => P.pos.x > 0 }));
  await S.reach('string9', { r: 0.9 });
  S.done();
  S.music('tense');
  const slipped = () => {
    S.hush();
    S.talk(T.strings_9);
  };
  await tune(S, 9, { on: (what, info) => what === 'slip' && info.n === 1 && slipped() });
  await S.until(() => !S.G.talk.now);
  await lookUp(S, W);
  const talk = S.talk(T.strings_9_clamp);
  await S.until(() => S.G.talk.now?.text === T.strings_9_clamp[3][1] || S.goal);
  S.alert('amber');
  await talk;
}

/** There is a lamp on it now. Nobody says what it is until they have had a look. */
async function lookUp(S, W) {
  const P = S.G.player;
  const [x, y, z] = CLAMP;
  W.clamp.lit = true;
  const to = () => ({ x: x - P.eye.x, y: y - P.eye.y, z: z - P.eye.z });
  const seen = () => {
    const d = to();
    const flat = -d.x * Math.sin(P.yaw) - d.z * Math.cos(P.yaw);
    return flat * Math.cos(P.pitch) + d.y * Math.sin(P.pitch) > 0.9 * Math.hypot(d.x, d.y, d.z);
  };
  const t = S.time;
  S.objective('See what is on string Nine.', { x, y, z }, { up: 0.7, kind: 'info', look: to });
  await S.until(() => S.time - t > 7 || (S.time - t > 1.4 && seen()));
  await S.wait(0.4);
  S.done();
}

/** Where to go next on the way down to Nine: the west stairs, then the mouth of the duct. The other way round is the bridge. */
function wayDown(P, L) {
  const s = STAIRS.west5;
  if (P.pos.y > 1.5) return { x: s.x, y: P.pos.y - 0.2, z: P.pos.z < s.z - 5 ? s.z - 4 : s.z + 0.6 };
  return L.marks.get('ductwest');
}
