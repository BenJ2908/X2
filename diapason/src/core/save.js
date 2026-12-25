// Progress and settings, kept in this browser. Works (without memory) when storage is refused.
const KEY = 'diapason.v1';

/*
 * Safari, and so every browser on an iPhone, remembers what a frame on somebody else's page writes here only until it is closed.
 * What lies in the page's cache it does keep, so each record goes there as well, and is fetched back when the first one is gone.
 */
const SPARE = '/diapason-progress'; // an address that nobody ever asks a server for
let sure = false; // the spare has been looked at, so it may be written over
let newest = null;
let busy = false;

/** Once, before anything reads the record. */
export async function recall() {
  let late = false;
  const look = async () => {
    const r = await (await caches.open(KEY)).match(SPARE);
    const text = r && (await r.text());
    if (late) return; // the game has begun without it: leave it for the next visit
    if (text) localStorage.setItem(KEY, text);
    sure = true;
  };
  try {
    if (localStorage.getItem(KEY)) sure = true;
    else await Promise.race([look(), new Promise((ok) => setTimeout(ok, 2500))]);
  } catch {
    /* refused, here or there: one copy has to do */
  }
  late = true;
}
/** One after the other, and only the newest of those that are waiting. */
async function spare(text) {
  newest = text;
  if (busy || !sure) return;
  busy = true;
  try {
    const shelf = await caches.open(KEY);
    while (newest) {
      const r = new Response(newest);
      newest = null;
      await shelf.put(SPARE, r);
    }
  } catch {
    /* refused or full: one copy has to do */
  }
  busy = false;
}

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
  able: '', // with 'auto': the finish this machine turned out to need, once the choice has proved too grand
  brink: '', // on a phone: the finish a place is just being built with (core/brink.js)
  climb: '', // 'earned': that finish is so easy for it that it may try the grander one again; 'spent': it has, and once is enough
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
  aimhold: true,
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
      const text = JSON.stringify({ data: this.data, settings: this.settings });
      localStorage.setItem(KEY, text);
      this.ok = true;
      spare(text);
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
