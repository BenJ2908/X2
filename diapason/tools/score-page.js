// The half of tools/score.mjs that runs in the browser: plays the real Music class into an OfflineAudioContext, step by
// step, then measures and draws what came out. No game, no graphics card, no speakers.
import { Music } from '../src/audio/music.js';
import { STINGS, CARDS } from '../src/audio/score.js';
import { nameOf } from '../src/audio/score/notation.js';
import { STOPS, zoneFor } from '../src/audio/score/tones.js';
import { weigh } from '../src/audio/score/dsp.js';
import { Emitter } from '../src/core/util.js';

const STEP = 0.05;
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

/**
 * acts: [{ t, set | sting | card | heat | pause | duck | on | off }]. Returns everything tools/score.mjs prints.
 * o: { sec, acts, heat, rate, png, wav, solo: [stops], title }
 */
export async function perform(o) {
  const rate = o.rate || 44100;
  const ctx = new OfflineAudioContext(2, Math.ceil(o.sec * rate), rate);
  const bus = ctx.createGain();
  bus.connect(ctx.destination);
  const G = {
    events: new Emitter(),
    audio: { ctx, musicBus: bus, live: true },
    save: { data: { chapter: o.chapter ?? 1, ending: null, stats: {} } },
    state: 'play',
  };
  const M = new Music(G);
  M.todo = [];
  if (o.heat !== undefined) M.intensity = M.heat = o.heat;
  await ready(M, o.acts);
  const notes = [];
  const ticks = [];
  listen(M, notes, o.solo);
  G.events.on('beat-tick', (n) => ticks.push([ctx.currentTime, n, M.beat.step === 0, M.name]));
  const acts = o.acts.slice().sort((a, b) => a.t - b.t);
  let cost = 0;
  for (let k = 0; k * STEP < o.sec; k++) {
    ctx.suspend(k * STEP).then(async () => {
      while (acts.length && acts[0].t <= k * STEP + 1e-6) act(M, G, acts.shift());
      const t0 = performance.now();
      M.update(k ? STEP : 0);
      cost += performance.now() - t0;
      if (k === 0) await echoes(M);
      ctx.resume();
    });
  }
  const t0 = performance.now();
  const buf = await ctx.startRendering();
  const ms = performance.now() - t0;
  const ch = [buf.getChannelData(0), buf.getChannelData(1)];
  const out = {
    ...measure(ch, rate),
    voices: M.voices.peak,
    lost: M.voices.lost,
    notes: notes.length,
    realtime: +((o.sec * 1000) / ms).toFixed(1),
    script: +(cost / (o.sec / STEP)).toFixed(3),
    megabytes: +(M.tones.bytes / 1e6).toFixed(1),
    beat: steadiness(ticks),
  };
  if (o.png) out.png = draw(ch, rate, notes, ticks, out, o);
  if (o.wav) out.wav = wav(ch, rate);
  if (o.stops) out.stops = byStop(notes);
  return out;
}
async function ready(M, acts) {
  const all = new Set();
  const add = (score) => score.needs.forEach((k) => all.add(k));
  for (const a of acts) {
    if (a.set) add(M._score(M._resolve(a.set)));
    if (a.sting) add(M._score(`sting/${a.sting}`, STINGS[a.sting]));
    if (a.card !== undefined) add(M._score(`card/${a.card}`, CARDS[a.card]));
    if (a.on) all.add(`${a.on.stop}/${zoneFor(a.on.stop, a.on.midi)}`);
  }
  for (const n of ['piston', 'rail', 'wind', 'boom', 'swell', 'shutter', 'gasp']) all.add(`${n}/60`);
  M.tones.want(all, true);
  for (let i = 0; i < 600 && !M.tones.has(all); i++) await wait(25);
}
/** Reverbs are made in the worker; a real game simply starts dry, but a measurement should not. */
async function echoes(M) {
  M.room('nave');
  for (let i = 0; i < 200 && M.tones.rooms.size; i++) {
    await wait(20);
    if (M._echo) break;
    if (i > 12) M._echo = true;
  }
}
function act(M, G, a) {
  if (a.set) M.set(a.set, a);
  if (a.sting) M.sting(a.sting);
  if (a.card !== undefined) M.card(a.card);
  if (a.heat !== undefined) M.intensity = a.heat;
  if (a.duck) M.duck(...a.duck);
  if (a.boss) G.events.emit('boss', a.boss);
  if (a.on) M.noteOn(a.on.midi, a.on.stop);
  if (a.off) M.noteOff(a.off.midi, a.off.stop);
  if (a.pause !== undefined) {
    const was = G.state;
    G.state = a.pause ? 'pause' : 'play';
    G.events.emit('state', { now: G.state, was });
  }
}
function listen(M, notes, solo) {
  const play = M.voices.play.bind(M.voices);
  M.voices.play = (v) => {
    if (solo && !solo.includes(v.stop)) return null;
    const got = play(v);
    if (got) notes.push({ t: got.t0, d: Math.min(v.d, 60), m: v.m || 60, v: v.v, stop: v.stop, drum: !!STOPS[v.stop].drum, got });
    return got;
  };
}
function byStop(notes) {
  const o = {};
  for (const n of notes)
    ((o[n.stop] ||= { n: 0, lo: 200, hi: 0 }),
      o[n.stop].n++,
      (o[n.stop].lo = Math.min(o[n.stop].lo, n.m)),
      (o[n.stop].hi = Math.max(o[n.stop].hi, n.m)));
  for (const k in o) o[k] = `${o[k].n}× ${nameOf(o[k].lo)}-${nameOf(o[k].hi)}`;
  return o;
}
/** How evenly the ticks came: worst error against the clock they announce, in milliseconds. */
function steadiness(ticks) {
  let jump = 0;
  for (let i = 1; i < ticks.length; i++) if (ticks[i][1] !== ticks[i - 1][1] + 1) jump++;
  return { ticks: ticks.length, skipped: jump };
}

