// node tools/shot.mjs --mod ../tools/testroom.js --out dir --cam name:x,y,z,yaw,pitch[,fov] ... [--alert red] [--size 1280x720] [--tier medium]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';
const require = createRequire(import.meta.url),
  { chromium } = require('playwright');
const a = process.argv.slice(2),
  get = (k, d) => {
    const i = a.indexOf('--' + k);
    return i < 0 ? d : a[i + 1];
  },
  cams = a.flatMap((v, i) => (v === '--cam' ? [a[i + 1]] : []));
const [W, H] = get('size', '1280x720').split('x').map(Number),
  out = get('out', '.');
mkdirSync(out, { recursive: true });
const s = await serve(),
  b = await chromium.launch(),
  p = await b.newPage({ viewport: { width: W, height: H } });
let bad = 0;
p.on('console', (m) => {
  const t = m.text();
  if (m.type() === 'error' || m.type() === 'warning' || t.startsWith('[lab]')) console.log(m.type(), t.slice(0, 1500));
  if (m.type() === 'error') bad++;
});
p.on('response', (r) => r.status() >= 400 && console.log('MISSING', r.status(), r.url().replace(/^https?:..[^/]*/, '')));
p.on('pageerror', (e) => {
  bad++;
  console.log('PAGEERROR', e.stack || e.message);
});
await p.goto(`http://127.0.0.1:${s.port}/tools/lab.html?mod=${encodeURIComponent(get('mod', '../tools/testroom.js'))}&tier=${get('tier', 'medium')}`);
try {
  await p.waitForFunction('window.ready===true', null, { timeout: +get('timeout', 240000) });
} catch (e) {
  console.log('NOT READY', await p.evaluate('JSON.stringify(window.__p)'));
  bad++;
}
if (!bad || a.includes('--force')) {
  if (get('alert')) await p.evaluate((v) => lab.alert(v), get('alert'));
  if (get('eval')) console.log('eval', JSON.stringify(await p.evaluate(get('eval'))));
  for (const c of cams) {
    const [n, v] = c.split(':'),
      t = Date.now(),
      r = await p.evaluate((x) => {
        lab.view(...x);
        return lab.view(...x);
      }, v.split(',').map(Number));
    await p.screenshot({ path: `${out}/${n}.png` });
    console.log(n, JSON.stringify(r), Date.now() - t + 'ms');
  }
}
await b.close();
s.close();
process.exit(bad ? 1 : 0);
