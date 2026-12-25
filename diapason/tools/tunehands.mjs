// The tuning mode, looked at and touched. Uses tools/tuneroom.js.
//   node tools/tunehands.mjs hands [mouse|loose|touch|keys|pad|stick ...]   tunes a string through the browser's own events
//   node tools/tunehands.mjs look --size 1280x720 --out f.png [--tier low] [--touch] [--cols 4] [--only string,clamped,pipe,round]
//   node tools/tunehands.mjs leave      restarts half way through every kind and counts what is left behind
//   node tools/tunehands.mjs again      tunes the same string, then the same pipe, four times without a restart, and counts
//   node tools/tunehands.mjs rest       help for somebody who cannot do it, and pausing
//   node tools/tunehands.mjs medals     what the test pilot scores in a String round
//   node tools/tunehands.mjs try beat[,beat] "until" "expression"      ask G and T (the mode) anything at any moment
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const a = process.argv.slice(2);
const get = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d);
const what = a[0] || 'hands';
const s = await serve();
const b = await chromium.launch();
let bad = 0;

async function open({ size = '960x540', touch = false, tier = 'low', pad = false } = {}) {
  const [width, height] = size.split('x').map(Number);
  const c = await b.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  const p = await c.newPage();
  p.on('pageerror', (e) => (bad++, console.log('PAGE ERROR', (e.stack || e.message).slice(0, 600))));
  p.on('console', (m) => m.type() === 'error' && (bad++, console.log('ERROR', m.text().slice(0, 600), m.location()?.url || '')));
  await p.addInitScript(
    ([q, on]) => {
      localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: q } }));
      const pad = { connected: on, mapping: 'standard', id: 'pretend', index: 0, axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
      window.pad = pad;
      navigator.getGamepads = () => (pad.connected ? [pad] : []);
    },
    [tier, pad],
  );
  await p.goto(`http://127.0.0.1:${s.port}/index.html`);
  await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 60000 });
  await p.evaluate(async (on) => {
    const G = window.diapason;
    window.touchy = on;
    G.manual = true;
    G.engine.adaptive = false;
    const { LEVELS } = await import('/src/levels/index.js');
    const { Bot } = await import('/tools/bot.js');
    LEVELS.dev = { title: 'dev', sub: 'dev', load: () => import('/tools/tuneroom.js') };
    window.bot = new Bot(G);
    window.step = (sec, auto, until) => {
      const f = until && new Function('G', 'T', `return ${until}`);
      return G.sim(sec, 1 / 30, (dt) => {
        if (auto) window.bot.step(dt);
        if (window.touchy) G.input.device = 'touch'; // the bot says 'mouse'
        return f && f(G, G.mode?.tune);
      });
    };
    window.at = async (beat) => {
      await G.goto('dev', beat);
      await window.step(4, false, 'T');
    };
  }, touch);
  return p;
}

