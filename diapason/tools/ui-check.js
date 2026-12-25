// Does anything on the screen lie over anything else? The worst moments the game has, with the longest things it really says.
// Run by "node tools/ui.mjs --check", which sets the size of the window and brings the texts (tools/ui-texts.mjs).
// To add a piece, name it in PIECES. To add a moment, write it in MOMENTS.
import { gun, hands, room, settle } from './ui-states.js';

const G = window.diapason;
const SLACK = 3; // pixels that do not count
const PRINT = [
  [1, ''],
  [1.25, ' (large print)'],
  [1.55, ' (larger print)'],
];
const PIECES = {
  dial: '.h-dial',
  gauge: '.gauge',
  rounds: '.r-plate',
  disc: '.r-disc',
  compass: '.c-strip',
  place: '.c-place',
  boss: '.boss-n, .jamb',
  duty: '.duty',
  notice: '.card',
  chit: '.chit',
  timer: '.h-timer',
  speech: '.cap',
  question: '.ask-prompt, .ask-how',
  answer: '.ask-row',
  hint: '.pr-key .k, .pr-text',
  reload: '.h-note',
  'click to look': '.h-look .pl',
  'step back': '.h-step',
  skip: '.bar-skip',
  thumb: '.tb',
  marker: '.mk.off .mk-knob',
};
// parts of one thing
const FAMILY = new Set(['hint+hint', 'boss+boss', 'thumb+thumb', 'question+question', 'marker+marker']);

const speak = (T, more = {}) => G.hud.subtitle({ who: T.line[0], name: 'Precentor Ambry', color: '#f5dfa8', text: T.line[1], ...more });
/** Somewhere that has to be pointed to from the edge: angle from straight ahead, in radians. */
const behind = (id, a) =>
  G.hud.marker(id, () => {
    const P = G.player;
    return { x: P.pos.x - Math.sin(P.yaw + a) * 14, y: 1.4, z: P.pos.z - Math.cos(P.yaw + a) * 14 };
  });
function papers(T) {
  G.hud.objective(T.duty, T.note);
  G.hud.hint(T.notice, 99);
  G.hud.toast(T.toast, { icon: 'card', sec: 99 });
  G.hud.toast('Progress kept', { icon: 'save', sec: 99 });
}
const MOMENTS = {
  /** Walking, with an instruction, something to use and somebody talking. */
  async walk(T) {
    await room('hall');
    gun('carbine', 9);
    papers(T);
    G.hud.prompt(T.hint, 0.4);
    G.hud.gauge('noise', { label: 'Heard', value: 0.4 });
    behind('goal', 1.4);
    behind('b', -1.5);
    behind('c', 3);
    return () => speak(T);
  },
  /** The last fight of a Watch: every instrument there is. */
  async fight(T) {
    await room('hall');
    gun('carbine', 0);
    G.hud.objective(T.duty);
    G.hud.toast('Tone card found', { icon: 'card', sec: 99 });
    G.hud.boss('The Long Rest', 0.6);
    G.hud.timer('The strike', 83);
    G.hud.gauge('points', { label: 'Points', text: '128,400' });
    G.hud.gauge('run', { label: 'Run', value: 0.5, text: 'x4' });
    behind('goal', 1.2);
    behind('b', -2);
    return () => speak(T, { bark: true });
  },
  async place(T) {
    await room('hall');
    gun('shutter', 0);
    G.hud.objective(T.duty, T.note);
    G.hud.prompt('Punch in');
    settle(0.1);
    G.hud.place('Between the tines');
    return () => speak(T, { radio: true });
  },
  /** Hands on something else: three gauges, a line of instruction, a way to step back. */
  async desk(T) {
    await room('dark');
    gun('key');
    G.mode = { name: 'desk', lock: false, update() {}, dispose() {} };
    G.events.emit('mode', 'desk');
    G.weapons.holster(true);
    hands(1);
    G.hud.objective(T.duty, T.note);
    G.hud.hint(T.notice, 99);
    for (const [id, label] of [
      ['paint', 'Paint'],
      ['clappers', 'Clappers'],
      ['score', 'Score'],
    ])
      G.hud.gauge(id, { label, value: 0.5, text: '12' });
    G.hud.prompt(T.hint);
    const b = document.createElement('button');
    b.className = 'h-step';
    b.textContent = G.input.device === 'touch' ? 'Step back' : 'Step back  (C)';
    G.hud.el.append(b);
    return () => speak(T);
  },
  /** The same with nothing to measure, such as the chart table: papers and voices only. */
  async table(T) {
    await room('dark');
    gun('key');
    G.mode = { name: 'table', lock: false, plain: true, update() {}, dispose() {} };
    G.events.emit('mode', 'table');
    G.weapons.holster(true);
    hands(1);
    G.hud.hint(T.notice, 99);
    G.hud.toast(T.toast, { icon: 'card', sec: 99 });
    return () => speak(T, { bark: true });
  },
  async question(T) {
    await room('hall');
    gun('carbine');
    papers(T);
    G.hud.timer('She is waiting', 12);
    G.talk.choose(T.ask.prompt || 'She is waiting, with some interest.', T.ask.options);
    G.hud.choice(G.talk.choice);
    return () => speak(T);
  },
  /** The mouse has got away. */
  async look(T) {
    await room('hall');
    gun('carbine', 0);
    G.hud.prompt(T.hint);
    return () => {
      speak(T);
      G.hud.lookAt.hidden = false;
      G.hud.el.classList.add('free');
    };
  },
  async scene(T) {
    await room('hall');
    G.cineCam = {};
    G.hud.letterbox(true, true);
    return () => speak(T);
  },
};

