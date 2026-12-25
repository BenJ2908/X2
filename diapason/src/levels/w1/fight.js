// The fourth and fifth beats. First they come in and you have nothing but a tuning key; then you have a carbine, and so does everybody.
import T from '../../story/lines/w1.js';
import { teller } from '../../story/say.js';
import { addUse } from '../../world/script.js';
import { BELL } from './arrival.js';
import { openCrib } from './wayin.js';
import { stock } from './things.js';
import { F } from './map.js';

// ---- a hole in the wall ------------------------------------------------------------------------------------------------

export const breach = {
  id: 'breach',
  at: 'string9',
  async run(S, L) {
    const W = L.w1;
    W.fighting = true;
    S.alert('amber');
    S.music('tense');
    S.talk(T.breach_tannoy);
    W.leave();
    const br = W.breach;
    S.until(() => br.state === 'open' || br.hole.w > 0).then(() => S.alert('red'));
    S.wait(5.6).then(() => S.talk(T.breach_wall));
    await br.open({ sec: 5 });
    S.music('fight');
    await br.send('first', ['hush', 'hush', 'hush'], { gap: 1.5 });
    S.talk(T.breach_ring);
    people(S, W);
    W.dunnock.goToMark('d-crib', { run: true });
    await carbine(S, L, W);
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

/** One of them, reeling, tries to say something. */
function people(S, W) {
  const P = S.G.player;
  const reeling = () => (S.groups.get('first') || []).find((e) => !e.down && !e.dead && e.stunned && e.pos.distanceTo(P.pos) < 7);
  S.until(() => W.armed || reeling()).then(() => !W.armed && S.talk(T.breach_people));
}

async function carbine(S, L, W) {
  const P = S.G.player;
  const plate = { x: BELL[0] - 0.45, y: F, z: BELL[2] };
  let up = false;
  W.bell.onRung = () => {
    if (up) return;
    up = true;
    W.bell.onRung = null;
    S.hint('', 0);
    openCrib(S, W, 1.1);
  };
  S.objective('Get the carbine from the crib.', () => (up ? W.gun.point : plate), { kind: 'ring', up: 2.15 });
  S.nag(T.breach_idle, 15);
  let told = false;
  S.until(() => {
    if (!told && !up && Math.hypot(P.pos.x - plate.x, P.pos.z - plate.z) < 4.8) {
      told = true;
      S.hint('{ring} Ring the plate', 8);
    }
    return up;
  });
  await new Promise((ok) => {
    const u = addUse(L, { pos: W.gun.point, label: 'Take the carbine', reach: 2.3, cone: 0.55, when: () => up, fn: () => (u.remove(), ok()) });
    S.until(() => up).then(() => S.goal && Object.assign(S.goal, { kind: 'use', up: 0.5 }));
  });
  S.done();
  armed(S, W);
  S.sound('pickup');
  S.G.music.sting?.('goal');
  await S.wait(0.5);
  S.talk(T.breach_carbine);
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
    S.talk(T.shift_top);
    S.spawn('two', [['hush', 'top-a', { from: 'topdoor' }], ['hush', 'top-b', { from: 'topdoor' }], ['hush', 'top-c', { from: 'topdoor' }]]); // prettier-ignore
    await S.clear(['first', 'one', 'two'], { text: 'Hold the String Hall.', left: 1, markAt: 2 });
    // three: up out of the duct, both ends
    await S.wait(2);
    S.talk(T.shift_duct);
    S.spawn('three', [['hush', 'duct-a', { from: 'ductwest' }], ['hush', 'duct-b', { from: 'ducteast' }], ['hush', 'duct-c', { from: 'ductwest' }], ['hush', 'duct-d', { from: 'ducteast' }]]); // prettier-ignore
    await S.clear(['first', 'one', 'two', 'three'], { text: 'Hold the String Hall.', left: 1, markAt: 2 });
    await S.wait(1.5);
    ticks(S);
    S.talk(T.shift_ticks);
    await S.clear(['first', 'one', 'two', 'three', 'ticks'], { text: 'Hold the String Hall.', markAt: 3 });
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

/** Off the ceiling, all round, never on top of anybody. */
function ticks(S) {
  const P = S.G.player;
  const list = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const p = S.L.nav.node({ x: P.pos.x + Math.sin(a) * 7, y: P.pos.y, z: P.pos.z + Math.cos(a) * 7 }) || P.pos;
    list.push(['tick', { x: p.x, y: p.y, z: p.z, yaw: a }, { drop: 9 }]);
  }
  S.spawn('ticks', list);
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
