// The page half of tools/listen-run.mjs: the real game with the real desk behind it, played by the bot against a clock that waits.
// The sound is rendered offline in steps of a twentieth of a second. Between two steps the game moves on by as much, and whatever
// it asked for is made before the clock goes on, so nothing is ever late and nothing depends on how fast this computer is.
import { SFX } from '../src/audio/sfx.js';

const SR = 44100;
const STEP = (18 * 128) / SR;
const FFT = 2048;
const lufs = (e) => (e > 1e-9 ? -0.691 + 10 * Math.log10(e) : -90);

/** Loudness as ears have it (K-weighted, both channels) of whatever runs through a node. */
function meter(ctx, node, weighted = true) {
  let from = node;
  if (weighted) {
    const shelf = ctx.createBiquadFilter();
    shelf.type = 'highshelf';
    shelf.frequency.value = 1500;
    shelf.gain.value = 4;
    const low = ctx.createBiquadFilter();
    low.type = 'highpass';
    low.frequency.value = 38;
    low.Q.value = -6;
    node.connect(shelf).connect(low);
    from = low;
  }
  const split = ctx.createChannelSplitter(2);
  from.connect(split);
  const an = [0, 1].map((ch) => {
    const a = ctx.createAnalyser();
    a.fftSize = FFT;
    split.connect(a, ch);
    return a;
  });
  const buf = new Float32Array(FFT);
  return () => {
    let sum = 0;
    let peak = 0;
    for (const a of an) {
      a.getFloatTimeDomainData(buf);
      for (const v of buf) {
        sum += v * v;
        if (v > peak) peak = v;
        else if (-v > peak) peak = -v;
      }
    }
    return [sum / FFT, peak];
  };
}

/** Lend the game a clock before it goes anywhere. Then load the level, then call go(). */
export async function lend(G, sec) {
  const A = G.audio;
  const ctx = new OfflineAudioContext(1, Math.ceil(sec * SR), SR);
  A.need = () => {}; // only what is really played gets made
  A.unlock(ctx);
  await A.mix_.fitted;
  const m = A.mix_;
  const taps = {
    speech: meter(ctx, m.voice),
    music: meter(ctx, m.musicVol),
    bed: meter(ctx, m.bedVol),
    sfx: meter(ctx, m.sfx),
    ui: meter(ctx, m.ui),
    out: meter(ctx, m.out),
    raw: meter(ctx, m.out, false),
  };
  const run = (window.run = { t: 0, rows: [], shots: [], lines: [], marks: [], done: false });
  const { voice } = A;
  A.voice = (who, text, o = {}) => (
    run.lines.push([ctx.currentTime, who, String(text).slice(0, 60), o.radio ? 'radio' : o.bark ? 'bark' : '']),
    voice.call(A, who, text, o)
  );
  const { fit } = A.strips;
  A.strips.fit = (s, o) => {
    fit.call(A.strips, s, o);
    const def = SFX[o.name]; // somebody speaking borrows a strip as well
    if (def) run.shots.push([ctx.currentTime, o.name, def.loud + 20 * Math.log10(Math.max(1e-5, o.pos ? s.audible : o.vol)), def.loop ? 1 : 0]);
  };
  const last = {};
  const mark = (k, v) => v !== last[k] && run.marks.push([ctx.currentTime, k, (last[k] = v)]);
  run.read = () => {
    const row = [ctx.currentTime];
    for (const k of ['speech', 'music', 'bed', 'sfx', 'ui', 'out']) row.push(+lufs(taps[k]()[0]).toFixed(1));
    row.push(+taps.raw()[1].toFixed(3), +m.limit.reduction.toFixed(1));
    run.rows.push(row);
    mark('state', G.state);
    mark('beat', G.script?.beat ?? '');
    mark('mode', G.mode?.name ?? '');
    mark('alert', G.level?.alert ?? '');
    mark('music', G.music?.name ?? '');
    mark('cell', `${A.cell?.id ?? '?'}/${typeof A.cell?.ambience === 'string' ? A.cell.ambience : (A.cell?.reverb ?? '')}`);
  };
  // the score holds its breath while a test is driving; here it is wanted
  const { update } = G.music;
  G.music.update = (dt) => {
    G.manual = false;
    update.call(G.music, dt);
    G.manual = true;
  };
  run.ctx = ctx;
  return run;
}

const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** Is something being made that was asked for? */
function waiting(G) {
  const A = G.audio;
  for (const b of [A.bank, A.ambient.bank]) for (const e of b.map.values()) if (e.busy || e.wait.length) return true;
  const T = G.music?.tones;
  return !!T && (T.out > 0 || T.queue.length > 0);
}

export function go(G, bot, sec) {
  const { run } = window;
  const { ctx } = run;
  const next = async () => {
    try {
      run.read();
      await G.sim(STEP * 0.99, STEP / 2, (dt) => (window.finished ? true : bot.step(dt)));
      for (let i = 0; i < 2000 && waiting(G); i++) await pause(4);
    } catch (e) {
      console.error('listen-run', e.stack || e);
      run.done = true;
    }
    run.t = ctx.currentTime;
    if (window.finished && !run.end) run.end = run.t + 2;
    if (run.t > sec - 1 || run.t > run.end) run.done = true;
    if (run.done) return; // the clock simply stays where it is
    ctx.suspend(run.t + STEP).then(next);
    ctx.resume();
  };
  ctx.suspend(STEP).then(next);
  ctx.startRendering();
}
