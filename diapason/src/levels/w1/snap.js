// The last two beats: String Nine, and a cup of tea.
import T from '../../story/lines/w1.js';
import { addUse } from '../../world/script.js';
import { DESK, F, GANTRY, stringAt } from './map.js';

const NINE = stringAt(9);

export const snap = {
  id: 'snap',
  at: 'snap',
  async run(S, L) {
    const W = L.w1;
    const P = S.G.player;
    S.alert('red');
    S.music('tense');
    W.far.to(1, 1.6);
    S.sound('shutter_big', L.marks.get('gantrydoor'));
    const g = S.spawn('gantry', [
      ['muffler', { x: -2.6, y: GANTRY.y, z: GANTRY.z, yaw: Math.PI }, { from: 'gantrydoor', hold: 2, hp: 9999 }],
      ['stopper', { x: 3.4, y: GANTRY.y, z: GANTRY.z, yaw: Math.PI }, { from: 'gantrydoor', hold: 2, hp: 9999 }],
    ]);
    await S.wait(1.5);
    await S.talk(T.snap_gantry);
    const talk = S.talk(T.snap_fray);
    await hitIt(S, L, W);
    void talk;
    P.god = true;
    S.sound('string_snap', { x: NINE[1], y: 3, z: NINE[2] }, { vol: 1, range: 90 });
    S.shake(0.9);
    await S.wait(2);
    for (const e of g) S.G.combat.hurt?.(e, { dmg: 99999, kind: 'blast' });
    await W.breach.drag();
    await W.breach.seal();
    gone(W);
    S.alert('amber');
    S.music('end');
    await S.wait(5);
    await S.talk(T.snap_after);
    S.alert('green');
    S.talk(T.snap_tannoy);
    W.fighting = false;
  },
  skip(S, L) {
    const W = L.w1;
    W.breach.set('sealed');
    W.far.set(1);
    gone(W);
    W.fighting = false;
    S.alert('green');
  },
};

/** String Nine is not there any more. */
function gone(W) {
  W.strings[9].root.visible = false;
  W.clamp.away();
}

async function hitIt(S, L, W) {
  const at = { x: NINE[1], y: 1.2, z: NINE[2] };
  S.objective('Hit string Nine with the key.', at, { kind: 'use', up: 0.8 });
  S.nag(T.snap_idle, 12);
  await new Promise((ok) => {
    L.addTarget({ pos: at, r: NINE[3] + 0.25, hp: 1e9, team: 'none', onHit: (h) => h?.kind === 'key' && ok() });
    const u = addUse(L, { pos: { x: at.x + 0.5, y: 1.2, z: at.z }, label: 'Hit it', reach: 2.4, cone: 0.5, fn: () => (u.remove(), S.G.weapons.act('melee'), S.wait(0.2).then(ok)) });
  });
  S.done();
}

// ---- tea ------------------------------------------------------------------------------------------------------------------

export const tea = {
  id: 'tea',
  at: 'round-door',
  async run(S, L) {
    const W = L.w1;
    S.alert('green');
    S.music('calm');
    W.dunnock.goToMark('dunnock', { do: 'drink' });
    S.objective('Have your tea.', 'desk', { up: 1.4 });
    S.nag(T.tea_idle, 20);
    await S.reach('desk', { r: 1.8 });
    await S.use({ at: { x: DESK[0] - 0.3, y: F + 1.02, z: DESK[2] + 0.5 }, label: 'Take the lid', text: 'Have your tea.', reach: 2.4, cone: 0.4, sound: 'cup' });
    S.done();
    await S.talk(T.tea);
    S.end({ next: 'hub', rank: 1 });
  },
};
