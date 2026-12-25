// Watch Seven without the Watch: the deck on an ordinary day, a flight for pleasure, and the picket round from the duty board.
import T from '../../story/lines/w7.js';
import { addUse } from '../../world/script.js';
import { HERS } from './map.js';
import { helpers } from './people.js';
import { Wireless } from './wireless.js';

export async function tour(S, L) {
  const W = L.w7;
  const { G } = S;
  helpers(S, L, W);
  for (const n of W.hands) n.lines = null;
  W.hers.crew(true);
  S.alert('green');
  G.weapons.stow(false);
  addUse(L, {
    pos: { x: HERS.x - 1.1, y: HERS.y + 1.1, z: HERS.z + 0.6 },
    label: 'Climb in the back',
    reach: 3.6,
    cone: 0.35,
    async fn() {
      const back = { x: G.player.pos.x, y: G.player.pos.y, z: G.player.pos.z, yaw: G.player.yaw };
      await S.fade(1, 0.4);
      await S.mode('flight', { course: 'tour', lesson: true, card: false });
      G.player.spawn(back);
      S.music('calm');
    },
  });
  // the stairs that everybody else takes: down to the intake, and up again
  const door = (from, to, label) => {
    const m = L.marks.get(from);
    addUse(L, {
      pos: { x: m.x, y: m.y + 1.4, z: m.z },
      label,
      reach: 2.6,
      cone: 0.3,
      async fn() {
        await S.fade(1, 0.35);
        S.sound('door_open');
        G.player.spawn(L.marks.get(to));
        S.fade(0, 0.5);
      },
    });
  };
  door('way-e', 'ledge', 'Take the stairs down');
  door('ledge', 'way-e', 'Take the stairs up');
  await S.wait(1.5);
  await S.talk(T.tour);
  await S.until(() => false);
}

export async function picket(S, L) {
  const W = L.w7;
  const { G } = S;
  const air = (W.air = new Wireless(S));
  const small = { idle: air.small(T.fly_idle, 24), near: air.small(T.fly_close, 30), hit: air.small(T.fly_hit, 20), good: air.small(T.fly_good, 34) };
  G.player.spawn(L.marks.get('way-e'));
  G.engine.post.u.fade.value = 1;
  const best = G.save.data.best?.picket || 0;
  let told = false;
  const r = await S.mode('flight', {
    course: 'picket',
    hold: true,
    onEvent: (name) => {
      if (name === 'piece' && !told) {
        told = true;
        air.tell(T.picket);
      }
      small[name]?.();
    },
  });
  S.fade(0, 0.8);
  if (r.score > best && best > 0) await S.talk(T.picket_best);
  S.jobDone({ key: 'picket', title: 'Picket', score: r.score, unit: 'points', medal: r.medal });
}
