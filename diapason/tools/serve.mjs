// Tiny static server for local play and tests:  node tools/serve.mjs [port]
// SITE=dist node tools/play.mjs ...   tests the packed copy (tools/pack.mjs) instead of the source
import { createServer } from 'node:http';
import { mkdir, readFile, readdir, rename, stat, unlink, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { turn } from './turns.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const site = resolve(root, process.env.SITE || '.');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
};

/** Finished light from earlier test runs, filed by tools/kept.js. The hundred used last are kept. */
const SHELF = join(tmpdir(), 'diapason-kept');
async function kept(req, res, name) {
  const f = join(SHELF, name);
  if (req.method !== 'PUT') {
    const data = await readFile(f).catch(() => null);
    if (!data) return res.writeHead(204).end(); // nothing kept, which is not a fault worth a line in the console
    utimes(f, new Date(), new Date()).catch(() => {});
    res.writeHead(200, { 'content-type': 'application/octet-stream' });
    return res.end(data);
  }
  const bits = [];
  for await (const b of req) bits.push(b);
  await mkdir(SHELF, { recursive: true });
  await writeFile(`${f}.${process.pid}`, Buffer.concat(bits));
  await rename(`${f}.${process.pid}`, f);
  res.writeHead(204);
  res.end();
  const all = await Promise.all((await readdir(SHELF)).map(async (n) => ({ n, t: (await stat(join(SHELF, n)).catch(() => ({ mtimeMs: 0 }))).mtimeMs })));
  for (const { n } of all.sort((a, b) => b.t - a.t).slice(100)) await unlink(join(SHELF, n)).catch(() => {});
}

/** With a port: for a person, at once. Without: for a test tool, on any free port, when it is its turn. */
export async function serve(port = 0) {
  if (!port) await turn();
  return new Promise((ok) => {
    const s = createServer(async (req, res) => {
      try {
        let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
        if (p.endsWith('/')) p += 'index.html';
        if (p.startsWith('/tools/light/')) p = p.slice(6); // the test pages lie one folder down from the game's own
        const old = /^\/kept\/([0-9a-f]{40})$/.exec(p);
        if (old) return await kept(req, res, old[1]);
        // the tools themselves, and what they import, are not part of a packed copy
        const tool = p.startsWith('/tools/') || /^https?:\/\/[^/]+\/tools\//.test(req.headers.referer || '');
        const base = tool ? root : site;
        const f = join(base, p);
        if (!f.startsWith(base)) throw 0;
        if ((await stat(f)).isDirectory()) throw 0;
        res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
        res.end(await readFile(f));
      } catch {
        res.writeHead(404);
        res.end('not found');
      }
    }).listen(port, '127.0.0.1', () => ok({ port: s.address().port, close: () => s.close() }));
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await serve(+process.argv[2] || 8080);
  console.log(`Diapason: http://localhost:${s.port}/`);
}