// ---- hands ----------------------------------------------------------------------------------------------------------
/** Tune one string by hand: read how far out it is, as an eye would from the disc, and move accordingly. */
async function byHand(kind) {
  const p = await open({ touch: kind === 'touch', size: kind === 'touch' ? '844x390' : '960x540', pad: kind === 'pad' || kind === 'stick' });
  const cdp = await p.context().newCDPSession(p);
  await p.evaluate('at("plain")');
  // 'loose' is a page that refuses to hold the pointer, which then runs out of room; everybody else has it held
  await p.evaluate((q) => ((window.diapason.input[q] = true), window.diapason.menus.close?.()),
    kind === 'loose' || kind === 'keys' ? 'lockRefused' : 'locked');
  const step = (t) => p.evaluate((x) => window.step(x), t);
  const see = () => p.evaluate(() => { const T = window.diapason.mode?.tune; return T && { c: T.peg.goal, gain: T.s.gain, state: T.state, held: T.held, tol: T.tol }; }); // prettier-ignore
  let x = 480;
  let y = 200;
  let down = false;
  let t = 0;
  let best = 0;
  for (; t < 60; ) {
    const T = await see();
    if (!T) break;
    best = Math.max(best, T.held);
    const n = T.state === 'work' ? -T.c / T.gain : 0;
    const go = Math.abs(n) < 1 ? 0 : n;
    if (kind === 'loose') {
      // to the edge, lean on it, and back a hand's breadth when it is nearly there
      const to = x + Math.max(-60, Math.min(60, go * 15));
      if (go && to < 955 && to > 5) await p.mouse.move((x = to), y);
      else if (!go && x > 864) await p.mouse.move((x = 700), y);
      else if (!go && x < 96) await p.mouse.move((x = 260), y);
    } else if (kind === 'mouse') {
      const dx = Math.max(-60, Math.min(60, go * 15));
      if (x + dx > 900 || x + dx < 60) (x = 480), await p.mouse.move(x, y), await p.evaluate('diapason.input._lx = 0');
      if (dx) await p.mouse.move((x += dx), y);
    } else if (kind === 'touch') {
      const dx = Math.max(-26, Math.min(26, go * 8));
      const send = (type, q) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q });
      if (down && (!dx || x + dx > 800 || x + dx < 40)) await send('touchEnd', []), (down = false);
      if (dx && !down) (x = dx > 0 ? 300 : 560), await send('touchStart', [{ x, y }]), (down = true);
      if (dx) await send('touchMove', [{ x: (x += dx), y }]);
    } else if (kind === 'keys') {
      const k = go > 0 ? 'KeyD' : 'ArrowLeft';
      if (go) {
        await p.keyboard.down(k);
        await step(Math.abs(go) > 5 ? 0.6 : 0.07);
        await p.keyboard.up(k);
      }
    } else if (kind === 'pad') {
      const i = go > 0 ? 15 : 14;
      if (go) {
        await p.evaluate((q) => ((window.pad.buttons[q].pressed = true), (window.pad.buttons[q].value = 1)), i);
        await step(0.05);
        await p.evaluate((q) => ((window.pad.buttons[q].pressed = false), (window.pad.buttons[q].value = 0)), i);
      }
    } else await p.evaluate((q) => (window.pad.axes[0] = q), go ? Math.sign(go) * Math.min(1, 0.3 + Math.abs(go) * 0.1) : 0);
    await step(0.1);
    t += 0.1;
  }
  const r = await p.evaluate(() => window.diapason.level.log?.[0]);
  const left = await p.evaluate(() => ({ mode: !!window.diapason.mode, layout: window.diapason.touch.name, active: window.diapason.player.active }));
  const ok = r && !r.helped && !left.mode && left.active && left.layout === 'walk';
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', kind.padEnd(6), JSON.stringify(r), JSON.stringify(left),
    'device', await p.evaluate('diapason.input.device'), 'held', best.toFixed(2));
  await p.context().close();
}

// ---- look -----------------------------------------------------------------------------------------------------------
/** [beat, [[label, how long at most, stop when]]] */
const MOMENTS = {
  string: ['lesson', [['flat', 9, "T?.state==='work' && T.sec>.7"], ['nearly', 9, 'T?.held>.55'], ['fine', 9, "T?.stage===1 && T.state==='work' && T.sec>0"], ['fine held', 14, 'T?.stage===1 && T.held>.6'], ['true', 9, "T?.state==='sing' && T.st>.3"], ['up', 9, "T?.state==='sing' && T.st>1.35"], ['answer', 9, "T?.state==='sing' && T.st>2.6"], ['after', 9, '!T']]], // prettier-ignore
  clamped: ['clamped', [['turning', 9, "T?.state==='work' && T.sec>1"], ['fights', 20, 'T?.shudder>.5'], ['slipped', 9, 'T?.dip>.8'], ['looks up', 30, "T?.state==='dead' && T.st>1.5"], ['stopped', 9, "T?.state==='dead' && T.st>2.8"], ['after', 9, '!T']]], // prettier-ignore
  pipe: ['pipe', [['flat', 9, "T?.state==='work' && T.sec>.9"], ['held', 20, 'T?.held>.6'], ['true', 20, "T?.state==='sing' && T.st>.8"], ['after', 9, '!T']]], // prettier-ignore
  round: ['round', [['first', 9, "T?.state==='work' && T.sec>.6"], ['held', 20, 'T?.held>.6'], ['true', 20, "T?.state==='sing' && T.st>.4"], ['next', 9, "T?.state==='next' && T.st>.35"], ['late', 60, 'T?.o.round.left<7'], ['boiled', 40, "T?.state==='boiled' && T.st>1.2"]]], // prettier-ignore
};
async function look() {
  const size = get('size', '1280x720');
  const p = await open({ size, tier: get('tier', 'low'), touch: a.includes('--touch') });
  const cells = [];
  for (const k of get('only', Object.keys(MOMENTS).join(',')).split(',')) {
    const [beat, list] = MOMENTS[k];
    await p.evaluate((q) => window.at(q), beat);
    for (const [label, sec, until] of list) {
      await p.evaluate(([x, u]) => window.step(x, true, u), [sec, until]);
      await p.evaluate('diapason.draw()');
      await p.waitForFunction("!document.querySelector('.load')", null, { timeout: 5000 }).catch(() => {});
      cells.push([`${k}: ${label}`, (await p.screenshot({ type: 'jpeg', quality: 88 })).toString('base64')]);
    }
  }
  const [w, h] = size.split('x').map(Number);
  const n = Number(get('cols', w > h ? 4 : 7));
  const cw = Math.round(1960 / n);
  const q = await b.newPage({ viewport: { width: 1960, height: 300 } });
  await q.setContent(`<body style="margin:0;background:#17130f;color:#f3ead6;font:13px sans-serif;display:grid;grid-template-columns:repeat(${n},${cw}px)">${cells.map(([l, d]) => `<div><img src="data:image/jpeg;base64,${d}" width="${cw - 6}" height="${Math.round(((cw - 6) * h) / w)}"><br>${l}</div>`).join('')}</body>`); // prettier-ignore
  await q.waitForTimeout(200);
  await q.screenshot({ path: get('out', '/tmp/tune.png'), fullPage: true });
  console.log('SHEET', get('out', '/tmp/tune.png'), cells.length);
}

