// Test level for machines and crew behaviour. Three uses:
//   node tools/play.mjs --mod ../../tools/machineroom.js            the bot walks through crew, Fipple and a fight
//   node tools/play.mjs --mod ../../tools/machineroom.js --tour     everybody at work, no fighting
//   node tools/play.mjs --mod ../../tools/machineroom.js --job check   the crew's habits, one by one, each checked
//   tools/shot.mjs --mod ../tools/machineroom.js --eval "stage.show('grand', 0, -20, Math.PI)"   a photo studio
import * as THREE from 'three';
import { Plan, crate, bench, desk, chair } from '../src/gfx/kit.js';
import { makeBody } from '../src/actors/bodies.js';
import { inDoorway } from '../src/actors/npc/place.js';
import { Mover } from '../src/world/mover.js';
import { addUse } from '../src/world/script.js';

/** A body with nobody driving it: enough of an actor to hold a pose for a photograph. */
class Sitter {
  constructor(G, L, look, x, z, yaw, o = {}) {
    Object.assign(this, {
      G,
      L,
      look: null,
      down: false,
      downT: 0,
      crouch: 0,
      aiming: false,
      talking: false,
      pace: 'walk',
      speed: 0,
      grounded: true,
    });
    this.pos = new THREE.Vector3(x, o.y || 0, z);
    this.vel = new THREE.Vector3();
    this.yaw = yaw;
    this.body = makeBody(G, look, { team: o.team || 'quiet' });
    this.root = this.body.root;
    this.o = o;
    Object.assign(this, o.set || {});
    o.init?.(this.body, this);
    L.add(this);
  }
  update(dt) {
    this.o.tick?.(this.body, this, dt);
    if (this.down) this.downT += dt;
    this.pos.addScaledVector(this.vel, dt);
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    this.body.update(dt, this);
    this.L.light(this.body.u, this.pos.x, this.pos.y + 1.2, this.pos.z);
  }
}

/** Who is in the crew room, and what they are up to. */
function shift(S) {
  const all = {};
  const put = (who, at, o) => (all[who] = S.npc(who, at, o));
  put('dunnock', 'desk', {
    do: 'type',
    talk: [
      [
        ['dunnock', 'You are standing in my light.'],
        ['forty', 'Sorry.'],
        ['dunnock', 'It is not much of a light. Stay if you like.'],
      ],
      ['Still here, are you?'],
    ],
  });
  put('pell', 'bench', { do: 'sit', held: 'mug', chat: ['Tea is in the pot, love.'] });
  put('obuya', 'wall', { do: 'lean' });
  put('mabbutt', 'floor', { do: 'sweep' });
  put('binns', 'stores', { do: 'carry', route: ['stores', { at: 'shelf', wait: 3 }], look: 'rigger' });
  put('bao', 'bunk', { do: 'sleep', alert: 'stay' });
  put('fitter', 'panel', { do: 'work', look: 'tuner', name: 'Fitter', height: 1.05 });
  put('lookout', 'post', { do: 'watch', look: 'gunner', name: 'Lookout', held: 'lamp' });
  put('cook', 'corner', { do: 'drink', look: 'cook', name: 'Cook' });
  put('clerk', 'round', { look: 'clerk', name: 'Clerk', wander: 5, held: 'clipboard' });
  put('fipple', 'nook', { do: 'idle' });
  return all;
}
const must = (ok, what) => {
  if (!ok) throw new Error(`MACHINE ROOM: ${what}`);
};
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Wait for something that ought to happen before long. */
const soon = async (S, test, sec, what) => {
  const end = S.time + sec;
  await S.until(() => test() || S.time > end);
  must(test(), what);
};

