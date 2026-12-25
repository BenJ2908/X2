// To the cutter on rail four. Against the station, everybody helps and there are Vergers all over the deck. For it, everybody gets
// out of the way, the front seat is empty, and you have to hold the gantry until she comes.
import T from '../../story/lines/w7.js';
import { bystanders, helpers } from './people.js';
import { CROSS, GANTRY, HERS, UP } from './map.js';

export const road = (S) => (S.G.save.data.path === 'loyal' ? 'loyal' : 'dissent');
const SEAT = { x: HERS.x - 1.1, y: HERS.y + 1.1, z: HERS.z + 0.6 };
const GO = 'Get to the cutter on rail four.';
const BRIGHT = 2.7;

export const scramble = {
  id: 'scramble',
  at: 'start',
  async run(S, L) {
    const W = L.w7;
    S.G.weapons.stow(false);
    if (road(S) === 'loyal') await loyal(S, L, W);
    else await dissent(S, L, W);
    // up, over the side and down into the back seat
    W.hers.rock(0.35);
    S.sound('latch', SEAT, { vol: 0.8 });
    S.music('silence');
    await S.fade(1, 0.45);
  },
};

/** "Get in the back." */
const climb = (S) => S.use({ at: SEAT, label: 'Climb in the back', text: GO, reach: 3.6, cone: 0.35, sound: 'latch' });

// ---- against --------------------------------------------------------------------------------------------------------------------
async function dissent(S, L, W) {
  const { G } = S;
  G.combat.setHostile('verger', 'player');
  helpers(S, L, W);
  W.hers.crew(true);
  S.alert('green');
  S.music('tense');
  const at = (x, z, yaw = 0, y = 0) => ({ x, y, z, yaw });
  // two pairs, with lamps, looking behind things: one that is being sent the wrong way, one that will not step on wet paint
  S.spawn('search', [
    ['verger', at(-7.6, 20.6, 1.2), { patrol: [at(-7.6, 20.6), { at: at(-18.6, 21.4), wait: 5 }, { at: at(-17.6, 5.4), wait: 5 }], arrest: true }],
    ['verger', at(-9, 19, 1.2), { patrol: [at(-9, 19), { at: at(-19.4, 19.6), wait: 4 }, { at: at(-19, 4), wait: 6 }] }],
  ]);
  S.spawn('paint', [
    ['verger', at(3.4, 0.6, 0.6), { chat: 'paint' }],
    ['verger', at(4.9, 1.4, 1.4), { chat: 'paint' }],
  ]);
  S.talk(T.scramble_dissent);
  S.objective(GO, 'gantry', { up: 1.4 });
  S.nag(T.scramble_idle_dissent, 24);
  S.until(() => G.player.pos.z < 34.2 && G.player.pos.x < 17).then(async () => {
    await S.until(() => !G.talk.now);
    S.talk(T.scramble_wicks_dissent);
  });
  // the last of them: an officer, by the stairs, who has thought about it
  S.until(() => G.player.pos.z < 10).then(() => {
    S.music('fight');
    S.spawn('stairs', [
      ['officer', at(-8.6, -6.4, 2.6), { from: 'way-w', hold: 7 }],
      ['verger', at(-3, -7.2, 2.9), { from: 'way-w', hold: 7 }],
      ['verger', at(1.6, -7.4, 2.9), { from: 'way-e', hold: 8 }],
    ]);
  });
  await S.reach('landing', { r: 1.8 });
  await S.reach('gantry', { r: 1.9 });
  W.seat = S.talk(T.scramble_seat_dissent.slice(0, 4)); // the rest of it once we are both in
  await climb(S);
}

// ---- for --------------------------------------------------------------------------------------------------------------------------
async function loyal(S, L, W) {
  const { G } = S;
  bystanders(S, L, W);
  W.hers.crew(false);
  S.alert('red');
  L.setPower('all', BRIGHT); // the red lamps are on, and nobody has had time to turn the others off
  S.music('tense');
  S.sound('tannoy_chime', 'door', { vol: 0.8 });
  S.talk(T.scramble_loyal);
  S.objective(GO, 'gantry', { up: 1.4 });
  await S.reach('landing', { r: 1.8 });
  await S.reach('gantry', { r: 1.9 });
  S.done();
  await S.wait(1.6);
  // nobody in the front seat; somebody at the door
  const at = (x, z, yaw = 0) => ({ x, y: 0, z, yaw });
  S.music('fight');
  S.spawn('quiet', [
    ['hush', at(-12.6, -7.4, 3), { from: 'way-w' }],
    ['hush', at(-10.4, 0.6, 3), { from: 'way-w' }],
    ['tick', at(-9.8, -8.4, 3), { from: 'way-w' }],
    ['tick', at(-9.6, -10.2, 3), { from: 'way-w' }],
  ]);
  const second = S.until(() => S.alive('quiet') <= 1).then(() => {
    S.spawn('quiet', [
      ['hush', at(9.6, -6.6, 0), { from: 'way-e' }],
      ['hush', at(4.6, 2.4, 0), { from: 'way-e' }],
      ['tick', at(3, -5.6, 0), { from: 'way-e' }],
    ]);
    W.sent = true;
  });
  S.objective('Keep them off the cutter.', null, { kind: 'fight' });
  await second;
  await S.clear('quiet', { text: 'Keep them off the cutter.' });
  S.music('tense');
  await S.reach('gantry', { text: GO, r: 2.4, up: 1.4 });
  // out of breath, along the bridge, with something under her arm
  const her = (W.her = S.npc('achterberg', { x: 20.6, y: UP, z: CROSS, yaw: Math.PI / 2 }, { do: 'idle', held: 'spyglass', alert: 'stay' }));
  await her.goTo({ x: GANTRY.x + 1.7, y: UP, z: GANTRY.z - 0.5 }, { run: true, near: 0.5 });
  her.face?.({ x: HERS.x + 4, y: UP, z: HERS.z - 9 });
  await S.talk(T.scramble_seat_loyal);
  her.remove();
  W.hers.crew(true);
  W.hers.rock(0.3);
  S.sound('latch', SEAT, { vol: 0.7 });
  await climb(S);
}
