// Proving ground for src/world/script.js and the things missions are made of. Every helper is used once by the test pilot
// and checked; anything that misbehaves stops the script with a message.
//   node tools/play.mjs --mod ../../tools/scriptroom.js --sec 200 [--die 1.5]
//   node tools/play.mjs --mod ../../tools/scriptroom.js --job trial
import { Plan, desk } from '../src/gfx/kit.js';
import { Wheel, Lever, Stop, Button, Gauge, Lamp } from '../src/world/toys.js';
import { Mover } from '../src/world/mover.js';
import { placeCard } from '../src/world/card.js';
import { MODES } from '../src/levels/index.js';
import * as proof from './proofmode.js';

const must = (ok, what) => {
  if (!ok) throw new Error(`PROVING GROUND: ${what}`);
};
const near = (a, b, d, what) => must(Math.abs(a - b) <= d, `${what}: expected about ${b}, got ${a}`);

export default {
  start: 'start',
  ambient: [0.03, 0.028, 0.026],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-8, 8], z: [-10, 10], h: 7, style: 'service' });
    p.room('back', { x: [-4, 4], z: [-20, -10.4], h: 4, style: 'service' });
    p.link('hall', 'back', { at: 0, w: 2, h: 2.4, door: { type: 'louvre', locked: true }, id: 'mid' });
    p.build();
    b.inCell('hall', () => desk(b, { at: [5, 0, 5], ry: Math.PI, w: 2 }));
    L.mark('start', 0, 0, 7, 0);
    L.mark('far', 0, 0, -17, 0);
    L.mark('lift', -5, 0, -5, 0);
    L.mark('foe1', -2, 0, -18, Math.PI);
    L.mark('foe2', 2, 0, -18, Math.PI);
    L.zone('back', [-4, 0, -20, 4, 4, -11.5]);
  },
  async setup(S, L) {
    const y = 1.25;
    L.toys = {
      wheel: new Wheel(L, { at: [7.9, y, 0], ry: -Math.PI / 2, hold: 2, onTurn: (k) => (L.turned = k), onDone: () => (L.wound = true) }),
      lever: new Lever(L, { at: [7.9, y, -2], ry: -Math.PI / 2, onThrow: (on) => (L.thrown = on) }),
      stop: new Stop(L, { at: [7.9, y, -4], ry: -Math.PI / 2, text: 'Vox\nHumana 8', onPull: (out) => (L.pulled = out) }),
      button: new Button(L, { at: [7.9, y, -6], ry: -Math.PI / 2, onPress: () => (L.pressed = (L.pressed || 0) + 1) }),
      gauge: new Gauge(L, { at: [7.9, y + 0.6, -3], ry: -Math.PI / 2, text: 'WIND' }),
      lamp: new Lamp(L, { at: [7.9, y + 0.6, -5], ry: -Math.PI / 2 }),
    };
    L.turned = L.pressed = 0;
    L.wound = L.thrown = L.pulled = false;
    L.lift = new Mover(L, { at: [-5, 0, -5], build: (b) => b.box('steel', { size: [2.4, 0.2, 2.4], at: [0, 0, 0], bevel: 0.01 }), cols: [{ c: [0, 0.1, 0], h: [1.2, 0.1, 1.2] }] });
    L.card = placeCard(S, L, [5, 0.76, 5.1], { ry: Math.PI, level: 'w1' });
  },
  beats: [
    {
      id: 'words',
      at: 'start',
      async run(S, L) {
        const { G } = S;
        await S.say('dunnock', 'One line.');
        await S.talk([
          ['dunnock', 'Two.'],
          ['forty', 'Three.', { quick: true }],
        ]);
        const id = await S.ask({ prompt: 'Well?', options: [{ id: 'a', text: 'Yes.' }, { id: 'b', text: 'No.' }], replies: { a: [['dunnock', 'Good.']] } }); // prettier-ignore
        must(id === 'a', 'the pilot takes the first answer');
        const t0 = S.time;
        must((await S.timer('Dry', 1.5).out) === true, 'a timer that runs dry says so');
        near(S.time - t0, 1.5, 0.15, 'a timer keeps time');
        const t = S.timer('Stopped', 9);
        await S.wait(0.5);
        near(t.left, 8.5, 0.15, 'a timer can be read');
        t.stop();
        must((await t.out) === false, 'a stopped timer says so');
        // nagging: one line at a time, and no more once the goal changes
        const said = [];
        const bark = S.bark;
        S.bark = (who, text) => said.push(text);
        S.objective('Dawdle', null);
        S.nag([['dunnock', 'first'], ['dunnock', 'second'], ['dunnock', 'third']], 0.5); // prettier-ignore
        await S.wait(1.8);
        S.objective('Something else', null, { sound: false });
        const n = said.length;
        await S.wait(2);
        S.bark = bark;
        must(n >= 2 && said[0] === 'first' && said[1] === 'second', `nagging says its lines in order (${said})`);
        must(said.length === n, 'nagging stops with the goal');
        S.done();
        must(!S.goal, 'done() clears the goal');
        S.toast('A slip of paper');
        S.hint('Hold {use} to wind it', 2);
        S.shake(0.2);
        await S.fade(1, 0.2);
        near(G.engine.post.u.fade.value, 1, 0.01, 'fade out');
        await S.fade(0, 0.2);
        near(G.engine.post.u.fade.value, 0, 0.01, 'fade in');
        S.sound('bell', 'far');
      },
    },
    {
      id: 'hands',
      at: 'start',
      async run(S, L) {
        const { G } = S;
        const { wheel, lever, stop, button, gauge, lamp } = L.toys;
        // let go half way: a wheel stays where you leave it
        const wound = S.work(wheel, { text: 'Wind the wheel' });
        await S.until(() => wheel.k > 0.35);
        G.input.enabled = false;
        await S.wait(0.8);
        const k = wheel.k;
        must(k > 0.3 && k < 0.8, `the wheel keeps its place (${k})`);
        G.input.enabled = true;
        await wound;
        must(L.wound && L.turned > 0.9, 'the wheel reports turning and finishing');
        gauge.value = 0.7;
        lamp.on = true;
        await S.work(lever, { text: 'Throw the lever' });
        must(L.thrown === true, 'the lever reports');
        await S.work(stop, { text: 'Pull the stop' });
        must(L.pulled === true, 'the stop reports');
        button.use.locked = true;
        const p = S.work(button, { text: 'Press the button' });
        await S.wait(3);
        must(button.worked === 0, 'a locked control does not count as worked');
        button.use.locked = false;
        await p;
        must(L.pressed >= 1, 'the button reports');
        S.door('mid').lock(false);
        await S.use({ at: L.card.use ? L.card.use.pos : [5, 0.9, 5], label: 'Look at the desk', text: 'Go to the desk', reach: 2.4 });
      },
      skip(S, L) {
        S.door('mid').lock(false);
        L.toys.lever.set(true);
      },
    },
    {
      id: 'card',
      at: 'start',
      async run(S, L) {
        const { G } = S;
        if (!G.save.data.tones.includes('w1')) {
          S.objective('Take the card', L.card.use.pos, { kind: 'use' });
          await S.until(() => G.save.data.tones.includes('w1'));
          S.done();
        }
        must(!L.card.leaf.visible, 'the card has gone from its stand');
      },
    },
    {
      id: 'lift',
      at: 'start',
      async run(S, L) {
        const P = S.G.player;
        await S.reach('lift', { text: 'Stand on the lift', r: 0.8 });
        await L.lift.moveTo([-5, 3, -5], 2);
        near(P.pos.y, 3.2, 0.12, 'the lift carries its rider');
        await L.lift.moveTo([-5, 0, -5], 1.5);
        near(P.pos.y, 0.2, 0.12, 'and brings them down');
        await S.reach('start', { text: 'Come back' });
        const x = P.pos.x;
        P.wind.set(-2.5, 0, 0);
        await S.wait(1.2);
        P.wind.set(0, 0, 0);
        must(P.pos.x < x - 1, `wind pushes (${x} to ${P.pos.x})`);
      },
    },
    {
      id: 'fight',
      at: 'start',
      async run(S, L) {
        S.issue('carbine');
        await S.reach('back', { text: 'Through the door' });
        S.alert('red');
        S.music('fight');
        S.spawn('g', [['hush', 'foe1'], ['hush', 'foe2', { asleep: true }]]); // prettier-ignore
        must(S.alive('g') === 2, 'two came');
        await S.clear('g', { text: 'All but one', left: 1 });
        must(S.alive('g') <= 1, 'one left');
        await S.clear('g', { text: 'And the last' });
        S.alert('green');
        S.power('back', 0.3);
        await S.wait(0.5);
        S.power('back', 1);
      },
      skip: (S) => S.issue('carbine'),
    },
    {
      id: 'scene',
      at: 'start',
      async run(S, L) {
        const keys = [
          { t: 0, pos: [5, 2, 6], look: [0, 1, 0], fov: 50 },
          { t: 3, pos: [2, 2, 8], look: [0, 1, 0], fov: 40 },
        ];
        await S.scene(keys, [['dunnock', 'Over the top of a picture.']]);
        must(!S.G.cineCam, 'the camera is handed back');
        await S.camera(keys, { skippable: false });
        must(!S.G.cineCam && !S.G.player.frozen, 'and again');
        S.npc('dunnock', 'far');
        MODES.proof = async () => proof;
        const P = S.G.player;
        const r = await S.mode('proof');
        must(r.pressed === 'abc', `the pointer finds its targets in order (${r.pressed})`);
        must(!S.G.mode && P.active, 'a mode gives the player back');
        must(r.home < 0.02, `and hands the view back where it belongs (${r.home})`);
        S.end({ next: null, rank: 1, notes: [['Proved', 1]] });
      },
    },
  ],
  jobs: {
    async trial(S) {
      const { G } = S;
      const scrip = G.save.data.scrip;
      const kit = JSON.stringify(G.save.data.at);
      await S.reach('far', { text: 'Never mind the door', r: 40 });
      const next = new Promise((ok) => G.events.on('state', (e) => e.now === 'slip' && ok()));
      S.jobDone({ key: 'trial', title: 'Trial', score: 12, unit: 's', low: true, pay: 5, lines: [['Time', '12 s']] });
      await next;
      must(G.save.data.best.trial === 12 && G.save.data.scrip === scrip + 5, 'a side job pays and keeps the best');
      must(JSON.stringify(G.save.data.at) === kit, 'and leaves the campaign alone');
    },
  },
};
