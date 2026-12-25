// Photographs the interface in every state it has, over a real room, at any window size.
//   node tools/ui.mjs --out dir [--size 1280x720,844x390] [--touch] [--only name,name] [--room hall|dark] [--tier low]
//   node tools/ui.mjs --check [--size 700x600,390x844t]    no pictures: does any piece of the HUD lie over another? (t: touch)
// States are listed in tools/ui-states.js, what is checked in tools/ui-check.js. A name matches by prefix, so --only talk takes every talk-… state.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const a = process.argv.slice(2);
const get = (k, d) => {
  const i = a.indexOf('--' + k);
  return i < 0 ? d : a[i + 1];
};
const has = (k) => a.includes('--' + k);
const out = get('out', '.');
const sizes = get('size', '1280x720')
  .split(',')
  .map((s) => s.split('x').map(Number));
const only = get('only', '').split(',').filter(Boolean);
// the player's most likely windows, telephones both ways up, and the smallest there is
const WINDOWS = '700x600,820x700,1000x700,1100x800,700x900,960x540,1280x720,640x360,844x390t,844x340t,1024x768t,390x844t,390x664t';
if (!has('check') || has('out')) mkdirSync(out, { recursive: true });

const s = await serve();
const b = await chromium.launch();
const ctx = await b.newContext({
  viewport: { width: sizes[0][0], height: sizes[0][1] },
  hasTouch: has('touch'),
  isMobile: has('touch'),
  deviceScaleFactor: +get('dpr', 1),
});
const p = await ctx.newPage();
let bad = 0;
const seen = new Set();
p.on('console', (m) => {
  const t = m.text().slice(0, 600);
  if (!['error', 'warning'].includes(m.type()) || t.includes('GPU stall') || seen.has(t)) return;
  seen.add(t);
  console.log(m.type().toUpperCase(), t);
  if (m.type() === 'error') bad++;
});
p.on('pageerror', (e) => {
  bad++;
  console.log('PAGE ERROR', (e.stack || e.message).slice(0, 900));
});
const save = { settings: { quality: get('tier', 'low') } };
if (get('save')) save.data = { v: 1, ...JSON.parse(get('save')) };
await p.addInitScript((v) => localStorage.setItem('diapason.v1', v), JSON.stringify(save));
await p.goto(`http://127.0.0.1:${s.port}/index.html`);
await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 60000 });
await p.evaluate(async () => {
  window.UI = await import('/tools/ui-states.js');
});
if (has('check')) {
  const { realTexts } = await import('./ui-texts.mjs');
  const T = await realTexts();
  await p.evaluate(async () => {
    window.CHECK = await import('/tools/ui-check.js');
  });
  for (const w of get('size', WINDOWS).split(',')) {
    const [width, height] = w.split('x').map(parseFloat);
    const touch = w.endsWith('t');
    await p.setViewportSize({ width, height });
    await p.waitForFunction((n) => innerWidth === n, width); // the page hears of it a moment later
    await p.waitForTimeout(60);
    const found = [];
    let head = '';
    for (const m of await p.evaluate((t) => CHECK.moments(t), touch)) {
      if (only.length && !only.includes(m)) continue;
      await p.evaluate(([m, t, T]) => CHECK.put(m, t, T), [m, touch, T]);
      for (const [i, word] of (await p.evaluate(() => CHECK.prints)).entries()) {
        const r = await p.evaluate((i) => CHECK.look(i), i);
        head ||= `${r.lay}, ${r.fs} px`;
        if (i === 0 && r.fit < 1) found.push(`   (${m}: the longest line is set at ${r.fit} of its size)`);
        for (const f of r.faults) found.push(`   ${m}${word}: ${f}`) && bad++;
        if (has('out') && i !== 1) await p.screenshot({ path: `${out}/${w}-${m}-${i}.png` });
      }
    }
    console.log(`${w} ${head}${found.some((f) => !f.includes('(')) || found.length ? '' : ': nothing overlaps'}`);
    for (const f of found) console.log(f);
  }
  await b.close();
  s.close();
  process.exit(bad ? 1 : 0);
}
const names = (await p.evaluate(() => UI.names())).filter((n) => !only.length || only.some((o) => n.startsWith(o)));
for (const name of names) {
  for (const [W, H] of sizes) {
    await p.setViewportSize({ width: W, height: H });
    const t = Date.now();
    const note = await p.evaluate(([n, room]) => UI.show(n, room), [name, get('room', '')]);
    await p.waitForTimeout(+get('wait', 380));
    if (!has('moving')) await p.evaluate(() => UI.still());
    const file = `${out}/${name}${sizes.length > 1 ? `-${W}x${H}` : ''}.png`;
    await p.screenshot({ path: file });
    const over = await p.evaluate(() => UI.overlaps());
    console.log(`${name} ${W}x${H} ${Date.now() - t}ms${note ? ` ${note}` : ''}${over.length ? `\n   touching: ${over.join('; ')}` : ''}`);
  }
}
await b.close();
s.close();
process.exit(bad ? 1 : 0);
