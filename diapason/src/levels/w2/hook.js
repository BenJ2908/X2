// They dig in. The answer is overhead, and it has eleven payments left on it.
import T from '../../story/lines/w2.js';
import { teller } from '../../story/say.js';
import { Fort, POSTS } from './fort.js';
import { first, one, through } from './siege.js';
import { FORT, LIP, RUN, UP } from './map.js';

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
    const P = S.G.player;
    const b = L.marks.get('booth');
    let up = false;
    S.until(() => up || (P.pos.y > UP - 0.5 && Math.hypot(P.pos.x - b.x, P.pos.z - b.z) < 5)).then(() => S.talk(T.hook_booth));
    await S.use({
      at: { x: b.x - 1.25, y: b.y + 1.05, z: b.z }, label: 'Take the crane', text: 'Get up to the booth. Drop the cutter on them.', reach: 2.4, cone: 0.3,
    }); // prettier-ignore
    up = true;
    S.objective('Drop the cutter on them.', null);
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
    S.hush();
    await S.talk(T.hook_drop);
  },
  skip(S, L) {
    const W = L.w2;
    W.slip();
    W.fort = new Fort(L);
    W.crane.wreck?.((FORT.z - RUN.z0) / (RUN.z1 - RUN.z0));
  },
};

/** Up out of the tender with their arms full of cushions. */
async function digIn(S, L, W) {
  W.fort.raise();
  for (let i = 0; i < POSTS.length; i++) {
    const [kind, x, z] = POSTS[i];
    const post = { x: FORT.x + x, y: 0, z: FORT.z + z, yaw: Math.PI };
    const from = W.whale.seat(i);
    const e = one(S, 'fort', kind, post, { from, hold: 0.7, hp: 3900, shield: kind === 'muffler' ? 1e5 : undefined, drops: false });
    first(e, (_, at) => through(e, at, [{ x: from.x * 0.5, y: 0, z: LIP - 4 }, { x: -1.2, y: 0, z: LIP + 1.6 }, { x: FORT.x + x, y: 0, z: FORT.z - 3 }, post])); // prettier-ignore
    await S.wait(0.45);
  }
  await S.wait(2);
}

function landed(S, L, W, r) {
  if (r.hit) W.slip();
  W.coats.rock(1.4);
  if (!r.hit) return;
  W.fort.burst();
  // shields are for in front
  for (const e of S.groups.get('fort') || []) {
    if (e.down) continue;
    const [x, z] = [e.pos.x - FORT.x, e.pos.z - FORT.z];
    const d = Math.hypot(x, z) || 1;
    e.hurt({ dmg: 9999, kind: 'blast', dir: { x: x / d, y: 0.5, z: z / d }, push: 11, by: S.G.player, team: 'player', part: 'body' });
  }
}
