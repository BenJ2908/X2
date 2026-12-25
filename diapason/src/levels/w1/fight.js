// The fourth and fifth beats. First they come in and you have nothing but a tuning key; then you have a carbine, and so does everybody.
import T from '../../story/lines/w1.js';
import { teller } from '../../story/say.js';
import { addUse } from '../../world/script.js';
import { BELL } from './arrival.js';
import { openCrib } from './wayin.js';
import { stock } from './things.js';
import { CRIB, F } from './map.js';

/** For S.talk's `unless`: too late to begin with it once test() is true. What has been begun is finished. */
export const late = (test) => {
  let begun = false;
  return () => !begun && (test() || !(begun = true));
};

// ---- a hole in the wall ------------------------------------------------------------------------------------------------

export const breach = {
  id: 'breach',
  at: 'string9',
  async run(S, L) {
    const W = L.w1;
    W.fighting = true;
    S.hush();
    S.alert('amber');
    S.music('tense');
    const rack = crib(S, L, W);
    S.talk(T.breach_tannoy);
    W.leave();
    const br = W.breach;
    S.until(() => br.state === 'open' || br.hole.w > 0).then(() => S.alert('red'));
    S.wait(5.6).then(() => S.talk(T.breach_wall));
    await br.open({ sec: 5 });
    S.music('fight');
    await br.send('first', ['hush', 'hush', 'hush'], { gap: 1.5 });
    W.dunnock.goToMark('d-crib', { run: true });
    if (!W.armed) carbine(S, W, rack);
    await rack.got;
    S.done();
    await S.wait(0.5);
    S.talk(T.breach_carbine);
  },
  skip(S, L) {
    const W = L.w1;
    W.breach.set('open');
    W.crib.set(1);
    W.leave(true);
    armed(S, W);
    S.alert('red');
    W.dunnock.warp(L.marks.get('d-crib'));
  },
};

/**
 * The alarm shuts the crib. The plate and the rack behind it answer from the first moment, for whoever has done this before.
 * up(): the shutter is on its way. got: settles when the carbine is off its rack.
 */
function crib(S, L, W) {
  const P = S.G.player;
  let up = P.pos.x > CRIB.x[0] - 0.8 && P.pos.z > CRIB.z[0] - 0.4; // nobody is shut in with it
  if (!up) W.crib.to(0, 0.8);
  W.bell.onRung = () => {
    W.bell.onRung = null;
    up = true;
    S.hint('', 0);
    openCrib(S, W, 1.1);
  };
  const got = new Promise((ok) => {
    const u = addUse(L, { pos: W.gun.point, label: 'Take the carbine', reach: 2.3, cone: 0.55, when: () => up, fn: () => (u.remove(), ok()) });
  }).then(() => {
    armed(S, W);
    S.sound('pickup');
    S.G.music.sting?.('goal');
  });
  return { up: () => up, got };
}

/** Three of them in the hall, and nothing in your hands but a key. */
function carbine(S, W, rack) {
  const P = S.G.player;
  const plate = { x: BELL[0] - 0.45, y: F, z: BELL[2] };
  S.talk(T.breach_ring, { unless: () => W.armed });
  people(S, W);
  S.objective('Get the carbine from the crib.', () => (rack.up() ? W.gun.point : plate), { kind: 'ring', up: 2.15 });
  S.nag(T.breach_idle, 15);
  let told = false;
  S.until(() => {
    if (!told && !rack.up() && Math.hypot(P.pos.x - plate.x, P.pos.z - plate.z) < 4.8) {
      told = true;
      S.hint('{ring} Ring the plate', 8);
    }
    return rack.up();
  }).then(() => S.goal && Object.assign(S.goal, { kind: 'use', up: 0.5 }));
}

/** One of them, reeling, tries to say something. */
function people(S, W) {
  const P = S.G.player;
  const reeling = () => (S.groups.get('first') || []).find((e) => !e.down && !e.dead && e.stunned && e.pos.distanceTo(P.pos) < 7);
  S.until(() => W.armed || reeling()).then(() => S.talk(T.breach_people, { unless: late(() => W.armed) }));
}

function armed(S, W) {
  W.armed = true;
  W.gun.take();
  S.issue('carbine', 112);
}

// ---- the shift -----------------------------------------------------------------------------------------------------------

