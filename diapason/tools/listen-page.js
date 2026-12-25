// The browser half of tools/listen.mjs: renders sounds, measures them, and draws a waveform over a spectrogram.
import { loudness, average, peak, weigh } from '../src/audio/measure.js';

const NAMES = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];
/** 441.2 -> "A4+5" */
export function noteName(hz) {
  const s = 12 * Math.log2(hz / 27.5);
  const n = Math.round(s);
  const c = Math.round((s - n) * 100);
  return `${NAMES[((n % 12) + 12) % 12]}${Math.floor((n + 9) / 12)}${c ? (c > 0 ? '+' : '') + c : ''}`;
}

// ---- transform ---------------------------------------------------------------------------------------
const plans = new Map();
function fft(re, im) {
  const n = re.length;
  let p = plans.get(n);
  if (!p) {
    p = { c: new Float64Array(n / 2), s: new Float64Array(n / 2), r: new Uint32Array(n) };
    for (let i = 0; i < n / 2; i++) {
      p.c[i] = Math.cos((2 * Math.PI * i) / n);
      p.s[i] = -Math.sin((2 * Math.PI * i) / n);
    }
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) {
      let v = 0;
      for (let b = 0; b < bits; b++) if (i & (1 << b)) v |= 1 << (bits - 1 - b);
      p.r[i] = v;
    }
    plans.set(n, p);
  }
  for (let i = 0; i < n; i++) {
    const j = p.r[i];
    if (j > i) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const st = n / len;
    for (let i = 0; i < n; i += len)
      for (let k = 0; k < half; k++) {
        const c = p.c[k * st];
        const s = p.s[k * st];
        const a = i + k;
        const b = a + half;
        const xr = re[b] * c - im[b] * s;
        const xi = re[b] * s + im[b] * c;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
      }
  }
}
function spectrum(x, from, n, pad = n) {
  const re = new Float64Array(pad);
  const im = new Float64Array(pad);
  for (let i = 0; i < n; i++) re[i] = (x[from + i] || 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
  fft(re, im);
  const out = new Float64Array(pad / 2);
  for (let i = 0; i < pad / 2; i++) out[i] = (re[i] * re[i] + im[i] * im[i]) / (n * n * 0.140625);
  return out;
}
const mono = (b) => {
  const x = new Float32Array(b.length);
  for (let c = 0; c < b.numberOfChannels; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < x.length; i++) x[i] += d[i] / b.numberOfChannels;
  }
  return x;
};
/** What a laptop would play: everything under about 200 Hz rolled off steeply. */
function small(x, sr) {
  let y = x;
  for (let pass = 0; pass < 2; pass++) {
    const w = Math.tan((Math.PI * 200) / sr);
    const a0 = 1 + Math.SQRT2 * w + w * w;
    const z = new Float32Array(y.length);
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < y.length; i++) {
      const o = (y[i] - 2 * x1 + x2 - 2 * (w * w - 1) * y1 - (1 - Math.SQRT2 * w + w * w) * y2) / a0;
      x2 = x1;
      x1 = y[i];
      y2 = y1;
      y1 = o;
      z[i] = o;
    }
    y = z;
  }
  return y;
}

