// Which files of a packed copy differ from the one that is live? (tools/live.json remembers that one.)
//   node tools/changed.mjs <packed folder>                 what to send, and what to take away
//   node tools/changed.mjs <packed folder> --live <name>   remember: this is the copy that is live now
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const NOTE = new URL('./live.json', import.meta.url);
const root = resolve(process.argv[2] || 'dist');
const files = [];
const walk = (p) => (statSync(p).isDirectory() ? readdirSync(p).forEach((f) => walk(join(p, f))) : files.push(relative(root, p)));
walk(root);
const now = Object.fromEntries(
  files.sort().map((f) => [
    f,
    createHash('sha256')
      .update(readFileSync(join(root, f)))
      .digest('hex'),
  ]),
);
const was = existsSync(NOTE) ? JSON.parse(readFileSync(NOTE, 'utf8')) : { files: {} };
if (process.argv[3] === '--live') {
  writeFileSync(NOTE, JSON.stringify({ name: process.argv[4] || '', files: now }, null, 1) + '\n');
  console.log(`${files.length} files remembered as live`);
} else {
  const send = files.filter((f) => now[f] !== was.files[f]);
  const gone = Object.keys(was.files).filter((f) => !now[f]);
  const size = send.reduce((n, f) => n + statSync(join(root, f)).size, 0);
  console.log(
    `${files.length} files, ${send.length} to send (${(size / 1e6).toFixed(2)} MB), ${gone.length} to take away; live now: ${was.name || 'nothing'}`,
  );
  if (send.length) console.log(send.join('\n'));
  if (gone.length) console.log('take away:\n' + gone.join('\n'));
}
