// Down the ladder, over the threshold, and round three corridors with nothing in them but other people's jobs.
import T from '../../story/lines/w6.js';
import { addUse } from '../../world/script.js';
import { C11 } from './map.js';
import { onDuty } from './guards.js';
import { overheard } from './stage.js';

const below = (S, L) => S.G.combat.setHostile('verger', 'player', !!L.w6.passed);

export const down = {
  id: 'down',
  at: 'foot',
  skip(S, L) {
    L.w6.passed = true;
  },
  async run(S, L) {
    const D = L.w6;
    const P = S.G.player;
    D.sneak.on = true;
    below(S, L); // nobody notices anybody until they have gone by
    const M = onDuty(S, L);
    M.cobb.post = { ...M.cobb.pos, yaw: Math.PI / 2 };
    S.objective('Get the key to C 11.', 'sillmid');
    await S.until(() => P.pos.z < 17.4 && Math.abs(P.pos.x) < 1.7);
    // the hum has stopped. Nothing on the screen and nobody says anything
    S.done();
    S.goal = { text: '', at: { x: 0, y: 0, z: 16.4 }, kind: 'reach' };
    await S.wait(4);
    await S.talk(T.down_hum);
    await S.wait(0.6);
    D.walk = true;
    await Promise.race([overheard(S, [M.cobb, M.lightowler], T.down_foam, 30), S.until(() => M.cobb.pos.x < -14)]);
    S.hint('Foam is quiet and plate is not. The ring round your feet is as far as you can be heard.', 8);
  },
};

export const rings = {
  id: 'rings',
  at: 'rings',
  skip(S, L) {
    hasKey(L);
  },
  async run(S, L) {
    const D = L.w6;
    const P = S.G.player;
    D.sneak.on = D.passed = D.walk = true;
    below(S, L);
    const { pruett } = onDuty(S, L);
    caught(S, L);
    void inside(S, P, pruett);
    await S.use({ at: D.belt.pos, label: 'Take the key', text: 'Get the key to C 11.', hold: 1.3, reach: 1.9, cone: 0.7, thru: true, sound: 'pickup', goal: { up: 0.5 } });
    hasKey(L);
    S.toast('The key to C 11');
    cap(S, L);
  },
};
async function inside(S, P, who) {
  await S.until(() => P.pos.distanceTo(who.pos) < 5.5);
  S.bark(...T.rings_pruett[0]);
}
function hasKey(L) {
  L.w6.belt.root.visible = false;
}
/** You have the key and could go. */
function cap(S, L) {
  const D = L.w6;
  if (D.capUse || S.flag('cap')) return;
  const { pruett } = D.men;
  D.capUse = addUse(L, {
    follow: () => D.cap.pos,
    label: 'Pick up his cap',
    reach: 1.9,
    thru: true,
    once: true,
    fn: () => {
      S.sound('pickup', D.cap.pos, { vol: 0.4 });
      D.cap.root.visible = false;
      D.capUse = addUse(L, {
        follow: () => pruett.body.head(D.capAt),
        label: 'Put it back on',
        hold: 1.1,
        reach: 2,
        thru: true,
        once: true,
        fn: () => {
          D.wear(pruett);
          S.flag('cap', true);
          S.flag('mercy', true);
          S.talk(T.rings_cap);
        },
      });
    },
  });
}
/** The first time anybody sees you, there is some discussion. */
async function caught(S, L) {
  if (L.w6.seen) return;
  await S.event('arrest');
  if (L.w6.seen) return;
  L.w6.seen = true;
  await S.talk(T.rings_caught);
}

export const find = {
  id: 'find',
  at: 'find',
  skip() {},
  async run(S, L) {
    const D = L.w6;
    D.sneak.on = D.passed = D.walk = true;
    below(S, L);
    onDuty(S, L);
    caught(S, L);
    if (!D.capUse) cap(S, L);
    await S.use({ at: { x: C11.x + 0.42, y: 1.1, z: C11.z + 0.42 }, label: 'Turn the key', text: 'Find C 11.', hold: 1.2, reach: 2, cone: 0.7, thru: true, sound: 'key_turn', goal: { up: 0.9 } }); // prettier-ignore
  },
};
