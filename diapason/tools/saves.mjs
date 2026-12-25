// Do games saved with an older copy still open? tools/saves/ holds three, made with an early one.
//   SITE=<packed copy> node tools/saves.mjs load   opens the title with each, presses Continue, says where the player ends up
//   SITE=<packed copy> node tools/saves.mjs make   plays a little and keeps what the browser has stored, at three places
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const DIR = fileURLToPath(new URL('./saves', import.meta.url));
const s = await serve();
const b = await chromium.launch();
const url = `http://127.0.0.1:${s.port}/index.html`;
const errors = [];
const open = async (stored) => {
  const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  p.on('pageerror', (e) => errors.push(String(e.stack || e).slice(0, 400)));
  p.on('response', (r) => r.status() >= 400 && errors.push('missing ' + r.url()));
  await p.addInitScript((v) => localStorage.getItem('diapason.v1') || localStorage.setItem('diapason.v1', v), stored);
  await p.goto(url);
  await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 60000 });
  return p;
};
if (process.argv[2] === 'make') {
  const p = await open(JSON.stringify({ settings: { quality: 'low' } }));
  await p.evaluate(async () => {
    await import('/tools/bot.js');
    const G = window.diapason;
    G.manual = true;
    G.engine.adaptive = false;
    window.bot = new window.Bot(G, { god: true, closed: true });
    window.until = async (level, beat) => {
      for (let i = 0; i < 400; i++) {
        if (G.level?.id === level && G.script?.beat === beat && G.state === 'play') break;
        await G.sim(5, 1 / 30, (dt) => (G.level?.id === level && G.script?.beat === beat) || bot.step(dt));
        if (G.state === 'loading') await new Promise((ok) => setTimeout(ok, 50));
      }
      await G.sim(2, 1 / 30, (dt) => bot.step(dt));
      return `${G.level?.id} ${G.script?.beat}`;
    };
    G.newGame(1);
  });
  for (const [level, beat] of [
    ['w1', 'shift'],
    ['hub', 'home'],
    ['w2', 'hold'],
  ]) {
    if (level !== 'w1') await p.evaluate((l) => window.diapason.goto(l), level).catch((e) => console.log('goto', String(e).slice(0, 200)));
    console.log('played to', await p.evaluate(([l, bt]) => window.until(l, bt), [level, beat]));
    const v = await p.evaluate(() => localStorage.getItem('diapason.v1'));
    writeFileSync(`${DIR}/${level}-${beat}.json`, v);
    console.log(level, beat, v.length, 'letters', v.slice(0, 300));
  }
} else {
  for (const f of readdirSync(DIR).filter((f) => f.endsWith('.json'))) {
    const p = await open(readFileSync(`${DIR}/${f}`, 'utf8'));
    await p.waitForTimeout(1500);
    const words = await p.evaluate(() =>
      [...document.querySelectorAll('button')]
        .filter((x) => x.offsetParent)
        .map((x) => x.innerText.replace(/\s+/g, ' ').trim())
        .slice(0, 8),
    );
    const go = p.locator('button', { hasText: /continue/i }).first();
    const has = await go.count();
    if (has) await go.click();
    const ok = await p
      .waitForFunction("window.diapason.state==='play'", null, { timeout: 60000 })
      .then(() => p.waitForTimeout(4000))
      .then(
        () => true,
        () => false,
      );
    console.log(
      f,
      '| title offers',
      JSON.stringify(words),
      '|',
      ok
        ? await p.evaluate(() => {
            const G = window.diapason;
            return `plays ${G.level.id} ${G.script?.beat}, chapter ${G.save.data.chapter}, ${G.save.data.scrip} scrip, tones ${G.save.data.tones}, guns ${JSON.stringify(G.weapons.snapshot?.())?.slice(0, 160)}`;
          })
        : 'DID NOT START',
    );
    await p.context().close();
  }
}
console.log('errors', errors.length, errors.slice(0, 3).join('\n'));
await b.close();
process.exit(errors.length ? 1 : 0);
