// The first two beats: the tram, and the punch hall. Everything the player's hands need is taught here, one thing at a time.
import T from '../../story/lines/w1.js';
import { teller } from '../../story/say.js';
import { addUse } from '../../world/script.js';
import { BELL } from './arrival.js';
import { F, TRAM_AT } from './map.js';

const [TX, , TZ] = TRAM_AT;
/** Where Fipple is stuck: under the long bench, two metres short of the front of the car. */
export const UNDER = { x: TX - 1.02, y: F, z: TZ - 3.1, yaw: -Math.PI / 2 };
const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;

/** Resolves when they have done it, or have been told and have had time to. */
async function teach(S, text, done, patience = 9) {
  const t = S.time;
  if (done()) return;
  S.hint(text, patience);
  await S.until(() => done() || S.time - t > patience);
  if (S.G.hud.tip?.text === text) S.hint('', 0); // there may be another up by now
}

// ---- the tram -------------------------------------------------------------------------------------------------------

const FLAT = 6; // the line about the B flat

/** Eight lines nobody is meant to be listening to. The ninth waits until there is somebody to look guilty: see run. */
async function induction(S, W) {
  const list = T.tram_induction.map((l, i) => ({ l, i })).filter((q) => q.i !== FLAT);
  const talk = S.G.talk;
  while (list.length && !W.off) {
    await S.until(() => W.off || (!talk.now && !talk.choice && !W.busy && S.time > (W.lull || 0)));
    if (W.off) return;
    const last = W.coming ? list.findIndex((q) => q.i === 8) : 0;
    const [q] = list.splice(Math.max(0, last), 1);
    const { time, hushed } = S;
    await S.talk([q.l], { unless: () => W.off });
    if (S.hushed !== hushed && S.time - time < 2.5) list.unshift(q); // cut off before anybody could tell what it was about
    if (q.i === 1) W.squeak = true;
    await S.wait(W.oiled ? 1.6 : 3.4);
  }
}

async function firstSteps(S, P) {
  const from = { x: P.pos.x, z: P.pos.z };
  await S.wait(1.6);
  let turned = 0;
  let [y, p] = [P.yaw, P.pitch];
  const looked = () => {
    turned += Math.abs(P.yaw - y) + Math.abs(P.pitch - p);
    [y, p] = [P.yaw, P.pitch];
    return turned > 1.1;
  };
  await teach(S, '{look} Look around', looked, 10);
  await S.wait(0.8);
  await teach(S, '{move} Walk', () => !near(P.pos, from, 0.9), 10);
}

export const tram = {
  id: 'tram',
  at: 'start',
  async run(S, L) {
    const W = L.w1;
    const P = S.G.player;
    S.G.weapons.stow(true);
    S.music('calm');
    W.ride.start();
    const talk = induction(S, W);
    firstSteps(S, P);
    await S.until(() => W.squeak);
    await S.wait(0.6);
    W.busy = true;
    W.fipple.toot('[one long note, up, like a hinge]');
    await S.talk(T.tram_squeak);
    W.busy = false;
    await find(S, L, W, P);
    await oil(S, L, W);
    W.coming = W.busy = true;
    S.hush();
    await Promise.all([W.ride.arrive(), S.talk([...T.tram_oiled, T.tram_induction[FLAT], ...T.tram_bflat])]);
    await S.wait(0.5);
    S.sound('tram_bell', { x: TX, y: F + 2, z: TZ }, { vol: 0.5 });
    W.tram.doors.to(1);
    S.sound('tram_doors', { x: TX + 1.4, y: F + 1, z: TZ });
    S.talk(T.tram_doors).then(() => (W.busy = false));
    S.objective('Get off at the Yoke.', 'alight', { up: 1.4 });
    S.nag(T.tram_idle, 14);
    if (P.crouched) teach(S, '{crouch} Stand up', () => !P.crouched, 8);
    await S.until(() => P.pos.x > TX + 1.9, { reach: L.marks.get('alight') });
    S.done();
    W.off = true;
    void talk;
  },
  skip(S, L) {
    const W = L.w1;
    W.ride.arrived();
    W.tram.doors.set(1);
    W.oiled = W.off = true;
    W.fipple.free();
  },
};

/** Something under the bench. Getting down to look is the first thing anybody asks of the player. */
async function find(S, L, W, P) {
  const eye = { x: UNDER.x + 0.35, y: F + 0.3, z: UNDER.z };
  S.objective('Find the squeak.', eye, { kind: 'use', up: 0.42 });
  S.nag(T.tram_squeak_idle, 11);
  let found = false;
  const use = addUse(L, { pos: eye, label: 'Look under the bench', reach: 2.1, cone: 0.6, fn: () => ((found = true), kneel(S, W, P)) });
  let told = false;
  await S.until(() => {
    if (!told && near(P.pos, UNDER, 2.6)) {
      told = true;
      S.hint('{crouch} Get down and look', 14);
    }
    return found || (P.crouched && near(P.pos, UNDER, 2.2));
  });
  use.remove();
  S.hint('', 0);
  S.done();
  W.busy = true;
  S.hush();
  W.fipple.found();
  await S.talk(T.tram_found);
  W.busy = false;
  W.lull = S.time + 8; // their hands are full
}

