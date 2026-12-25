// The three endings. Each of them has one thing in it, and the time to look at it. Nothing here can be hurried: that is the point of them.
import { ANSWER, TUNE } from '../../audio/score.js';
import { STAIR } from './map.js';
import { T, loyal } from './say.js';

/** While an ending runs there is no HUD, and no line can be passed over. */
const STILL = { still: true };

export async function ending(S, L, how, show) {
  S.G.cineCam ||= STILL;
  if (how === 'strike') await note(S, L, show);
  else if (how === 'mute') await jammed(S, L, show);
  else await turned(S, L, show);
}

/** Run the picture from one share of itself to another in so many seconds. */
function pass(S, show, from, to, sec) {
  const t0 = S.time;
  return S.until(() => {
    const t = Math.min(1, (S.time - t0) / sec);
    show.set(from + (to - from) * t);
    return t >= 1;
  });
}
/** One slow move at a steady speed, for as long as the scene needs it: from [eye, look, angle] toward another in so many seconds, and on. */
function shot(S, a, b, sec) {
  const on = (p, q) => p.map((v, i) => 2 * q[i] - v);
  const key = (t, [pos, look, fov]) => ({ t, pos, look, fov });
  S.camera([key(0, a), key(sec, b), key(sec * 2, [on(a[0], b[0]), on(a[1], b[1]), 2 * b[2] - a[2]])], { skip: false, hold: true });
}
/** The same of the whole room, in which the organ is a small thing a long way off and need not be all there. */
function room(S, L, a, b, sec) {
  L.organ.body.farAt = 2;
  shot(S, a, b, sec);
}
const seconds = (S, t0, t) => S.until(() => S.time >= t0 + t);

// ---- the note --------------------------------------------------------------------------------------------------------------
/** White, and then not. There is nothing between the tips of the tines. */
async function note(S, L, show) {
  S.music('silence');
  quiet(S, L);
  await pass(S, show, 0, 1, show.sec);
  await S.wait(10);
  S.music('end_strike');
  await S.talk(T.end_strike);
  await S.wait(4);
  await S.fade(1, 4);
}
/** Whoever is still in the room stands and looks at the window. */
function quiet(S, L) {
  for (const n of [L.obuya, L.cobb, L.lightowler, ...(L.hands || [])]) n?.face?.({ x: 0, y: 3, z: -40 });
}

// ---- the mute --------------------------------------------------------------------------------------------------------------
/** One groan, sixty kilometres long, and then nine thousand people who do not know what to sing. */
async function jammed(S, L, show) {
  const { G } = S;
  quiet(S, L);
  await pass(S, show, 0, 1, show.sec);
  // the pitch key, in the yoke, thick end first
  show.own?.stand('yoke', 5);
  await S.talk(T.end_mute);
  show.dispose();
  G.player.active = false;
  // the whole room from the door, with nothing going on in it
  room(S, L, [[0, 6.4, 24.2], [0, 3, -20], 54], [[0, 5.9, 20.6], [0, 3, -20], 52], 22);
  await S.talk(T.end_mute_roll);
  await S.wait(1.5);
  const [six, wait, ...rest] = T.end_mute_six;
  await S.say(...six);
  await S.wait(0.8);
  portrait(S, L, 18);
  const said = S.say(...wait);
  await S.wait(4.2);
  S.music('end_mute');
  await said;
  await S.wait(1.2);
  await S.talk(rest);
  // down the Gap, with all its lamps on, and the noise coming up it
  shot(S, [[6.5, 2.6, -17.5], [1, 3.4, -60], 60], [[5.4, 2.5, -23], [0.5, 3.4, -60], 58], 13);
  await S.wait(1.6);
  await S.talk(T.end_mute_six_battery);
  await S.wait(5);
  await S.fade(1, 1.4);
  await walkout(S, L);
}
/** Ambry, from in front and a little to one side, wherever his organ has got to. */
function portrait(S, L, sec, near = 1) {
  const g = L.organ;
  g.body.farAt = 13;
  const h = g.body.player.head?.(g.pos.clone()) ?? { x: g.pos.x, y: g.pos.y + 2.2, z: g.pos.z };
  const f = { x: -Math.sin(g.yaw), z: -Math.cos(g.yaw) };
  const at = (d, side, up) => [h.x + f.x * d + f.z * side, h.y + up, h.z + f.z * d - f.x * side];
  const look = [h.x, h.y - 0.22, h.z];
  shot(S, [at(2.7 * near, 1.5 * near, 0.3), look, 34], [at(2.3 * near, 1.2 * near, 0.22), look, 33], sec);
}

