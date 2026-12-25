// C 11. She has had six years to prepare it.
//
// Nothing here takes the player's eyes away from them. She moves about her own room, and they turn their head.
import T from '../../story/lines/w6.js';
import { addUse } from '../../world/script.js';
import { rearm } from './arms.js';
import { dismiss } from './guards.js';
import { hushHud, quietly, rise, sit, staged } from './stage.js';

const SEAT = (L) => ({ x: L.F.chair.x, y: 0, z: L.F.chair.z, yaw: L.F.chair.yaw });

/** She is in, whatever it says on the door. */
export function her(S, L, at = 'h_in') {
  const D = L.w6;
  D.her ||= S.npc('caesura', at, { do: 'idle', alert: 'stay', glance: true });
  return D.her;
}

export const cell = {
  id: 'cell',
  at: 'cell',
  skip(S, L) {
    her(S, L, 'h_near');
    L.w6.c11.set(0);
    L.w6.sneak.on = false;
  },
  async run(S, L) {
    const D = L.w6;
    const P = S.G.player;
    D.sneak.on = false;
    S.G.combat.setHostile('verger', 'player', false);
    L.mind?.standDown();
    S.alert('green');
    const she = her(S, L);
    D.belt.root.visible = false;
    void D.c11.to(1);
    S.sound('door_foam', { x: 0, y: 1.2, z: 3.3 });
    quietly(S, { x: 0, y: 0, z: 1.75 }, 'reach');
    await S.until(() => P.pos.z < 2.35 && Math.abs(P.pos.x) < 5);
    S.done();
    dismiss(S, L);
    hushHud(S, true);
    void D.c11.to(0, 1.6);
    S.sound('door_foam', { x: 0, y: 1.2, z: 3.3 });
    await S.wait(1.2);
    await S.talk(T.cell);
    // one is received
    const chair = { x: L.F.chair.x, y: 0.55, z: L.F.chair.z };
    she.goToMark('h_near');
    she.watchFor(true);
    quietly(S, chair);
    S.nag(T.cell_sit, 5);
    await S.use({ at: chair, label: 'Sit down', reach: 2.4, cone: 0.5, thru: true, sound: 'cloth' });
    S.done();
    await sit(S, SEAT(L));
    await S.wait(0.5);
    await remarks(S, she);
    await hum(S, L, she, false);
    await S.wait(0.4);
    await S.talk(T.cell_third);
    await hum(S, L, she, true);
    await S.wait(1.4);
    await ear(S, she);
    await owls(S, she);
    await rise(S, { x: 0.4, y: 0, z: -1.2 });
  },
};

/** What she has prepared. She has rehearsed where to stand. */
async function remarks(S, she) {
  const go = (m) => () => void she.goToMark(m);
  await staged(S, T.cell_talk, {
    2: go('h_lamp'),
    3: () => she.play('shrug'),
    4: go('h_near'),
    8: () => she.play('look'),
    9: go('h_bed'),
    12: go('h_lamp'),
    14: go('h_near'),
    17: go('h_wall'),
    18: go('h_near'), // "Give me your A": she comes and stands in front of you for it
  });
}
/** Hold Use, and that is your A. The second time it lasts as long as you like. */
async function hum(S, L, she, again) {
  const A = S.G.audio;
  const P = S.G.player;
  const at = { x: 0, y: 0, z: 0 };
  const here = () => {
    at.x = P.eye.x + P.dir.x * 0.6;
    at.y = P.eye.y + P.dir.y * 0.6;
    at.z = P.eye.z + P.dir.z * 0.6;
    return at;
  };
  void she.goToMark('h_near');
  S.goal = { text: 'Hum the A.', at: here, kind: 'use' };
  let own = null;
  let third = null;
  let held = 0;
  let last = -9;
  const stop = () => {
    own?.stop(0.5);
    third?.stop(1.1);
    own = third = null;
    S.power('deep', 1);
  };
  await new Promise((ok) => {
    const u = addUse(L, {
      follow: here,
      thru: true,
      reach: 9,
      cone: -1,
      label: again ? 'Hum it again, for as long as you like' : 'Hum the A',
      hold: again ? 14 : 5.2,
      onHold: (k, dt) => {
        last = S.time;
        held += dt;
        own ||= A.loop('hum', 'hum_a', null, { gain: 1 });
        if (held > 2.2 && !third) third = A.loop('third', 'sing_third', she.pos, { gain: 1 });
        if (third) S.power('deep', 1 + 0.3 * Math.min(1, (held - 2.2) / 3)); // the lamp is a filament. It hears it too
      },
      fn: () => finish(),
    });
    const finish = () => {
      u.remove();
      stop();
      ok();
    };
    // letting go: early the first time means trying again, the second time it means that was as long as they liked
    S.until(() => {
      if (!own || S.time - last < 0.18) return !L.uses.includes(u);
      if (again && held > 3.4) finish();
      else stop();
      held = 0;
      return !L.uses.includes(u);
    });
  });
  S.done();
}
/** What came back, and what they did about it. */
async function ear(S, she) {
  const go = (m) => () => void she.goToMark(m);
  await staged(S, T.cell_ear, { 1: go('h_wall'), 4: go('h_wall2'), 6: () => she.play('shrug'), 7: go('h_near'), 9: () => she.play('look'), 13: go('h_bed'), 15: go('h_lamp') }); // prettier-ignore
}
async function owls(S, she) {
  await staged(S, T.cell_ask, { 0: () => void she.goToMark('h_near'), 2: () => she.play('shrug'), 6: () => void she.goToMark('h_wall2') });
}

export const choice = {
  id: 'choice',
  at: 'choice',
  skip(S, L) {
    rearm(S);
    L.w6.free(true);
    void her(S, L, 'h_near');
  },
  async run(S, L) {
    const D = L.w6;
    const { data } = S.G.save;
    D.sneak.on = false;
    S.G.combat.setHostile('verger', 'player', false);
    S.alert('green');
    hushHud(S, true);
    const she = her(S, L, 'h_wall2');
    she.watchFor(true);
    D.choosing(true);
    const bot = data.path === 'loyal' ? D.bell : D.wheel.use.pos;
    quietly(S, bot);
    S.G.hud.marker('door', () => D.wheel.use.pos, { kind: 'goal', label: 'The door' });
    S.G.hud.marker('bell', () => D.bell, { kind: 'goal', label: 'Captain Stroud' });
    S.hint('Two ways to finish this. The wheel opens the cell. The telephone rings Captain Stroud.', 10);
    S.nag(T.cell_idle, 17);
    const path = await new Promise((ok) => {
      D.wheel.o.onDone = () => ok('dissent');
      D.ring = () => ok('loyal');
    });
    D.choosing(false);
    for (const id of ['door', 'bell']) S.G.hud.marker(id, null);
    S.G.hud.hint('', 0);
    S.done();
    hushHud(S, false);
    data.path = path;
    S.G.save.write();
    if (path === 'loyal') S.sound('telephone_up', D.bell);
    she.watchFor(true);
    await S.talk(T.choice.replies[path]);
    D.free(false);
  },
};
