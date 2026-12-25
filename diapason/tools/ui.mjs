// Photographs the interface in every state it has, over a real room, at any window size.
//   node tools/ui.mjs --out dir [--size 1280x720,844x390] [--touch] [--only name,name] [--room hall|dark] [--tier low]
// States are listed in tools/ui-states.js. A name matches by prefix, so --only talk takes every talk-… state.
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
mkdirSync(out, { recursive: true });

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