const HABITS = {
  async lift(S, L) {
    const box = (b) =>
      b.box('steel', { size: [3, 0.2, 3], at: [0, 0, 0], bevel: 0.01 }).box('walnut', { size: [0.5, 0.46, 0.5], at: [-0.8, 0.2, 0] });
    const cols = [
      { c: [0, 0.1, 0], h: [1.5, 0.1, 1.5] },
      { c: [-0.8, 0.43, 0], h: [0.25, 0.23, 0.25] },
    ];
    const lift = new Mover(L, { at: [8, -0.2, -10], build: box, cols });
    const up = S.npc('liftman', { x: 8.7, y: 0, z: -10, yaw: 0 }, { look: 'rigger', name: 'Liftman' });
    const sat = S.npc('passenger', { x: 7.2, y: 0, z: -10, yaw: 0 }, { look: 'medic', name: 'Passenger', do: 'sit' });
    await S.wait(1.5);
    await lift.moveTo([8, 2.8, -10], 2);
    await S.wait(0.5);
    for (const n of [up, sat]) must(Math.abs(n.pos.y - 3) < 0.12, `${n.who} is at ${n.pos.y.toFixed(2)} m on a lift at 3 m`);
    await lift.moveTo([8, -0.2, -10], 2);
    await S.wait(0.5);
    for (const n of [up, sat]) must(Math.abs(n.pos.y) < 0.12, `${n.who} is at ${n.pos.y.toFixed(2)} m on a lift at 0 m`);
    must(sat.fixed, 'the passenger got up');
    up.remove();
    sat.remove();
    L.remove(lift);
    lift.dispose();
  },
  async fear(S, L) {
    const { clerk, cook } = L.crew;
    const foe = S.G.spawnEnemy('hush', { x: 0, y: 0, z: 3.4, yaw: Math.PI }, { alert: true });
    await soon(S, () => clerk.fright && clerk.crouch, 9, 'the clerk is not afraid');
    foe.remove();
    await soon(S, () => !clerk.fright, 40, 'the clerk is still afraid');
    cook.set('idle', { at: 'round', shelter: 'nook' });
    await soon(S, () => near(cook.pos, L.marks.get('round')) < 1, 15, 'the cook did not go to the middle');
    S.alert('red');
    await soon(S, () => near(cook.pos, L.marks.get('nook')) < 1 && cook.crouch, 12, 'the cook is not in the shelter');
    S.alert('green');
    await soon(S, () => near(cook.pos, L.marks.get('round')) < 1, 20, 'the cook did not come back');
  },
  async manners(S, L) {
    const n = S.npc('doorman', { x: 0, y: 0, z: 1, yaw: Math.PI }, { look: 'clerk', name: 'Doorman' });
    must(!inDoorway(L, n.pos.x, n.pos.y, n.pos.z), 'the doorman is in the door');
    let told = 0;
    const talk = async (who) => {
      told++;
      await who.say('Mind the doors.');
    };
    n.setTalk(talk, { once: true });
    await S.wait(0.5);
    must(n.canTalk(), 'the doorman will not talk');
    n.use.fn();
    await soon(S, () => told && !n.chatting, 9, 'the doorman never finished');
    must(!n.canTalk(), 'the doorman says it twice');
    await n.leave('shelf');
    must(!L.actors.includes(n), 'the doorman is still here');
  },
  async company(S, L) {
    const { mabbutt, fipple } = L.crew;
    const P = S.G.player;
    mabbutt.follow(true);
    fipple.follow(true);
    await S.wait(1);
    P.pos.set(0, 0, -41);
    P.yaw = 0;
    await soon(S, () => near(mabbutt.pos, P.pos) < 8 && near(fipple.pos, P.pos) < 6, 25, 'somebody was left behind');
    const thing = addUse(L, { pos: [2.4, 1.2, -44], label: 'Look at it', fn() {} });
    await soon(S, () => fipple.follower.known.has(thing), 45, 'Fipple is not curious');
    thing.remove();
    fipple.pat.fn();
    must(fipple.body.mood === 'delight', 'Fipple does not care');
    S.goal = { text: '', at: L.marks.get('start') };
    must(fipple.follower._way(P), 'Fipple does not know the way');
    S.goal = null;
    P.crouched = true;
    mabbutt.crouch = 1;
    mabbutt.set('watch', { at: 'line' });
    await soon(S, () => near(mabbutt.pos, L.marks.get('line')) < 0.8 && mabbutt.settled, 40, 'Mabbutt did not take up the post');
    must(!mabbutt.follower && !mabbutt.crouch, 'Mabbutt is still following');
  },
};

