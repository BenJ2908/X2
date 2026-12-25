// The loyal road: four minutes in a small room with somebody you have just given away, and people coming through the wall for her.
import T from '../../story/lines/w6.js';
import { spawnPickup } from '../../actors/pickups.js';
import { addUse } from '../../world/script.js';
import { her } from './cell.js';
import { yourThings } from './out.js';

export const stand = {
  id: 'stand',
  at: 'stand',
  async run(S, L) {
    const D = L.w6;
    const { G } = S;
    G.save.data.path ??= 'loyal';
    if (G.save.data.path !== 'loyal') return;
    const she = her(S, L, 'h_bed');
    D.free(true);
    she.set('sit', { at: 'h_cot', seat: 0.46 });
    she.watchFor(true);
    await yourThings(S, L);
    await S.reach({ x: 0.4, y: 0, z: -1.4 }, { text: 'Wait for the Captain.', r: 2.6 });
    S.objective('Wait for the Captain.', null);
    const north = D.north.open();
    await S.wait(1.5);
    void S.talk(T.stand);
    await north;
    // she had a pot on. It is a long wait, and she is a good host
    const mug = (x, z) => spawnPickup(G, { x, y: 0.02, z }, 'tea');
    spawnPickup(G, { x: 2.7, y: 0.02, z: -2.4 }, 'shutter');
    mug(-2.3, -3.6);
    S.music('fight');
    S.alert('amber');
    void watching(S);
    await D.north.send('one', ['hush', 'hush', 'hush'], { gap: 1.6 });
    await S.clear('one', { text: 'Hold the cell.', left: 1, markAt: 2 });
    mug(0.5, -4.2);
    await S.wait(3);
    await D.west.open();
    await D.west.send('two', ['hush', 'hush', 'hush'], { gap: 1.8 });
    await S.clear(['one', 'two'], { text: 'Hold the cell.', left: 1, markAt: 2 });
    mug(2.4, -3.8);
    await S.wait(4);
    void D.north.send('three', ['hush', 'hush'], { gap: 2.4 });
    await S.wait(5);
    await D.west.send('four', ['muffler', 'hush'], { gap: 2.4 });
    await S.clear(['one', 'two', 'three', 'four'], { text: 'Hold the cell.', markAt: 3 });
    S.done();
    S.music('calm');
    S.alert('green');
    await S.wait(2);
    await captain(S, L, she);
    await telephone(S, D);
    S.end({ next: 'hub', rank: 6, notes: [['Commendation, Captain Stroud', 5]] });
    return S.later;
  },
};
/** She sits on her bed and is polite about it. */
async function watching(S) {
  for (const l of T.stand_watch) {
    await S.wait(13);
    if (S.goal?.kind !== 'fight') await S.until(() => S.goal?.kind === 'fight');
    S.bark(...l);
  }
}
/** To the minute. She knocks on the open door. */
async function captain(S, L, she) {
  const { G } = S;
  const stroud = S.npc('stroud', 'c_door', { alert: 'stay' });
  const cobb = S.npc('cobb', 'c_two', { alert: 'stay', held: 'verger' });
  const light = S.npc('lightowler', 'c_three', { alert: 'stay', held: 'verger' });
  S.objective('Captain Stroud.', () => stroud.pos, { up: 2 });
  S.sound('knock', { x: 0.7, y: 1.4, z: 3.2 });
  await S.wait(0.8);
  void stroud.goToMark('s_in');
  void cobb.goToMark('s_two');
  void light.goToMark('s_three');
  await S.until(() => stroud.pos.distanceTo(G.player.pos) < 6 || stroud.pos.z < 0.5);
  S.done();
  she.watchFor(stroud);
  await S.talk(T.stand_done.slice(0, 2));
  she.set('idle', { at: 'h_up' });
  await S.talk(T.stand_done.slice(2));
  // they take her out
  void she.leave('c_far');
  await S.wait(0.9);
  void light.leave('c_far2');
  void cobb.leave('c_far');
  await S.wait(1.4);
  void stroud.goToMark('s_note', { do: 'write' });
  await S.until(() => stroud.pos.distanceTo(G.player.pos) < 5 || !stroud.errand);
  stroud.watchFor(true);
  await S.talk(T.stand_notes.slice(0, 4));
  await stroud.goToMark('s_wall2'); // a look at the wall
  await S.say(...T.stand_notes[4]);
  void stroud.leave('c_far');
}
/** It is for you. */
async function telephone(S, D) {
  await S.wait(2.2);
  const ring = S.G.audio.loop('bell', 'telephone', D.bell, { gain: 1 });
  S.objective('Answer the telephone.', D.bell, { kind: 'use', up: 0.5 });
  await new Promise((ok) => addUse(S.L, { pos: D.bell, label: 'Answer it', reach: 2.1, cone: 0.6, thru: true, once: true, fn: ok }));
  ring?.stop?.(0.05);
  S.sound('telephone_up', D.bell);
  S.done();
  await S.wait(0.6);
  await S.talk(T.stand_ambry);
}