/** The prompt put them on their knees, so it is not for them to find out how to get up: the first step does it, or Fipple coming free. */
function kneel(S, W, P) {
  if (P.crouched) return;
  const { move } = S.G.input;
  const t = S.time;
  P.crouched = true;
  S.until(() => !P.crouched || W.oiled || (S.time - t > 0.8 && Math.hypot(move.x, move.y) > 0.3)).then(() => (P.crouched = false));
}

async function oil(S, L, W) {
  const can = W.tram.can;
  await S.use({ at: can.pos.clone(), label: 'Take the oil can', text: 'Oil it.', reach: 2.4, cone: 0.6, sound: 'pickup' });
  can.root.visible = false;
  S.objective('Oil it.', { x: UNDER.x + 0.35, y: F + 0.3, z: UNDER.z }, { kind: 'use', up: 0.42, sound: false });
  await S.use({ at: { x: UNDER.x + 0.3, y: F + 0.28, z: UNDER.z }, label: 'Oil it', hold: 1.1, reach: 2.3, cone: 0.55, sound: 'oil' });
  S.done();
  W.oiled = true;
  W.fipple.free();
}

// ---- the punch hall ---------------------------------------------------------------------------------------------------

export const punch = {
  id: 'punch',
  at: 'alight',
  async run(S, L) {
    const W = L.w1;
    S.G.weapons.stow(true);
    S.music('hub');
    await clockIn(S, L, W);
    await meet(S, L, W);
    await locker(S, L, W);
    await plate(S, L, W);
  },
  skip(S, L) {
    const W = L.w1;
    clockedIn(S, W);
    W.locker.set(1);
    takeKey(S, W);
    S.door('strings').unlock();
    W.dunnock.warp(L.marks.get('d-doors'));
  },
};

function clockedIn(S, W) {
  W.clockOn = false;
  W.clock.use.off = true;
  S.door('in').unlock();
}

async function clockIn(S, L, W) {
  W.clockOn = true;
  S.objective('Put your card in the clock.', W.clock.use.pos, { kind: 'use', up: 0.5 });
  S.nag(T.punch_clock_idle, 16);
  await W.clock.done;
  S.done();
  S.hush();
  clockedIn(S, W);
  await S.wait(0.7);
  S.talk(T.punch_clock);
}

async function meet(S, L, W) {
  const P = S.G.player;
  S.objective('Report to Dunnock.', 'desk', { up: 1.5 });
  // he starts when they are through the door, and does not look up
  await S.until(() => P.pos.x > -3.4 && P.pos.z < 49.6, { reach: L.marks.get('desk') });
  const talk = S.talk(T.punch_meet);
  await S.reach('desk', { r: 2.6 });
  S.done();
  W.dunnock.watchFor(true);
  await talk;
  W.kettle.boil = 1;
  await S.wait(1.4);
  await S.talk(T.punch_kettle);
  W.kettle.boil = 0.3;
}

function takeKey(S, W) {
  W.locker.key.root.visible = false;
  S.G.weapons.stow(false);
}

async function locker(S, L, W) {
  S.talk(T.punch_locker);
  W.lockerOn = true;
  const at = W.locker.use.pos;
  S.objective('Get the pitch key from your locker.', at, { kind: 'use', up: 0.4 });
  const idle = teller(S, T.punch_idle, 18);
  await new Promise((ok) => {
    W.onLocker = () => {
      W.locker.use.off = true;
      W.locker.to(1);
      S.sound('locker', at);
      ok();
    };
    S.until(() => (S.time % 9 < 0.02 && idle(), W.locker.use.off));
  });
  await S.wait(0.35);
  const key = W.locker.key;
  await S.use({
    at: key.pos.clone(),
    label: 'Take the pitch key',
    text: 'Get the pitch key from your locker.',
    reach: 2.2,
    cone: 0.6,
    sound: 'key_turn',
  });
  takeKey(S, W);
  await S.wait(0.6);
  S.G.weapons.act('inspect');
  await S.wait(0.8);
  await S.talk(T.punch_key);
}

async function plate(S, L, W) {
  const P = S.G.player;
  const at = { x: BELL[0] - 0.45, y: F, z: BELL[2] };
  W.dunnock.goToMark('d-plate');
  let rung = false;
  const talk = S.talk(T.punch_ring, { unless: () => rung });
  S.objective('Ring the bell-plate by the crib.', at, { kind: 'ring', up: 2.2 });
  S.nag(T.punch_ring_idle, 16);
  W.bell.onRung = () => (rung = true);
  W.bell.onFar = teller(S, T.punch_ring_idle, 5);
  // the button is shown when he has got to it, or has nothing more to say
  const t = S.time;
  const asked = () => S.time - t > 0.3 && (!S.G.talk.now || S.G.talk.now.text === T.punch_ring[2][1]);
  let told = false;
  await S.until(
    () => {
      if (!told && near(P.pos, at, 4.6) && asked()) {
        told = true;
        S.hint('{ring} Ring the key', 30);
      }
      return rung;
    },
    { ring: at },
  );
  S.hint('', 0);
  S.done();
  W.bell.onRung = W.bell.onFar = null;
  await Promise.all([openCrib(S, W), talk]);
  await S.talk(T.punch_ring_done);
  S.door('strings').unlock();
}

/** Up goes the shutter, and there is the thing on the rack, with a light on it, that nobody has mentioned. */
export async function openCrib(S, W, sec = 1.5) {
  S.sound('shutter_big', { x: BELL[0], y: F + 1.4, z: 39.2 }, { vol: 0.9 });
  await W.crib.to(1, sec);
}
