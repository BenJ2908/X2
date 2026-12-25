// Fipple's lines are stage directions: "[two notes, falling: no]". This does what they say.
const COUNT = { one: 1, a: 1, an: 1, single: 1, two: 2, both: 2, three: 3, four: 4, five: 5, six: 6, several: 5, many: 8 };

/** Returns { notes, dur } like phrase(), in seconds and semitones. */
export function whistle(text, rng) {
  const inside = [...text.matchAll(/\[([^\]]*)\]/g)].map((m) => m[1]);
  const notes = [];
  let t = 0;
  for (const s of inside.length ? inside : [text]) {
    const [how, ...said] = s.toLowerCase().split(':');
    t = act(how, said.join(':'), notes, t, rng) + 0.2;
  }
  return { notes, dur: notes.length ? t : 0 };
}

function act(how, said, notes, t, rng) {
  const has = (...w) => w.some((x) => new RegExp(`\\b${x}`).test(how));
  if (has('nothing', 'silence', 'no sound', 'says nothing')) return t;
  const slow = has('long', 'slow', 'careful', 'sad', 'tired') ? 1.6 : 1;
  const quick = has('quick', 'short', 'fast', 'hurried', 'busy') ? 0.55 : 1;
  const hush = has('small', 'quiet', 'soft', 'tiny', 'little', 'under') ? 0.6 : has('loud', 'shrill', 'very', 'feeling') ? 1.25 : 1;
  const base = has('low', 'deep') ? -9 : has('high', 'shrill') ? 8 : 0;
  const flat = has('flat', 'level', 'same note');
  const up = has('rising', 'rise', 'up', 'upward', 'hopeful') || (/\?/.test(said) && !has('falling', 'down'));
  const down = has('falling', 'fall', 'down', 'downward', 'sinking', 'sad');
  const add = (d, a, b = a, o = {}) => {
    notes.push({ t, d, a, b, g: hush, v: 'u', c: 'air', ...o });
    t += d + (o.gap ?? 0.07);
  };
  if (has('sigh', 'breath', 'steam') && !has('note')) {
    add(0.9 * slow, 5 + base, -9 + base, { air: 1 });
    return t;
  }
  if (has('trill', 'warble', 'flutter', 'wobble')) {
    add(0.75 * slow, 4 + base, up ? 9 + base : 4 + base, { trill: 1 });
    return t;
  }
  if (has('squeak', 'creak', 'hinge')) {
    const n = has('spelled') ? 6 : has('again') ? 2 : 1;
    for (let i = 0; i < n; i++)
      add(n > 2 ? 0.16 : 0.34, 7 + base + (n > 2 ? [0, 3, -2, 5, 0, 7][i] : 0), n > 2 ? undefined : 13 + base, {
        squeak: 1,
        gap: n > 2 ? 0.09 : 0.14,
      });
    return t;
  }
  if (has('slide', 'gliss', 'swoop', 'whoop')) {
    add(1.05 * slow, (down ? 10 : -7) + base, (down ? -8 : 12) + base);
    return t;
  }
  if (has('chord', 'tune', 'song', 'hum', 'phrase')) {
    for (const [d, a] of [
      [0.3, 0],
      [0.18, 5],
      [0.18, 7],
      [0.5, 12],
      [0.2, 9],
      [0.7, 7],
    ])
      add(d, a + base, a + base, { gap: 0.02 });
    return t;
  }
  let n = 0;
  for (const w in COUNT) if (new RegExp(`\\b${w}\\b[^.]*\\b(note|whistle|toot|pip|beep|peep|squeak)`).test(how)) n = Math.max(n, COUNT[w]);
  n ||= /notes|whistles|pips/.test(how) ? 3 : 1;
  const step = up ? 4 : down ? -4.5 : 0;
  for (let i = 0; i < n; i++) {
    const k = i - (n - 1) / 2;
    const jump = step || flat || n === 1 ? step * k : (rng() - 0.5) * 9;
    const last = i === n - 1;
    const a = base + jump;
    const bend = flat ? 0 : n === 1 && !base ? (up ? 6 : down ? -7 : 1.5) : last ? (up ? 2.5 : down ? -2.5 : 0.8) : 0;
    add((last ? 0.42 : 0.24) * slow * quick, a, a + bend, { fade: has('smaller', 'fading', 'away') ? 1 : 0, gap: 0.09 * quick });
  }
  return t;
}
