// Small moves that several scenes share: sitting down, the ladder, talk with things to do in it, talk that is overheard.
import { angleDelta, clamp, lerp, smooth } from '../../core/util.js';
import { HATCH, SHAFT, UP } from './map.js';

const [W, E] = [Math.PI / 2, -Math.PI / 2];
const SEATED = 1.33; // how tall somebody is on a chair; the eyes are a little under it
const TALL = 1.78;

/** Ease the player to a place over `sec`, and to a height. The head stays theirs once they are there. */
async function ease(S, at, height, sec) {
  const P = S.G.player;
  const from = { x: P.pos.x, y: P.pos.y, z: P.pos.z, h: P.height, yaw: P.yaw };
  const turn = at.yaw === undefined ? 0 : angleDelta(P.yaw, at.yaw);
  P.frozen = true;
  P.crouched = false;
  P.vel.set(0, 0, 0);
  const t0 = S.time;
  await S.until(() => {
    const k = sec ? smooth(clamp((S.time - t0) / sec)) : 1;
    P.pos.set(lerp(from.x, at.x, k), lerp(from.y, at.y ?? from.y, k), lerp(from.z, at.z, k));
    P.height = lerp(from.h, height, k);
    if (turn && k < 1) P.yaw = from.yaw + turn * k;
    return k >= 1;
  });
}
/** Sit the player down: { x, y, z, yaw }. They can look about and use things, not walk. */
export async function sit(S, at, sec = 0.9) {
  S.G.weapons.holster(true);
  if (sec) await ease(S, at, SEATED, sec);
  else {
    Object.assign(S.G.player, { frozen: true, yaw: at.yaw, height: SEATED });
    S.G.player.pos.set(at.x, at.y, at.z);
  }
}
export async function rise(S, at, sec = 0.8) {
  await ease(S, at, TALL, sec);
  S.G.player.frozen = false;
  S.G.weapons.holster(false);
}

/** A scene in which something happens as certain lines begin: moves = { 3: () => … }. */
export async function staged(S, lines, moves = {}) {
  for (let i = 0; i < lines.length; i++) {
    moves[i]?.();
    await S.say(...lines[i]);
  }
}

/** Guards talking to each other while they get on with it. It stops for good if anything happens to either of them. */
export async function overheard(S, men, lines, near = 15) {
  const { G } = S;
  const calm = () => men.every((e) => e.state === 'unaware' && !e.down && !e.dead);
  const close = () => men[0].pos.distanceTo(G.player.pos) < near;
  for (const [who, text, o] of lines) {
    await S.until(() => (!G.talk.now && close()) || !calm());
    if (!calm()) return false;
    await G.talk.line(who, text, { ...o, bark: true });
    await S.wait(0.35);
  }
  return true;
}

/** Through the hatch and down the ladder in your own eyes, or up it. lines are said on the way. */
export async function climb(S, up, lines = []) {
  const { L } = S;
  const P = S.G.player;
  const { x, z } = SHAFT;
  const top = UP + 1.62;
  const keys = [
    { t: 0, pos: [HATCH.x - 1.1, top, z], look: [HATCH.x + 0.4, UP + 1.25, z] },
    { t: 1.3, pos: [HATCH.x - 0.15, UP + 1.32, z], look: [x + 0.3, UP + 0.5, z] },
    { t: 2.5, pos: [x + 0.12, UP + 1.3, z], look: [HATCH.x - 0.6, UP + 1.0, z] },
    { t: 3.4, pos: [x + 0.12, UP + 0.6, z], look: [HATCH.x - 0.6, UP + 0.5, z] },
    { t: 7.2, pos: [x + 0.12, 1.75, z], look: [HATCH.x - 0.6, 1.5, z] },
    { t: 8.4, pos: [x + 0.15, 1.65, z], look: [x + 3, 1.5, z] },
  ];
  const last = keys.at(-1).t;
  const way = up ? keys.map((k) => ({ ...k, t: last - k.t })).reverse() : keys;
  const t0 = S.time;
  let rung = up ? 1.4 : 2.7;
  const over = S.until(() => {
    const t = S.time - t0;
    if (t < rung) return t > last;
    rung += 0.62;
    if (up ? t < last - 2.6 : t < 7.2) S.sound('ladder', { x: -10.2, y: up ? t : UP - t * 0.7, z }, { vol: 0.5 });
    return t > last;
  });
  S.sound('hatch', { x: HATCH.x, y: HATCH.y, z }, { vol: 0.6 });
  const m = L.marks.get(up ? 'down' : 'foot');
  const done = S.scene(way, lines, { bars: false, wait: false });
  await S.wait(0.1);
  P.spawn(up ? { ...m, yaw: W } : { ...m, yaw: E });
  await done;
  void over;
}

/** A goal for the ears only: no words, no marker. (The robot that plays the level for us needs to be told where things are.) */
export function quietly(S, at, kind = 'use') {
  S.done();
  S.goal = { text: '', at, kind };
  return S.goal;
}
/** Nothing on the screen but the words, and a prompt when there is something to do. */
export function hushHud(S, on) {
  S.G.hud.el.classList.toggle('still', on);
}
