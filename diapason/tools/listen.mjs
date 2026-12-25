// Hears for you: renders sounds in headless Chromium, prints numbers, and draws waveform + spectrogram.
//   node tools/listen.mjs --out dir [--wav] [--cols 4] [--cell 380x230] name name#take "voice:dunnock:Strings don't care why." amb:hall bed:hum ir:vast
//   node tools/listen.mjs --match "^shot_" [--takes] --out dir       everything whose name matches
//   node tools/listen.mjs --match . --quiet                          numbers only, and only what looks wrong
//   node tools/listen.mjs --out dir fight:12                         a simulated busy fight through the real mixer
//   node tools/listen-run.mjs w1                                     the mix of a whole Watch, measured while the bot plays it
//   node tools/listen.mjs --needs                                    write down which sounds each place can ask for (src/audio/needs.js)
//   node tools/listen.mjs --names                                    every sound the game asks for that nobody has made (one second)
// Columns: length, channels, peak, loudness (loudest 1/8 s, LUFS), avg, small = what a laptop loses (dB), centroid, mid = share of
// energy in 200 Hz - 4 kHz, strongest pitches, attack in ms, first sample, last millisecond, seam (jump where a loop joins, 1 = its biggest jump anywhere).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const a = process.argv.slice(2);
const opts = { out: null, match: null, cols: '4', cell: '380x230', name: 'sheet' };
const flags = { wav: false, takes: false, quiet: false, names: false, needs: false };
const items = [];
for (let i = 0; i < a.length; i++) {
  const k = a[i].startsWith('--') ? a[i].slice(2) : null;
  if (k in flags) flags[k] = true;
  else if (k in opts) opts[k] = a[++i];
  else items.push(a[i]);
}
if (flags.names) {
  const { names } = await import('./listen-names.js');
  const { missing, second, used } = names();
  for (const [n, where] of missing) console.log(`${n.padEnd(22)} ${where.slice(0, 4).join('  ')}`);
  console.log(`${missing.size} missing; ${used.size} in use; second names: ${[...second].map((x) => x.join(' -> ')).join(', ')}`);
  const { same } = await (await import('./listen-names.js')).writeNeeds(true);
  if (!same) console.log('src/audio/needs.js is out of date: node tools/listen.mjs --needs');
  process.exit(missing.size ? 1 : 0);
}
if (flags.needs) {
  const { same, list } = await (await import('./listen-names.js')).writeNeeds();
  console.log(
    Object.keys(list)
      .map((k) => `${k} ${list[k].length}`)
      .join('  '),
    same ? '(as it was)' : '(written)',
  );
  process.exit(0);
}
const s = await serve();
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage();
let bad = 0;
p.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning' || m.text().startsWith('[')) console.log(m.type(), m.text().slice(0, 900));
  if (m.type() === 'error') bad++;
});
p.on('pageerror', (e) => {
  bad++;
  console.log('PAGE ERROR', e.stack || e.message);
});
await p.goto(`http://127.0.0.1:${s.port}/tools/listen.mjs`);
await p.evaluate(async () => {
  window.L = await import('/tools/listen-page.js');
});
if (opts.match) items.push(...(await p.evaluate(([m, t]) => L.names(m, t), [opts.match, flags.takes])));
/** What would make somebody wince. */
function faults(r) {
  const f = [];
  if (r.bad) f.push('NaN');
  if (r.peak > 0.97) f.push('clips');
  if (r.peak < 0.02) f.push('silent');
  if (Math.abs(r.dc) > 0.002) f.push('dc');
  if (r.want !== undefined && Math.abs((r.loop ? r.avg : r.loud) - r.want) > 1.6) f.push('level');
  if (!r.loop && !r.open && r.end > 0.01) f.push('end');
  if (!r.loop && r.start > 0.03) f.push('start');
  if (r.loop && r.seam > 1.1) f.push('seam');
  if (r.small < -9) f.push('thin on laptops');
  return f;
}
const ok = [];
for (const q of items) {
  try {
    const r = await p.evaluate((x) => L.measure(x), q);
    ok.push(q);
    const f = faults(r);
    if (flags.quiet && !f.length) continue;
    console.log(
      `${q.slice(0, 44).padEnd(20)} ${String(r.len).padStart(6)}s ${r.ch}ch pk ${r.peak.toFixed(2)} loud ${r.loud} (${r.want ?? '-'}) avg ${r.avg} small ${r.small} cent ${r.cent} mid ${r.mid} att ${r.attack} [${r.notes.join(' ')}] ends ${r.start}/${r.end} seam ${r.seam} ${r.ms}ms ${f.length ? '<<< ' + f.join(', ') : ''}`,
    );
  } catch (e) {
    bad++;
    console.log(q, 'FAILED', e.message.slice(0, 600));
  }
}
if (opts.out && ok.length) {
  mkdirSync(opts.out, { recursive: true });
  const cols = Math.min(ok.length, +opts.cols);
  const [w, h] = opts.cell.split('x').map(Number);
  const per = cols * 4;
  for (let i = 0; i < ok.length; i += per) {
    const png = await p.evaluate(([l, c, x, y]) => L.sheet(l, c, x, y), [ok.slice(i, i + per), cols, w, h]);
    const f = `${opts.out}/${opts.name}${ok.length > per ? '-' + (i / per + 1) : ''}.png`;
    writeFileSync(f, Buffer.from(png, 'base64'));
    console.log(f);
  }
  if (flags.wav)
    for (const q of ok) {
      const f = `${opts.out}/${q.replace(/[^\w#-]+/g, '_').slice(0, 60)}.wav`;
      writeFileSync(f, Buffer.from(await p.evaluate((x) => L.wav(x), q), 'base64'));
    }
}
await b.close();
s.close();
process.exit(bad ? 1 : 0);
