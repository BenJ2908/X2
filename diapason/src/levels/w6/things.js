// Everything in the Echo that moves or can be used. hang() puts it all there as it stands on Thursday evening and returns it as
// L.w6: the beats, their skips and the tour only ever talk to this.
import { Hinged, shutterLeaf } from '../../gfx/decks/works.js';
import { telephone } from '../../gfx/decks/front.js';
import { Mover } from '../../world/mover.js';
import { Wheel } from '../../world/toys.js';
import { Breach } from '../../world/breach.js';
import { Custody } from '../../world/custody.js';
import { addUse } from '../../world/script.js';
import T from '../../story/lines/w6.js';
import { C11, CELLS, DOORS, HATCH, UP } from './map.js';
import { FoamDoor, Rolling, cellLeaf } from './doors.js';
import { trolley } from './props.js';
import { lodgers, records } from './cells.js';
import { toys } from './play.js';
import { Sneak } from './sneak.js';
import * as THREE from 'three';

const E = -Math.PI / 2;
const FOAM = [[0xb9b2a4, 6, 'cloth']];

export function hang(S, L) {
  const { F } = L;
  const W = (L.w6 = { S, L, F, doors: {}, cells: {} });
  W.after = (sec, fn) => void S.wait(sec).then(fn);
  upstairs(L, W);
  for (const [id, d] of Object.entries(DOORS)) W.doors[id] = new FoamDoor(L, { id, ...d, squeak: id === 'east' });
  for (const k in CELLS) W.cells[k] = cellLeaf(L, k, k === 'empty' || k === 'hold' ? 0.72 : 0);
  W.empty = addUse(L, { pos: [CELLS.empty.at + 0.35, 1.1, 14.2], reach: 2.2, cone: 0.7, thru: true, label: () => (W.cells.empty.open > 0.3 ? 'Pull the door to' : 'Push the door open'), fn: () => (S.sound('door_foam', { x: CELLS.empty.at, y: 1, z: 14.2 }), W.cells.empty.to(W.cells.empty.open > 0.3 ? 0 : 0.72, 0.8)) }); // prettier-ignore
  hers(S, L, W);
  records(S, L);
  lodgers(S, L, W);
  threshold(S, L, W);
  custody(S, L, W);
  sergeant(L, W);
  W.north = new Breach(S, L, 'north', { front: FOAM });
  W.west = new Breach(S, L, 'west', { front: FOAM });
  W.sneak = new Sneak(S, L);
  toys(S, L, W);
  S.G.combat.setHostile('verger', 'player', !S.G.touring);
  return W;
}

// ---- the canteen ---------------------------------------------------------------------------------------------------------------
function upstairs(L, W) {
  W.hatch = new Hinged(L, { at: [HATCH.x - 0.42, HATCH.y, HATCH.z], ry: E, w: 1.08, h: 1.23, t: 0.05, angle: 1.7, build: hatchLeaf });
  W.cart = new Mover(L, { at: [-11.6, UP, HATCH.z + 0.05], ry: Math.PI / 2, build: (b) => trolley(b, {}), cols: [{ c: [0, 0.45, 0], h: [0.48, 0.45, 0.28] }] }); // prettier-ignore
  W.napkin = new Mover(L, { at: [-15.86, UP + 0.775, 28.06], ry: 0.2, build: (b) => b.box('cloth', { at: [0.09, 0, 0], size: [0.18, 0.006, 0.2], tint: 'cream', bevel: 0.002 }) }); // prettier-ignore
}
function hatchLeaf(b) {
  b.box('enamel', { size: [1.08, 1.23, 0.035], tint: 'celadon', bevel: 0.012 });
  for (let i = 0; i < 6; i++) b.box('enamel', { at: [0, 0.2 + i * 0.14, 0.022], size: [0.82, 0.08, 0.02], tint: 'bottle', bevel: 0.008 });
  b.box('brass', { at: [0.42, 0.52, 0.03], size: [0.05, 0.18, 0.04], bevel: 0.008 });
}

// ---- the threshold ---------------------------------------------------------------------------------------------------------------
/** A shutter between the block and the lobby. It is up all day; on the way out it is down, and there is a wheel. */
function threshold(S, L, W) {
  const H = 2.68;
  const at = [0, H - 0.04, 18.75];
  const leaf = new Mover(L, {
    at,
    build: (b) => shutterLeaf(b, { w: 2.36, h: H, look: 'crib' }),
    cols: [{ c: [0, H / 2, 0], h: [1.18, H / 2, 0.05] }],
  });
  W.wind = new Wheel(L, { at: [1.5, 1.2, 17.3], ry: E, r: 0.26, hold: 7, spokes: 5, tint: 0xb4402c, label: 'Wind it up', onTurn: (k) => W.lift(k) });
  W.wind.use.off = true;
  // a third of it is boots
  W.lift = (k) => {
    leaf.pos.y = (H - 0.04) * k;
    leaf._place();
  };
  W.shutter = (down) => {
    W.lift(down ? 0 : 1);
    W.wind.use.off = !down;
    if (down) W.wind.reset();
  };
  W.lift(1);
}

