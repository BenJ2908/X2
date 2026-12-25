// Down the ladder, over the threshold, and round three corridors with nothing in them but other people's jobs.
import T from '../../story/lines/w6.js';
import { addUse } from '../../world/script.js';
import { C11 } from './map.js';
import { onDuty } from './guards.js';
import { overheard } from './stage.js';

const below = (S, L) => S.G.combat.setHostile('verger', 'player', !!L.w6.passed);

/** What a stranger needs to be told: each of it once, and not before it has come up. */
async function coach(S, L) {
  const D = L.w6;
  const P = S.G.player;
  if (D.coached) return;
  D.coached = true;
  const had = (L.F.advised ||= new Set()); // kept over a restart: nobody is told twice
  const far = (e) => e.pos.distanceTo(P.pos);
  const any = (test) => L.actors.some((e) => e.team === 'verger' && !e.down && !e.dead && test(e));
  const back = (e) => (P.pos.x - e.pos.x) * -Math.sin(e.yaw) + (P.pos.z - e.pos.z) * -Math.cos(e.yaw) < -0.6;
  const told = [
    [
      () => any((e) => e.state === 'curious' && far(e) < 22),
      'He has an idea that there is somebody. Out of the light, stand still, and he will have another one.',
    ],
    [
      () => any((e) => (e.state === 'fighting' || e.state === 'searching') && far(e) < 26),
      'Seen. Running is allowed, and so is a cell with its door open. Two corners, and they lose you.',
    ],
    [
      () => any((e) => e.state === 'unaware' && far(e) < 4.5 && back(e)),
      '{melee} from behind and he sleeps till morning. Then you can take him under the arms, out of the light.',
    ],
    [() => P.noise > 8, 'That was plate, at a run. It carries. {crouch} to go quietly, or keep to the mats.'],
    [
      () => P.pos.z < 14.6 && any((e) => e.state === 'unaware' && far(e) < 17),
      'They see what is in the light. Keep to the dark, let the lamp go by, and follow it.',
    ],
  ];
  for (let i = told.length - 1; i >= 0; i--) if (had.has(told[i][1])) told.splice(i, 1);
  let rest = 0;
  while (told.length && ['down', 'rings', 'find'].includes(S.beat)) {
    await S.wait(0.3);
    rest -= 0.3;
    if (rest > 0 || !P.active || L.custody?.on) continue;
    const i = told.findIndex(([test]) => test());
    if (i < 0) continue;
    const [[, text]] = told.splice(i, 1);
    had.add(text);
    S.hint(text, 7);
    rest = 9;
  }
}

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
    await S.wait(8);
    void coach(S, L);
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
    void coach(S, L);
    void inside(S, P, pruett);
    await S.use({
      at: D.belt.pos,
      label: 'Take the key',
      text: 'Get the key to C 11.',
      hold: 1.3,
      reach: 1.9,
      cone: 0.7,
      thru: true,
      sound: 'pickup',
      goal: { up: 0.5 },
    });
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
    void coach(S, L);
    if (!D.capUse) cap(S, L);
    await S.use({ at: { x: C11.x + 0.42, y: 1.1, z: C11.z + 0.42 }, label: 'Turn the key', text: 'Find C 11.', hold: 1.2, reach: 2, cone: 0.7, thru: true, sound: 'key_turn', goal: { up: 0.9 } }); // prettier-ignore
  },
};
