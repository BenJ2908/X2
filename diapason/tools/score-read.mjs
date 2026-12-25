// The half of tools/score.mjs that only reads: checks written music the way a strict teacher would, without playing it.
import { compile, nameOf } from '../src/audio/score/notation.js';
import { STOPS } from '../src/audio/score/tones.js';

const PC = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const HOME = 'A B D E F F# G';
const where = (b, meter) => `${Math.floor(b / meter + 1e-6) + 1}.${+((b % meter) + 1).toFixed(2)}`;
const isDrum = (tr) => STOPS[[tr.i].flat()[0]].drum;

/** Read one piece. Parts that take turns (pass masks) are read one time through at a time. */
export function read(name, piece, o = {}) {
  const s = compile(piece, name);
  const say = [];
  const faults = [...s.errors];
  const beats = piece.bars * piece.meter;
  const secs = s.bar[s.bar.length - 1];
  const from = (piece.loop?.[0] || 0) + 1;
  const rate = (s.ev.length / secs).toFixed(1);
  say.push(`${piece.bars} bars of ${piece.meter}, ${secs.toFixed(1)} s, ${s.ev.length} events (${rate}/s), repeats from bar ${from}`);
  keys(
    piece,
    s.ev.filter((e) => !isDrum(piece.tracks[e.k])),
    say,
    faults,
  );
  const passes = Math.max(1, ...piece.tracks.map((tr) => tr.pass?.length || 1));
  for (let p = 0; p < passes; p++) {
    const plays = (tr) => !tr.pass || tr.pass[p % tr.pass.length] === 'x';
    const ev = s.ev.filter((e) => plays(piece.tracks[e.k]) && !isDrum(piece.tracks[e.k]));
    const mark = (list, at) => passes > 1 && list.splice(at, list.length - at, ...list.slice(at).map((l) => `time ${p + 1}: ${l}`));
    const [a, b] = [say.length, faults.length];
    chords(piece, ev, beats, say, faults, o);
    parallels(piece, ev, say, faults);
    mark(say, a);
    mark(faults, b);
  }
  return { lines: say, faults };
}

function keys(piece, notes, say, faults) {
  const allowed = new Set((piece.key || HOME).split(' ').map((n) => PC.indexOf(n)));
  const seen = new Map();
  const out = [];
  for (const e of notes) {
    const pc = e.m % 12;
    seen.set(pc, (seen.get(pc) || 0) + e.q);
    if (!allowed.has(pc)) out.push(`${nameOf(e.m)} at ${where(e.b, piece.meter)} (${piece.tracks[e.k].id || piece.tracks[e.k].i})`);
    if (pc === 1 && !piece.answer) faults.push(`C sharp outside the answer: ${where(e.b, piece.meter)}`);
  }
  const total = [...seen.values()].reduce((a, b) => a + b, 0);
  const share = [...seen].sort((a, b) => b[1] - a[1]).map(([pc, d]) => `${PC[pc]} ${Math.round((d / total) * 100)}`);
  say.push(`notes by weight: ${share.join('  ')}`);
  if (out.length) faults.push(`outside the key: ${out.slice(0, 8).join(', ')}${out.length > 8 ? ` and ${out.length - 8} more` : ''}`);
}

/** What sounds together on the strong beats. */
function chords(piece, notes, beats, say, faults, o) {
  const strong = piece.strong || (piece.meter === 4 ? [0, 2] : [0]);
  const sorted = notes.slice().sort((a, b) => a.b - b.b);
  const found = { 'minor second': [], 'minor ninth': [], tritone: [], 'major seventh': [] };
  const plan = [];
  for (let b = 0; b < beats; b++) {
    if (!strong.includes(b % piece.meter)) continue;
    const now = new Map();
    for (const e of sorted) {
      if (e.b > b + 0.13) break;
      if (e.b + e.q > b + 0.2 && !piece.tracks[e.k].free) now.set(e.m, e);
    }
    const ms = [...now.keys()].sort((x, y) => x - y);
    plan.push([b, ms]);
    for (let i = 0; i < ms.length; i++)
      for (let j = i + 1; j < ms.length; j++) {
        const d = ms[j] - ms[i];
        const kind = d === 1 ? 'minor second' : d % 12 === 1 ? 'minor ninth' : d % 12 === 6 ? 'tritone' : d === 11 ? 'major seventh' : null;
        if (kind) found[kind].push(`${where(b, piece.meter)} ${nameOf(ms[i])}/${nameOf(ms[j])}`);
      }
  }
  for (const [k, list] of Object.entries(found)) {
    const uniq = [...new Set(list)];
    if (!uniq.length) continue;
    const line = `${k}s on strong beats: ${uniq.length}  ${uniq.slice(0, 10).join('  ')}${uniq.length > 10 ? ' …' : ''}`;
    if (k.startsWith('minor') && !piece.rub) faults.push(line);
    else say.push(line);
  }
  if (o.chords) for (const [b, ms] of plan) say.push(`  ${where(b, piece.meter).padEnd(6)} ${ms.map(nameOf).join(' ')}`);
}