// ---- C 11 --------------------------------------------------------------------------------------------------------------------------
function hers(S, L, W) {
  W.c11 = new Rolling(L, { ...C11, w: 1.24, h: 2.26 });
  // side by side on the back of the screen: the wheel that lets it go, and the bell, which is a telephone, which is Captain Stroud
  W.wheel = new Wheel(L, { at: [-0.85, 1.22, 0.88], ry: Math.PI, r: 0.24, hold: 1.8, label: 'Open the cell', spokes: 5 });
  W.wheel.use.off = true;
  W.bell = { x: 0.85, y: 1.2, z: 0.74 };
  W.bellUse = addUse(L, {
    pos: W.bell,
    label: 'Ring for Captain Stroud',
    hold: 1.8,
    reach: 2,
    cone: 0.7,
    thru: true,
    fn: () => W.ring?.(),
    off: true,
  });
  W.choosing = (on) => (W.wheel.use.off = W.bellUse.off = !on);
  W.free = (now) => (now ? W.c11.set(1) : W.c11.to(1, 1.6));
  W.phone = new Mover(L, { at: [0.85, 1.08, 0.8], ry: Math.PI, build: (b) => telephone(b, { at: [0, 0, 0] }) });
  W.soup = new Mover(L, { at: [3.4, 0.03, 6.05], ry: Math.PI, build: (b) => trolley(b, { cloth: true, soup: true }), cols: [{ c: [0, 0.45, 0], h: [0.46, 0.45, 0.27] }] }); // prettier-ignore
  W.under = addUse(L, { pos: [3.4, 0.7, 5.8], label: 'Look under the cloth', reach: 2, fn: () => S.toast('Your guns, in a tablecloth. A note: NOT YET. IT IS VERY QUIET IN THERE. O.', { sec: 6 }) }); // prettier-ignore
}

// ---- the sergeant ----------------------------------------------------------------------------------------------------------------
/** The key on his belt and the cap on the floor, which can go back where it belongs. */
function sergeant(L, W) {
  const { x, z } = L.F.pruett;
  W.belt = new Mover(L, { at: [x + 0.24, 0.62, z + 0.2], ry: 0.4, build: (b) => {
    b.at({ rx: Math.PI / 2 }, () => b.torus('brass', { R: 0.035, r: 0.005 }));
    b.cyl('brass', { at: [0, -0.13, 0], r: 0.007, h: 0.11, seg: 6 });
    b.box('brass', { at: [0.014, -0.125, 0], size: [0.026, 0.03, 0.006], bevel: 0.001 });
  } }); // prettier-ignore
  W.cap = new Mover(L, { at: [x + 0.62, 0.01, z + 0.42], ry: 0.8, build: (b) => {
    b.cyl('cloth', { r: 0.105, r2: 0.13, h: 0.08, tint: 'oxblood', seg: 16 });
    b.cyl('leather', { at: [0, 0, 0], r: 0.108, h: 0.022, tint: 'ink', seg: 16 });
    b.box('leather', { at: [0, 0.004, -0.13], rot: [0.25, 0, 0], size: [0.15, 0.008, 0.08], tint: 'ink', bevel: 0.003 });
    b.box('brass', { at: [0, 0.05, -0.122], size: [0.03, 0.03, 0.008], bevel: 0.002 });
  } }); // prettier-ignore
  W.capAt = new THREE.Vector3();
  W.wear = (who) => {
    W.cap.root.visible = true;
    L.add({
      update() {
        who.body.head(W.capAt);
        W.cap.root.position.set(W.capAt.x, W.capAt.y + 0.09, W.capAt.z);
        W.cap.root.rotation.y = who.yaw;
      },
    });
  };
}

// ---- being caught ---------------------------------------------------------------------------------------------------------------------
function custody(S, L, W) {
  const door = W.cells.hold;
  L.custody = new Custody(S, L, {
    to: 'hold',
    lines: T.custody,
    sound: 'door_foam',
    tip: 'Stand still and they will take you, quite politely. Or run. Two corners, and they lose you.',
    dark: () => {
      door.set(0);
      // there is no form, so one has to be made, and everybody who can spell is sent for
      W.men?.cards.forEach(
        (e, i) => !e.down && !e.dead && e.send({ at: { x: -20.2 + i * 1.5, y: 0, z: 1.1, yaw: 0 }, wait: 48, clip: 'look', run: true }),
      );
    },
    held: async () => {
      await S.use({ at: [CELLS.hold.at - 0.25, 1.0, 14.6], label: 'Put your arm through the hatch', hold: 2.4, text: 'Do not put your arm through the hatch.', reach: 2.2, cone: 0.6, thru: true, sound: 'latch' }); // prettier-ignore
      S.sound('door_foam', { x: CELLS.hold.at, y: 1, z: 14.2 });
      void door.to(0.72, 1);
      if (W.belt.root.visible) S.hint('The card table is empty. They have all gone to Records, to draw up a form for you.', 8);
    },
  });
}
