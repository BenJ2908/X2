// PAY SLIPS. What Accounts makes of each shift. Funny in Watch One. The same form, the same lines and the same small print
// all the way down to the last one.
//
// SLIPS[key] = { form, base, hazard, extras, deductions, remark: { good, fair, poor } }
//   extras and deductions are rows of [label, amount]. A label or an amount may be a function of the shift's tally
//   { time, shots, hits, kills, deaths, breaks, accuracy }. An amount of 0 is left off the slip. An amount in words is
//   printed as it stands, which is how to print a nought on purpose: '0.00'.
//   A row may have a third thing, a test on the save data. The row is only there if it passes: see slipFor.
//   head: what to call the boarders row, for forms that call it something else.
//
// Keys: w1 to w8, sim, then w6_dissent, w6_loyal, w7_dissent, w7_loyal, and the endings strike, strike_fled, mute, turn.
// slipFor(o, data) picks the right one. o is what S.end was given, data is G.save.data.
//
// THREE LINES TO LEAVE ALONE. 'No complaints from the audience' is on every slip until the Echo, at 0.50. 'Audience, 1 at
// 0.01' is on the slip for the proving. They are both on the last slip as well, and it only works if they match exactly.

const NO_COMPLAINTS = ['No complaints from the audience', 0.5];
const LAUNDRY = ['Laundry, coat, one', 0.4];
const SOUP = ['Soup', 0.25];

/** Good shooting is worth something. Being carried is not. Things that broke are charged by the piece. */
const AIM = [(t) => `Aim, ${Math.round(t.accuracy * 100)} in the hundred`, (t) => (t.accuracy >= 0.4 ? Math.round(t.accuracy * 40) / 10 : 0)];
const CARRIED = [(t) => (t.deaths > 1 ? `Being carried, ${t.deaths} times` : 'Being carried, once'), (t) => (t.deaths || 0) * 0.35];
const BREAKAGES = [(t) => `Breakages, ${t.breaks || 0}`, (t) => (t.breaks || 0) * 0.05];

const same = (text) => ({ good: text, fair: text, poor: text });

