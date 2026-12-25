// Where everything is in Watch Five. Metres. x across (+ to starboard), -z toward the window, y = 0 on the stage.
// The tiers are rings about the strike desk, so most places are given as an angle and a distance from it.
export const C = -14; // z of the strike desk
export const H = [0, 1.35, 2.7, 4.05]; // floors: the stage, tier one, tier two, the top
export const Y = H[3];
export const R = [12, 19, 29]; // lips of the tiers
const PI = Math.PI;

/** A place on a tier: a = angle (0 straight back from the desk, + to starboard), r metres from it. It looks at the desk, or `turn` past it. */
export const on = (a, r, tier, turn = 0) => ({ x: Math.sin(a) * r, y: H[tier], z: C + Math.cos(a) * r, yaw: a + turn });

export const ANTE = { x: [-5.5, 5.5], z: [27.1, 40], h: 4.6 };
export const LIFT = { x: [-1.4, 1.4], z: [40.4, 43.2], h: 2.9 };
export const POD = { at: [-23, H[2], -9.5], ry: PI / 2 }; // where they come in
/** The third bank: two long desks under the top tier. a0, a1: the angles they run between. */
export const BACK = { r: 25.3, seat: 26.55, port: [-0.5, -0.17], starboard: [0.17, 0.5] };
/** Wall desks in the galleries, facing the wall: [x, z, ry]. */
export const NICHES = [
  [22.35, -4.4, -PI / 2],
  [-22.35, 0.4, PI / 2],
];
export const CLOTH = [-1.42, H[1], -1.5]; // the dial nobody mentions
export const TEA = [-6.1, Y, 25.4];

/** Chairs that can be knocked over: angle, distance, tier, turn. The seat is 0.47 m up. */
export const CHAIRS = [
  [-0.665, 13.3, 1, 0],
  [0.665, 13.3, 1, 0],
  [-0.565, 20.35, 2, 0],
  [-0.335, 20.35, 2, 0],
  [0.6, 20.35, 2, 0],
  [-0.43, BACK.seat, 2, 0],
  [-0.24, BACK.seat, 2, 0],
  [0.25, BACK.seat, 2, 0],
  [0.42, BACK.seat, 2, 0],
];
export const SEAT = 0.47;