// ---- measuring --------------------------------------------------------------------------------------------------------------
const lufs = (p) => (p > 1e-12 ? -0.691 + 10 * Math.log10(p) : -120);
/** Integrated loudness with the broadcast gate, the loudest 0.4 s, the loudest 3 s, and the peak. */
export function measure(ch, rate) {
  const hop = Math.floor(rate / 10);
  const n = Math.floor(ch[0].length / hop);
  const e = new Float64Array(n);
  let peak = 0;
  for (const c of ch) {
    const y = weigh(c, rate);
    for (let i = 0; i < n * hop; i++) {
      e[(i / hop) | 0] += (y[i] * y[i]) / hop;
      const a = Math.abs(c[i]);
      if (a > peak) peak = a;
    }
  }
  const win = (k, len) => {
    let s = 0;
    for (let i = k; i < k + len; i++) s += e[i] || 0;
    return s / len;
  };
  const m = [];
  for (let i = 0; i + 4 <= n; i++) m.push(win(i, 4));
  const mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1);
  const loud = m.filter((p) => lufs(p) > -70);
  const gate = lufs(mean(loud)) - 10;
  const kept = loud.filter((p) => lufs(p) > gate);
  let short = -120;
  for (let i = 0; i + 30 <= n; i++) short = Math.max(short, lufs(win(i, 30)));
  const curve = [];
  for (let i = 0; i + 10 <= n; i += 10) curve.push(+lufs(win(i, 10)).toFixed(1));
  const db = (x) => +(20 * Math.log10(x || 1e-9)).toFixed(1);
  return {
    loudness: +lufs(mean(kept)).toFixed(1),
    most: +Math.max(-120, ...m.map(lufs)).toFixed(1),
    short: +short.toFixed(1),
    peak: db(peak),
    curve,
  };
}

