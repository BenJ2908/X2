// The flight, in four parts, each with its own place to start again; and everything that is said over it.
import T from '../../story/lines/w7.js';
import { prepare } from '../../modes/flight.js';
import { WATCHES } from '../index.js';
import { empty } from './people.js';
import { road } from './scramble.js';
import { Wireless } from './wireless.js';

/** The whole course is built once, behind the loading card, and flown in pieces. */
export const ready = (S, L) => prepare(S.G, L, { path: road(S) });

const radio = (list, a = 0, b) => list.slice(a, b);

/** One part of the flight. says: { event: (info) => … }; everything common to all of them is added here. */
async function fly(S, L, W, o, says = {}) {
  const { G } = S;
  const loyal = road(S) === 'loyal';
  empty(S, W);
  G.player.spawn(L.marks.get('way-e')); // the body has to be somewhere: a passage with nobody in it
  G.weapons.stow(true);
  const air = (W.air ||= new Wireless(S));
  const talkative = () => !loyal || W.spoken;
  W.small ||= { idle: air.small(T.fly_idle, 24), near: air.small(T.fly_close, 20), hit: air.small(T.fly_hit, 16), good: air.small(T.fly_good, 26), fail: air.small([T.squeeze_again[2], ...T.fly_hit], 3, true), early: air.small(T.squeeze_again, 3, true) };
  const { small } = W;
  const all = {
    idle: () => talkative() && small.idle(),
    near: () => talkative() && small.near(),
    good: () => talkative() && small.good(),
    hit: () => talkative() && small.hit(),
    fail: () => (o.from === 'gate' ? small.early() : small.fail()),
    ...says,
  };
  const tally = (W.tally ||= {});
  const r = await S.mode('flight', { path: road(S), hold: true, card: !G.save.data.tones.includes(L.id), count: tally, rack: G.save.data.flags?.clapper7 ? 4 : 3, ...o, onEvent: (name, info) => all[name]?.(info) });
  Object.assign(tally, { couplers: r.couplers, kept: r.kept, lost: r.lost });
  return r;
}

const score = (S, text, n, of = 4) => S.G.hud.objective(text, `${n} of ${of}`);

// ---- out, and the first two ---------------------------------------------------------------------------------------------------------
const GOAL = { dissent: 'Break the four couplers.', loyal: 'Keep them off the couplers.' };

export const couplers = {
  id: 'couplers',
  at: 'gantry',
  async run(S, L) {
    const W = L.w7;
    const { G } = S;
    G.engine.post.u.fade.value = 1;
    L.setPower('all', 1);
    W.tally = {};
    const loyal = road(S) === 'loyal';
    const air = (W.air = new Wireless(S));
    const text = GOAL[road(S)];
    const seat = T.scramble_seat_dissent;
    S.objective(text, null, { kind: 'info', sound: false, note: '0 of 4' });
    await fly(S, L, W, { to: 'coupler2', lesson: true, stay: true }, {
      hang: () => (loyal ? S.wait(2.2) : Promise.resolve(W.seat).then(() => air.tell(radio(seat, 4)))),
      fly: () => air.tell(T.fly).then(() => air.tell(loyal ? T.couplers_loyal : T.couplers_dissent)),
      coupler: ({ n }) => {
        score(S, text, n);
        air.tell(T[`couplers_${n}_dissent`], { now: true });
      },
      dark: () => air.tell(T.couplers_trams_dissent),
      kept: ({ n }) => {
        score(S, text, n);
        if (n === 1) air.tell(radio(T.couplers_good_loyal, 0, 1));
      },
      lost: ({ n }) => air.tell(radio(T.couplers_lost_loyal, n - 1, n), { now: true }),
    }); // prettier-ignore
  },
};

// ---- the other two --------------------------------------------------------------------------------------------------------------------
export const narrows = {
  id: 'narrows',
  at: 'intake',
  async run(S, L) {
    const W = L.w7;
    const loyal = road(S) === 'loyal';
    const text = GOAL[road(S)];
    W.tally ||= loyal ? { kept: 2 } : { couplers: 2 };
    const air = (W.air ||= new Wireless(S));
    S.objective(text, null, { kind: 'info', sound: false, note: `${(loyal ? W.tally.kept : W.tally.couplers) || 0} of 4` });
    let after = false;
    const says = {
      door: () => air.tell(T.couplers_door_dissent),
      company: () => {
        if (loyal || after) return;
        after = true;
        air.tell(T.couplers_vergers_dissent);
      },
      coupler: ({ n }) => {
        score(S, text, n);
        air.tell(T[`couplers_${n}_dissent`], { now: true });
      },
      kept: ({ n }) => {
        score(S, text, n);
        if (n === 3) air.tell(radio(T.couplers_good_loyal, 1, 2));
      },
      lost: ({ n }) => n < 4 && air.tell(radio(T.couplers_lost_loyal, n - 1, n), { now: true }),
      piece: ({ id }) => {
        if (id === 'narrows' && loyal && !W.spoken) air.tell(T.couplers_silence_loyal).then(() => (W.spoken = true));
      },
    };
    let r = await fly(S, L, W, { from: loyal ? 'narrows' : 'door', to: 'coupler4', lesson: !loyal, stay: true }, says);
    for (let i = 0; r.lost === 4; i++) {
      // all four gone: from the top
      air.tell([T.couplers_again_loyal[i % 2]], { now: true });
      W.tally = {};
      score(S, text, 0);
      r = await fly(S, L, W, { from: 'coupler1', to: 'coupler4' }, says);
    }
    S.done();
    if (loyal) air.tell(T.couplers_done_loyal);
  },
};

