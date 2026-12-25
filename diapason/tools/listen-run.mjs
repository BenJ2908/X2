// The mix of a whole Watch, in numbers. The bot plays it, everybody finishes what they are saying, and the real desk is measured
// at every bus twenty times a second.
//   node tools/listen-run.mjs w1 [--beat id] [--sec 600] [--pick 0] [--mod ../../tools/x.js] [--out run.json] [--read run.json]
//   --line 1   also a line for every second: each bus, and what began in it
// Speech against everything else, line by line; the loudest moments; places with nothing in them; music in and out of fights;
// and how loud each sound is where the player stands, so that one that sticks out among its neighbours shows.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';

const a = process.argv.slice(2);
const get = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d);
const level = get('mod', null) ? 'dev' : a[0] && !a[0].startsWith('--') ? a[0] : 'w1';
const data = get('read', null) ? JSON.parse(readFileSync(get('read'), 'utf8')) : await play();
report(data);

async function play() {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const { serve } = await import('./serve.mjs');
  const sec = +get('sec', 600);
  const s = await serve();
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 480, height: 270 } });
  const seen = new Set();
  p.on('console', (m) => {
    const t = m.text().slice(0, 300);
    if (/GPU stall|swiftshader/i.test(t) || seen.has(t) || !['error', 'warning'].includes(m.type())) return;
    seen.add(t);
    console.log(m.type().toUpperCase(), t);
  });
  p.on('pageerror', (e) => console.log('PAGE ERROR', (e.stack || e.message).slice(0, 600)));
  await p.addInitScript(() => localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: 'low' } })));
  await p.goto(`http://127.0.0.1:${s.port}/index.html`);
  await p.waitForFunction('window.diapason?.ready === true', null, { timeout: 90000 });
  await p.evaluate(
    async ([level, beat, pick, sec, mod]) => {
      await import('/tools/bot.js');
      const { lend, go } = await import('/tools/listen-run.js');
      const G = window.diapason;
      G.manual = true;
      G.engine.adaptive = false;
      G.engine.blind = true;
      G.engine.mats.gen.size = 64;
      const picks = pick.split(',');
      let k = 0;
      const choose = (opts) => {
        const w = picks[Math.min(k++, picks.length - 1)];
        const i = opts.findIndex((x) => x.id === w);
        return i >= 0 ? i : Math.min(+w || 0, opts.length - 1);
      };
      const bot = new window.Bot(G, { god: true, pick: choose, hurry: false });
      await lend(G, sec);
      if (mod) {
        const { LEVELS } = await import('/src/levels/index.js');
        LEVELS[level] = { title: level, sub: 'dev', load: () => import(new URL(mod, location.origin + '/src/levels/').href) };
      }
      G.events.on('state', (e) => e.now === 'slip' && (window.finished = true));
      G.events.on('script-error', () => (window.finished = true));
      await G.goto(level, beat);
      go(G, bot, sec);
    },
    [level, get('beat', null), get('pick', '0'), sec, get('mod', null)],
  );
  const t0 = Date.now();
  const most = +get('wall', 900) * 1000;
  let was = -1;
  while (Date.now() - t0 < most) {
    await p.waitForTimeout(5000);
    const [t, done] = await p.evaluate(() => [window.run.t, window.run.done]);
    if (done || t === was) break;
    was = t;
  }
  const out = await p.evaluate(() => ({
    t: window.run.t,
    rows: window.run.rows,
    shots: window.run.shots,
    lines: window.run.lines,
    marks: window.run.marks,
  }));
  console.log(`${level}: ${out.t.toFixed(0)} s of it in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await b.close();
  s.close();
  if (get('out', null)) writeFileSync(get('out'), JSON.stringify(out));
  return out;
}

function report({ rows, shots, lines, marks }) {
  rows = rows.filter((r) => r[0] > 1); // the limiter needs a moment to find its feet
  const [T, SPEECH, MUSIC, BED, SFX, UI, OUT, PEAK, RED] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const lin = (d) => Math.pow(10, d / 10);
  const db = (e) => 10 * Math.log10(Math.max(1e-9, e));
  const mean = (rs, c) => db(rs.reduce((s, r) => s + lin(r[c]), 0) / Math.max(1, rs.length));
  const at = (k, t) => marks.findLast((m) => m[1] === k && m[0] <= t + 0.06)?.[2] ?? '';
  const f = (x) => x.toFixed(1).padStart(6);
  const play = rows.filter((r) => at('state', r[T]) === 'play');
  console.log(
    `\nwhole run  speech ${f(
      mean(
        rows.filter((r) => r[SPEECH] > -50),
        SPEECH,
      ),
    )}  music ${f(mean(play, MUSIC))}  bed ${f(mean(play, BED))}  effects ${f(mean(play, SFX))}  all ${f(mean(play, OUT))} LUFS`,
  );
  const loud = [...rows].sort((x, y) => y[PEAK] - x[PEAK])[0];
  console.log(
    `highest peak ${loud[PEAK]} at ${loud[T].toFixed(1)} s; limiter at most ${Math.min(...rows.map((r) => r[RED]))} dB; below -3 dB for ${(rows.filter((r) => r[RED] < -3).length / 19).toFixed(1)} s; loudest 50 ms ${f(Math.max(...rows.map((r) => r[OUT])))}`,
  );

  const every = +get('line', 0);
  if (every)
    for (let t = 0; t < rows.at(-1)[T]; t += every) {
      const rs = rows.filter((r) => r[T] >= t && r[T] < t + every);
      if (!rs.length) continue;
      const began = [
        ...new Set([...shots, ...lines.map(([at, who]) => [at, `(${who})`])].filter((x) => x[0] >= t && x[0] < t + every).map((x) => x[1])),
      ];
      console.log(
        `${t.toFixed(0).padStart(4)} s  speech ${f(mean(rs, SPEECH))} music ${f(mean(rs, MUSIC))} bed ${f(mean(rs, BED))} effects ${f(mean(rs, SFX))} all ${f(mean(rs, OUT))}  ${began.join(' ')}`,
      );
    }

  // speech, one line at a time: its own level against everything else while it lasts
  const said = lines.map(([t, who, text, how], i) => {
    const end = Math.min(lines[i + 1]?.[0] ?? 1e9, t + 14);
    const rs = rows.filter((r) => r[T] > t + 0.05 && r[T] < end && r[SPEECH] > -45);
    const other = db(rs.reduce((s, r) => s + lin(r[MUSIC]) + lin(r[BED]) + lin(r[SFX]) + lin(r[UI]), 0) / Math.max(1, rs.length));
    return { t, who, text, how, n: rs.length, own: mean(rs, SPEECH), other, parts: [MUSIC, BED, SFX, UI].map((c) => mean(rs, c)) };
  }).filter((x) => x.n > 5); // prettier-ignore
  for (const [what, some] of [
    ['lines', said.filter((x) => x.how !== 'bark')],
    ['barks', said.filter((x) => x.how === 'bark')],
  ]) {
    const over = some.map((x) => x.own - x.other).sort((x, y) => x - y);
    console.log(
      `\n${what} over everything else, ${over.length} of them: worst ${f(over[0] ?? 0)}  one in ten under ${f(over[Math.floor(over.length / 10)] ?? 0)}  middle ${f(over[over.length >> 1] ?? 0)} dB; under 6 dB: ${over.filter((x) => x < 6).length}`,
    );
  }
  for (const x of said
    .filter((x) => x.how !== 'bark' && x.own - x.other < 6)
    .sort((x, y) => x.own - x.other - y.own + y.other)
    .slice(0, 12))
    console.log(
      `  ${x.t.toFixed(0).padStart(4)} s ${x.who.padEnd(9)} ${x.how.padEnd(5)} ${f(x.own)} against ${f(x.other)} (music ${f(x.parts[0])} bed ${f(x.parts[1])} effects ${f(x.parts[2])} ui ${f(x.parts[3])}) ${x.text.slice(0, 44)}`,
    );
  const by = {};
  for (const x of said) (by[`${x.who} ${x.how}`] ??= []).push(x.own);
  console.log(
    '  voices: ' +
      Object.entries(by)
        .map(([k, v]) => `${k.trim()} ${(v.reduce((s, y) => s + y, 0) / v.length).toFixed(1)}`)
        .join(', '),
  );

  // a place at rest: nobody talking, nothing going on
  const cells = {};
  for (const r of play) if (r[SPEECH] < -50) (cells[at('cell', r[T])] ??= []).push(r);
  console.log('\nroom tone by place (seconds, bed, music, effects):');
  for (const [k, rs] of Object.entries(cells).filter(([, v]) => v.length > 30))
    console.log(
      `  ${k.padEnd(24)} ${(rs.length / 19).toFixed(0).padStart(4)} s ${f(mean(rs, BED))} ${f(mean(rs, MUSIC))} ${f(mean(rs, SFX))}${mean(rs, BED) < -48 ? '   NO ROOM TONE' : ''}`,
    );
  let hush = 0;
  const holes = [];
  for (const r of play) {
    if (r[OUT] < -55) hush += 1 / 19;
    else {
      if (hush > 1.5) holes.push(`${(r[T] - hush).toFixed(0)} s for ${hush.toFixed(1)} s in ${at('cell', r[T] - 0.1)}`);
      hush = 0;
    }
  }
  if (holes.length) console.log(`  silent: ${holes.slice(0, 8).join('; ')}`);

  // the score
  const tunes = {};
  for (const r of rows)
    if (['play', 'slip'].includes(at('state', r[T])))
      (tunes[`${at('music', r[T]) || 'none'}${at('alert', r[T]) === 'red' ? ' (fight)' : ''}`] ??= []).push(r);
  console.log('\nscore (seconds, music, over bed, effects, all):');
  for (const [k, rs] of Object.entries(tunes).filter(([, v]) => v.length > 38))
    console.log(
      `  ${k.padEnd(22)} ${(rs.length / 19).toFixed(0).padStart(4)} s ${f(mean(rs, MUSIC))} ${f(mean(rs, MUSIC) - mean(rs, BED))} ${f(mean(rs, SFX))} ${f(mean(rs, OUT))}`,
    );

  // every sound as loud as it was where the player stood
  const per = {};
  for (const [, n, l, loop] of shots) (per[n] ??= { loop, l: [] }).l.push(l);
  const list = Object.entries(per).map(([n, x]) => ({
    n,
    loop: x.loop,
    k: x.l.length,
    mid: x.l.sort((p, q) => p - q)[x.l.length >> 1],
    top: x.l.at(-1),
  }));
  const often = list.filter((x) => x.k >= 8).sort((x, y) => y.mid - x.mid);
  console.log(
    `\nplayed most often (times, middle and loudest LUFS): ${often.map((x) => `${x.n} ${x.k} ${x.mid.toFixed(0)}/${x.top.toFixed(0)}`).join(', ')}`,
  );
  console.log(
    `the rest: ${list
      .filter((x) => x.k < 8)
      .sort((x, y) => y.top - x.top)
      .map((x) => `${x.n}${x.loop ? '~' : ''} ${x.top.toFixed(0)}`)
      .join(', ')}`,
  );
}