// ---- drawing -----------------------------------------------------------------------------------------------------------------------
const INK = '#17130f';
const COLORS = {
  open: '#f3ead6',
  flute: '#ece2c9',
  far: '#ffffff',
  piano: '#d9a441',
  pub: '#d9a441',
  celesta: '#f0cf87',
  pedal: '#7f8fd6',
  posaune: '#5f6fc6',
  strings: '#c4573c',
  short: '#e2624a',
  celeste: '#9fd8c2',
  oo: '#b98fd6',
  ah: '#cfa3ea',
  mm: '#a77fc0',
  crowd: '#ea9ac0',
  concertina: '#e89a7c',
  bass: '#8f9f6a',
  reed: '#ff7a45',
  bombarde: '#ff5a2a',
  tutti: '#ff8f5a',
  plenum: '#5fc0b0',
  principal: '#7fd0c0',
  hum: '#6a6a6a',
};

function draw(ch, rate, notes, ticks, out, o) {
  const W = o.width || 1700;
  const X0 = 46;
  const w = W - X0 - 10;
  const rollH = 470;
  const drumH = 74;
  const specH = 330;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = rollH + drumH + specH + 96;
  const g = c.getContext('2d');
  g.fillStyle = INK;
  g.fillRect(0, 0, W, c.height);
  g.font = '12px sans-serif';
  g.fillStyle = '#f3ead6';
  g.fillText(`${o.title || ''}   ${out.loudness} LUFS, loudest ${out.most}, peak ${out.peak} dBFS, ${out.voices} voices, ${out.notes} notes`, X0, 16);
  const x = (t) => X0 + (t / o.sec) * w;
  roll(g, notes, ticks, x, 26, rollH, w, o);
  hits(g, notes, x, 26 + rollH + 6, drumH);
  spectrogram(g, ch, rate, X0, 26 + rollH + drumH + 16, w, specH, o.sec);
  curve(g, out.curve, x, 26 + rollH + drumH + specH + 20, 40);
  return c.toDataURL('image/png').split(',')[1];
}
function roll(g, notes, ticks, x, y0, h, w, o) {
  const pitched = notes.filter((n) => !n.drum);
  const lo = Math.min(33, ...pitched.map((n) => n.m)) - 1;
  const hi = Math.max(76, ...pitched.map((n) => n.m)) + 2;
  const y = (m) => y0 + h - ((m - lo) / (hi - lo)) * h;
  const row = h / (hi - lo);
  for (let m = lo; m <= hi; m++) {
    const pc = m % 12;
    g.fillStyle = pc === 9 ? '#3a3023' : pc === 4 ? '#29231b' : pc === 1 ? '#3a1c22' : '#1c1813';
    g.fillRect(x(0), y(m) - row, w, row - 0.5);
    if (pc === 9 || pc === 4) {
      g.fillStyle = '#a89a80';
      g.fillText(nameOf(m), 8, y(m));
    }
  }
  for (const [t, , first] of ticks) {
    g.fillStyle = first ? '#6a5a44' : '#33291f';
    g.fillRect(x(t), y0, 1, h);
  }
  for (const n of pitched) {
    const end = Math.min(o.sec, Math.min(n.t + n.d, n.got.off === Infinity ? n.got.end : n.got.off));
    if (n.got.end === -1) continue;
    g.globalAlpha = 0.35 + 0.65 * Math.min(1, n.v);
    g.fillStyle = COLORS[n.stop] || '#cccccc';
    g.fillRect(x(n.t), y(n.m) - row + 0.5, Math.max(2, x(end) - x(n.t) - 0.5), Math.max(2, row - 1.5));
  }
  g.globalAlpha = 1;
  const seen = [...new Set(pitched.map((n) => n.stop))];
  seen.forEach((s, i) => {
    g.fillStyle = COLORS[s] || '#cccccc';
    g.fillText(s, x(0) + 8 + i * 74, y0 + 12);
  });
}
function hits(g, notes, x, y0, h) {
  const drums = notes.filter((n) => n.drum && n.got.end !== -1);
  const names = [...new Set(drums.map((n) => n.stop))];
  const row = Math.min(12, h / (names.length || 1));
  names.forEach((s, i) => {
    g.fillStyle = '#a89a80';
    g.fillText(s, 2, y0 + i * row + row - 1);
    g.fillStyle = '#d9a441';
    for (const n of drums) if (n.stop === s) g.fillRect(x(n.t), y0 + i * row + row * (1 - Math.min(1, n.v)) * 0.8, 2, row * Math.min(1, n.v) * 0.9);
  });
}
function curve(g, list, x, y0, h) {
  const y = (v) => y0 + h - ((Math.max(-60, v) + 60) / 55) * h;
  g.strokeStyle = '#9fd8c2';
  g.beginPath();
  list.forEach((v, i) => (i ? g.lineTo(x(i + 0.5), y(v)) : g.moveTo(x(0.5), y(v))));
  g.stroke();
  g.fillStyle = '#a89a80';
  for (const v of [-40, -30, -20]) (g.fillText(v, 14, y(v) + 4), g.fillRect(x(0), y(v), 6, 1));
}
/** Log frequency from 30 Hz to 14 kHz. */
function spectrogram(g, ch, rate, x0, y0, w, h, sec) {
  const N = 4096;
  const win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const img = g.createImageData(w, h);
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  const bins = Array.from({ length: h }, (_, j) => 30 * (14000 / 30) ** (1 - j / h));
  for (let i = 0; i < w; i++) {
    const at = Math.floor((i / w) * sec * rate) - N / 2;
    for (let k = 0; k < N; k++) {
      re[k] = ((ch[0][at + k] || 0) + (ch[1][at + k] || 0)) * 0.5 * win[k];
      im[k] = 0;
    }
    fft(re, im);
    for (let j = 0; j < h; j++) {
      const b0 = (bins[j + 1] ?? 30) * (N / rate);
      const b1 = Math.max(b0 + 1, bins[j] * (N / rate));
      let p = 0;
      for (let b = Math.floor(b0); b < b1; b++) p = Math.max(p, re[b] * re[b] + im[b] * im[b]);
      const v = Math.max(0, Math.min(1, (10 * Math.log10(p + 1e-12) + 42) / 90));
      const q = (j * w + i) * 4;
      img.data[q] = 255 * Math.min(1, v * 1.7);
      img.data[q + 1] = 255 * Math.max(0, Math.min(1, v * 1.8 - 0.45));
      img.data[q + 2] = 255 * Math.max(0.05, Math.min(1, v < 0.4 ? v * 0.9 : v * 2.4 - 1.3));
      img.data[q + 3] = 255;
    }
  }
  g.putImageData(img, x0, y0);
  g.fillStyle = '#a89a80';
  for (const f of [55, 110, 220, 440, 880, 1760, 3520, 7040]) g.fillText(f, 10, y0 + h * (1 - Math.log(f / 30) / Math.log(14000 / 30)) + 4);
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len;
    const wr = Math.cos(a);
    const wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const p = i + k;
        const q = p + len / 2;
        const xr = re[q] * cr - im[q] * ci;
        const xi = re[q] * ci + im[q] * cr;
        re[q] = re[p] - xr;
        im[q] = im[p] - xi;
        re[p] += xr;
        im[p] += xi;
        [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr];
      }
    }
  }
}
/** 16-bit WAV as base64. */
function wav(ch, rate) {
  const n = ch[0].length;
  const b = new DataView(new ArrayBuffer(44 + n * 4));
  const text = (at, s) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  b.setUint32(4, 36 + n * 4, true);
  text(8, 'WAVEfmt ');
  b.setUint32(16, 16, true);
  b.setUint16(20, 1, true);
  b.setUint16(22, 2, true);
  b.setUint32(24, rate, true);
  b.setUint32(28, rate * 4, true);
  b.setUint16(32, 4, true);
  b.setUint16(34, 16, true);
  text(36, 'data');
  b.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) b.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, ch[c][i])) * 32767, true);
  const u = new Uint8Array(b.buffer);
  let s = '';
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
  return btoa(s);
}