// ---- somebody else's cutter --------------------------------------------------------------------------------------------------------------
export const chase = {
  id: 'chase',
  at: 'intake',
  async run(S, L) {
    const W = L.w7;
    const { G } = S;
    const loyal = road(S) === 'loyal';
    const air = (W.air ||= new Wireless(S));
    const text = loyal ? 'Catch the cutter from rail two.' : 'Do not be caught.';
    W.spoken = true;
    const sure = T.chase_sure_loyal;
    await fly(S, L, W, { from: 'tram', to: loyal ? 'quarry' : 'chase', stay: true }, {
      piece: ({ id }) => id === 'tram' && S.music('calm'),
      tram: () => air.tell(T.fly_tram, { within: 9 }),
      card: () => tone(S, L, air),
      chase: () => {
        S.objective(text, null, { kind: 'info' });
        S.music('fight');
        return air.tell(T.chase_dissent, { now: true });
      },
      twice: () => air.tell(T.chase_twice_dissent, { now: true }),
      choice: () => {
        S.done();
        S.music('tense');
        air.tell(T.chase_choice_dissent, { now: true });
      },
      saved: () => {
        S.flag('gap', true);
        S.flag('mercy', true);
        air.tell(T.chase_saved_dissent, { now: true });
      },
      left: () => air.tell(T.chase_left_dissent, { now: true }),
      // he is all over the sky, and there is a good deal to say about it
      quarry: () => {
        S.objective(text, null, { kind: 'info' });
        S.music('fight');
        return air.tell([...T.chase_loyal, ...T.chase_count_loyal]);
      },
      lined: async () => {
        S.music('silence');
        await air.tell(T.chase_lined_loyal, { now: true });
        // nobody is to answer her by accident, because they were still shooting
        let still = 0;
        await S.until((dt = 1 / 60) => {
          still = ['fire', 'use', 'jump', 'sprint', 'skip'].some((k) => G.input.down(k) || G.input.hit(k)) ? 0 : still + dt;
          return still > 0.5;
        });
        return S.choose(sure.prompt, sure.options);
      },
      shot: () => {
        S.flag('fled', false);
        S.done();
        air.tell(sure.replies.shoot, { now: true });
      },
      spared: () => {
        S.flag('fled', true);
        S.done();
        air.tell(sure.replies.spare, { now: true });
      },
    }); // prettier-ignore
  },
};

/** The card in the dead tram: its note, and then what she says on it. */
async function tone(S, L, air) {
  const { G } = S;
  const { tones } = G.save.data;
  if (!tones.includes(L.id)) tones.push(L.id);
  G.save.write();
  G.music.card?.(WATCHES.indexOf(L.id));
  G.hud.toast(`Tone card ${tones.length} of ${WATCHES.length}`, { icon: 'card', sec: 5 });
  air.hush();
  air.rest(3.6);
  const log = (await import('../../story/tones.js')).default.find((t) => t.level === L.id)?.log || [];
  air.tell(log.map(([who, text, x]) => [who, text, { radio: true, ...x }]));
}

// ---- between the hammers -----------------------------------------------------------------------------------------------------------------
export const squeeze = {
  id: 'squeeze',
  at: 'intake',
  async run(S, L) {
    const W = L.w7;
    const { G } = S;
    const loyal = road(S) === 'loyal';
    const air = (W.air ||= new Wireless(S));
    W.spoken = true;
    const lines = !loyal ? T.squeeze_dissent : G.save.data.flags?.fled === false ? T.squeeze_shot_loyal : T.squeeze_fled_loyal;
    const at = loyal ? 2 : 3; // the line that counts
    S.objective('Go between the hammers. Get in under the shutter.', null, { kind: 'info' });
    await fly(S, L, W, { from: 'gate' }, {
      piece: ({ id }) => {
        if (id !== 'gate') return;
        S.music('tense');
        air.tell([...T.squeeze, ...lines.slice(0, at)]);
      },
      count: ({ in: sec }) => {
        air.tell([lines[at]], { now: true });
        S.wait(sec - 0.85).then(() => S.music('flight'));
      },
      now: () => air.tell([lines[at + 1]], { now: true }),
      through: ({ n }) => {
        if (n === 1) S.music('flight');
        if (n === 2 && !loyal) air.tell(T.squeeze_through_dissent);
      },
      shutter: () => air.tell(T.squeeze_shutter),
    }); // prettier-ignore
    air.hush();
    S.done();
    S.music('silence');
  },
};
