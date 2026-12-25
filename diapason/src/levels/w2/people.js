// Who is about on a Sunday. Achterberg, who is banned from touching anything on this deck. Wicks, who is in the stores with the door
// shut. And some hands, who go home when it stops being quiet.
import { LIFT, UP } from './map.js';

const Q = Math.PI / 2;

export function people(S, L, W) {
  W.her = S.npc('achterberg', { x: LIFT.x + 0.92, y: 0, z: LIFT.z + 0.62, yaw: 0.5 }, { do: 'sit', held: 'pie', seat: 0.47, alert: 'stay' });
  W.wicks = S.npc('wicks', 'stores', { do: 'work', alert: 'stay' });
  W.hands = [
    S.npc('rigger', { x: -13, y: 0, z: 20, yaw: 0.6 }, { do: 'work', seed: 1, name: 'Rigger' }),
    S.npc('rigger', { x: -19.6, y: 0, z: 4.2, yaw: -1 }, { do: 'sweep', wander: 3, seed: 2, name: 'Sweeper' }),
    S.npc('tuner', { x: 29.9, y: UP, z: -12, yaw: Q }, { do: 'watch', seed: 0, name: 'Watchman' }),
    S.npc('cook', { x: 4.6, y: 0, z: 17, yaw: 0.9 }, { do: 'idle', held: 'tray', seed: 1, name: 'Cook' }),
    S.npc('rigger', { x: -29.9, y: UP, z: 12, yaw: -Q }, { do: 'carry', route: [{ at: { x: -29.9, y: UP, z: 12 }, wait: 2 }, { at: { x: -29.9, y: UP, z: -26 }, wait: 3 }], seed: 3, name: 'Hand' }), // prettier-ignore
  ];
  /** Everybody whose job this is not goes home. now: as if they had gone already. */
  W.leave = (now) => {
    for (const n of W.hands) {
      if (n.gone) continue;
      if (now) n.remove();
      else n.leave('lobby', { run: true });
    }
    W.hands.length = 0;
  };
  /** Achterberg has gone up to her cutter. She goes while you are looking at something else. */
  W.slip = () => W.her.gone || W.her.remove();
  /** And she has got out of it again, a little warm. now: she is standing there already. */
  W.back = (now) => {
    W.hers.ship.parts.crew.visible = false;
    W.slip();
    const spot = { x: 3.1, y: 0, z: -19.2, yaw: -0.6 };
    W.her = S.npc('achterberg', now ? spot : { x: 5.6, y: 0, z: -40.4, yaw: Math.PI }, { do: 'idle', alert: 'stay' });
    if (!now) S.wait(4).then(() => W.her.goTo(spot, { near: 0.4 }));
  };
}
