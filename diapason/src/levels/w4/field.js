// The fifth beat: the last three are in among the radiators, and so is somebody who has turned the sound off.
import T from '../../story/lines/w4.js';
import { DECK, MINES, ground } from './map.js';

const C = [47, -46];
const R = 27;

export const field = {
  id: 'field',
  at: 'field',
  async run(S, L) {
    const W = L.w4;
    const P = S.G.player;
    const hush = new Hush(L);
    S.music('silence');
    S.objective('Find the last three mines.', () => next(W, P), { kind: 'use', up: 0.9, sound: false });
    // she says nothing on the way down, and for twenty seconds after, and does not fill it
    await S.until(() => P.pos.y < DECK - 8);
    const left = S.time;
    S.until(() => S.time - left > 20 || hush.in).then(() => !hush.in && S.talk(T.mast_down));
    S.spawn('field', [
      ['hush', 'f-a', { alert: false }],
      ['hush', 'f-c', { alert: false }],
      ['hush', 'f-d', { alert: false }],
      ['muffler', 'f-b', { alert: false }],
    ]);
    const [damper] = S.spawn('damper', [['damper', 'f-damper', { alert: false, hold: 9 }]]);
    hush.of = damper;
    await S.until(() => hush.depth(P.pos) > -14);
    if (!hush.in) S.talk(T.field_in);
    await S.until(() => hush.in);
    S.G.talk.stop?.();
    const broken = S.until(() => damper.down || damper.dead).then(() => {
      hush.end();
      W.pulse.start(40);
      S.music('suit');
      return S.wait(1).then(() => S.talk(T.field_back));
    });
    for (const i of [3, 4, 5]) W.mines.list[i].onLift = () => S.hint('{fire} Throw it', 5);
    await S.until(() => MINES.slice(3).every((_, i) => W.mines.list[i + 3].state === 'gone'));
    if (!damper.down) {
      damper.held = null;
      damper.rouse?.(P);
      S.objective('Find what is making it quiet.', () => damper.pos, { kind: 'fight', up: 2.1 });
    }
    await broken;
    S.done();
    await S.talk(T.field_done);
  },
  skip(S, L) {
    L.w4.mines.clear(3, 4, 5);
  },
};
/** The nearest that is left, or somewhere to throw the one in your hands. */
function next(W, P) {
  if (W.carrying) return { x: P.eye.x - Math.sin(P.yaw) * 1.2, y: P.eye.y + 0.55, z: P.eye.z - Math.cos(P.yaw) * 1.2 };
  let best = null;
  for (const m of W.mines.left) if (!best || m.pos.distanceTo(P.pos) < best.pos.distanceTo(P.pos)) best = m;
  return best?.state === 'stuck' ? best.at : null;
}

/** All of it silent, from the edge in. No wireless, no music, no Ring, and not even yourself breathing. */
class Hush {
  constructor(L) {
    this.L = L;
    this.fieldOn = true;
    L.mind?.fields?.push(this);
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
  }
  update() {}
}
