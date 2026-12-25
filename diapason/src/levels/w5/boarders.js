// A pod through the port gallery, and a Damper with it. From the moment it opens, nobody on this bridge can hear anything, including
// themselves; they go on shouting anyway, and he goes on playing. When it breaks, it all comes back in the middle of a bar.
import T from '../../story/lines/w5.js';
import { HUSHED } from './hushed.js';

export const boarders = {
  id: 'boarders',
  at: 'fight',
  async run(S, L) {
    const W = L.W5;
    const { people, pod } = W;
    const { G } = S;
    S.music('silence');
    people.sit('keys');
    await S.wait(1);
    S.shake(0.3);
    S.sound('hull_scrape', { x: -23, y: 4, z: -9.5 }, { range: 60 });
    const open = pod.open();
    await S.wait(1.8);
    await S.talk(T.boarders);
    G.weapons.stow(false);
    S.alert('red');
    W.chairs.knock();
    people.duck();
    vergers(S, W);
    S.music('fight');
    S.objective('Clear the bridge.', 'g-one', { up: 1.2 });
    await open;
    await pod.send('one', ['hush', 'hush']);
    await S.until(() => S.alive('one') <= 0 || S.time > W.from + 40);
    // his hands go on. You cannot hear them, and neither can he
    people.play(true);
    S.music('bridge');
    await pod.send('two', ['damper', ['stopper', { hold: 6 }]]);
    const damper = S.groups.get('two')?.find((e) => e.kind === 'damper') || S.groups.get('two')?.[0];
    const quiet = new HUSHED(S, L, damper, people);
    await S.until(() => quiet.on || damper.down || S.time > W.from + 90);
    await S.until(() => quiet.over);
    // it all comes back at once, in the middle of a bar
    S.shake(0.15);
    await pod.send('three', ['hush', ['muffler', { hold: 4 }]]);
    await S.clear('one', { text: 'Clear the bridge.', left: 0, markAt: 1, mark: 'g-one' });
    await S.clear('two', { text: 'Clear the bridge.' });
    await S.clear('three', { text: 'Clear the bridge.', left: 0, markAt: 1 });
    S.done();
    await pod.drag();
    pod.seal();
    S.alert('green');
    people.up();
    G.weapons.stow(true);
    for (const n of [people.cobb, people.lightowler]) {
      n.fight(false);
      n.hold(null);
      n.set('idle', { at: n.was.at }); // and back to the door, at a walk, as if it had been nothing
    }
    await S.wait(1.6);
    people.play(false);
    people.sit('round');
    await S.talk(T.boarders_done);
    S.music('calm');
    await S.wait(1.5);
  },
  skip(S, L) {
    const W = L.W5;
    W.pod.set('sealed');
    W.people.sit('round');
  },
};

/** The two on the door come in, and hold the top of the steps. They have been waiting nineteen years for somebody to be rude. */
function vergers(S, W) {
  const { cobb, lightowler } = W.people;
  W.from = S.time;
  [cobb, lightowler].forEach((n, i) => {
    n.goToMark(i ? 'v-b' : 'v-a', { run: true }).then?.(() => n.fight(true, { hold: true, radius: 8, bold: 0.5, immortal: true }));
  });
}