/** Consecutive fifths and octaves between parts that are meant to be independent (tracks with `line`). */
function parallels(piece, ev, say, faults) {
  const lines = piece.tracks.map((tr, k) => ({ tr, k })).filter(({ tr }) => tr.line);
  const runs = lines.map(({ k }) => ev.filter((e) => e.k === k).sort((a, b) => a.b - b.b));
  const names = lines.map(({ tr }) => tr.id || tr.i);
  const at = (run, b) => run.find((e) => e.b <= b + 1e-6 && e.b + e.q > b + 1e-6);
  const bad = [];
  for (let i = 0; i < lines.length; i++)
    for (let j = i + 1; j < lines.length; j++) {
      if (lines[i].tr.line === lines[j].tr.line) continue; // doublings share a number
      const times = [...new Set([...runs[i], ...runs[j]].map((e) => e.b))].sort((a, b) => a - b);
      let last = null;
      for (const b of times) {
        const x = at(runs[i], b);
        const y = at(runs[j], b);
        if (!x || !y) {
          last = null;
          continue;
        }
        const gap = Math.abs(x.m - y.m) % 12;
        if (last && last.end < b - 0.3) last = null; // a rest between them: nobody hears those as parallel
        const same = last && Math.sign(x.m - last.x) === Math.sign(y.m - last.y) && x.m !== last.x && y.m !== last.y;
        if (same && gap === last.gap && (gap === 0 || gap === 7))
          bad.push(`${where(b, piece.meter)} ${names[i]}/${names[j]} ${gap ? 'fifths' : 'octaves'}`);
        last = { x: x.m, y: y.m, gap, end: Math.min(x.b + x.q, y.b + y.q) };
      }
    }
  if (bad.length) faults.push(`parallels: ${bad.slice(0, 16).join(', ')}${bad.length > 16 ? ` and ${bad.length - 16} more` : ''}`);
  else if (lines.length > 1) say.push(`no parallel fifths or octaves between ${names.join(', ')}`);
}

/** The tune by itself: is it singable, does it have one summit, does it leave the gap? */
export function readTune(phrases) {
  const say = [];
  const piece = { bpm: 60, meter: 4, bars: phrases.length * 2, tracks: [{ i: 'open', notes: phrases }] };
  const { ev, errors } = compile(piece, 'tune');
  const ms = ev.map((e) => e.m);
  const lo = Math.min(...ms);
  const hi = Math.max(...ms);
  const tops = ev.filter((e) => e.m === hi);
  say.push(
    `range ${nameOf(lo)} to ${nameOf(hi)}, ${hi - lo} semitones; ` +
      `top note sung ${tops.length} time(s), in bar ${tops.map((e) => Math.floor(e.b / 4) + 1)}`,
  );
  const leaps = [];
  for (let i = 1; i < ev.length; i++) if (Math.abs(ms[i] - ms[i - 1]) > 4) leaps.push(`${nameOf(ms[i - 1])}-${nameOf(ms[i])}`);
  const steps = ev.slice(1).filter((e, i) => Math.abs(e.m - ms[i]) <= 4).length;
  say.push(`${steps} of ${ev.length - 1} moves are a third or less; wider: ${leaps.join(' ')}`);
  const ends = phrases.map((_, i) => {
    const last = ev.filter((e) => e.b < (i + 1) * 8).pop();
    return `${nameOf(last.m)} (${8 - ((last.b + last.q) % 8 || 8)} beats empty)`;
  });
  say.push(`phrases end on ${ends.join(', ')}`);
  const thirds = ms.filter((m) => m % 12 === 0 || m % 12 === 1).length;
  say.push(`thirds of A in the tune: ${thirds}`);
  return { lines: say, faults: errors };
}
