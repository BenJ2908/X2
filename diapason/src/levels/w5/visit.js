// The bridge between Watches, and for visitors: Ambry at the organ in the evening, four desks nobody minds you having a go at, the big
// chair, and the strike desk with its glass down.
import T from '../../story/lines/w5.js';
import { addUse } from '../../world/script.js';
import { MODES } from '../index.js';
import { allDone, clothUse, stations } from './stations.js';
import { Toy5 } from './toy.js';
import { pointOf } from './live.js';

export async function tour(S, L) {
  const W = L.W5;
  const { people } = W;
  allDone(S, L);
  W.asked = false;
  S.door('lift-door').unlock();
  S.door('bridge-door').unlock();
  W.car.there();
  S.G.weapons.stow(true);
  S.alert('green');
  stations(S, L, { free: true });
  clothUse(S, L);
  people.sit('keys');
  people.play(true);
  S.music('bridge');
  chair(S, L, W);
  desk(S, L, W);
  organ(S, L, W);
  const back = S.G.save.data?.done?.w5 || S.G.save.data?.slips?.w5;
  await S.wait(1.2);
  await S.until(() => S.G.player.pos.z < 25.4);
  await S.wait(1.5);
  await S.talk(back ? T.return : T.tour);
  await S.until(() => false);
}

/** He gets up when you come close, because he can see that you would like to; and goes back when you have finished. */
function organ(S, L, W) {
  const { people } = W;
  const f = W.F.organ.seat;
  let up = false;
  let said = false;
  const P = S.G.player;
  L.add({
    update: () => {
      if (S.G.mode || S.G.talk.choice) return;
      const d = Math.hypot(P.pos.x - f.x, P.pos.z - f.z);
      if (!up && d < 3.4 && Math.abs(P.pos.y - f.y) < 1.5) {
        up = true;
        people.play(false);
        S.music('calm');
        people.ambry.goToMark('a-organ', { do: 'idle' });
        if (!said) {
          said = true;
          S.wait(0.8).then(() => S.talk(T.tour_organ));
        }
      } else if (up && d > 9 && !S.G.talk.now) {
        up = false;
        people.sit('keys');
        people.play(true);
        S.music('bridge');
      }
    },
    dispose() {},
  });
  addUse(L, {
    pos: pointOf(W.F.organ.manuals, 0, 0.1, 0.1),
    label: 'Play the organ',
    reach: 2.6,
    cone: 0.55,
    keep: true,
    when: () => up && !S.G.mode,
    fn: () => S.mode('organ5', { free: true }),
  });
}

function chair(S, L, W) {
  const f = W.F.chair.seat;
  addUse(L, {
    pos: { x: f.x, y: f.y + 0.4, z: f.z },
    label: 'Sit in the big chair',
    reach: 2.4,
    cone: 0.55,
    keep: true,
    when: () => !S.G.mode,
    fn: () => S.mode('chair5', { free: true }),
  });
}

function desk(S, L, W) {
  const f = W.F.strike.stand || { x: 0, y: 0, z: -12.7, ry: 0 };
  let said = false;
  addUse(L, {
    pos: { x: 0, y: 1.05, z: -13.6 },
    label: 'Look at the desk',
    reach: 2.6,
    cone: 0.6,
    keep: true,
    when: () => !S.G.mode,
    fn: () => {
      if (!said) {
        said = true;
        S.wait(1.6).then(() => S.talk(T.tour_desk));
      }
      return S.mode('look5', { free: true, frame: f, eye: [0, 1.62, 0.55], at: [0, 0.98, -0.72], fov: 52, wide: 60, text: 'The glass is locked' });
    },
  });
}

/** Sit and look. Wherever you look, that is where it looks; nobody asks you for anything. */
class Sitting extends Toy5 {
  constructor(G, L, o) {
    super(G, L, o);
    const f = L.W5.F.chair.seat;
    this.f = { x: f.x, y: f.y, z: f.z, ry: f.ry };
    this.yaw = 0;
    this.pitch = 0.02;
    this.lock = true; // the mouse stays with the eyes here, and so does a finger
    G.touch?.layout?.('walk', { stick: false, buttons: [] });
    this.view.sway = 0.35;
    this.aim(1.3);
    G.hud.prompt(null);
  }
  aim(sec) {
    const at = [Math.sin(this.yaw) * -4 * Math.cos(this.pitch), 0.95 + Math.sin(this.pitch) * 4, -4 * Math.cos(this.yaw) * Math.cos(this.pitch)];
    this.look(this.f, [0, 0.95, 0.18], at, 62, 62, sec);
  }
  work(dt) {
    const I = this.G.input;
    const l = I.look || { x: 0, y: 0 };
    const mx = (I.move?.x || 0) * dt * 1.2;
    const my = -(I.move?.y || 0) * dt * 0.8;
    if (!l.x && !l.y && !mx && !my) return;
    this.yaw = Math.max(-1.9, Math.min(1.9, this.yaw - l.x - mx));
    this.pitch = Math.max(-0.7, Math.min(0.6, this.pitch - l.y + my));
    this.aim(0.18);
  }
  auto(dt) {
    this.bt = (this.bt || 0) + dt;
    this.yaw = Math.sin(this.bt * 0.8);
    this.aim(0.2);
    if (this.bt > 4) this.leave({});
  }
}
MODES.chair5 ??= async () => ({ create: (G, L, o) => new Sitting(G, L, o) });

/** Look at one thing properly. */
class Looking extends Toy5 {
  constructor(G, L, o) {
    super(G, L, o);
    this.look(o.frame, o.eye, o.at, o.fov, o.wide, 1.1);
    if (o.text) G.hud.prompt(o.text);
  }
  auto() {
    if (this.t > 3) this.leave({});
  }
}
MODES.look5 ??= async () => ({ create: (G, L, o) => new Looking(G, L, o) });
