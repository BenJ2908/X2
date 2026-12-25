// Hears the score for people who cannot. Renders any part of it in headless Chromium through the game's own Music class,
// writes a WAV, draws a piano roll over a spectrogram, and reads the notes for mistakes.
//
//   node tools/score.mjs --state calm --sec 40 [--heat 0.8] [--out dir]
//   node tools/score.mjs --sting goal          node tools/score.mjs --card 2
//   node tools/score.mjs --play "0 calm; 12 fight; 20 heat 1; 30 sting win; 32 calm" --sec 45      ("0 end_listen 41": from bar 41)
//   node tools/score.mjs --all [--sec 30]      loudness of everything, one line each
//   node tools/score.mjs --read [calm,fight]   only read the notes (no browser): key, chords, parallels, the tune
//        ("6 grand inhale 2": what the boss tells the organ)
//        --chords     also list what sounds on every strong beat          --solo open,pedal   only these instruments
//        --chapter 6  the hub band after that many Watches                --nowav             picture only
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve } from './serve.mjs';
import { read, readTune } from './score-read.mjs';
import { STATES, STINGS, CARDS, PHRASES } from '../src/audio/score.js';

const a = process.argv.slice(2);
const has = (k) => a.includes('--' + k);
const get = (k, d) => (has(k) ? a[a.indexOf('--' + k) + 1] : d);
const out = get('out', '.');
let faults = 0;

function report(name, r) {
  console.log(`\n${name}`);
  for (const l of r.lines) console.log(`  ${l}`);
  for (const f of r.faults) console.log(`  ! ${f}`);
  faults += r.faults.length;
}
function readAll(which) {
  const names = !which || which.startsWith('--') ? null : which.split(',');
  if (!names) report('the tune', readTune(PHRASES));
  const groups = [STATES, prefix('sting/', STINGS), prefix('card/', CARDS)];
  for (const [n, piece] of Object.entries(Object.assign({}, ...groups)))
    if (!names || names.includes(n)) report(n, read(n, piece, { chords: has('chords') }));
}
const prefix = (p, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [p + k, v]));

/** "12 fight; 20 heat 1; 30 sting win" -> acts */
function acts(text) {
  return text
    .split(';')
    .map((s) => s.trim().split(/\s+/))
    .filter((w) => w.length > 1)
    .map(([t, what, x, y]) => {
      const at = { t: +t };
      if (what === 'heat') return { ...at, heat: x === 'auto' ? null : +x };
      if (what === 'sting') return { ...at, sting: x };
      if (what === 'card') return { ...at, card: +x };
      if (what === 'pause') return { ...at, pause: true };
      if (what === 'resume') return { ...at, pause: false };
      if (what === 'grand') return { ...at, boss: { name: 'grand', what: x, phase: +y || 1 } };
      if (what === 'duck') return { ...at, duck: [+x, +y] };
      if (what === 'on' || what === 'off') return { ...at, [what]: { midi: +x, stop: y || 'principal' } };
      return { ...at, set: what, now: x === 'now' || +x >= 0, bar: +x >= 0 ? +x : undefined };
    });
}
const line = (n, r) =>
  `${n.padEnd(12)} ${String(r.loudness).padStart(6)} LUFS  loudest ${String(r.most).padStart(6)}  peak ${String(r.peak).padStart(6)}  ` +
  `voices ${String(r.voices).padStart(2)}${r.lost ? ` (${r.lost} given up)` : ''}  notes ${String(r.notes).padStart(4)}  ` +
  `${r.realtime}x real time  ${r.script} ms/update  ${r.megabytes} MB  beats ${r.beat.ticks}${r.beat.skipped ? ` SKIPPED ${r.beat.skipped}` : ''}`;

async function browser(fn) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const s = await serve();
  const b = await chromium.launch();
  const p = await b.newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && (faults++, console.log(m.type().toUpperCase(), m.text().slice(0, 600))));
  p.on('pageerror', (e) => (faults++, console.log('PAGE ERROR', (e.stack || e.message).slice(0, 900))));
  await p.goto(`http://127.0.0.1:${s.port}/style.css`);
  const perform = (o) => p.evaluate(async (q) => (await import('/tools/score-page.js')).perform(q), o);
  try {
    await fn(perform);
  } finally {
    await b.close();
    s.close();
  }
}
async function one(perform, name, o) {
  const r = await perform({ png: true, wav: !has('nowav'), stops: true, title: name, ...o });
  mkdirSync(out, { recursive: true });
  const file = `${out}/${name.replace(/\W+/g, '-').replace(/^-|-$/g, '').slice(0, 60)}`;
  writeFileSync(`${file}.png`, Buffer.from(r.png, 'base64'));
  if (r.wav) writeFileSync(`${file}.wav`, Buffer.from(r.wav, 'base64'));
  console.log(line(name.slice(0, 40), r));
  console.log(`  each second: ${r.curve.join(' ')}`);
  console.log(`  ${Object.entries(r.stops).map(([k, v]) => `${k} ${v}`).join(', ')}`); // prettier-ignore
  console.log(`  ${file}.png`);
}

const base = {
  sec: +get('sec', 30),
  heat: has('heat') ? +get('heat') : undefined,
  solo: get('solo')?.split(','),
  chapter: has('chapter') ? +get('chapter') : undefined,
};
if (has('read')) readAll(get('read'));
else
  await browser(async (perform) => {
    if (has('all')) {
      for (const n of Object.keys(STATES)) {
        const hot = STATES[n].kind === 'fight';
        for (const heat of hot ? [0.1, 0.5, 1] : [undefined])
          console.log(line(hot ? `${n} ${heat}` : n, await perform({ ...base, heat, acts: [{ t: 0, set: n, now: true }] })));
      }
      for (const n of Object.keys(STINGS)) console.log(line(n, await perform({ ...base, sec: 6, acts: [{ t: 0.1, sting: n }] })));
      for (const n of CARDS.keys()) console.log(line(`card ${n}`, await perform({ ...base, sec: 7, acts: [{ t: 0.1, card: n }] })));
    } else if (has('play')) await one(perform, 'play ' + get('play'), { ...base, acts: acts(get('play')) });
    else if (has('sting')) await one(perform, get('sting'), { ...base, sec: +get('sec', 7), acts: [{ t: 0.1, sting: get('sting') }] });
    else if (has('card')) await one(perform, `card ${get('card')}`, { ...base, sec: +get('sec', 8), acts: [{ t: 0.1, card: +get('card') }] });
    else await one(perform, get('state', 'calm'), { ...base, acts: [{ t: 0, set: get('state', 'calm'), now: true }] });
  });
process.exit(faults && !has('all') ? 1 : 0);
