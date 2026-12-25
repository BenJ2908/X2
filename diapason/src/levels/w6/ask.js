// Thursday, off shift. A bowl of soup nobody has touched, a napkin, and a hatch he is not pointing at.
import T from '../../story/lines/w6.js';
import { HATCH, UP } from './map.js';
import { disarm } from './arms.js';
import { climb, quietly, rise, sit } from './stage.js';

const [W, E] = [Math.PI / 2, -Math.PI / 2];
const SEAT = { x: -15.5, y: UP, z: 28.02, yaw: W };

/** Them upstairs. Two more are at the far table and are not listening. */
export function canteen(S, L) {
  const D = L.w6;
  if (D.obuya) return;
  D.obuya = S.npc('obuya', { x: -16.86, y: UP, z: 28.02, yaw: E }, { do: 'sit', doorway: true });
  S.npc('diner', { x: -17.06, y: UP, z: 24.68, yaw: E }, { look: 'crew', do: 'sit', held: 'mug', seed: 3, doorway: true });
  S.npc('diner2', { x: -15.74, y: UP, z: 24.12, yaw: W }, { look: 'crew', do: 'sit', seed: 8, doorway: true });
  D.fipple = S.npc('fipple', { x: -12.7, y: UP, z: 28.9, yaw: 1.1 }, { alert: 'stay' });
}
async function turnOver(S, thing) {
  const t0 = S.time;
  const y = thing.pos.y;
  S.sound('paper', thing.pos, { vol: 0.5 });
  await S.until(() => {
    const k = Math.min(1, (S.time - t0) / 0.5);
    thing.root.rotation.z = Math.PI * k;
    thing.pos.y = y + Math.sin(Math.PI * k) * 0.09;
    return k >= 1;
  });
}

export const ask = {
  id: 'ask',
  at: 'ask',
  skip(S, L) {
    const D = L.w6;
    disarm(S);
    canteen(S, L);
    D.obuya.set('sit');
    D.cart.pos.z = 25.4;
    D.cart._place();
    D.hatch.set(1);
    D.napkin.root.rotation.z = Math.PI;
  },
  async run(S, L) {
    const D = L.w6;
    const P = S.G.player;
    canteen(S, L);
    disarm(S);
    await sit(S, SEAT, 0);
    S.G.snapCamera?.();
    D.obuya.watchFor(true);
    await S.wait(1.4);
    await S.talk(T.ask.slice(0, 4));
    const nap = { x: D.napkin.pos.x, y: D.napkin.pos.y, z: D.napkin.pos.z };
    await S.use({ at: nap, label: 'Turn the napkin over', text: 'Look at the napkin.', reach: 2.6, cone: 0.3, thru: true, sound: 'paper', goal: { up: 0.22 } });
    await turnOver(S, D.napkin);
    await S.wait(0.9);
    await S.talk(T.ask.slice(4));
    await S.talk(T.ask_things);
    D.obuya.watchFor(null);
    const edge = { x: -15.9, y: UP + 0.9, z: 28.02 };
    quietly(S, edge);
    await S.use({ at: edge, label: 'Get up', reach: 3, cone: -1, thru: true, sound: 'step_wood' });
    await rise(S, { x: -14.75, y: UP, z: 28.1 });
    const said = S.talk(T.ask_count);
    const cart = { x: D.cart.pos.x, y: UP + 0.9, z: D.cart.pos.z };
    S.nag(T.ask_idle, 24);
    await S.use({ at: cart, label: 'Move the trolley', text: 'Go down through the hatch.', reach: 2.3, cone: 0.6, thru: true, sound: 'cup' });
    S.sound('switch', cart);
    await D.cart.moveTo([D.cart.pos.x, UP, 25.4], 1.5);
    await S.use({ at: { x: HATCH.x - 0.4, y: HATCH.y + 0.6, z: HATCH.z }, label: 'Open the hatch', text: 'Go down through the hatch.', reach: 2.3, cone: 0.6, thru: true, sound: 'latch' }); // prettier-ignore
    await D.hatch.to(1, 0.9);
    await said;
    void P;
    D.fipple.sendTo({ x: -11.75, y: UP + 1.1, z: 27.95 }, { emote: 'sad', stay: true });
    await climb(S, false, T.down);
  },
};