// ---- leave ----------------------------------------------------------------------------------------------------------
/** Start each kind, restart half way through it, several times over. Nothing may pile up. */
async function leave() {
  const p = await open({ size: '480x270' });
  for (const beat of get('only', 'lesson,clamped,pipe,round').split(',')) {
    const seen = [];
    await p.evaluate((q) => window.at(q), beat);
    for (let i = 0; i < 4; i++) {
      await p.evaluate(() => window.step(12, true, "T?.state==='work' && T.sec>1.2"));
      await p.evaluate('diapason.draw()');
      const during = await p.evaluate(() => !!window.diapason.mode);
      await p.evaluate(async () => {
        const G = window.diapason;
        window.old = G.mode;
        await G.restart();
        await window.step(0.2);
        G.draw();
      });
      const r = await p.evaluate(() => {
        const G = window.diapason;
        const m = G.engine.renderer.info.memory;
        const on = [...G.events.map.values()].reduce((a, q) => a + q.size, 0);
        return { geo: m.geometries, tex: m.textures, prog: G.engine.renderer.info.programs.length, things: G.level.things.length, on, mode: !!G.mode, same: !!G.mode && G.mode === window.old, layout: G.touch.name, active: G.player.active, timer: G.hud.clock.text, kids: G.level.scene.children.length }; // prettier-ignore
      });
      seen.push({ during, ...r });
    }
    const a = seen[1];
    const z = seen[3];
    // a level may have started the next one by now; what matters is that it is not the old one
    const ok = seen.every((q) => q.during && !q.same && (q.mode || (q.active && !q.timer && q.layout === 'walk'))) &&
      ['geo', 'tex', 'things', 'on', 'kids'].every((k) => z[k] <= a[k]);
    if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'FAIL', beat.padEnd(8), JSON.stringify(a), ok ? '' : JSON.stringify(z));
  }
}

// ---- again ----------------------------------------------------------------------------------------------------------
/** The same string, and the same pipe, over and over in one visit: the instrument is taken up again, not stacked. */
async function again() {
  const p = await open({ size: '480x270' });
  await p.evaluate(async () => {
    const level = (await import('/tools/tuneroom.js')).default;
    const o = { string: { string: 4, at: 'string4', partials: 1 }, pipe: { kind: 'pipe', string: 'F SHARP', partials: 1 } };
    for (const k of ['string', 'pipe'])
      level.beats.push({
        id: `again ${k}`,
        at: k === 'pipe' ? 'pipe' : 'string4',
        run: async (S) => {
          for (window.turns = 0; window.turns < 4; window.turns++) await S.mode('tuning', { ...o[k], quick: true, frame: level.pipe });
          await S.wait(9999);
        },
      });
  });
  for (const k of ['string', 'pipe']) {
    const seen = [];
    await p.evaluate((q) => window.at(q), `again ${k}`);
    for (let i = 1; i <= 4; i++) {
      await p.evaluate((n) => window.step(60, true, `window.turns===${n}`), i);
      await p.evaluate('diapason.draw()');
      seen.push(
        await p.evaluate(() => {
          const G = window.diapason;
          const m = G.engine.renderer.info.memory;
          let drums = 0;
          G.level.scene.traverse((q) => q.name === 'strobe' && drums++);
          return { turns: window.turns, geo: m.geometries, tex: m.textures, things: G.level.things.length,
            kids: G.level.scene.children.length, drums };
        }),
      );
    }
    const [, a, , z] = seen;
    const ok = z.turns === 4 && ['geo', 'tex', 'things', 'kids', 'drums'].every((q) => z[q] <= a[q]);
    if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'FAIL', `again ${k}`.padEnd(13), JSON.stringify(z), ok ? '' : JSON.stringify(seen));
  }
}

