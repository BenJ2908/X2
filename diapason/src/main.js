// Start-up: fetch the parts while the poster is up, check the machine can draw, then hand over to the title screen.
const boot = document.getElementById('boot');
const say = (text, part) => window.bootSay?.(text, part);
const fail = (title, lines) => window.bootFailed?.(title, lines);

/** Parts of the game in the order they are announced, with a rough weight each. Fetched together, counted as they land. */
const PARTS = [
  [5, 'Unpacking the big spanner.', () => import('three')],
  [2, 'Laying plate.', () => import('./gfx/kit.js')],
  [2, 'Stringing the strings.', () => import('./world/level.js')],
  [2, 'Oiling the guns.', () => import('./actors/weapons.js')],
  [2, 'Waking the staff.', () => import('./actors/enemies.js')],
  [2, 'Tuning up.', () => import('./audio/audio.js')],
  [1, 'Printing the forms.', () => import('./ui/menus.js')],
  [1, 'Reading the small print.', () => fonts()],
];

/** Wait for the lettering, but never for long: system faces will do. */
async function fonts() {
  if (!document.fonts?.load) return;
  const ask = ['40px Federo', '400 16px "Sofia Sans Semi Condensed"', '700 16px "Sofia Sans Semi Condensed"'];
  await Promise.race([Promise.all(ask.map((f) => document.fonts.load(f))), new Promise((ok) => setTimeout(ok, 4000))]);
}

async function fetchParts() {
  const total = PARTS.reduce((n, p) => n + p[0], 0) + 2;
  let done = 0;
  await Promise.all(
    PARTS.map(async ([weight, text, get]) => {
      try {
        await get();
      } catch (e) {
        console.warn('Start-up:', text, e); // if it matters, the main import below says so properly
      }
      done += weight;
      say(text, done / total);
    }),
  );
  const progress = import('./core/save.js').then((m) => m.recall()); // it may have to be fetched from its second place
  const mods = await Promise.all([import('./game.js'), import('./ui/keys.js'), progress]);
  say('Ringing the bell.', 1);
  return mods;
}

/** Ask for WebGL 2 on a spare canvas, so the real one is not spoiled by a refusal. */
function canDraw() {
  try {
    const g = document.createElement('canvas').getContext('webgl2');
    g?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!g;
  } catch {
    return false;
  }
}
const NO_PICTURE = [
  'The station is drawn with WebGL 2, and this browser either does not have it or has it switched off.',
  'Turning on hardware acceleration in the browser’s settings usually fixes it. ' +
    'So does another browser: current Chrome, Edge, Firefox and Safari all have it.',
];

/** Browsers keep sound shut until somebody presses something. Keep asking until it opens. */
function openSoundOnFirstPress(G) {
  const kinds = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
  let n = 0;
  const go = () => {
    G.audio.unlock?.();
    const live = G.audio.ctx ? G.audio.ctx.state === 'running' : n > 6;
    if (live || ++n > 40) for (const k of kinds) removeEventListener(k, go, true);
  };
  for (const k of kinds) addEventListener(k, go, { capture: true, passive: true });
}

/**
 * A page like this one can be replaced by a newer copy while somebody is playing it. The old copy leaves word whether they were
 * aboard, and the new one says so on the title page: the last save is where Continue takes them, as always.
 */
function handover() {
  const hot = window.claude?.hot;
  const word = { was: hot?.data ?? {}, leave() {} };
  try {
    hot?.ready?.((d) => (word.was = d ?? {}));
    word.leave = (G) => hot?.snapshot?.(() => ({ aboard: G.refit || !/^(boot|title)$/.test(G.state) }));
  } catch (e) {
    console.warn('Start-up:', e);
  }
  return word;
}

async function start() {
  if (!canDraw()) return fail('No picture', NO_PICTURE);
  const word = handover();
  let mods;
  try {
    mods = await fetchParts();
  } catch (e) {
    console.error(e);
    const why = [String(e.message || e), 'small'];
    return fail('Part of the station did not arrive', ['A file could not be fetched or read. Check the connection, then reload the page.', why]);
  }
  const [{ Game }, { applyBindings, readKeyboard }] = mods;
  const canvas = document.getElementById('view');
  let G;
  try {
    G = new Game(canvas, document.getElementById('ui'));
  } catch (e) {
    console.error(e);
    if (/webgl|context/i.test(String(e.message))) return fail('No picture', NO_PICTURE);
    return fail('The station would not start', ['Reloading the page sometimes settles it.', [String(e.message || e), 'small']]);
  }
  window.diapason = G;
  applyBindings(G);
  readKeyboard(() => G.hud.relabel?.());
  openSoundOnFirstPress(G);
  canvas.addEventListener('webglcontextlost', () => G.menus.lost?.());
  G.refit = !!word.was.aboard; // see mainJamb() in ui/menu/title.js
  word.leave(G);
  await G.title();
  G.run();
  G.ready = true;
  // the title screen lays itself out over the poster, then the poster goes
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      boot.classList.add('done');
      setTimeout(() => boot.remove(), 600);
    }),
  );
}
start();
