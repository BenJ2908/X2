// Does a phone whose page dies come back with a plainer picture (src/core/brink.js)? node tools/brink.mjs
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
import { turn } from './turns.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const s = await serve();
await turn();
const b = await chromium.launch();
const url = `http://localhost:${s.port ?? new URL(s.url).port}/?card=480`;
let bad = 0;
const is = (what, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? ' ok ' : 'FAIL'} ${what}${ok ? '' : ` : ${JSON.stringify(got)}, not ${JSON.stringify(want)}`}`);
};
const state = (p) =>
  p.evaluate(() => {
    const t = JSON.parse(localStorage.getItem('diapason.v1') || 'null')?.settings || {};
    return { tier: window.diapason.engine.tier.name, able: t.able ?? '', brink: t.brink ?? '' };
  });
const open = async (ctx) => {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => {
    bad++;
    console.log('PAGE ' + e.message);
  });
  await p.goto(url);
  await p.waitForFunction(() => window.diapason?.ready, null, { timeout: 120000 });
  return p;
};
const hand = () => b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const c = await hand();
let p = await open(c);
is('a phone with a good card: richer picture, and a note of it', await state(p), { tier: 'medium', able: '', brink: 'medium' });
await p.evaluate(() => (window.diapason.brink.left = 150));
await p.waitForFunction(() => !window.diapason.settings.brink, null, { timeout: 60000 });
is('after a while the note is struck out', await state(p), { tier: 'medium', able: '', brink: '' });
await p.evaluate(() => window.diapason.setState('loading'));
is('a new place: noted again', (await state(p)).brink, 'medium');
await p.reload();
await p.waitForFunction(() => window.diapason?.ready, null, { timeout: 120000 });
is('an ordinary reload changes nothing', await state(p), { tier: 'medium', able: '', brink: 'medium' });
await p.waitForTimeout(6000);
const cdp = await c.newCDPSession(p);
cdp.send('Page.crash').catch(() => {});
await new Promise((r) => p.once('crash', r));
console.log('     (the page has died)');
const q = await open(c);
is('after the page died: the plain picture', await state(q), { tier: 'low', able: 'low', brink: '' });
await c.close();
const d = await hand();
p = await open(d);
await p.evaluate(() => window.diapason.engine.renderer.forceContextLoss());
await p.waitForTimeout(1500);
is(
  'the graphics gave out while playing: plainer next time',
  await p.evaluate(() => {
    const t = JSON.parse(localStorage.getItem('diapason.v1')).settings;
    return [t.able, t.brink];
  }),
  ['low', ''],
);
await d.close();
const e = await b.newContext({ viewport: { width: 1280, height: 720 } });
p = await open(e);
const w = await state(p);
is('a computer takes no notes', [w.able, w.brink], ['', '']);
await e.close();
console.log(`${bad} wrong`);
await b.close();
s.close?.();
process.exit(bad ? 1 : 0);
