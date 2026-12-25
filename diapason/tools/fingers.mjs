// node tools/fingers.mjs [ui|hub|w5|w2 ...]    a real finger on everything that can be pressed while playing (the cases are in fingers-cases.js)
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { serve } from './serve.mjs';
const near = (f) => new URL(f, import.meta.url);
const groups = process.argv.slice(2);
const { chromium } = createRequire(import.meta.url)('playwright');
const s = await serve();
const b = await chromium.launch();
let bad = 0;
const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const p = await c.newPage();
const cdp = await c.newCDPSession(p);
p.on('pageerror', (e) => (bad++, console.log('PAGE ERROR', (e.stack || e.message).slice(0, 400))));
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const f = (type, q) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1], id: 4 }] : [] });
await p.setContent(await readFile(near('./fingers-rule.html'), 'utf8'));
for (const id of ['plain', 'heldBack', 'answersDown', 'hidesHeld', 'hidesFree']) {
  const q = await p.evaluate((i) => {
    log.length = 0;
    const r = document.getElementById(i).getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  }, id);
  await f('touchStart', q);
  await nap(60);
  await f('touchEnd');
  await nap(400);
  console.log(`rule, ${id}: ${await p.evaluate(() => log.join(' '))}`);
}
await c.addInitScript(() => localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: 'low' } })));
await p.goto(`http://127.0.0.1:${s.port}/index.html`);
await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 180000 });
await p.addScriptTag({ type: 'module', content: await readFile(near('./fingers-cases.js'), 'utf8') });
await p.waitForFunction('window.readyFingers===true');
const list = await p.evaluate(() => FINGERS.map(({ group, name, hold, drag, wait }) => ({ group, name, hold, drag, wait })));
for (const [i, t] of list.entries()) {
  if (groups.length && !groups.includes(t.group)) continue;
  let r = '';
  try {
    await p.evaluate(async (n) => void (await FINGERS[n].prep()), i);
    await nap(350);
    const w = await p.evaluate((n) => FINGERS[n].where(), i);
    if (w.no) r = 'there is nothing to press';
    else if (!w.clear) r = `covered by ${w.top}`;
    else {
      const [x, y] = w.at;
      await f('touchStart', [x, y]);
      if (t.drag)
        for (let k = 1; k <= 12; k++) {
          await nap(25);
          await f('touchMove', [x + (t.drag[0] * k) / 12, y + (t.drag[1] * k) / 12]);
        }
      await nap(t.hold ?? 60);
      const d = await p.evaluate((n) => FINGERS[n].during?.() ?? true, i);
      await f('touchEnd');
      await nap(t.wait ?? 500);
      const a = await p.evaluate((n) => FINGERS[n].after(), i);
      r = d !== true ? `while down: ${d}` : a !== true ? String(a) : '';
    }
  } catch (e) {
    r = 'BROKE ' + String(e.message).split('\n')[0].slice(0, 200);
  }
  if (r) bad++;
  console.log(`${r ? 'FAIL' : ' ok '} ${t.group}: ${t.name}${r ? ' -> ' + r : ''}`);
}
console.log(`${bad} wrong`);
await b.close();
s.close();
process.exit(bad ? 1 : 0);
