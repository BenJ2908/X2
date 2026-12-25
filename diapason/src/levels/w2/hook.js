// They dig in. The answer is overhead, and it has eleven payments left on it.
import T from '../../story/lines/w2.js';
import { teller } from '../../story/say.js';
import { Fort, POSTS } from './fort.js';
import { STUCK } from './hold.js';
import { FORT, RUN } from './map.js';

export const hook = {
  id: 'hook',
  at: 'counter',
  async run(S, L) {
    const W = L.w2;
    S.G.weapons.stow(false);
    S.alert('red');
    S.music('tense');
    W.fort = new Fort(L);
    await digIn(S, L, W);
    S.talk(T.hook);
    W.her.set('type');
    S.nag(T.hook_idle, 26);
    await S.reach('booth', { text: 'Get up to the booth. Drop the cutter on them.', r: 2.2 });
    S.objective('Get up to the booth. Drop the cutter on them.', 'booth');
    S.talk(T.hook_booth);
    const miss = teller(S, T.hook_miss);
    const idle = teller(S, T.hook_idle);
    await S.mode('crane', {
      crane: W.crane,
      booth: 'booth',
      lesson: true,
      helper: 'Achterberg',
      targets: () => (S.groups.get('fort') || []).filter((e) => !e.down && !e.dead),
      zone: [[FORT.x - 4, -1, FORT.z - 4, FORT.x + 4, 5, FORT.z + 4]],
      onMiss: () => miss(),
      onIdle: () => idle(),
      onDrop: (at, r) => landed(S, L, W, r),
    });
    S.done();
    for (const e of S.groups.get('fort') || []) if (!e.down) e.hurt({ dmg: 9999, kind: 'blast' });
    await S.talk(T.hook_drop);
  },
  skip(S, L) {
    const W = L.w2;
    W.fort = new Fort(L);
    W.crane.wreck?.((FORT.z - RUN.z0) / (RUN.z1 - RUN.z0));
  },
};

/** Up out of the tender with their arms full of cushions. */
async function digIn(S, L, W) {
  W.fort.raise();
  POSTS.forEach(([kind, x, z], i) => {
    const post = { x: FORT.x + x, y: 0, z: FORT.z + z, yaw: Math.PI };
    S.wait(i * 0.25).then(() => S.spawn('fort', [[kind, post, { hold: 0.7, hp: 3900, shield: kind === 'muffler' ? 1e5 : undefined, drops: false }]]));
  });
  await S.wait(2);
}

function landed(S, L, W, r) {
  W.coats.rock(1.4);
  if (r.hit) W.fort.burst();
}
void STUCK;