// ---- medals ---------------------------------------------------------------------------------------------------------
/** What does the test pilot score in a String round, clumsy and good? A person takes about two and a half times as long a string. */
async function medals() {
  const p = await open({ size: '480x270' });
  for (const aim of [0.2, 0.8]) {
    await p.evaluate((q) => ((window.bot.o.aim = q), window.at('round')), aim);
    const r = await p.evaluate(async () => {
      const c = window.diapason.level.carousel;
      c.sec = c.left = 90;
      await window.step(240, true, "T?.state==='boiled'");
      return { score: c.score, clean: c.clean, seconds: Math.round(c.used), each: +(c.used / c.score).toFixed(1) };
    });
    console.log('round at skill', aim, JSON.stringify(r));
  }
}

// ---- small things ---------------------------------------------------------------------------------------------------
/** Somebody who cannot do it at all is offered help and gets it. Pausing silences it, and nothing moves meanwhile. */
async function rest() {
  const p = await open({ size: '480x270' });
  const say = (ok, name, r) => (ok || bad++, console.log(ok ? 'ok  ' : 'FAIL', name.padEnd(8), JSON.stringify(r)));
  await p.evaluate('at("plain")');
  const help = await p.evaluate(async () => {
    window.bot.o.wild = true;
    await window.step(80, true, 'T?.offered');
    const T = window.diapason.mode?.tune;
    const at = { misses: T?.misses, sec: Math.round(T?.sec), prompt: document.querySelector('.prompt, #prompt')?.textContent?.trim() };
    window.bot.o.wild = false;
    await window.step(30, true, '!T');
    return { ...at, r: window.diapason.level.log?.[0] };
  });
  say(help.r?.helped === true && help.misses === 3, 'help', help);
  await p.evaluate('at("plain")');
  const pause = await p.evaluate(async () => {
    const G = window.diapason;
    await window.step(3, true, "T?.state==='work' && T.sec>1");
    const T = G.mode.tune;
    const was = T.sec;
    G.pause();
    await window.step(2);
    const during = { state: G.state, moved: T.sec - was, quiet: T.voice.out?.gain?.value ?? null };
    G.resume?.();
    await window.step(30, true, '!T');
    return { ...during, after: G.state, r: G.level.log?.at(-1) };
  });
  say(pause.moved === 0 && !!pause.r && pause.after === 'play', 'pause', pause);
}

try {
  if (what === 'leave') await leave();
  else if (what === 'again') await again();
  else if (what === 'rest') await rest();
  else if (what === 'medals') await medals();
  else if (what === 'try') {
    // node tools/tunehands.mjs try beat[,beat] "until" "expression"
    const p = await open({ size: get('size', '960x540') });
    for (const beat of a[1].split(',')) {
      await p.evaluate((q) => window.at(q), beat);
      await p.evaluate((u) => window.step(60, true, u), a[2]);
      const r = await p.evaluate((x) => new Function('G', 'T', `return ${x}`)(window.diapason, window.diapason.mode?.tune), a[3]);
      console.log(beat, JSON.stringify(r));
    }
  } else if (what === 'look') await look();
  else if (what === 'hands') for (const k of a.slice(1).length ? a.slice(1) : ['mouse', 'loose', 'touch', 'keys', 'pad', 'stick']) await byHand(k);
} catch (e) {
  bad++;
  console.log('STOPPED', String(e.message).slice(0, 300));
}
await b.close();
s.close();
process.exit(bad ? 1 : 0);
