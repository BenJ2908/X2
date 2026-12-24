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
  sens: 1,
  invert: false,
  fov: 78,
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
export class Save {
  constructor() {
    this.data = FRESH();
    this.settings = SETTINGS();
    this.ok = true;
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s?.data?.v === 1) {
        this.data = { ...FRESH(), ...s.data, stats: { ...FRESH().stats, ...s.data.stats } };
      }
      if (s?.settings) this.settings = { ...SETTINGS(), ...s.settings };
    } catch {
      this.ok = false;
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
