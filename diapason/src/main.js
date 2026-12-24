// Start-up: fonts, WebGL check, then the title.
import { Game } from './game.js';

const $ = (s) => document.querySelector(s);
const boot = $('#boot');
const say = (t) => {
  const p = boot?.querySelector('p');
  if (p) p.textContent = t;
};

async function start() {
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('40px Federo'),
        document.fonts.load('400 16px "Sofia Sans Semi Condensed"'),
        document.fonts.load('700 16px "Sofia Sans Semi Condensed"'),
      ]),
      new Promise((r) => setTimeout(r, 4000)),
    ]);
  } catch {
    /* system fonts will do */
  }
  const c = $('#view');
  let G;
  try {
    G = new Game(c, $('#ui'));
  } catch (e) {
    console.error(e);
    say(
      'This game needs WebGL 2, and this browser would not start it. Turning on hardware acceleration, or trying another browser, usually fixes it.',
    );
    boot.classList.add('failed');
    return;
  }
  window.diapason = G;
  boot?.remove();
  G.run();
  await G.title();
  G.ready = true;
}
start();