export const shift = {
  id: 'shift',
  at: 'rack',
  async run(S, L) {
    const W = L.w1;
    W.fighting = true;
    S.alert('red');
    S.music('fight');
    stock(S.G);
    watch(S, L, W);
    W.crew(true);
    S.talk(T.shift_crew);
    S.objective('Hold the String Hall.', 'landing', { kind: 'fight', up: 1.6 });
    // one: out of the hole and down both sides
    await W.breach.send('one', ['hush', 'hush', 'hush', 'hush'], { gap: 1.1 });
    await S.clear(['first', 'one'], { text: 'Hold the String Hall.', left: 1, markAt: 2 });
    // two: along the top walk, over your head
    await S.wait(2);
    W.top.to(1, 1.2);
    S.sound('shutter_big', L.marks.get('topdoor'));
    S.hush();
    S.talk(T.shift_top);
    S.spawn('two', [['hush', 'top-a', { from: 'topdoor' }], ['hush', 'top-b', { from: 'topdoor' }], ['hush', 'top-c', { from: 'topdoor' }]]); // prettier-ignore
    await S.clear(['first', 'one', 'two'], { text: 'Hold the String Hall.', left: 1, markAt: 2 });
    // three: up out of the duct, both ends
    await S.wait(2);
    S.hush();
    S.talk(T.shift_duct);
    await wells(S, L);
    await S.clear(['first', 'one', 'two', 'three'], { text: 'Hold the String Hall.', left: 1, markAt: 2 });
    // and the roof. Somebody sees them just before they let go
    await S.wait(1.5);
    S.hush();
    S.talk(T.shift_ticks);
    await S.wait(1.2);
    await ticks(S, L);
    await S.clear(['first', 'one', 'two', 'three', 'ticks'], { text: 'Hold the String Hall.', markAt: 9 });
    S.done();
    S.music('tense');
    await S.wait(1);
    await S.talk(T.shift_clear);
  },
  skip(S, L) {
    const W = L.w1;
    W.top.set(1);
    W.crew(false);
    stock(S.G);
  },
};

/** Up the ramps, one after another, and not out of the well that somebody is standing at. */
async function wells(S, L) {
  const P = S.G.player;
  const taken = (m) => P.pos.y < 3 && Math.hypot(P.pos.x - m.x, P.pos.z - m.z) < 5.5;
  for (const [post, side, other] of [
    ['duct-a', 'well-w', 'well-e'],
    ['duct-b', 'well-e', 'well-w'],
    ['duct-c', 'well-w', 'well-e'],
    ['duct-d', 'well-e', 'well-w'],
  ]) {
    S.spawn('three', [['hush', post, { from: taken(L.marks.get(side)) ? other : side }]]);
    await S.wait(0.8);
  }
}

/** Off the ceiling, all round, never on top of anybody. Whoever is under a roof has them come down at the foot of the landing. */
async function ticks(S, L) {
  let spots = ring(L, S.G.player.pos);
  if (spots.length < 6) spots = ring(L, L.marks.get('round'));
  for (const at of spots) {
    S.spawn('ticks', [['tick', at, { drop: 9 }]]);
    await S.wait(0.2);
  }
}

/** Six places round c: open deck on the same floor, five to nine metres off, nothing over them, and no two together. */
function ring({ nav, phys }, c) {
  const home = nav.node(c.x, c.y, c.z);
  const free = (n) => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([x, z]) => !phys.ray(n.x + x, n.y + 0.4, n.z + z, 0, 1, 0, 9.4)); // prettier-ignore
  const spots = [];
  for (const [r, turn] of [
    [7, 0],
    [5.6, 0],
    [8.8, 0],
    [7, 0.5],
    [5.6, 0.5],
    [8.8, 0.5],
  ])
    // prettier-ignore
    for (let i = 0; i < 6 && spots.length < 6; i++) {
      const a = ((i + turn) / 6) * Math.PI * 2 + 0.4;
      const n = nav.node(c.x + Math.sin(a) * r, c.y, c.z + Math.cos(a) * r, 1);
      if (!n || n.c !== home?.c || Math.abs(n.y - c.y) > 1.5 || Math.hypot(n.x - c.x, n.z - c.z) < 4.6) continue;
      if (free(n) && spots.every((q) => Math.hypot(q.x - n.x, q.z - n.z) > 1.8)) spots.push({ x: n.x, y: n.y, z: n.z, yaw: a });
    }
  return spots;
}

/** Things people shout. */
function watch(S, L, W) {
  const P = S.G.player;
  const bad = teller(S, T.shift_bad, 25);
  S.until(() => {
    if (P.hp < 34 && !P.dead) bad();
    return !W.fighting;
  });
}