export default {
  id: 'machineroom',
  title: 'Machine room',
  seed: 7,
  start: 'start',
  ambient: [0.03, 0.028, 0.026],
  enemies: ['hush', 'tick', 'metronome', 'rest', 'grand', 'damper'],
  crew: ['fipple'],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-15, 15], z: [-46, 0], h: 9, style: 'great', ceil: 'vault', rise: 3 });
    p.room('crew', { x: [-6, 6], z: [0.4, 20], h: 3.4, style: 'service' });
    p.link('hall', 'crew', { w: 2.4, h: 2.6, door: { type: 'louvre' } });
    p.build();
    b.inCell('crew', () => {
      bench(b, { at: [-5.2, 0, 8], ry: Math.PI / 2 });
      bench(b, { at: [-5.2, 0, 13], ry: Math.PI / 2 });
      desk(b, { at: [4.9, 0, 12], ry: -Math.PI / 2, w: 2 });
      desk(b, { at: [4.9, 0, 5], ry: -Math.PI / 2, w: 1.6 });
      chair(b, { at: [4.0, 0, 12], ry: Math.PI / 2 });
      crate(b, { at: [-4.6, 0, 17], label: 'ROSIN' });
    });
    b.inCell('hall', () => {
      for (const [x, z] of [
        [-6, -12],
        [6, -14],
        [-8, -24],
        [3, -22],
        [9, -27],
        [-3, -32],
      ])
        crate(b, { at: [x, 0, z], size: [1.5, 1.15, 1], label: 'FELT' });
    });
    const right = -Math.PI / 2;
    L.mark('start', 0, 0, 18, 0);
    L.mark('bench', -5.0, 0, 8, right);
    L.mark('bunk', -5.0, 0, 13, right);
    L.mark('desk', 4.0, 0, 12, right);
    L.mark('panel', 4.15, 0, 5, right);
    L.mark('wall', 5.62, 0, 8.4, Math.PI / 2);
    L.mark('floor', -1.5, 0, 6, 1);
    L.mark('stores', -4.4, 0, 3, Math.PI / 2);
    L.mark('shelf', 3.6, 0, 2.6, right);
    L.mark('post', -4.2, 0, -2, 0);
    L.mark('corner', 3.2, 0, 17.4, 0.9);
    L.mark('round', 0.6, 0, 9.5, 0);
    L.mark('nook', -1.2, 0, 16.4, 2.6);
    L.mark('middle', 0, 0, -8, 0);
    L.mark('line', -2, 0, -9, 0);
    L.mark('far', 0, 0, -40, Math.PI);
    L.mark('ledge', 3, 3.1, -22, 0);
    for (const [i, x] of [-9, 0, 8, -4, 5].entries()) L.mark(`foe${i}`, x, 0, -38 - (i % 2) * 3, Math.PI);
  },
  async setup(S, L) {
    L.crew = shift(S);
  },
  beats: [
    {
      id: 'work',
      at: 'start',
      async run(S, L) {
        const { fipple, dunnock, mabbutt } = L.crew;
        fipple.follow(true);
        await S.wait(3);
        await S.reach('round', { text: 'Walk through the room' });
        dunnock._converse(); // what the prompt does
        await S.wait(1);
        must(dunnock.chatting, 'Dunnock is not listening');
        await S.until(() => !dunnock.chatting);
        must(dunnock.fixed, 'Dunnock got up');
        const there = await mabbutt.goToMark('corner', { run: true });
        must(there && near(mabbutt.pos, L.marks.get('corner')) < 1.2, 'Mabbutt did not get there');
        await fipple.sendTo({ x: 3, y: 2.4, z: 6 });
        must(Math.abs(fipple.pos.y + fipple.lift - 2.4) < 0.3, 'Fipple is at the wrong height');
      },
      skip(S, L) {
        L.crew.fipple.follow(true);
      },
    },
    {
      id: 'walk',
      at: 'round',
      async run(S, L) {
        const { mabbutt, binns, obuya } = L.crew;
        for (const n of [mabbutt, binns]) n.follow(true);
        obuya.follow(true, { near: 3 });
        await S.wait(0.5);
        const led = L.crew.cook.lead('middle');
        await S.reach('middle', { text: 'Bring them into the hall' });
        must(await Promise.race([led, S.wait(20).then(() => false)]), 'the cook never got there');
        await S.wait(3);
        for (const n of [mabbutt, binns, obuya]) must(near(n.pos, S.G.player.pos) < 9, `${n.who} was left behind`);
        obuya.follow(false);
        const gone = L.crew.cook.leave('stores');
        await S.wait(1);
        must(await Promise.race([gone, S.wait(40).then(() => false)]), 'the cook never left');
      },
    },
    {
      id: 'fight',
      at: 'middle',
      async run(S, L) {
        const { mabbutt, binns, fipple } = L.crew;
        for (const [n, at] of [
          [mabbutt, 'line'],
          [binns, 'middle'],
        ]) {
          if (!n.follower) n.warp(L.marks.get(at));
          n.follow(true).fight(true);
        }
        if (near(fipple.pos, S.G.player.pos) > 9) fipple.warp(L.marks.get('line'));
        S.alert('red');
        S.spawn(
          'a',
          ['foe0', 'foe1', 'foe2', 'foe3', 'foe4'].map((m) => ['hush', m, { alert: true }]),
        );
        await S.wait(6);
        mabbutt.hurt({ dmg: 999, dir: { x: 0, y: 0, z: 1 }, kind: 'hush' });
        must(mabbutt.down, 'Mabbutt did not fall');
        await S.clear('a', { text: 'Hold the hall' });
        S.alert('green');
        await S.until(() => !mabbutt.down);
        await S.wait(5);
        must(!mabbutt.ghost && mabbutt.hp > 0, 'Mabbutt is not himself');
        L.crew.dunnock.set('idle', { at: 'round' });
        await S.wait(8);
        must(near(L.crew.dunnock.pos, L.marks.get('round')) < 0.8, 'Dunnock did not come');
        S.end();
      },
    },
  ],
  jobs: {
    async check(S, L) {
      for (const [name, habit] of Object.entries(HABITS)) {
        await habit(S, L);
        console.log(`[crew] ${name}: ok at ${S.G.time.toFixed(1)} s`);
      }
      S.jobDone({ key: 'check', title: 'Crew', score: 1, pay: 0, lines: [] });
    },
  },
  /** Everybody at work, nobody to fight. */
  async tour(S, L) {
    L.crew.fipple.follow(true);
    await S.later;
  },
};

/** Photo studio used from the lab page. */
if (typeof window !== 'undefined')
  window.stage = {
    list: [],
    show(look, x, z, yaw = Math.PI, o = {}) {
      const { G, L } = window.lab;
      const s = new Sitter(G, L, look, x, z, yaw, o);
      this.list.push(s);
      return s;
    },
    clear() {
      for (const s of this.list) {
        window.lab.L.remove(s);
        s.body.dispose();
      }
      this.list.length = 0;
    },
  };
