// The proving, and the walk to the lift. He lets you turn the key.
import T from '../../story/lines/w5.js';

export const proving = {
  id: 'proving',
  at: 'b.landing',
  async run(S, L) {
    const W = L.W5;
    const { people } = W;
    S.music('calm');
    tidy(S, W);
    people.sit('round');
    await S.wait(0.8);
    await S.talk(T.proving);
    people.ambry.goToMark('a-desk', { do: 'idle' });
    S.objective('Go down to the desk with Ambry. Turn the key.', 'b.strike', { up: 1.1 });
    await S.reach('b.strike', { r: 3.2 });
    await S.until(() => people.ambry.arrived !== false || people.ambry.pos.z < -8);
    people.ambry.watchFor(true);
    await S.talk(T.proving_plate);
    await S.talk(T.proving_rock);
    await S.talk(T.proving_roll);
    people.still(true);
    await S.talk(T.proving_key);
    S.done();
    S.music('silence');
    let idle = 0;
    await S.mode('strike', {
      proving: true,
      partner: 'ambry',
      lesson: true,
      on: {
        idle: () => {
          if (idle < T.proving_idle.length && S.G.talk.now === null) S.bark(...T.proving_idle[idle++]);
        },
      },
    });
    // it is beautiful, and nobody claps for a second too long
    S.music('silence');
    await S.wait(3.4);
    W.clothy.jolt();
    await S.wait(4.6);
    await S.talk(T.proving_after);
    people.still(false);
    S.sound('applause', people.helm.pos, { range: 60 });
    await S.wait(0.7);
    S.sound('applause', { x: 0, y: 3, z: 8 }, { range: 60, vol: 0.8 });
    await S.talk(T.proving_clap);
    L.strikeDesk?.put?.('shut');
    S.music('calm');
  },
  skip(S, L) {
    const W = L.W5;
    tidy(S, W, true);
    L.strikeDesk?.put?.('shut');
    L.backdrop?.crumble?.(1);
  },
};

export const count = {
  id: 'count',
  at: 'b.landing',
  async run(S, L) {
    const W = L.W5;
    const { obuya, ambry } = W.people;
    S.music('silence');
    ambry.goToMark('a-steps', { do: 'idle' });
    obuya.hold(null);
    S.door('lift-door').unlock();
    W.car.there();
    S.objective('Go and get some supper.', 'lift-out', { up: 1.1 });
    const lead = obuya.lead('o-lift', { wait: 4.5, back: 8 });
    await S.wait(0.6);
    await S.talk(T.count);
    await S.reach('lift-out', { r: 1.6 });
    S.done();
    void lead;
    S.door('lift-door').set?.(0);
    S.sound('lift_doors', { x: 0, y: 5.2, z: 40.4 });
    await S.wait(1.2);
    await S.fade(1, 1.4);
    S.end({ next: 'hub', rank: 5 });
  },
};

/** Two people with brooms, and the chairs back on their feet. */
function tidy(S, W, now = false) {
  if (!W.chairs.want && !now) return;
  const b = W.people.get('brass');
  const u = W.people.get('under');
  if (!now) {
    b?.goToMark?.('sweep-a', { do: 'sweep' });
    u?.set?.('idle', {});
    u?.goToMark?.('sweep-b', { do: 'sweep' });
    S.wait(14).then(() => W.chairs.pickUp());
    return;
  }
  W.chairs.pickUp();
}
