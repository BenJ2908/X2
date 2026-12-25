// How loud is it, really? Used to bring every effect to the level it was given in the table, and by tools/listen.mjs.
// The filter is the broadcast one (ITU-R BS.1770); the window is an eighth of a second, because that is roughly how long
// an ear needs to make up its mind about a short sound.
const FAST = 0.125;

/** Samples as an ear weighs them: less bass, a little more presence. */
export function weigh(x, sr) {
  const y = new Float32Array(x.length);
  let k = Math.tan((Math.PI * 1681.97445) / sr);
  let q = 0.7071752;
  const vh = Math.pow(10, 3.99984385 / 20);
  const vb = Math.pow(vh, 0.499666774);
  let a0 = 1 + k / q + k * k;
  biquad(
    x,
    y,
    (vh + (vb * k) / q + k * k) / a0,
    (2 * (k * k - vh)) / a0,
    (vh - (vb * k) / q + k * k) / a0,
    (2 * (k * k - 1)) / a0,
    (1 - k / q + k * k) / a0,
  );
  k = Math.tan((Math.PI * 38.1354709) / sr);
  q = 0.500327037;
  a0 = 1 + k / q + k * k;
  biquad(y, y, 1, -2, 1, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0);
  return y;
}
function biquad(x, y, b0, b1, b2, a1, a2) {
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    const o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = o;
    y[i] = o;
  }
}
const dB = (p) => (p > 1e-12 ? -0.691 + 10 * Math.log10(p) : -120);

/** Loudest eighth of a second, in LUFS. channels: [Float32Array, …] */
export function loudness(channels, sr, win = FAST) {
  return whole(loudest(channels, sr, win));
}
function* loudest(channels, sr, win = FAST) {
  const n = channels[0].length;
  const w = Math.max(1, Math.floor(win * sr));
  const hop = Math.max(1, Math.floor(w / 12));
  const bins = new Float64Array(Math.ceil(n / hop) + 1);
  for (const c of channels) {
    const y = weigh(c, sr);
    yield;
    for (let i = 0, b = 0; i < n; b++) {
      let e = 0;
      for (const end = Math.min(n, i + hop); i < end; i++) e += y[i] * y[i];
      bins[b] += e;
    }
    yield;
  }
  let sum = 0;
  let best = 0;
  for (let i = 0; i < bins.length; i++) {
    sum += bins[i] - (i >= 12 ? bins[i - 12] : 0);
    if (sum > best) best = sum;
  }
  return dB(best / w);
}
/** Average level over the whole thing, for beds and voices. */
export function average(channels, sr) {
  return whole(mean(channels, sr));
}
function* mean(channels, sr) {
  let p = 0;
  for (const c of channels) {
    const y = weigh(c, sr);
    yield;
    for (let i = 0; i < y.length; i++) p += y[i] * y[i];
    yield;
  }
  return dB(p / channels[0].length);
}
/** Run one of the generators in here to its end. */
function whole(it) {
  let r = it.next();
  while (!r.done) r = it.next();
  return r.value;
}
export function peak(channels) {
  let m = 0;
  for (const c of channels) for (let i = 0; i < c.length; i++) if (Math.abs(c[i]) > m) m = Math.abs(c[i]);
  return m;
}

/**
 * Make a raw render ready to play: no DC, no dead air, no clicks at either end, at the right loudness.
 * o: { loud (LUFS), loop (seconds of overlap to fold back over the start), keep (do not trim) }  Returns a new AudioBuffer.
 * A generator, so that long sounds can be finished a slice at a time while the game runs.
 */
export function* finishing(buf, o) {
  const sr = buf.sampleRate;
  const ch = [];
  for (let c = 0; c < buf.numberOfChannels; c++) {
    ch.push(block(buf.getChannelData(c), sr));
    yield;
  }
  const cut = o.loop ? fold(ch, Math.floor(o.loop * sr)) : o.keep ? ch : trim(ch, sr);
  yield;
  const g = Math.pow(10, (o.loud - (yield* o.loop ? mean(cut, sr) : loudest(cut, sr))) / 20);
  yield;
  const top = peak(cut) * g;
  const out = new AudioBuffer({ length: cut[0].length, numberOfChannels: cut.length, sampleRate: sr });
  for (let c = 0; c < cut.length; c++) {
    const x = cut[c];
    if (top > CEIL) squash(x, g);
    else for (let i = 0; i < x.length; i++) x[i] *= g;
    out.copyToChannel(x, c);
    yield;
  }
  return out;
}
/** The same, all at once. */
export function finish(buf, o) {
  return whole(finishing(buf, o));
}
const CEIL = 0.94;
const KNEE = 0.6;
/** Loud attacks lean into a soft ceiling instead of hitting it. */
function squash(x, g) {
  const span = CEIL - KNEE;
  for (let i = 0; i < x.length; i++) {
    const v = x[i] * g;
    const a = Math.abs(v);
    x[i] = a <= KNEE ? v : Math.sign(v) * (KNEE + span * Math.tanh((a - KNEE) / span));
  }
}
/** Take out anything below hearing, which only eats headroom. */
function block(x, sr) {
  const y = new Float32Array(x.length);
  const r = 1 - (2 * Math.PI * 14) / sr;
  let px = 0;
  let py = 0;
  for (let i = 0; i < x.length; i++) {
    py = x[i] - px + r * py;
    px = x[i];
    y[i] = Number.isFinite(py) ? py : (py = 0);
  }
  return y;
}
function trim(ch, sr) {
  const p = peak(ch) || 1;
  const n = ch[0].length;
  let a = 0;
  let b = n - 1;
  while (a < n && ch.every((x) => Math.abs(x[a]) < p * 0.0015)) a++;
  while (b > a && ch.every((x) => Math.abs(x[b]) < p * 0.0006)) b--;
  a = Math.max(0, a - 4);
  b = Math.min(n, b + 2);
  const out = ch.map((x) => x.slice(a, Math.max(a + 8, b)));
  const len = out[0].length;
  const fin = Math.min(len >> 2, Math.floor(sr * 0.0004));
  const fout = Math.min(len >> 1, Math.floor(sr * Math.min(0.05, 0.004 + (len / sr) * 0.05)));
  for (const x of out) {
    for (let i = 0; i < fin; i++) x[i] *= i / fin;
    for (let i = 0; i < fout; i++) x[len - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fout);
  }
  return out;
}
/** Fold the last `k` samples over the first so the end runs into the beginning. */
function fold(ch, k) {
  const len = ch[0].length - k;
  return ch.map((x) => {
    const y = x.slice(0, len);
    for (let i = 0; i < k; i++) {
      const u = i / k;
      y[i] = x[i] * Math.pow(u, 0.75) + x[len + i] * Math.pow(1 - u, 0.75);
    }
    return y;
  });
}
