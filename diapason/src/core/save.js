// Progress and settings, kept in this browser. Works (without memory) when storage is refused.
const KEY = 'diapason.v1';
const FRESH = () => ({
  v: 1,
  chapter: 0, // Watches finished
  unlocked: 0, // highest Watch that may be chosen
  at: null, // last checkpoint: { level, beat, kit }
  shift: null, // counters when the current shift began
  rank: 0,
  scrip: 0,
  path: null,
  flags: {},
  tones: [],
  up: {},
  stats: { shots: 0, hits: 0, kills: 0, deaths: 0, time: 0, breaks: 0 },
  slips: {},
  best: {},
  ending: null, // 'strike' | 'mute' | 'turn', once this campaign has ended
  seen: [], // every ending ever reached, in any campaign
  weapons: ['key'],
  difficulty: 1,
});
const SETTINGS = () => ({
  quality: 'auto',
  able: '', // with 'auto': the finish this machine turned out to need, once the guess has proved too grand
  sens: 1,
  invert: false,
  fov: 78,
  // phones are used in daylight
  bright: matchMedia?.('(pointer: coarse)').matches ? 0.6 : 0.5,
  master: 0.8,
  sfx: 1,
  music: 0.7,
  voice: 0.9,
  shake: 1,
  subtitles: 1,
  autofire: false,
  assist: true,
  hold: false,
  reduce: matchMedia?.('(prefers-reduced-motion: reduce)').matches || false,
});
const LIMITS = {
  chapter: [0, 8],
  unlocked: [0, 8],
  rank: [0, 20],
  scrip: [0, 1e6],
  difficulty: [0, 2],
  sens: [0.05, 6],
  fov: [50, 120],
  bright: [0, 1],
  master: [0, 1],
  sfx: [0, 1],
  music: [0, 1],
  voice: [0, 1],
  shake: [0, 1],
};
const plain = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

/** What was stored, wherever it is the kind of thing expected; the default everywhere else. Old and damaged records still open. */
function fit(want, got) {
  if (!plain(got)) return want;
  const out = { ...got, ...want };
  for (const [k, d] of Object.entries(want)) {
    const g = got[k];
    if (g === undefined || g === null) continue;
    if (d === null) out[k] = typeof g === 'string' || plain(g) ? g : null;
    else if (Array.isArray(d)) out[k] = Array.isArray(g) ? g : d;
    else if (plain(d)) out[k] = Object.keys(d).length ? fit(d, g) : plain(g) ? g : d;
    else if (typeof g === typeof d) out[k] = g;
    if (typeof d === 'number') {
      const [lo, hi] = LIMITS[k] || [-Infinity, Infinity];
      out[k] = Number.isFinite(out[k]) ? Math.max(lo, Math.min(hi, out[k])) : d;
    }
  }
  return out;
}

export class Save {
  constructor() {
    this.data = FRESH();
    this.settings = SETTINGS();
    this.ok = true;
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      this.data = fit(this.data, s?.data);
      this.settings = fit(this.settings, s?.settings);
      const d = this.data;
      if (!plain(d.at) || typeof d.at.level !== 'string') d.at = null;
      if (d.at && typeof d.at.beat !== 'string') d.at.beat = null; // from the beginning of the shift
      if (d.at && !plain(d.at.kit)) d.at.kit = null;
      if (!plain(d.shift)) d.shift = null;
      if (!['dissent', 'loyal'].includes(d.path)) d.path = null;
      if (typeof d.ending !== 'string') d.ending = null;
    } catch (e) {
      this.ok = e instanceof SyntaxError; // garbled is a fresh start; refused is no memory at all
    }
  }
  get exists() {
    return !!this.data.at;
  }
  write() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ data: this.data, settings: this.settings }));
      this.ok = true;
    } catch {
      this.ok = false;
    }
  }
  reset() {
    // a new campaign forgets what you did, not what you are allowed to visit
    const { best, unlocked, seen } = this.data;
    const keep = { best, unlocked, seen };
    this.data = { ...FRESH(), ...keep };
    this.write();
  }
  flag(k, v) {
    if (v === undefined) return this.data.flags[k];
    this.data.flags[k] = v;
    this.write();
    return v;
  }
}
