// Tiny static server for local play and tests:  node tools/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { turn } from './turns.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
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

/** With a port: for a person, at once. Without: for a test tool, on any free port, when it is its turn. */
export async function serve(port = 0) {
  if (!port) await turn();
  return new Promise((ok) => {
    const s = createServer(async (req, res) => {
      try {
        let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
        if (p.endsWith('/')) p += 'index.html';
        const f = join(root, p);
        if (!f.startsWith(root)) throw 0;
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
