// Reads a line the way a musician would: how many syllables, which ones matter, where it breathes, and whether it is asking.
// The result is a list of notes in semitones around the speaker's own middle, which people.js and voice.js turn into sound.

/** Small words that nobody leans on. */
const LIGHT = new Set(
  `a an the of to and or but in on at it is as if so by be he we i me my you your us our his her its they them their was were are am has had have do does
  did for from with that this than then there would could should will can may just been not's i'm it's that's there's you're we're they're i'll you'll
  we'll they'll it'll i've we've you've they've don't sir`.split(/\s+/),
);
const ASKING = /^(who|what|when|where|why|how|which|whose|who's|what's|where's|how's)$/;
/** Words that are said shorter than they are spelled. */
const SHORT = [
  [/every/, 'evry'],
  [/several/, 'sevral'],
  [/general/, 'genral'],
  [/evening/, 'eevning'],
  [/business/, 'bizness'],
  [/interest/, 'intrest'],
  [/different/, 'diffrent'],
  [/favourite/, 'favrit'],
  [/camera/, 'camra'],
  [/listen/, 'lissen'],
  [/eople/, 'eeple'],
];
/** Endings that pull the weight onto the syllable before them. */
const PULL = /(tion|sion|cian|ic|ical|ity|ify|ial|ian|ious|eous|ogy|graphy)s?$/;

/** What the mouth is doing: first and second formant, Hz, for a medium-sized speaker. */
const VOWELS = {
  ah: [780, 1200],
  a: [690, 1750],
  e: [560, 1880],
  ee: [320, 2350],
  i: [430, 2050],
  o: [500, 900],
  oo: [340, 860],
  u: [620, 1260],
  er: [500, 1420],
  m: [260, 900],
};
function vowel(v, rest) {
  if (/^(ee|ea|ie|ei|y$|ey)/.test(v)) return 'ee';
  if (/^(oo|ou|ew|ue|ui)/.test(v)) return 'oo';
  if (/^(ow|au|aw|oa|oe|o)/.test(v)) return /^o$/.test(v) && /^[^aeiouy]+$/.test(rest) ? 'o' : 'o';
  if (/^(ai|ay|a)/.test(v)) return /^a$/.test(v) && /^(r|h|lm)/.test(rest) ? 'ah' : v === 'a' ? 'a' : 'e';
  if (/^(e|u|i)r?/.test(v) && /^r/.test(rest)) return 'er';
  if (/^e/.test(v)) return 'e';
  if (/^(i|y)/.test(v)) return 'i';
  return 'u';
}
/** How the note starts: struck, hissed, hummed or simply carried over from the last one. */
function onset(c) {
  if (!c) return 'open';
  if (/^(s[^h]|s$|z|x|ps|c[eiy])/.test(c)) return 'hiss';
  if (/^(sh|ch|j|tch)/.test(c)) return 'hush';
  if (/^(f|v|th|h|wh|ph)/.test(c)) return 'air';
  if (/^(t|d|k|c|q|g|p|b)/.test(c)) return /^[tdkcq]/.test(c) ? 'tap' : 'thud';
  if (/^(m|n|kn)/.test(c)) return 'hum';
  return 'slur';
}

const TENS = ['', 'ten', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const ONES =
  `zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen`.split(' ');
function spell(n) {
  n = +n;
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + spell(n % 100) : '');
  return [...String(n)].map((d) => ONES[+d]).join(' ');
}

/** One word into syllables: [{ v: vowel, c: onset, stress 0..2 }] */
export function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z']/g, '');
  if (!w) return [];
  let s = w.replace(/'(s|t|d|m|re|ve|ll)$/, (m, x) => (x === 're' || x === 've' || x === 'll' ? 'x' + x[0] : x)).replace(/'/g, '');
  for (const [from, to] of SHORT) s = s.replace(from, to);
  s = s.replace(/([aeiouy])ing/g, '$1wing'); // go-ing, say-ing
  s = s
    .replace(/^y/, 'j')
    .replace(/qu/g, 'kw')
    .replace(/x([rvl])$/, '$1'); // the j here is only a place holder for a glide
  if (s.length > 3) s = s.replace(/([^aeiouyl])e(s?)$/, (m, a, z) => (z && /[sxzcgh]/.test(a) ? m : a + z)).replace(/([^aeiouytd])ed$/, '$1d');
  const parts = [...s.matchAll(/([^aeiouy]*)([aeiouy]+)/g)];
  if (!parts.length) return [{ v: 'm', c: 'hum', s: 1 }];
  const out = [];
  for (const m of parts) {
    const rest = s.slice(m.index + m[0].length);
    const pair = m[2];
    out.push({ v: vowel(pair, rest), c: onset(out.length === 0 && /^y/.test(w) ? 'l' : m[1].slice(-2) || ''), s: 0 });
    if (/^(ia|io|eo|ua|iu)/.test(pair) && !/^t?i?on/.test(pair + rest) && !/(ti|si|ci|gi)$/.test(s.slice(0, m.index + m[1].length + 1)))
      out.push({ v: 'u', c: 'open', s: 0 });
  }
  const n = out.length;
  const at =
    n === 1
      ? 0
      : PULL.test(w)
        ? Math.max(0, n - 2 - (/(ity|ify|ical|ogy|graphy)s?$/.test(w) ? 1 : 0))
        : /^(a|be|de|re|ex|en|un|for|to|pre|com|con)/.test(w) && n === 2 && w.length > 5
          ? 1
          : n > 3
            ? 1
            : 0;
  out[at].s = LIGHT.has(w) ? 0 : 1;
  if (n > 3 && at !== n - 2) out[n - 2].s = Math.max(out[n - 2].s, 0.4);
  return out;
}

