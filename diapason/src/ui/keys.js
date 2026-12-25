// What to call each control on the device in the player's hands, and which key does what.
// Text written for players uses tokens: "Hold {aim} to steady it." becomes a drawn key, pad button or touch button.
import { DEFAULT_KEYS } from '../core/input.js';
import { esc } from './dom.js';
import { icon, mouseIcon, shapeIcon, wheelIcon } from './icons.js';

/** The actions a person may re-assign, in the order the form lists them. */
export const BINDABLE = [
  [
    'Walking',
    [
      ['fwd', 'Forward'],
      ['back', 'Back'],
      ['sl', 'Left'],
      ['sr', 'Right'],
      ['sprint', 'Run'],
      ['jump', 'Jump'],
      ['crouch', 'Crouch'],
    ],
  ],
  [
    'Working',
    [
      ['use', 'Use'],
      ['ring', 'Ring the key'],
      ['melee', 'Strike with the key'],
      ['lamp', 'Shoulder lamp'],
      ['map', 'Show the duty again'],
      ['skip', 'Skip'],
      ['pause', 'Break'],
    ],
  ],
  [
    'Fighting',
    [
      ['fire', 'Fire'],
      ['aim', 'Aim'],
      ['reload', 'Reload'],
      ['grenade', 'Throw a clapper'],
      ['prev', 'Last gun'],
      ['next', 'Next gun'],
      ['w1', 'First gun'],
      ['w2', 'Second gun'],
      ['w3', 'Third gun'],
      ['w4', 'Fourth gun'],
      ['w5', 'Fifth gun'],
    ],
  ],
];
const NAMES = {
  Space: 'Space',
  ShiftLeft: 'Shift',
  ShiftRight: 'Right Shift',
  ControlLeft: 'Ctrl',
  ControlRight: 'Right Ctrl',
  AltLeft: 'Alt',
  AltRight: 'Right Alt',
  MetaLeft: 'Meta',
  MetaRight: 'Right Meta',
  Enter: 'Enter',
  NumpadEnter: 'Pad Enter',
  Escape: 'Esc',
  Tab: 'Tab',
  Backspace: 'Backspace',
  CapsLock: 'Caps',
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  PageUp: 'Page Up',
  PageDown: 'Page Down',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  IntlBackslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Mouse0: 'Left button',
  Mouse1: 'Middle button',
  Mouse2: 'Right button',
  Mouse3: 'Side button 1',
  Mouse4: 'Side button 2',
};
const PAD = {
  fwd: 'Left stick',
  back: 'Left stick',
  sl: 'Left stick',
  sr: 'Left stick',
  move: 'Left stick',
  look: 'Right stick',
  jump: 'A',
  crouch: 'B',
  use: 'X',
  reload: 'X',
  next: 'Y',
  prev: 'D-pad left',
  ring: 'LB',
  grenade: 'RB',
  aim: 'LT',
  fire: 'RT',
  map: 'View',
  pause: 'Menu',
  sprint: 'L3',
  melee: 'R3',
  lamp: 'D-pad down',
  skip: 'A',
  up: 'D-pad up',
  down: 'D-pad down',
};
const SONY = { LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', View: 'Create', Menu: 'Options' };
/** Changing guns also works on the mouse wheel, which is not a key and cannot be moved. */
export const WHEEL = new Set(['next', 'prev']);
const TOUCH_WORDS = { move: 'the left thumb', look: 'the right thumb', fwd: 'the left thumb', skip: 'the skip button', map: 'the duty ticket' };
/** Letters as printed on this keyboard, as far as we know. */
const printed = new Map();
const ROWS = 'QWERTYUIOPASDFGHJKLZXCVBNM';
// the same keys on other keyboards: French, German, Dvorak, Colemak
const OTHERS = ['AZERTYUIOPQSDFGHJKLWXCVBN,', 'QWERTZUIOPASDFGHJKLYXCVBNM', "',.PYFGCRLAOEUIDHTN;QJKXBM", 'QWFPGJLUY;ARSTDHNEIZXCVBKM'];
const lay = (row) => [...ROWS].forEach((k, i) => printed.set(`Key${k}`, row[i]));

/**
 * Only Chrome says what is printed on the keys, and not in a frame on somebody else's page. So start from the language, and let
 * every letter that is typed say for itself: one that is not where it should be gives the whole keyboard away.
 * changed(): the labels need drawing again.
 */
export async function readKeyboard(changed) {
  if (/^(fr(?!-(CA|CH|LU))|nl-BE)/i.test(navigator.language)) lay(OTHERS[0]);
  addEventListener(
    'keydown',
    (e) => {
      const at = /^Key[A-Z]$/.test(e.code) && /^[a-z]$/i.test(e.key) ? ROWS.indexOf(e.code[3]) : -1;
      if (at < 0 || e.ctrlKey || e.altKey || e.metaKey) return;
      const c = e.key.toUpperCase();
      if (keyName(e.code) === c) return;
      const row = [ROWS, ...OTHERS].find((r) => r[at] === c);
      if (row) lay(row);
      else printed.set(e.code, c);
      changed();
    },
    true,
  );
  try {
    const map = await navigator.keyboard?.getLayoutMap?.();
    map?.forEach((v, k) => printed.set(k, v.toUpperCase()));
  } catch {
    /* not allowed in this frame */
  }
  changed();
}
export function keyName(code) {
  if (NAMES[code]) return NAMES[code];
  if (printed.has(code)) return printed.get(code);
  return code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Pad ');
}
const sonyPad = () => {
  try {
    return [...(navigator.getGamepads?.() || [])].some((p) => p && /054c|dualsense|dualshock|playstation/i.test(p.id));
  } catch {
    return false;
  }
};

/** Keys bound to an action, the preferred one first. */
export const codesFor = (keys, action) => Object.keys(keys).filter((c) => keys[c] === action);

/** Plain words for a control, for labels that cannot hold a picture. */
export function controlName(G, action) {
  const d = G.input.device;
  if (d === 'touch') return TOUCH_WORDS[action] || '';
  if (d === 'pad') {
    const n = PAD[action] || action;
    return sonyPad() ? SONY[n] || n : n;
  }
  const codes = codesFor(G.input.keys, action === 'move' ? 'fwd' : action);
  if (action === 'look') return 'the mouse';
  if (action === 'move') return ['fwd', 'sl', 'back', 'sr'].map((a) => keyName(codesFor(G.input.keys, a)[0] || '')).join('');
  if (!codes.length && WHEEL.has(action)) return 'the wheel';
  return codes.length ? keyName(codes[0]) : 'no key';
}

/** A drawn control: a typewriter key, a mouse, a pad button or the touch button's own picture. */
export function keycap(G, action, cls = '') {
  const d = G.input.device;
  if (d === 'touch') {
    const art = icon(action === 'sprint' ? 'sprint' : action);
    if (art) return `<kbd class="k k-touch ${cls}">${art}</kbd>`;
    return `<span class="k-word">${esc(TOUCH_WORDS[action] || action)}</span>`;
  }
  if (d === 'pad') return padCap(action, cls);
  if (action === 'look') return `<kbd class="k k-mouse ${cls}">${mouseIcon(-1)}</kbd>`;
  if (action === 'move') return ['fwd', 'sl', 'back', 'sr'].map((a) => keycap(G, a, cls)).join('');
  const code = codesFor(G.input.keys, action)[0];
  return !code && WHEEL.has(action) ? wheelCap(cls) : capFor(code, cls);
}
export const wheelCap = (cls = '') => `<kbd class="k k-mouse ${cls}">${wheelIcon()}</kbd>`;
/** The pad's own button for an action, whatever is in the player's hands. */
export function padCap(action, cls = '') {
  const n = PAD[action] || action;
  if (/^[ABXY]$/.test(n)) return `<kbd class="k k-pad ${cls}">${sonyPad() ? shapeIcon(n) : n}</kbd>`;
  return `<kbd class="k k-wide ${cls}">${esc(sonyPad() ? SONY[n] || n : n)}</kbd>`;
}
/** The same for a raw key code, used by the form where keys are re-assigned. */
export function capFor(code, cls = '') {
  if (!code) return `<kbd class="k k-wide k-none ${cls}">none</kbd>`;
  const m = /^Mouse([012])$/.exec(code);
  if (m) return `<kbd class="k k-mouse ${cls}">${mouseIcon(+m[1])}</kbd>`;
  const n = keyName(code);
  return `<kbd class="k ${n.length > 1 ? 'k-wide' : ''} ${cls}">${esc(n)}</kbd>`;
}
/** Escape text and swap {action} tokens for drawn controls. */
export const rich = (G, text) => esc(text).replace(/\{(\w+)\}/g, (_, a) => keycap(G, a));
/** The same as words only. */
export const plain = (G, text) => String(text).replace(/\{(\w+)\}/g, (_, a) => controlName(G, a));

// ---- re-assigning --------------------------------------------------------------------------------
// settings.keys = { action: [code, ...] } holds only what the player changed, so new actions keep their defaults.
export function applyBindings(G) {
  const over = G.settings.keys || {};
  const keys = {};
  for (const [code, a] of Object.entries(DEFAULT_KEYS)) if (!over[a]) keys[code] = a;
  for (const [a, codes] of Object.entries(over)) for (const c of codes) keys[c] = a;
  // Esc always works as the way out, whatever else has been moved
  keys.Escape = 'pause';
  G.input.keys = keys;
}
/** Give `code` to `action`. Returns the action that lost it, if any. */
export function rebind(G, action, code) {
  const keys = G.input.keys;
  const loser = keys[code] && keys[code] !== action ? keys[code] : null;
  const over = { ...(G.settings.keys || {}) };
  if (loser) over[loser] = codesFor(keys, loser).filter((c) => c !== code);
  // the new key takes the place of the main one; spares (the arrow keys, say) stay
  over[action] = [
    code,
    ...codesFor(keys, action)
      .slice(1)
      .filter((c) => c !== code),
  ];
  G.settings.keys = over;
  applyBindings(G);
  return loser;
}
export function resetBindings(G) {
  delete G.settings.keys;
  applyBindings(G);
}
export const actionLabel = (a) => BINDABLE.flatMap((g) => g[1]).find((x) => x[0] === a)?.[1] || a;