/** Somebody's face, and what is behind it, from the side of the window. */
function near(S, n, sec) {
  if (!n) return;
  const f = { x: -Math.sin(n.yaw), z: -Math.cos(n.yaw) };
  const at = (d, side) => [n.pos.x + f.x * d + f.z * side, n.pos.y + 1.62, n.pos.z + f.z * d - f.x * side];
  const look = [n.pos.x + f.z * -0.5, n.pos.y + 1.5, n.pos.z + f.x * 0.5];
  shot(S, [at(2.5, 1.1), look, 36], [at(2.3, 0.8), look, 35], sec);
}

/** Who is on the stairs: [who, x from the middle, step, what is in their hand]. */
const COATS = [
  ['mabbutt', -2.1, 1, 'mug'], ['wicks', -1.2, 2, 'clipboard'], ['binns', 1.6, 1, 'mug'], ['threlkeld', 2.2, 3], ['hone', -1.9, 4],
  ['achterberg', 0.9, 4, 'flask'], ['averill', -0.5, 5, 'lamp'], ['helm', 1.9, 6, 'mug'], ['signals', -1.5, 7], ['wind', 0.4, 8],
]; // prettier-ignore

/** Ten past six, in the Great. Everybody has their coat on. */
async function walkout(S, L) {
  const { G } = S;
  for (const n of L.hands || []) n.remove();
  const [x, , z] = STAIR.at;
  const step = (dx, n) => ({ x: x + dx, y: (n * STAIR.rise) / STAIR.steps, z: z - ((n - 0.45) * STAIR.run) / STAIR.steps, yaw: Math.PI });
  const crowd = COATS.map(([who, dx, n, held]) => S.npc(who, step(dx, n), { do: 'idle', held }));
  const dunnock = S.npc('dunnock', step(0.15, 1), { do: 'idle' });
  for (const n of ['cobb', 'lightowler']) {
    L[n]?.remove?.();
    L[n] = S.npc(n, `g.${n}`, { do: 'idle' });
  }
  const wide = [[[x + 5.6, 1.75, 6.6], [x - 0.6, 1.9, -3], 54], [[x + 4.2, 1.7, 5.7], [x - 0.5, 1.9, -3], 52]]; // prettier-ignore
  const him = [[[x - 0.15, 1.62, 2.5], [x + 0.15, 1.8, z - 0.6], 34], [[x - 0.05, 1.62, 2.2], [x + 0.15, 1.8, z - 0.6], 33]]; // prettier-ignore
  const them = [[[x + 0.9, 1.95, -1.1], [x, 1.55, 3.55], 36], [[x + 0.8, 1.95, -0.9], [x, 1.55, 3.55], 35]]; // prettier-ignore
  shot(S, ...wide, 16);
  await S.fade(0, 1.4);
  await S.wait(7);
  const views = [them, him, them, him, them, him];
  for (const [i, line] of T.end_mute_coats.entries()) {
    shot(S, ...views[i], 9);
    await S.wait(0.35);
    await S.say(...line);
  }
  await S.wait(1.6);
  await S.fade(1, 1.2);

  // later. The bottom step, two people, and the flask
  for (const n of [...crowd, L.cobb, L.lightowler]) n.remove();
  dunnock.remove();
  const mate = S.npc('dunnock', { x: x + 0.62, y: 0, z: z - 0.42, yaw: Math.PI }, { do: 'sit', seat: (2 * STAIR.rise) / STAIR.steps, held: 'flask' });
  const rest = [['threlkeld', 6.1, 3.9, 2.4], ['wicks', 7.3, 3.7, -2.2], ['mabbutt', 5.2, 4.8, 1.9], ['cobb', 4.4, 3.4, -1.9], ['binns', 7.9, 4.6, -2.7]]; // prettier-ignore
  for (const [who, dx, dz, yaw] of rest) S.npc(who, { x: x + dx, y: 0, z: dz, yaw }, { do: 'idle', held: 'mug' });
  mate.face?.({ x: x - 0.4, y: 1.1, z: z + 0.1 });
  const eye = [x - 0.42, 1.14, z + 0.12];
  const face = [x + 0.66, 1.16, z - 0.36];
  G.music.duck(0.62, 60);
  shot(S, [eye, face, 50], [[eye[0] - 0.05, eye[1], eye[2] + 0.04], face, 49], 30);
  await S.fade(0, 1.4);
  const [ninth, few, nineteen, work, no, hum, know] = T.end_mute_last;
  for (const l of [ninth, few, nineteen, work, no]) await S.say(...l);
  await S.say(...hum);
  humming(S);
  await S.wait(1.2);
  await S.say(...know);
  shot(S, [eye, face, 49], [eye, [x + 4.6, 1.15, z + 3.4], 52], 9); // and round, slowly, to the rest of them
  await S.wait(8.5);
  await S.fade(1, 4);
}
/** The tune, low, by somebody who does not know he is doing it. This time he does not leave the gaps. */
function humming(S) {
  const { G } = S;
  const beat = 0.56;
  for (const p of [0, 1])
    for (const n of [...TUNE[p].filter((q) => q.at < 6), ...ANSWER[p].filter((q) => q.at >= 6)])
      S.wait((p * 8 + n.at) * beat).then(() => {
        G.music.noteOn(n.midi - 24, 'vox', 0.5);
        S.wait(n.beats * beat * 0.92).then(() => G.music.noteOff(n.midi - 24, 'vox'));
      });
}