/** Split a line into clauses: [{ words: [[syl…]…], end: '.' | '?' | '!' | ',' | ':' | '…', ask, first, last }] */
export function clauses(text) {
  const t = text
    .replace(/\d+(st|nd|rd|th)?/g, (m) => ` ${spell(parseInt(m, 10))} `)
    .replace(/\.{2,}/g, '…')
    .replace(/\b(Mr|Mrs|Ms|Dr|St|No)\./g, '$1')
    .replace(/&/g, ' and ')
    .replace(/[-–—]{1,2}(?=\s|$)|\s[-–—]\s?/g, ' : ');
  const out = [];
  let first = true;
  for (const m of t.matchAll(/([^,;:.!?…]+)([,;:.!?…"')\]]*)/g)) {
    const words = m[1].split(/[\s\-–—/]+/).filter((w) => /[a-z]/i.test(w));
    const marks = m[2];
    const end = marks.includes('?')
      ? '?'
      : marks.includes('!')
        ? '!'
        : marks.includes('…')
          ? '…'
          : marks.includes('.')
            ? '.'
            : /[;:]/.test(marks)
              ? ':'
              : marks.includes(',')
                ? ','
                : '.';
    if (!words.length) {
      if (out.length && end === '?') out[out.length - 1].end = '?';
      continue;
    }
    const lead = words[0].toLowerCase().replace(/[^a-z']/g, '');
    out.push({
      words: words.map(syllables).filter((x) => x.length),
      loud: words.map((w) => (/^[^a-z]*[A-Z]{3,}[^a-z]*$/.test(w) ? 1 : 0)),
      end,
      ask: ASKING.test(lead) ? 'word' : 'yes',
      first,
      last: /[.?!…]/.test(end),
      no: /\b(no|not|never|nobody|nothing|cannot|can't|won't|don't)\b/i.test(m[1]),
    });
    first = /[.?!…]/.test(end);
  }
  return out.filter((c) => c.words.length);
}

/** How long each mark holds its breath, in syllables. */
const REST = { ',': 0.75, ':': 1.1, '.': 1.75, '?': 1.7, '!': 1.45, '…': 2.4 };

/**
 * Notes for a whole line. p: the person (see people.js). Each note: { t, d, a, b (semitones, start and end), g, v, c, slur, ring, chord, hum }
 * Returns { notes, dur } in seconds.
 */
export function phrase(text, p, rng, o = {}) {
  const list = clauses(text);
  const notes = [];
  let u = 0; // time in syllables, turned into seconds at the end
  const span = p.span * (o.bark ? 1.25 : 1);
  list.forEach((c, ci) => {
    const syl = c.words.flatMap((w, wi) => w.map((s, si) => ({ ...s, loud: c.loud[wi], start: si === 0, finish: si === w.length - 1 })));
    const n = syl.length;
    let nucleus = n - 1;
    for (let i = n - 1; i >= 0; i--)
      if (syl[i].s >= 1) {
        nucleus = i;
        break;
      }
    const top = (c.first ? 4.5 : 3) + (c.end === '!' ? 2 : 0) + (o.bark ? 1.5 : 0);
    const slope = c.last ? 6 : 3.5;
    if (p.pickup && c.first && rng() < p.pickup) u += lead(notes, u, p, rng);
    syl.forEach((s, i) => {
      const k = n > 1 ? i / (n - 1) : 0.5;
      const weight = s.s + s.loud * 0.8;
      let a = top - slope * k + (weight >= 1 ? 1.6 + rng() * 1.8 : -1 - rng()) + (rng() - 0.5) * 1.6 * (p.wander ?? 1);
      let b = a;
      let g = 0.72 + 0.3 * Math.min(1.4, weight) - 0.12 * k;
      let d = (weight >= 1 ? 1.22 : 0.8) * (s.v === 'ee' || s.v === 'o' || s.v === 'oo' ? 1.1 : 1);
      if (i >= nucleus) [a, b] = ending(c, i, nucleus, n, a, p, rng);
      if (i === n - 1) d *= c.last ? (c.end === '!' ? 1.25 : 1.75) : 1.35;
      if (c.end === '!') g *= 1.22;
      if (c.end === '…') g *= 1 - 0.55 * k;
      if (c.end === '?' && c.ask === 'word' && i === 0) a = b = top + 2.5;
      d *= 1 + (rng() - 0.5) * 0.24 * (p.swing ?? 1);
      if (p.rush) d *= 1.18 - p.rush * k; // some people hear the end of their own sentence and run for it
      if (p.stammer && s.start && s.c === 'tap' && weight >= 1 && rng() < p.stammer) {
        for (let q = 0; q < 2; q++, u += 0.42) notes.push({ t: u, d: 0.3, a: a * span, b: a * span, g: g * 0.7, v: s.v, c: s.c });
      }
      if (p.turn && i === nucleus && c.last && n > 3 && rng() < p.turn) {
        for (const q of [2, -1])
          (notes.push({ t: u, d: 0.3, a: (a + q) * span, b: (a + q) * span, g: g * 0.8, v: s.v, c: q === 2 ? 'tap' : 'slur' }), (u += 0.3));
      }
      notes.push({
        t: u,
        d,
        a: a * span,
        b: b * span,
        g,
        v: s.v,
        c: s.c,
        weight,
        slur: !s.start && s.c !== 'tap' && s.c !== 'thud',
        final: i === n - 1 && c.last,
        end: i === n - 1 ? c.end : '',
      });
      u += d + (s.finish && !p.legato ? 0.1 : 0);
    });
    const rest = REST[c.end] * (ci === list.length - 1 ? 0.3 : 1) * (p.breathe ?? 1);
    if (p.hums && ci < list.length - 1 && rest > 0.6 && rng() < p.hums)
      notes.push({ t: u + 0.1, d: rest - 0.15, a: -7, b: -7, g: 0.36, v: 'm', c: 'hum', hum: true });
    if (p.gasp && c.last && ci < list.length - 1) notes.push({ t: u + rest * 0.5, d: 0.5, a: 0, b: 0, g: 0, v: 'u', c: 'air', gasp: true });
    u += rest;
  });
  return time(notes, u, text, p, o);
}

/** A hum before starting, as if finding the note. */
function lead(notes, u, p, rng) {
  notes.push({ t: u, d: 1.1, a: -5, b: -3 + rng() * 2, g: 0.36, v: 'm', c: 'hum', hum: true });
  return 1.35;
}

/** The last important syllable and everything after it: where the meaning is. */
function ending(c, i, nucleus, n, a, p, rng) {
  const after = n - 1 - nucleus;
  const k = after ? (i - nucleus) / after : 1;
  const alone = after === 0;
  const lift = p.lift ?? 0;
  switch (c.end) {
    case '?':
      if (c.ask === 'word')
        return alone ? [3, -1.5 + 4 * (p.asks ?? 1)] : i === nucleus ? [2, 0.5] : [-3 + 5 * k, i === n - 1 ? 4 * (p.asks ?? 1) : -2 + 5 * k];
      if (alone) return [-3.5, 7.5 * (p.asks ?? 1)];
      return i === nucleus ? [-4, -4] : [-3 + 9 * k * (p.asks ?? 1), i === n - 1 ? 9 * (p.asks ?? 1) : -3 + 9 * k];
    case '!':
      if (alone) return [9, -1];
      return i === nucleus ? [8.5, 6] : [5 - 7 * k, i === n - 1 ? -5 : 4 - 7 * k];
    case ',':
      return i === n - 1 ? [1 + rng(), 3.2 + lift] : [a, a];
    case ':':
      return [0.5, 0.5];
    case '…':
      return [-1 - 2 * k, -4];
    default:
      if (lift) return alone ? [-1, 1.5 + lift] : [i === nucleus ? 1.5 : -2 + lift * k, i === n - 1 ? -1 + lift * 1.6 : -1];
      if (alone) return c.no ? [4.5, -5.5] : [2.4, -5.5];
      return i === nucleus ? [1.6, 0] : [-1.5 - 5 * k, i === n - 1 ? -7 : -2 - 5 * k];
  }
}

/** Turn syllables into seconds so that the line lasts about as long as it takes to read. */
function time(notes, u, text, p, o) {
  const read = Math.max(1.5, 0.75 + text.length * 0.05);
  const unit = Math.min(p.unit[1], Math.max(p.unit[0], (read * p.fit) / Math.max(1, u))) * (o.bark ? 0.8 : 1);
  for (const n of notes) {
    n.t *= unit;
    n.d *= unit;
  }
  const last = notes[notes.length - 1];
  return { notes, dur: last ? last.t + last.d + 0.12 : 0 };
}

export const formants = (v) => VOWELS[v] || VOWELS.u;
