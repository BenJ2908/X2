// Photographs any moment of FLIGHT (tools/flightroom.js) by the name of what has just happened, on one contact sheet.
//   node tools/flightshot.mjs --o '{"from":"squeeze","to":"squeeze"}' --at '3 through#1+0.2 through#4+1.6 in' --out /tmp/x.png
//   --at     seconds on the flight's clock, or event+seconds, event#2+seconds for the second time it is said
//   --o      options for the flight (JSON). --beat loyal|dissent|tour|picket. --size 844x390 [--touch]. --tier medium. --diff 0|1|2
//   --hours  day,dusk,late: every picture once under each of these skies (HOURS in src/gfx/backdrop/sky.js)
//   --keep   a folder for every picture on its own as well
//   --eval   js run before the level loads, with G and bot. Prints speed, place, draw calls and triangles for each picture
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2);
const get = (k, d) => (a.includes(`--${k}`) ? a[a.indexOf(`--${k}`) + 1] : d);
const touch = a.includes('--touch');
const [width, height] = get('size', '960x540').split('x').map(Number);
const s = await serve();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
p.on(
  'console',
  (m) => (m.type() === 'error' || m.text().startsWith('[flight]')) && !/GPU stall/.test(m.text()) && console.log(m.text().slice(0, 600)),
);
p.on('pageerror', (e) => console.log('PAGE ERROR', (e.stack || e.message).slice(0, 900)));
await p.addInitScript((t) => localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: t } })), get('tier', 'low'));
await p.goto(`http://127.0.0.1:${s.port}/index.html`);
await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 240000 });
await p.evaluate(
  async ([beat, o, code, touch, diff]) => {
    await import('/tools/bot.js');
    const G = window.diapason;
    Object.assign(G, { manual: true, flight: o });
    G.engine.adaptive = false;
    if (diff !== null) G.save.data.difficulty = +diff;
    const bot = (window.bot = new window.Bot(G, { god: true, pick: () => 0 }));
    if (code) await new (Object.getPrototypeOf(async function () {}).constructor)('G', 'bot', code)(G, bot);
    window.step = (dt) => {
      bot.step(dt);
      if (touch) G.input.device = 'touch';
    };
    const { LEVELS } = await import('/src/levels/index.js');
    LEVELS.dev = { title: 'dev', sub: 'dev', load: () => import('/tools/flightroom.js') };
    await G.goto('dev', beat);
    for (let i = 0; i < 900 && !G.mode?.boat; i++) {
      await G.sim(0.05, 1 / 60);
      await new Promise((r) => setTimeout(r, 25)); // the walls are going up
    }
  },
  [get('beat', 'dissent'), JSON.parse(get('o', '{}')), get('eval', null), touch, get('diff', null)],
);
const cells = [];
for (const word of get('at', '3').split(' ')) {
  const line = await p.evaluate(async (w) => {
    const G = window.diapason;
    const [, name, nth, sec] = /^([a-z]*)(?:#(\d+))?\+?([\d.]*)$/.exec(w);
    const F = G.mode;
    const due = () => (name ? (window.FLIGHT_SAID.filter((q) => q[0] === name)[(nth || 1) - 1]?.[1] ?? 1e9) : 0) + +(sec || 0);
    let ok = false;
    for (let k = 0; k < 40 && !ok && G.mode; k++) await G.sim(8, 1 / 60, (d) => (G.mode?.time >= due() ? (ok = true) : window.step(d)));
    G.draw();
    const i = G.engine.renderer.info.render;
    if (!G.mode || !F) return `${w}: the flight is over`;
    return `${w}: ${F.time.toFixed(1)} s, ${Math.round(F.boat.vel.length())} m/s at ${F.boat.pos.toArray().map(Math.round)}, ${i.calls} calls, ${Math.round(i.triangles / 1000)}k`;
  }, word);
  console.log(line);
  for (const hour of get('hours') ? get('hours').split(',') : ['']) {
    if (hour)
      await p.evaluate(async (h) => {
        const { HOURS } = await import('/src/gfx/backdrop/sky.js');
        const G = window.diapason;
        G.mode?.stage.bd.mood.fromArray(HOURS[h]);
        G.draw();
      }, hour);
    const pic = await p.screenshot({ type: 'jpeg', quality: 86, timeout: 180000 });
    if (get('keep')) mkdirSync(get('keep'), { recursive: true });
    if (get('keep')) writeFileSync(`${get('keep')}/${(word + hour).replace(/[^a-z0-9.]+/g, '_')}.jpg`, pic);
    cells.push([hour ? `${hour} ${line}` : line, pic.toString('base64')]);
  }
}
const cols = +get('cols', width > height ? (cells.length > 4 ? 3 : 2) : Math.min(6, cells.length));
const w = Math.min(width, Math.floor(1920 / cols));
const q = await b.newPage({ viewport: { width: (w + 8) * cols + 8, height: 400 } });
const cell = ([t, d]) => `<div><img src="data:image/jpeg;base64,${d}" width="${w}"><p>${t}</p></div>`;
await q.setContent(
  `<style>body{margin:8px;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:8px;background:#141210;color:#eee;font:13px sans-serif}p{margin:2px 0 6px}</style>${cells.map(cell).join('')}`,
);
await q.screenshot({ path: get('out', '/tmp/flight.png'), fullPage: true });
await b.close();
s.close();