export const SLIPS = {
  // ---- before the Echo ----------------------------------------------------------------------------------------------

  w1: {
    form: '7-C',
    base: 14,
    hazard: 0.75,
    head: 'Boarders assisted to the floor',
    extras: [AIM, NO_COMPLAINTS],
    deductions: [
      LAUNDRY,
      SOUP,
      ['Tea, by the lid', 0.05],
      ['Hitting things with the pitch key', 0.6],
      ['String nine, first of 400 payments', 1.1],
      BREAKAGES,
      CARRIED,
    ],
    remark: {
      good: 'Good ears. Broke a string, but it was the right one. Dunnock.',
      fair: 'Did the job and drank the tea. Dunnock.',
      poor: 'Did a good part of the shift lying down. So have I. Dunnock.',
    },
  },
  w2: {
    form: '7-C, Hazard',
    base: 14,
    hazard: 0.75,
    head: 'Boarders assisted to the floor',
    extras: [AIM, ['Not frightened, in working hours', 2], NO_COMPLAINTS],
    deductions: [
      ['Laundry, coat, one, singed', 0.65],
      SOUP,
      ['Cutter, one', 'no such item'],
      ['String nine, second of 400', 1.1],
      ['Pie, trodden on', 0.2],
      BREAKAGES,
      CARRIED,
    ],
    remark: {
      good: 'Brought the gun back. Nobody ever brings the gun back. Wicks.',
      fair: 'Signed for everything. Wicks.',
      poor: 'Shells missing, 44. Tuner missing, several times. Wicks.',
    },
  },
  w3: {
    form: '7-G, Gunnery',
    base: 16,
    hazard: 0.75,
    head: 'Boarders assisted to the floor',
    extras: [['Gunner, acting', 3], ['Hearing the kettle', 0.1], NO_COMPLAINTS],
    deductions: [LAUNDRY, SOUP, ['Drogues, three', 0.9], ['Cheese, not supplied', 0.1], ['String nine, third of 400', 1.1], CARRIED],
    remark: {
      good: 'VERY GOOD. LISTENS. THRELKELD.',
      fair: 'GOOD. COULD BE LOUDER. THRELKELD.',
      poor: 'SPRAKE IS FEELING BETTER. THRELKELD.',
    },
  },
  w4: {
    form: '7-X, Exterior',
    base: 18,
    hazard: 0.75,
    head: 'Boarders assisted to the floor',
    extras: [AIM, ['Being outside', 4], NO_COMPLAINTS],
    deductions: [
      LAUNDRY,
      SOUP,
      [(t) => `Air, ${Math.max(1, Math.round((t.time || 0) / 60))} minutes`, (t) => Math.max(1, Math.round((t.time || 0) / 60)) * 0.02],
      ['Telescope, looking through', 1],
      ['String nine, fourth of 400', 1.1],
      CARRIED,
    ],
    // The only thing she has ever kept short.
    remark: same('No remarks. Achterberg, Signals.'),
  },
  w5: {
    form: '3, Command',
    base: 30,
    hazard: 0.75,
    head: 'Boarders assisted to the floor',
    extras: [['Cantor, first day as', 5], ['Audience, 1 at 0.01', 0.01], NO_COMPLAINTS],
    deductions: [LAUNDRY, SOUP, ['Cup, one, walked', 0.15], ['Breathing on the window', 0.05], ['String nine, fifth of 400', 1.1], CARRIED],
    remark: {
      good: 'Exquisite. Do write to your mother. Ambry.',
      fair: 'Very good indeed. Do eat something. Ambry.',
      poor: 'Never mind. We shall go again from the top. Ambry.',
    },
  },

  // ---- the Echo, both ways ------------------------------------------------------------------------------------------

  // Used only if nobody has said which way it went.
  w6: { form: '9', base: 0, hazard: 0, extras: [NO_COMPLAINTS], deductions: [SOUP], remark: same('Noted. Stroud.') },
  w6_dissent: {
    form: '9-A, Absence',
    base: 0,
    hazard: 0,
    extras: [
      ['Prisoner, one, removed', 'see Captain'],
      ['Found in your coat pocket. No note', 15],
    ],
    // Two soups.
    deductions: [
      ['Soup, two', 0.5],
      ['Door, one', 1.2],
      ['String nine, balance of 400, now due', 'letter follows'],
    ],
    remark: same('Your badge has been stopped. Please hand it in at the badge office, which shuts at five. Stroud.'),
  },
  w6_loyal: {
    form: '9-B, Commendation',
    base: 40,
    hazard: 0.75,
    head: 'Boarders assisted to the floor',
    extras: [['Commendation, one', 25], ['Ringing the bell', 0.5], NO_COMPLAINTS],
    deductions: [LAUNDRY, ['Soup, not touched', 0.25], ['String nine, written off, with thanks', '0.00'], CARRIED],
    remark: {
      good: 'Correct throughout. Stroud.',
      fair: 'Correct. Stroud.',
      poor: 'Correct in the end. Stroud.',
    },
  },

  // ---- the Gap ------------------------------------------------------------------------------------------------------

  w7: { form: '7-F, Flying', base: 20, hazard: 0, extras: [NO_COMPLAINTS], deductions: [SOUP], remark: same('Came back. Wicks.') },
  w7_dissent: {
    form: '11, Lost Property',
    base: 0,
    hazard: 0,
    extras: [['Whip-round, Swell Deck', 19]],
    deductions: [
      ['Couplers, four', 'bill follows'],
      ['Cutter, one', 'never had it'],
      ['Sandwich, one, yours', 'eaten'],
    ],
    remark: same('Nobody took a cutter, because there was no cutter. I have counted. Wicks.'),
  },
  w7_loyal: {
    form: '7-F, Flying',
    base: 35,
    hazard: 0,
    extras: [['Couplers, looking after', 8], NO_COMPLAINTS],
    deductions: [LAUNDRY, SOUP, ['Pilot, one, not returned', 'see below'], CARRIED],
    remark: same('Beautifully done. Your pilot has asked for a different job. I said of course. Ambry.'),
  },

  // ---- the eighth Watch ---------------------------------------------------------------------------------------------

  // The last Watch always ends on one of the endings. This is here in case it does not.
  w8: { form: '8', base: 14, hazard: 0, extras: [], deductions: [SOUP], remark: same('Thank you.') },

  // THE STRIKE. The last thing anybody sees on this path. The form is the one from Watch One.
  strike: {
    form: '1-A',
    base: 14,
    hazard: 0,
    extras: [['Audience, 11,004,317 at 0.01', 110043.17], NO_COMPLAINTS],
    deductions: [
      LAUNDRY,
      SOUP,
      ['Singing flat. Nobody was, this morning', '0.00'],
      ['Postage, one letter, to Gran. No such address', 0.1, (d) => !!d.flags?.letter],
    ],
    remark: same('There is nobody above you now to make any. The next audience is Sesqui, on Monday. Somebody said you might know it.'),
  },
  // Watch Seven, loyal, if the stolen cutter was let go. Two more had just got there.
  strike_fled: null,

  // THE YOKE. The Stringworks have taken over the printer.
  mute: {
    form: '16, Industrial Action',
    base: 0,
    hazard: 0,
    extras: [
      ['Nineteen minutes, not worked', 'agreed'],
      ['Audience, 11,004,317', 'gone in to breakfast'],
      ['Strike pay', 1],
    ],
    deductions: [
      ['Organ pipe, B flat, one', 'found'],
      ['Kettle, better, one', 'on order'],
      ['Postage, one letter, to Gran', 0.1, (d) => !!d.flags?.letter],
      ['Soup', 'on the house'],
    ],
    remark: same('Put it in the right way round. Dunnock.'),
  },

  // THE EAR. There are nine thousand and four people aboard, and this morning they were the audience.
  turn: {
    form: '2',
    base: 14,
    hazard: 0,
    extras: [
      ['Audience, 9,004 at 0.01', 90.04],
      ['Comments from the performer, one', 'Again, please'],
    ],
    deductions: [
      ['Listening, in working hours', '0.00'],
      ['Ferry, one single, child, to Tacet', 0.75, (d) => !!d.flags?.letter],
      ['Soup, with carrot, on a Sunday', 0.25],
    ],
    remark: same("I hadn't prepared anything for this bit. Caesura."),
  },

  // ---- off shift ----------------------------------------------------------------------------------------------------

  sim: {
    form: '23-S, Pretending',
    base: 2,
    hazard: 0.1,
    head: 'Pretend boarders',
    extras: [AIM],
    deductions: [
      ['Padding, wear to', 0.3],
      ['Mop', 0.1],
    ],
    remark: {
      good: 'You were very good. It was not real. Training.',
      fair: 'You may come again. Training.',
      poor: 'The walls send their regards. Training.',
    },
  },
};
SLIPS.strike_fled = { ...SLIPS.strike, extras: [['Audience, 11,004,319 at 0.01', 110043.19], NO_COMPLAINTS] };

/**
 * The slip for the end of a shift, or null. o: { level, ending } as given to S.end. data: G.save.data.
 * An ending comes first, then the version for the player's path, then the plain one. Rows whose test fails are left out.
 */
export function slipFor(o = {}, data = {}) {
  const fled = !!data.flags?.fled;
  const slip = SLIPS[o.ending === 'strike' && fled ? 'strike_fled' : o.ending] || SLIPS[`${o.level}_${data.path}`] || SLIPS[o.level];
  if (!slip) return null;
  const keep = (rows) => (rows || []).filter((r) => !r[2] || r[2](data)).map((r) => [r[0], r[1]]);
  return { ...slip, extras: keep(slip.extras), deductions: keep(slip.deductions) };
}
