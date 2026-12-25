// Compact notation, so that a whole texture fits on a screen and can still be read like a score.
//
//   4A4     quarter note A4              2.A4  dotted     8tA4  triplet
//   8B4 D5  the length carries over      4r    rest       R4    four bars' rest
//   2A3+E4  two notes at once            ~     tied on    '     short     _  held over     >  leaned on
//   @60     loudness from here, per cent |     bar line (checked)        %  that bar again   %4  those four bars again
//
// Percussion is one character per sixteenth:  X x o .  from loud to barely there,  -  nothing.  Spaces are ignored.
import { makeRng } from '../../core/util.js';

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const TOKEN = /^(\d+)?(\.{0,2})(t)?(r|[A-G][#b]?\d(?:\+[A-G][#b]?\d)*)([~'_>]*)$/;
const HIT = { X: 1, x: 0.78, o: 0.54, '.': 0.3 };

/** 'F#5' -> 78 */
export function midi(name) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`Not a note: ${name}`);
  return 12 * (+m[3] + 1) + STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
/** 78 -> 'F#5' */
export const nameOf = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

/** Parse one part. Times are in quarter notes. Returns { ev: [{b, d, m, v}], len, errors }. */
export function readNotes(text, meter = 4) {
  const ev = [];
  const errors = [];
  let at = 0;
  let len = 1;
  let vel = 0.8;
  let ties = new Map();
  for (const tok of text.trim().split(/\s+/)) {
    if (!tok) continue;
    if (tok === '|') {
      const off = Math.abs(at / meter - Math.round(at / meter));
      if (off > 1e-6) errors.push(`bar ${Math.floor(at / meter) + 1} is ${(at % meter).toFixed(2)} beats long`);
      continue;
    }
    if (tok[0] === '@') {
      vel = +tok.slice(1) / 100;
      continue;
    }
    if (tok[0] === '%') {
      at = again(ev, at, meter * (+tok.slice(1) || 1));
      continue;
    }
    if (/^R\d*$/.test(tok)) {
      at += meter * (+tok.slice(1) || 1);
      continue;
    }
    const m = TOKEN.exec(tok);
    if (!m) {
      errors.push(`cannot read "${tok}"`);
      continue;
    }
    if (m[1]) len = (4 / +m[1]) * [1, 1.5, 1.75][m[2].length] * (m[3] ? 2 / 3 : 1);
    if (m[4] !== 'r') ties = sound(ev, m, at, len, vel, ties);
    at += len;
  }
  return { ev, len: at, errors };
}
/** Add the notes of one token, or lengthen the ones that are tied into it. */
function sound(ev, m, at, len, vel, ties) {
  const next = new Map();
  const marks = m[5];
  const v = marks.includes('>') ? Math.min(1, vel * 1.25) : vel;
  const d = marks.includes("'") ? len * 0.42 : marks.includes('_') ? len * 1.08 : len;
  for (const p of m[4].split('+')) {
    const k = midi(p);
    let e = ties.get(k);
    if (e && Math.abs(e.b + e.d - at) < 1e-6) e.d += d;
    else ev.push((e = { b: at, d, m: k, v }));
    if (marks.includes('~')) next.set(k, e);
  }
  return next;
}
/** Copy the last `span` beats once more. */
function again(ev, at, span) {
  for (const e of ev.filter((x) => x.b >= at - span - 1e-6 && x.b < at - 1e-6)) ev.push({ ...e, b: e.b + span });
  return at + span;
}

/** Parse a percussion part. `grid` is the length of one character in quarter notes. */
export function readHits(text, meter = 4, grid = 0.25, note = 60) {
  const ev = [];
  const errors = [];
  let at = 0;
  for (const tok of text.trim().split(/\s+/)) {
    if (tok === '|') {
      if (Math.abs(at / meter - Math.round(at / meter)) > 1e-6) errors.push(`bar ${Math.floor(at / meter) + 1} does not fill`);
    } else if (tok[0] === '%') at = again(ev, at, meter * (+tok.slice(1) || 1));
    else if (/^R\d*$/.test(tok)) at += meter * (+tok.slice(1) || 1);
    else
      for (const c of tok) {
        if (HIT[c]) ev.push({ b: at, d: grid, m: note, v: HIT[c] });
        else if (c !== '-') errors.push(`cannot read "${tok}"`);
        at += grid;
      }
  }
  return { ev, len: at, errors };
}

/**
 * Figuration: every bar of `plan` names the notes under the hand, `figure` says in what order they are played.
 * weave('A3 E4 A4 B4 | F3 A3 E4 A4', '0 1 2 3 2 1 2 1', 8) -> '8A3 E4 A4 B4 …'. A plan bar may be '%' (the same again) or
 * 'r' (a bar's rest). Several figures take turns. per: how many chords to a bar.
 */
export function weave(plan, figure, unit = 16, per = 1) {
  const figs = (Array.isArray(figure) ? figure : [figure]).map((f) => f.trim().split(/\s+/));
  let last = [];
  const bars = plan
    .trim()
    .split('|')
    .filter((s) => s.trim())
    .map((bar, i) => {
      const names = bar.trim().split(/\s+/);
      if (names[0] === 'r') return 'R1';
      if (names[0] !== '%') last = names;
      const f = figs[i % figs.length];
      return f.map((x, k) => (k ? '' : unit) + (x === 'r' ? 'r' : last[+x.replace(/\D/g, '')] + x.replace(/\d/g, ''))).join(' ');
    });
  return bars.reduce((text, bar, i) => text + (i % per ? ' ' : ' | ') + bar);
}
/** Bars by name: rows({ A: '4A2 E2 A2 E2', G: '…' }, 'A A G A') -> '4A2 E2 A2 E2 | …'. A dot is a bar's rest. */
export const rows = (dict, plan) =>
  plan
    .trim()
    .split(/\s+/)
    .map((k) => (k === '.' ? 'R1' : dict[k]))
    .join(' | ');
/** Move a written part up or down by semitones, keeping everything else. */
export const shift = (text, semis) => text.replace(/[A-G][#b]?\d/g, (n) => nameOf(midi(n) + semis));

// ---- putting a piece together ----------------------------------------------------------------------------------
/** Seconds since the start for any beat, from a tempo plan [[bar, bpm], [bar, bpm, 'glide'], …]. */
function tempoMap(piece, beats) {
  const plan = (piece.tempo || [[0, piece.bpm]]).map(([bar, bpm, how]) => [bar * piece.meter, bpm, how]);
  const STEPS = 4; // points per quarter note
  const n = Math.ceil(beats * STEPS) + 1;
  const map = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const b = (i + 0.5) / STEPS;
    let k = plan.length - 1;
    while (k > 0 && plan[k][0] > b) k--;
    const next = plan[k + 1];
    let bpm = plan[k][1];
    if (next?.[2] === 'glide') bpm += ((next[1] - bpm) * (b - plan[k][0])) / (next[0] - plan[k][0]);
    map[i + 1] = map[i] + 60 / bpm / STEPS;
  }
  return (b) => {
    const x = Math.max(0, Math.min(n - 1e-9, b * STEPS));
    const i = Math.floor(x);
    return map[i] + (map[i + 1] - map[i]) * (x - i);
  };
}

/**
 * Turn a written piece into a flat list of events in seconds, ready for the sequencer.
 * piece: { bpm | tempo, meter, pulse?, bars, loop?: [fromBar, toBar], tracks: [{ notes | hits, … }], cues?: [[bar, beat, name]] }
 */
export function compile(piece, name = '') {
  const { meter, bars } = piece;
  const beats = bars * meter;
  const at = tempoMap(piece, beats);
  const rng = makeRng(name || 'piece');
  const errors = [];
  const ev = [];
  piece.tracks.forEach((tr, k) => {
    const text = [tr.notes || tr.hits].flat(3).join(' ');
    const p = tr.hits ? readHits(text, meter, tr.grid || 0.25, tr.note) : readNotes(text, meter);
    for (const e of p.errors.slice(0, 3)) errors.push(`${name}/${tr.id || tr.i}: ${e}`);
    if (Math.abs(p.len - beats) > 1e-6 && !(tr.short && p.len < beats))
      errors.push(`${name}/${tr.id || tr.i}: ${(p.len / meter).toFixed(2)} bars, the piece has ${bars}`);
    for (const e of p.ev) {
      if (e.b >= beats) continue;
      const b = tr.swing ? swing(e.b, tr.swing) : e.b;
      const late = (tr.late || 0) + (tr.loose ? (rng() - 0.5) * 2 * tr.loose : 0);
      const t = Math.max(0, at(b) + late);
      const d = (at(Math.min(beats, e.b + e.d)) - at(e.b)) * (tr.legato || 1);
      ev.push({ t, d, b: e.b, q: e.d, m: e.m + (tr.up || 0), v: e.v * (tr.loose ? 1 + (rng() - 0.5) * 0.16 : 1), k });
    }
  });
  ev.sort((a, b) => a.t - b.t);
  const bar = Float64Array.from({ length: bars + 1 }, (_, i) => at(i * meter));
  const pulse = piece.pulse || Array(meter).fill(1);
  const tick = [];
  for (let i = 0; i < bars; i++) for (let k = 0, b = i * meter; k < pulse.length; b += pulse[k++]) tick.push(at(b));
  const cues = (piece.cues || []).map(([b, q, what, extra]) => ({ t: at(b * meter + q), what, bar: b, extra }));
  const end = piece.loop?.[1] ?? bars;
  return {
    name,
    piece,
    ev,
    cues,
    bar,
    tick: Float64Array.from(tick),
    perBar: pulse.length,
    from: bar[piece.loop?.[0] ?? 0],
    to: bar[end],
    endBar: end,
    once: !!piece.once,
    errors,
  };
}
/** Delay the off-beat eighths. amount: 0.5 straight, 0.67 full triplet swing. */
function swing(b, amount) {
  const whole = Math.floor(b);
  const f = b - whole;
  return whole + (f < 0.5 ? (f / 0.5) * amount : amount + ((f - 0.5) / 0.5) * (1 - amount));
}
