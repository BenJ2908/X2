// Several robots on one machine take turns. Every tool that opens a browser asks here first, and only a few are let in at a
// time: a computer that is drawing six stations at once finishes none of them. A turn ends when the tool does, or after three
// minutes, whichever comes first.
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';

const DIR = join(tmpdir(), 'diapason-turns');
const SEATS = Math.max(1, cpus().length - 1);
const HOLD = 180e3; // milliseconds a seat may be kept
const PATIENCE = 330e3; // after this long a tool goes ahead anyway

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
};

/** Take seat n if it is free, or kept too long, or its owner has gone. */
function take(n) {
  const f = join(DIR, String(n));
  try {
    const [pid, since] = readFileSync(f, 'utf8').split(' ').map(Number);
    if (alive(pid) && Date.now() - since < HOLD) return null;
    unlinkSync(f);
  } catch (e) {
    if (e.code !== 'ENOENT') return null;
  }
  try {
    writeFileSync(f, `${process.pid} ${Date.now()}`, { flag: 'wx' });
    return f;
  } catch {
    return null; // somebody was quicker
  }
}

/** Resolves when this tool may start its browser. */
export async function turn() {
  mkdirSync(DIR, { recursive: true });
  const t0 = Date.now();
  for (let said = false; Date.now() - t0 < PATIENCE; ) {
    for (let n = 0; n < SEATS; n++) {
      const f = take(n);
      if (!f) continue;
      process.on('exit', () => {
        try {
          if (readFileSync(f, 'utf8').startsWith(`${process.pid} `)) unlinkSync(f);
        } catch {
          // taken over, or already gone
        }
      });
      if (said) console.log(`My turn after ${Math.round((Date.now() - t0) / 1000)} s.`);
      return;
    }
    if (!said) console.log('Waiting for a turn: other tools are using this machine.');
    said = true;
    await new Promise((ok) => setTimeout(ok, 400 + Math.random() * 500));
  }
}