// ---- numbers ---------------------------------------------------------------------------------------------
export function describe(b) {
  const sr = b.sampleRate;
  const ch = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
  const x = mono(b);
  const pk = peak(ch);
  let dc = 0;
  let bad = 0;
  for (const v of x) Number.isFinite(v) ? (dc += v) : bad++;
  // where is the energy
  const N = 32768;
  let at = 0;
  let best = 0;
  const hop = 2048;
  for (let i = 0; i < x.length; i += hop) {
    let e = 0;
    for (let k = i; k < Math.min(x.length, i + 8192); k++) e += x[k] * x[k];
    if (e > best) {
      best = e;
      at = i;
    }
  }
  const n = Math.min(N, Math.max(1024, x.length - at));
  const sp = spectrum(x, at, n, N);
  const wx = weigh(x, sr);
  const avg = new Float64Array(2048);
  for (let i = 0; i < Math.max(1, x.length - 2048); i += 2048) spectrum(wx, i, 4096).forEach((v, k) => (avg[k] += v));
  let num = 0;
  let den = 0;
  let mid = 0;
  avg.forEach((v, k) => {
    const f = (k * sr) / 4096;
    num += v * f;
    den += v;
    if (f >= 200 && f <= 4000) mid += v;
  });
  const peaks = [];
  const top = sp.reduce((m, v) => Math.max(m, v), 0);
  for (let k = 3; k < N / 2 - 3; k++) {
    const f = (k * sr) / N;
    if (f < 25 || f > 9000) continue;
    if (sp[k] > sp[k - 1] && sp[k] >= sp[k + 1] && sp[k] > top * 0.002) {
      const [l, m, r] = [sp[k - 1], sp[k], sp[k + 1]].map((v) => Math.log(v + 1e-30));
      const d = (0.5 * (l - r)) / (l - 2 * m + r);
      peaks.push([((k + d) * sr) / N, sp[k]]);
    }
  }
  peaks.sort((p, q) => q[1] - p[1]);
  const kept = [];
  for (const p of peaks) if (kept.every((q) => Math.abs(Math.log2(q[0] / p[0])) > 0.06)) kept.push(p);
  const loud = loudness(ch, sr);
  const y = small(x, sr);
  let tail = 0;
  for (let i = Math.max(0, x.length - Math.floor(sr * 0.001)); i < x.length; i++) tail = Math.max(tail, Math.abs(x[i]));
  let step = 0; // the biggest jump between neighbouring samples: the join of a loop must not be bigger
  for (let i = 1; i < x.length; i++) step = Math.max(step, Math.abs(x[i] - x[i - 1]));
  const pi = x.reduce((m, v, i) => (Math.abs(v) > Math.abs(x[m]) ? i : m), 0);
  return {
    len: +b.duration.toFixed(3),
    ch: b.numberOfChannels,
    peak: +pk.toFixed(3),
    loud: +loud.toFixed(1),
    avg: +average(ch, sr).toFixed(1),
    small: +(loudness([y], sr) - loudness([x], sr)).toFixed(1),
    cent: Math.round(num / (den || 1)),
    mid: +(mid / (den || 1)).toFixed(2),
    notes: kept.slice(0, 5).map((p) => `${p[0].toFixed(p[0] < 200 ? 1 : 0)}(${noteName(p[0])})`),
    attack: Math.round((pi / sr) * 1000),
    dc: +(dc / x.length).toFixed(5),
    start: +Math.abs(x[0]).toFixed(4),
    end: +(tail / (pk || 1)).toFixed(4),
    seam: +(Math.abs(x[0] - x[x.length - 1]) / (step || 1)).toFixed(2),
    bad,
  };
}

// ---- pictures ------------------------------------------------------------------------------------------------
const STOPS = [[18, 15, 14], [52, 30, 40], [128, 52, 44], [204, 104, 48], [240, 190, 96], [255, 246, 224]]; // prettier-ignore
const LUT = new Uint8Array(256 * 3);
for (let i = 0; i < 256; i++) {
  const u = (i / 255) * (STOPS.length - 1);
  const k = Math.min(STOPS.length - 2, Math.floor(u));
  for (let c = 0; c < 3; c++) LUT[i * 3 + c] = STOPS[k][c] + (STOPS[k + 1][c] - STOPS[k][c]) * (u - k);
}
const F0 = 32;
const F1 = 17000;
/** Waveform on top, log-frequency spectrogram below, faint lines on every A. */
export function draw(g, b, X, Y, W, H, title, info) {
  const x = mono(b);
  const sr = b.sampleRate;
  const head = 14;
  const wave = Math.round(H * 0.17);
  const S = H - head - wave;
  g.fillStyle = '#120f0e';
  g.fillRect(X, Y, W, H);
  g.fillStyle = '#d9a441';
  const pk = peak([x]) || 1;
  for (let i = 0; i < W; i++) {
    const a = Math.floor((i / W) * x.length);
    const z = Math.max(a + 1, Math.floor(((i + 1) / W) * x.length));
    let lo = 0;
    let hi = 0;
    for (let k = a; k < z; k++) {
      if (x[k] < lo) lo = x[k];
      if (x[k] > hi) hi = x[k];
    }
    const m = Y + head + wave / 2;
    g.fillRect(X + i, m - ((hi / pk) * wave) / 2, 1, Math.max(1, (((hi - lo) / pk) * wave) / 2));
  }
  const n = b.duration < 0.35 ? 1024 : b.duration < 1.5 ? 2048 : 4096;
  const im = g.createImageData(W, S);
  let max = 1e-12;
  const cols = [];
  for (let i = 0; i < W; i += 2) {
    const c = Math.floor((i / W) * x.length - n / 2);
    const from = Math.max(0, c);
    const sp = spectrum(x, from, n);
    for (const v of sp) if (v > max) max = v;
    cols.push(sp);
  }
  for (let i = 0; i < W; i++) {
    const sp = cols[i >> 1];
    for (let j = 0; j < S; j++) {
      const f = F0 * Math.pow(F1 / F0, 1 - j / S);
      const k = (f * n) / sr;
      const lo = Math.floor(k);
      const v = sp[lo] === undefined ? 0 : sp[lo] + ((sp[lo + 1] || 0) - sp[lo]) * (k - lo);
      const db = 10 * Math.log10((v * Math.pow(f / 1000, 0.7)) / max + 1e-12);
      const q = Math.max(0, Math.min(255, Math.round(((db + 78) / 78) * 255)));
      const o = (j * W + i) * 4;
      im.data[o] = LUT[q * 3];
      im.data[o + 1] = LUT[q * 3 + 1];
      im.data[o + 2] = LUT[q * 3 + 2];
      im.data[o + 3] = 255;
    }
  }
  g.putImageData(im, X, Y + head + wave);
  g.font = '10px monospace';
  for (let f = 55; f < F1; f *= 2) {
    const y = Y + head + wave + S * (1 - Math.log(f / F0) / Math.log(F1 / F0));
    g.fillStyle = 'rgba(159,216,194,.16)';
    g.fillRect(X, y, W, 1);
    g.fillStyle = 'rgba(159,216,194,.75)';
    g.fillText(f < 1000 ? f : `${(f / 1000).toFixed(1)}k`, X + 2, y - 1);
  }
  g.fillStyle = '#f3ead6';
  g.font = 'bold 11px monospace';
  g.fillText(`${title}  ${b.duration.toFixed(2)}s ${info.loud}LU pk${info.peak} sm${info.small}`, X + 3, Y + 11);
  g.strokeStyle = '#3a302a';
  g.strokeRect(X + 0.5, Y + 0.5, W - 1, H - 1);
}

