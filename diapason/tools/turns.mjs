// Several robots on one machine take turns. Every tool that opens a browser asks here first, and only a few are let in at a
// time: a computer that is drawing six stations at once finishes none of them. First come, first served. A turn ends when the
// tool does, or after some minutes, whichever comes first. FIRST=1 goes to the head of the line: only for the last checks of a copy
// that people are waiting for. For those there can also be a quiet time, in which nothing else starts, because a check with a stop
// watch says nothing on a busy machine:   node tools/turns.mjs quiet 15   (minutes; 0 ends it)
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';

let DIR = join(tmpdir(), 'diapason-turns');
let LINE = join(DIR, 'line'); // one empty file for everybody who is waiting, named after when they came
let SEATS = Math.max(1, cpus().length >> 1); // drawing without a graphics card keeps two or three cores busy each
const HOLD = 420e3; // milliseconds a seat may be kept
const PATIENCE = 1500e3; // after this long a tool goes ahead anyway
const QUIET = join(DIR, 'quiet'); // holds the time until which only FIRST may start
let mine = null; // one seat to a process is enough

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
};
const drop = (f) => {
  try {
    unlinkSync(f);
  } catch {
    // somebody else was quicker, or it never was
  }
};

/** Is somebody checking against the clock, and is it not me? */
function hush() {
  if (process.env.FIRST) return false;
  try {
    return +readFileSync(QUIET, 'utf8') > Date.now();
  } catch {
    return false;
  }
}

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

/** How many who are still there came before me? */
function before(me) {
  let k = 0;
  for (const w of readdirSync(LINE).sort()) {
    if (w === me) break;
    if (alive(+w.split('-')[1])) k++;
    else drop(join(LINE, w));
  }
  return k;
}

/** Resolves when this tool may start its browser. kind, seats: a line of its own for tools that need less of the machine (dry.mjs). */
export async function turn(kind, seats) {
  if (mine) return;
  if (kind) [DIR, LINE, SEATS] = [`${DIR}-${kind}`, join(`${DIR}-${kind}`, 'line'), seats];
  mkdirSync(LINE, { recursive: true });
  const t0 = Date.now();
  const me = `${process.env.FIRST ? '0' : ''}${t0}-${process.pid}`; // sorted as words, so a nought comes before everybody
  writeFileSync(join(LINE, me), '');
  process.on('exit', () => {
    drop(join(LINE, me));
    try {
      if (mine && readFileSync(mine, 'utf8').startsWith(`${process.pid} `)) unlinkSync(mine);
    } catch {
      // taken over, or already gone
    }
  });
  for (let said = false; Date.now() - t0 < PATIENCE; ) {
    const k = before(me);
    for (let n = 0; k < SEATS && n < SEATS && !mine && !hush(); n++) mine = take(n);
    if (mine) {
      drop(join(LINE, me));
      if (said) console.log(`My turn after ${Math.round((Date.now() - t0) / 1000)} s.`);
      return;
    }
    if (!said)
      console.log(
        `Waiting for a turn: ${k} before this one, about ${Math.max(1, Math.round(((k + 1) * (kind ? 0.4 : 0.8)) / SEATS))} to ${Math.round(((k + 1) * (kind ? 0.8 : 2)) / SEATS) + 1} minutes. ` +
          'Leave it in the background and do something else; a time limit around it must allow for the wait.',
      );
    said = true;
    await new Promise((ok) => setTimeout(ok, 400 + Math.random() * 500));
  }
  drop(join(LINE, me));
  console.log('Nobody made room in all this time, so this goes ahead anyway.');
}

if (process.argv[1]?.endsWith('turns.mjs') && process.argv[2] === 'quiet') {
  mkdirSync(DIR, { recursive: true });
  writeFileSync(QUIET, String(Date.now() + 60e3 * (process.argv[3] ?? 15)));
}
