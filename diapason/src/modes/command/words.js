// What people on the bridge say when the level has nothing better, and what the first minute teaches.
// prettier-ignore
const SMALL = [
  'none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** 344 -> 'three hundred and forty-four' */
export function words(n) {
  if (n < 20) return SMALL[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${SMALL[n % 10]}` : '');
  return `${SMALL[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${words(n % 100)}` : ''}`;
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const on = (side) => (side < 0 ? 'on the left' : side > 0 ? 'on the right' : 'in the middle');
const eyes = (side) => (side < 0 ? 'One and Two' : 'Four and Five');
const KIND = { moths: 'Moths, for the batteries', bombers: 'Bombers, for the lamps', tender: 'A tender' };

/**
 * event -> [who, weight, one or more ways to say it]. Weight 4 cuts in, 3 is said next, 1 only if nobody else has anything to say.
 * A line is text or a function of the event.
 */
export const LINES = {
  wave: [
    'obuya',
    3,
    (e) => {
      const some = `${cap(words(e.count))}`;
      if (e.big) return `${some}, ${e.from}. And something big behind them, going slowly.`;
      if (e.last) return `${some} more, ${e.from}. That's the last of them.`;
      return `${some} of them, ${e.from}. ${KIND[e.kinds[0]]}.`;
    },
  ],
  latched: ['obuya', 3, (e) => `A tender has hold of ${e.name}. Repair will get it off.`, (e) => `There's one drinking at ${e.name}.`],
  pried: ['helm', 1, (e) => `That's it off ${e.name}. They waved.`, (e) => `${e.name}'s shaken it loose.`],
  shrugged: ['helm', 2, (e) => (e.again ? `Shutters held at ${e.name}. They'll go round and try again.` : `They've given up on ${e.name}.`)],
  blind: ['wind', 2, (e) => `Shut tight ${on(e.side)}. ${eyes(e.side)} can't see a thing, mind.`],
  battery_out: ['helm', 2, (e) => `Battery ${e.word}'s gone dark. Nobody's hurt. They're livid.`],
  battery_back: ['helm', 1, (e) => `Battery ${e.word}'s back. They've put the kettle on.`],
  district_lost: ['obuya', 3, (e) => `That's ${e.name} gone dark. ${cap(words(e.doors))} front doors.`, (e) => `${e.name}'s out. ${e.note}`],
  district_back: ['signals', 2, (e) => `Lights on in ${e.name}. I can hear them from here.`],
  through: ['obuya', 2, (e) => (e.yoke ? `They're through ${on(e.side)}. There's nothing between them and us.` : null)],
  yoke_hit: [
    'wind',
    3,
    (e) => (e.lamps > 1 ? `That was us. ${cap(words(e.lamps))} lamps left in here.` : e.lamps ? 'One lamp left in here. One.' : null),
  ],
  empty: ['wind', 1, (e) => `Nothing left for ${cap(e.use)}. You did that.`, "That's her empty. You can't hurry a lung."],
  cross: ['helm', 1, (e) => `${e.words.slice(0, 2).join(' and ')}, both on it. That's twice the good.`],
  choice: ['obuya', 3, (e) => `It'll have one of them. ${e.names[0]} or ${e.names[1]}. Don't ask me.`],
  let_go: ['obuya', 4, (e) => `${e.name}, then. ${cap(words(e.doors))} front doors. ${e.note}`],
  open: ['obuya', 3, "It's feeding. It can't shut its mouth while it feeds. Everything we've got."],
  reach: [
    'helm',
    3,
    (e) =>
      e.word ? `Only ${e.word} can reach it. Put some into Trim and I'll bring you another.` : 'Nobody can reach it. Put some into Trim, would you?',
  ],
  big_moves: ['obuya', 3, "It's finished. It's coming here."],
  big_down: ['obuya', 3, 'You made a hole in my chart. I mean that as praise.'],
  last: ['obuya', 2, (e) => ['', 'One.', 'Two.', 'Three.', 'Nobody say anything. Four.', 'Five.', 'Six left.'][e.left]],
  phase_won: ['helm', 2, (e) => (e.index + 1 < e.of ? "She's holding level. I haven't touched it. I'm just resting my hand here." : null)],
  won: ['obuya', 4, "They're turning round. All of them. That's none."],
  again: [
    'ambry',
    4,
    'Never mind. From the top.',
    'Again, I think. A little less from the brass.',
    'Once more. Everybody breathe. That includes the Bellows.',
  ],
  shut_mouth: ['obuya', 2, "It just swallows them. Wait till it's feeding."],
  helped: ['obuya', 3, "Budge up, then. I've been watching you do it."],
};

/** Keeps the bridge from talking over itself: one line at a time, the one that matters most first, and nothing stale. */
export class Voice {
  constructor(G) {
    this.G = G;
    this.queue = [];
    this.gap = 0;
    this.used = {};
    this.t = 0;
  }
  hear(what, info) {
    const L = LINES[what];
    if (!L) return;
    const n = (this.used[what] = (this.used[what] || 0) + 1);
    const say = L[2 + ((n - 1) % (L.length - 2))];
    const text = typeof say === 'function' ? say(info) : say;
    if (!text) return;
    if (L[1] === 1 && n > 4) return; // small talk wears off
    if (L[1] > 3) {
      // people stop talking when they hear this, but only the people we started
      this.queue.length = this.gap = 0;
      if (this.G.talk.now?.text === this.saying) this.G.talk.skip?.();
    }
    if (what === 'last') this.queue = this.queue.filter((q) => q.what !== what); // a count never goes back up
    this.queue.push({ what, who: L[0], w: L[1], text, t: this.t });
  }
  update(dt) {
    this.t += dt;
    if ((this.gap -= dt) > 0 || !this.queue.length || this.G.talk.now || this.G.talk.choice) return;
    let best = null;
    this.queue = this.queue.filter((q) => this.t - q.t < 3 + q.w);
    for (const q of this.queue) if (!best || q.w > best.w || (q.w === best.w && q.t > best.t)) best = q;
    if (!best) return;
    this.queue = this.queue.filter((q) => q !== best && q.w > best.w - 1 && q.t >= best.t - 1);
    this.saying = best.text;
    this.G.talk.bark(best.who, best.text);
    this.gap = 1.6 + best.text.length * 0.045;
  }
}

// ---- the first minute ------------------------------------------------------------------------------------------------------
const eta = (c) => ((1 - c.s) * c.len) / c.speed;
/**
 * Each: { id, when(b) -> the thing to point at, slider, to (measures), text(b, thing, drag), done(b) }. drag('GUNS') says how to
 * push that slider up on whatever is in your hands. The battle crawls while one is waiting. They come once each, whenever their moment is.
 */
export const STEPS = [
  {
    id: 'guns',
    slider: 0,
    to: 7,
    when: (b) => b.contacts.find((c) => c.age > 1.6),
    text: (b, c, drag) => `Twelve measures of wind, and no more. ${drag('GUNS')}: the others give way.`,
    done: (b) => b.wind[0] >= 6,
  },
  {
    id: 'mark',
    when: (b) => b.contacts.find((c) => c.state === 'lane' && c.kind !== 'big' && c.s > 0.12 && b.batteries.some((q) => q.lamps && b.bears(q, c))),
    text: () => 'Pick out a ship and another battery joins in on it. Two on one count double.',
    done: (b) => b.batteries.some((q) => q.order),
  },
  {
    id: 'shutters',
    slider: 1,
    to: 3,
    when: (b) => b.contacts.find((c) => c.kind === 'bombers' && c.goal.type === 'district' && eta(c) < 17),
    text: (b, c, drag) => `Bombers, for the lamps in ${c.goal.name}. ${drag('SHUTTERS')} to 3 and that side shuts.`,
    done: (b) => b.wind[1] >= 3,
  },
  {
    id: 'trim',
    slider: 3,
    to: 4,
    when: (b) => {
      // one that comes in from the edge past every gun: those that were turned away hop about where nobody looks anyway
      const far = (x) => x.state === 'lane' && x.kind !== 'big' && Math.hypot(x.ex, x.ey) > 0.85;
      const c = b.contacts.find((x) => far(x) && x.age > 2.5 && eta(x) > 4 && b.unseen(x));
      if (c) b.focus = c;
      return c;
    },
    text: (b, c, drag) => `No battery can reach that one. ${drag('TRIM')} a little: it turns the whole station, guns and all.`,
    done: (b) => b.wind[3] >= 4,
  },
  {
    id: 'repair',
    slider: 2,
    to: 5,
    when: (b) =>
      b.districts.find((d) => d.tender) ||
      (b.contacts.every((c) => eta(c) > 9) && [...b.districts, ...b.batteries].find((d) => d.lamps < 3 && !d.gone)),
    text: (b, d, drag) =>
      d.tender ? `A tender has hold of ${d.name}. ${drag('REPAIR')} to get it off.` : `Lamps are out. ${drag('REPAIR')} and they come back.`,
    done: (b) => b.wind[2] >= 5,
  },
];