const seen = (e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
const box = (e) => {
  const r = e.getBoundingClientRect();
  return [r.left, r.top, r.right, r.bottom];
};
/** What a piece can be seen through: its column if that hides what does not fit, or the window. */
function frame(e) {
  for (let p = e.parentElement; p && p !== G.hud.el; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (s.display !== 'contents' && s.overflowY === 'hidden') return box(p);
  }
  return [0, 0, innerWidth, innerHeight];
}
/** What is on the screen now, as [name, left, top, right, bottom]. */
function pieces() {
  const list = [];
  for (const [name, css] of Object.entries(PIECES))
    for (const e of document.querySelectorAll(css)) {
      if (!seen(e) || e.closest('.away')) continue;
      const b = box(e);
      const c = frame(e);
      if (b[2] - b[0] < 2 || b[0] >= c[2] || b[1] >= c[3]) continue; // a paper that went round the corner is not there at all
      const cut = Math.max(c[0] - b[0], c[1] - b[1], b[2] - c[2], b[3] - c[3]);
      list.push([name, Math.max(b[0], c[0]), Math.max(b[1], c[1]), Math.min(b[2], c[2]), Math.min(b[3], c[3]), cut]);
    }
  if (seen(G.hud.ret.cv?.c || G.hud.el.querySelector('.h-ret'))) {
    const r = G.hud.fs * 2.4;
    list.push(['crosshair', innerWidth / 2 - r, innerHeight / 2 - r, innerWidth / 2 + r, innerHeight / 2 + r, 0]);
  }
  return list;
}
function faults() {
  const list = pieces();
  const out = list.filter((a) => a[5] > SLACK).map((a) => `${a[0]} is cut off by ${Math.round(a[5])}`);
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const [a, b] = [list[i], list[j]];
      const w = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
      const h = Math.min(a[4], b[4]) - Math.max(a[2], b[2]);
      if (w > SLACK && h > SLACK && !FAMILY.has(`${a[0]}+${b[0]}`)) out.push(`${a[0]} on ${b[0]}, ${Math.round(w)}x${Math.round(h)}`);
    }
  return out;
}

/** The moments that can happen in this kind of window. */
export const moments = (touch) => Object.keys(MOMENTS).filter((m) => !(touch && m === 'look'));
export const prints = PRINT.map(([, word]) => word);

let say = null;
/** Bring one of them about. T: from tools/ui-texts.mjs. */
export async function put(name, touch, T) {
  G.input.setDevice(touch ? 'touch' : 'mouse');
  G.draw = () => G.hud.draw(); // nothing here needs a picture of the room
  G.settings.reduce = true; // nor has it time to wait for paper to arrive
  document.documentElement.toggleAttribute('data-reduce', true);
  G.hud.lookAt.hidden = true;
  G.hud.el.classList.remove('free');
  G.hud.el.querySelector('.h-step')?.remove();
  G.cineCam = null;
  say = await MOMENTS[name](T);
}
/** Somebody speaks in this size of print: whatever then lies over something else, in words. */
export async function look(i) {
  G.settings.subtitles = PRINT[i][0];
  G.hud.applySettings(G.settings);
  settle(0.1);
  say();
  await new Promise((ok) => setTimeout(ok, 30));
  const { el, fs, caps } = G.hud;
  return { faults: faults(), fit: +getComputedStyle(caps.cap).getPropertyValue('--fit') || 1, lay: el.className.replace('hud', el.dataset.lay), fs };
}
