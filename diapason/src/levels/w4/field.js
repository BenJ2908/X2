// The fifth beat: the last three are in among the radiators, and so is somebody who has turned the sound off.
import T from '../../story/lines/w4.js';
import { DECK, MINES, ground } from './map.js';
import { EVERY } from './pulse.js';
import { dawdle } from './slow.js';

const C = [47, -46];
const R = 27;
const LOOK = 16; // seconds to find it by yourself before there is a marker on it

export const field = {
  id: 'field',
  at: 'field',
  async run(S, L) {
    const W = L.w4;
    const P = S.G.player;
    S.music('silence');
    // they take up their places while you still have your eye to the glass
    S.spawn('field', [
      ['hush', 'f-a', { alert: false }],
      ['hush', 'f-c', { alert: false }],
      ['hush', 'f-d', { alert: false }],
      ['muffler', 'f-b', { alert: false }],
    ]);
    const [damper] = S.spawn('damper', [['damper', 'f-damper', { alert: false, hold: 9 }]]);
    const hush = (W.quiet = new Hush(L));
    seek(S, W, P);
    // she says nothing on the way down, and for twenty seconds after, and does not fill it
    await S.until(() => P.pos.y < DECK - 8);
    const left = S.time;
    S.until(() => S.time - left > 20 || hush.in).then(() => {
      if (hush.in) return;
      S.talk(T.mast_down);
      dawdle(S, T.field_idle, 30, W.voice);
    });
    await S.until(() => hush.depth(P.pos) > -14);
    if (!hush.in) S.talk(T.field_in);
    await S.until(() => hush.in);
    S.G.talk.skip();
    W.pulse.start(38); // and this one you will not hear coming
    const broken = S.until(() => damper.down || damper.dead).then(() => {
      hush.end();
      W.pulse.start(EVERY);
      S.music('suit');
      return S.wait(1).then(() => S.talk(T.field_back));
    });
    for (const i of [3, 4, 5]) W.mines.list[i].onLift = () => S.hint('{fire} Throw it', 5);
    await S.until(() => MINES.slice(3).every((_, i) => W.mines.list[i + 3].state === 'gone'));
    if (!damper.down) hunt(S, P, damper);
    await broken;
    S.done();
    await S.talk(T.field_done);
  },
  skip(S, L) {
    L.w4.mines.clear(3, 4, 5);
  },
};

/** The nearest mine that is left. The marker keeps out of the way while there is one in your arms. */
function seek(S, W, P) {
  const at = () => next(W, P);
  S.objective('Find the last three mines.', at, { kind: 'use', up: 0.9, sound: false });
  S.G.hud.marker('goal', () => {
    const q = !W.carrying && at();
    return q && { x: q.x, y: q.y + 0.9, z: q.z };
  });
}
function next(W, P) {
  if (W.carrying) return { x: P.eye.x - Math.sin(P.yaw) * 1.2, y: P.eye.y + 0.55, z: P.eye.z - Math.cos(P.yaw) * 1.2 };
  let best = null;
  for (const m of W.mines.left) if (!best || m.pos.distanceTo(P.pos) < best.pos.distanceTo(P.pos)) best = m;
  return best?.state === 'stuck' ? best.at : null;
}

/** All six gone, and still not a sound. It comes looking for you too, now. */
function hunt(S, P, damper) {
  const text = 'Find what is making it quiet.';
  damper.held = null;
  damper.rouse?.(P);
  S.objective(text, null, { kind: 'fight' });
  S.wait(LOOK).then(() => damper.down || S.objective(text, () => damper.pos, { kind: 'fight', up: 2.1, sound: false }));
}

/** All of it silent, from the edge in. No wireless, no music, no Ring, and not even yourself breathing. */
class Hush {
  constructor(L) {
    this.L = L;
    this.fieldOn = true;
    L.mind?.fields.push(this);
    L.add(this);
  }
  /** How far inside it you are, in metres; less than nothing outside. */
  depth(p) {
    return this.fieldOn ? R - Math.hypot(p.x - C[0], p.z - C[1]) : -99;
  }
  within(p) {
    return this.depth(p) > 0 && p.y < ground(p.x, p.z) + 14;
  }
  get in() {
    return this.within(this.L.G.player.eye);
  }
  end() {
    this.fieldOn = false;
    const F = this.L.mind?.fields;
    if (F?.includes(this)) F.splice(F.indexOf(this), 1);
  }
  update() {}
  dispose() {
    this.end();
  }
}