// ---- turn it round -----------------------------------------------------------------------------------------------------------
/** The tines go still. Then, a long way off, somebody answers. */
async function turned(S, L, show) {
  const { G } = S;
  const k = (t) => t / show.sec;
  const eyes = show.own;
  const away = () => (show.own = null);
  const back = () => {
    G.cine._finish();
    G.cineCam = STILL;
    G.hud.letterbox(true, false);
    show.own = eyes;
  };
  S.music('silence');
  quiet(S, L);
  await pass(S, show, 0, k(16), 16);
  await S.wait(5);
  await S.talk(T.end_turn);
  // the roll, and whoever is in the room, standing still
  away();
  L.house.to(0.95, 2);
  if (L.cobb) shot(S, [[0.7, 4.45, 6.1], [0.05, 4.2, 10], 36], [[0.4, 4.4, 6.4], [0.05, 4.2, 10], 35], 14);
  else near(S, L.hands?.[0], 14);
  for (const line of loyal(S) ? T.end_turn_here_loyal : T.end_turn_here_dissent) {
    if (line[0] === 'obuya') near(S, L.obuya, 8);
    else if (line[0] === 'ambry') portrait(S, L, 8);
    else if (line[0] === 'tannoy') room(S, L, [[4.6, 2.1, -25.2], [-0.6, 3.6, 4], 58], [[3.2, 2.1, -25.2], [-0.4, 3.6, 4], 57], 14);
    await S.say(...line);
  }
  back();
  if (loyal(S) && !S.flag('fled')) await S.talk(T.end_turn_door);
  // a Sunday morning, very close
  S.sound('kettle_c', null, { vol: 0.45 });
  await S.wait(3.4);
  S.sound('tram_bell', null, { vol: 0.14, rate: 1.08 });
  await S.wait(2.3);
  S.sound('door', null, { vol: 0.16, rate: 1.1 });
  await S.wait(1.6);
  const [kettle, water, ines, flat, hello] = T.end_turn_tacet;
  await S.talk([kettle, water]);
  birthday(S);
  await S.wait(4.6);
  await S.talk([ines, flat]);
  await S.wait(1);
  await S.say(...hello);

  // then nothing. Then he puts one finger on the A, so that there is something for it to be above
  const t0 = S.time;
  S.music('end_listen');
  away();
  portrait(S, L, 16);
  await seconds(S, t0, 5);
  G.music.noteOn(69, 'flute', 0.34);
  await seconds(S, t0, 14);
  room(S, L, [[0, 6.4, 23.6], [0, 4.2, -20], 50], [[0, 6.1, 20], [0, 4.2, -20], 48], 16);
  await seconds(S, t0, 26);
  back();
  eyes?.stand?.('moon', 0.01);
  await seconds(S, t0, 36); // it has been answering for three seconds. Nobody says anything
  await pass(S, show, k(16), 1, 20);
  G.music.noteOff(69, 'flute');
  await seconds(S, t0, 64);
  await S.talk(T.end_turn_voice);
  await S.wait(2);
  await S.fade(1, 5);
}
/** A woman, by herself, some way off the note. */
function birthday(S) {
  const { G } = S;
  let t = 0;
  for (const [m, b] of [[67, 1], [67, 0.5], [71, 1], [69, 0.5], [67, 1], [64, 0.5], [66, 1.6]]) { // prettier-ignore
    S.wait(t).then(() => {
      G.music.noteOn(m, 'vox', 0.3, -44);
      S.wait(b * 0.56).then(() => G.music.noteOff(m, 'vox'));
    });
    t += b * 0.6;
  }
}