// ---- jobs ------------------------------------------------------------------------------------------------------
const CACHE = new Map();
/** One request: name | name#take | voice:who:text | bark:who:text | radio:who:text | amb:place:sec | bed:layer | ir:type | in:type | fight:sec */
async function render(q) {
  if (CACHE.has(q)) return CACHE.get(q);
  const [kind, ...rest] = q.split(':');
  let b;
  if (rest.length) b = await (await import('./listen-scenes.js')).scene(kind, rest.join(':'));
  else {
    const { SFX } = await import('../src/audio/sfx.js');
    const { renderTake } = await import('../src/audio/bank.js');
    const [name, take] = q.split('#');
    if (!SFX[name]) throw new Error(`no sound "${name}"`);
    b = await renderTake(name, SFX[name], +take || 0);
  }
  CACHE.set(q, b);
  return b;
}
export async function names(match, takes) {
  const { SFX } = await import('../src/audio/sfx.js');
  const re = new RegExp(match);
  const out = [];
  for (const [n, d] of Object.entries(SFX)) if (re.test(n)) for (let i = 0; i < (takes ? d.n || 1 : 1); i++) out.push(i ? `${n}#${i}` : n);
  return out;
}
export async function measure(q) {
  const t = performance.now();
  const b = await render(q);
  const ms = performance.now() - t;
  const { SFX } = await import('../src/audio/sfx.js');
  const { BEDS } = await import('../src/audio/beds.js');
  const def = q.startsWith('bed:') ? BEDS[q.slice(4)] : SFX[q.split('#')[0]];
  const open = q.startsWith('amb:') || q.startsWith('fight'); // cut off in the middle on purpose
  return { q, want: def?.loud, loop: !!def?.loop, open, ms: +ms.toFixed(1), ...describe(b) };
}
/** Several sounds on one sheet. Returns a PNG as base64. */
export async function sheet(list, cols, w, h) {
  const c = document.createElement('canvas');
  const rows = Math.ceil(list.length / cols);
  c.width = cols * w;
  c.height = rows * h;
  const g = c.getContext('2d');
  for (let i = 0; i < list.length; i++) {
    const b = await render(list[i]);
    draw(g, b, (i % cols) * w, Math.floor(i / cols) * h, w - 2, h - 2, list[i].slice(0, 40), describe(b));
  }
  return c.toDataURL('image/png').split(',')[1];
}
/** 16-bit WAV as base64. */
export async function wav(q) {
  const b = await render(q);
  const nc = b.numberOfChannels;
  const v = new DataView(new ArrayBuffer(44 + b.length * nc * 2));
  const s = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  s(0, 'RIFF');
  v.setUint32(4, 36 + b.length * nc * 2, true);
  s(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, nc, true);
  v.setUint32(24, b.sampleRate, true);
  v.setUint32(28, b.sampleRate * nc * 2, true);
  v.setUint16(32, nc * 2, true);
  v.setUint16(34, 16, true);
  s(36, 'data');
  v.setUint32(40, b.length * nc * 2, true);
  let o = 44;
  for (let i = 0; i < b.length; i++)
    for (let c = 0; c < nc; c++) {
      v.setInt16(o, Math.max(-1, Math.min(1, b.getChannelData(c)[i])) * 32767, true);
      o += 2;
    }
  let t = '';
  const u = new Uint8Array(v.buffer);
  for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(t);
}
