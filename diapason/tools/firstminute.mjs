// The first minute as a stranger has it, through the browser's own events and in real time: open the page, start a new shift
// from the title screen, look, walk, use the weapon, take a break, come back.
//   node tools/firstminute.mjs [mouse|phone|tall|pad ...] [--shots dir]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const si = args.indexOf('--shots');
const out = si < 0 ? null : args.splice(si, 2)[1];
if (out) mkdirSync(out, { recursive: true });
const SIZES = { mouse: [960, 540], pad: [960, 540], phone: [844, 390], tall: [390, 844] };
const s = await serve();
const b = await chromium.launch();
let bad = 0;

async function run(kind) {
  const [width, height] = SIZES[kind];
  const touch = kind === 'phone' || kind === 'tall';
  const c = await b.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  const log = [];
  const check = (ok, what) => {
    log.push(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
    if (!ok) bad++;
    return ok;
  };
  let crashed;
  const crash = new Promise((ok) => (crashed = ok)); // no point in waiting for a screen that will never come
  p.on('pageerror', (e) => {
    check(false, `page error: ${(e.stack || e.message).slice(0, 500)}`);
    setTimeout(() => crashed(false), 1500);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') check(false, `console: ${m.text().slice(0, 300)}`);
    else if (m.type() === 'info') log.push(`       ${m.text().slice(0, 200)}`);
  });
  await p.addInitScript(() => {
    if (!localStorage.getItem('diapason.v1')) localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: 'low' } }));
    window.pad = { connected: false, mapping: 'standard', id: 'pretend', index: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    navigator.getGamepads = () => (window.pad.connected ? [window.pad] : []);
  });
  const G = (js) => p.evaluate(`(() => { const G = window.diapason; return ${js}; })()`);
  const until = (js, ms = 20000) => {
    const yes = p.waitForFunction(`(() => { const G = window.diapason; return ${js}; })()`, null, { timeout: ms, polling: 60 });
    return Promise.race([yes.then(() => true, () => false), crash]);
  };
  const shot = async (n) => out && (await p.screenshot({ path: `${out}/${kind}-${n}.png` }));
  const fingers = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  const button = async (i, ms = 120) => {
    await p.evaluate((n) => Object.assign(window.pad.buttons[n], { pressed: true, value: 1 }), i);
    await p.waitForTimeout(ms);
    await p.evaluate((n) => Object.assign(window.pad.buttons[n], { pressed: false, value: 0 }), i);
    await p.waitForTimeout(120);
  };
  /** Press whatever says this, the way this kind of hand would. */
  const press = async (text) => {
    const at = await p.evaluate((t) => {
      const hit = [...document.querySelectorAll('button,a,[role=button],[role=radio],label')]
        .filter((e) => e.innerText?.toLowerCase().includes(t.toLowerCase()) && e.checkVisibility?.() !== false && !e.disabled)
        .sort((x, y) => x.innerText.length - y.innerText.length)[0];
      if (!hit) return null;
      hit.scrollIntoView({ block: 'nearest' });
      const r = hit.getBoundingClientRect();
      const q = [r.x + r.width / 2, r.y + r.height / 2];
      const top = document.elementFromPoint(...q);
      return { q, clear: hit === top || hit.contains(top), top: `${top?.tagName}.${top?.className}`, off: q[0] < 0 || q[1] < 0 || q[0] > innerWidth || q[1] > innerHeight };
    }, text);
    if (!check(at && !at.off && at.clear, `"${text}" is on the screen and can be pressed${at && !at.clear ? ` (covered by ${at.top})` : ''}`)) return false;
    if (kind === 'pad') {
      for (let i = 0; i < 14; i++) {
        if (await p.evaluate((t) => document.activeElement?.innerText?.toLowerCase().includes(t.toLowerCase()), text)) break;
        await button(13);
      }
      if (!check(await p.evaluate((t) => !!document.activeElement?.innerText?.toLowerCase().includes(t.toLowerCase()), text), `the pad can reach "${text}"`)) return false;
      await button(0);
    } else if (touch) {
      await fingers('touchStart', [[...at.q, 1]]);
      await p.waitForTimeout(60);
      await fingers('touchEnd', []);
    } else await p.mouse.click(...at.q);
    return true;
  };

  const t0 = Date.now();
  await p.goto(`http://127.0.0.1:${s.port}/index.html`);
  check(await until('G?.ready && G.state === "title"', 120000), `title screen up after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  // this machine paints in software: three pictures a second leave it time to run the game at its real speed
  await p.evaluate(() => {
    const G = window.diapason;
    const draw = G.draw.bind(G);
    let next = 0;
    G.draw = () => performance.now() > next && (draw(), (next = performance.now() + 330));
    G.engine.adaptive = false;
    const t0 = performance.now();
    G.events.on('state', (e) => console.info(`${e.was ?? ''} to ${e.now} at ${((performance.now() - t0) / 1000).toFixed(1)} s`));
  });
  await p.waitForFunction("!document.getElementById('boot')", null, { timeout: 8000 }).catch(() => check(false, 'the poster goes away'));
  if (kind === 'pad') await p.evaluate('pad.connected = true');
  await p.waitForTimeout(500);
  await shot('1-title');
  const wide = await p.evaluate('document.documentElement.scrollWidth > innerWidth + 1');
  check(!wide, 'nothing sticks out sideways');
  await press('New shift');
  await p.waitForTimeout(500);
  await shot('2-shift');
  const names = await p.evaluate(() => [...document.querySelectorAll('.stop')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
  log.push(`  the choices: ${names.join(' | ')}`);
  await press(process.env.SHIFT || (await p.evaluate(() => document.querySelectorAll('.stop b, .stop .name')[1]?.innerText)) || 'day');
  await p.waitForTimeout(700);
  await shot('3-loading');
  if (!check(await until('G.state === "play" && !!G.level', 240000), `playing after ${((Date.now() - t0) / 1000).toFixed(1)} s`)) return finish();
  await p.waitForFunction("!document.querySelector('.load')", null, { timeout: 30000 }).catch(() => check(false, 'the loading card goes away'));
  await p.evaluate('diapason.weapons.give("carbine"), diapason.weapons.select?.("carbine")'); // the story may not have handed one over yet
  await p.waitForTimeout(400);
  await shot('4-play');

  // look
  const yaw = await G('G.player.yaw');
  if (kind === 'mouse') {
    await p.mouse.click(width / 2, height / 2);
    await p.waitForTimeout(400);
    log.push(`  pointer lock ${await G('G.input.locked')}, refused ${await G('G.input.lockRefused')}`);
    // a headless browser takes back every movement under pointer lock, so these are made by hand
    await p.evaluate(() => {
      for (let i = 0; i < 6; i++) document.getElementById('view').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX: 18, movementY: 0 }));
    });
  } else if (touch) {
    await fingers('touchStart', [[width * 0.62, height * 0.42, 2]]);
    for (let i = 1; i <= 6; i++) await fingers('touchMove', [[width * 0.62 + i * 12, height * 0.42, 2]]).then(() => p.waitForTimeout(40));
    await fingers('touchEnd', []);
  } else {
    await p.evaluate('pad.axes[2] = 0.9');
    await p.waitForTimeout(500);
    await p.evaluate('pad.axes[2] = 0');
  }
  await p.waitForTimeout(300);
  const turned = (await G('G.player.yaw')) - yaw;
  check(turned < -0.05, `looking right turns you right (${turned.toFixed(2)} rad)`);

  // walk
  const from = await G('G.player.pos.toArray()');
  const [fx, fz] = await G('[-Math.sin(G.player.yaw), -Math.cos(G.player.yaw)]');
  if (kind === 'mouse') await p.keyboard.down('KeyW');
  else if (touch) {
    await fingers('touchStart', [[width * 0.2, height * 0.72, 1]]);
    await fingers('touchMove', [[width * 0.2, height * 0.72 - 50, 1]]);
  } else await p.evaluate('pad.axes[1] = -1');
  await p.waitForTimeout(1100);
  // on a busy machine a second may hold three steps: give it as long as it needs to get anywhere
  const gone = `(G.player.pos.x - ${from[0]}) * ${fx} + (G.player.pos.z - ${from[2]}) * ${fz}`;
  await until(`${gone} > 0.6`, 8000);
  await shot('5-walk');
  if (kind === 'mouse') await p.keyboard.up('KeyW');
  else if (touch) await fingers('touchEnd', []);
  else await p.evaluate('pad.axes[1] = 0');
  const to = await G('G.player.pos.toArray()');
  const ahead = (to[0] - from[0]) * fx + (to[2] - from[2]) * fz;
  check(ahead > 0.5, `pushing forward walks forward (${ahead.toFixed(2)} m)`);
  check(await until('Math.hypot(G.player.vel.x, G.player.vel.z) < 0.6', 15000), 'and letting go stops');

  // shoot; the first Watch starts before anybody has given you a gun, so there the button must not be there yet
  const shots = await G('G.save.data.stats.shots ?? 0');
  const armed = await G('!G.weapons.stowed');
  if (!armed) {
    if (touch) check(await p.evaluate(() => !document.querySelector('.tb-fire')?.getClientRects().length), 'no gun yet, so no fire button');
  } else if (kind === 'mouse') {
    await p.mouse.down();
    await p.waitForTimeout(500);
    await p.mouse.up();
  } else if (touch) {
    const f = await p.evaluate(() => {
      const r = document.querySelector('.tb-fire')?.getBoundingClientRect();
      return r && r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null;
    });
    if (check(f && f[0] < width && f[1] < height, 'there is a fire button')) {
      await fingers('touchStart', [[...f, 3]]);
      await p.waitForTimeout(500);
      await shot('6-fire');
      await fingers('touchEnd', []);
    }
  } else await button(7, 500);
  await p.waitForTimeout(250);
  if (armed) check((await G('G.save.data.stats.shots ?? 0')) > shots, 'the weapon fires');

  // a break, and back
  if (kind === 'mouse') await p.keyboard.press('Escape');
  else if (touch) {
    const f = await p.evaluate(() => {
      const r = document.querySelector('.tb-pause')?.getBoundingClientRect();
      return r && r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null;
    });
    if (check(f, 'there is a break button')) {
      await fingers('touchStart', [[...f, 4]]);
      await p.waitForTimeout(60);
      await fingers('touchEnd', []);
    }
  } else await button(9);
  if (check(await until('G.state === "pause"', 20000), 'taking a break stops the game')) {
    await p.waitForTimeout(700);
    await shot('7-break');
    await press(process.env.BACK || (await p.evaluate(() => [...document.querySelectorAll('.menu button')].map((e) => e.innerText.trim()).find((t) => /back to work|resume|carry on|continue|return/i.test(t))?.split('\n')[0])) || 'resume');
    check(await until('G.state === "play"', 20000), 'and going back starts it again');
  }
  await finish();
  async function finish() {
    console.log(`${kind}, ${((Date.now() - t0) / 1000).toFixed(0)} s\n${log.join('\n')}`);
    await c.close().catch(() => {});
  }
}
for (const k of args.length ? args : ['mouse', 'phone', 'tall', 'pad']) await run(k);
await b.close();
s.close();
process.exit(bad ? 1 : 0);
