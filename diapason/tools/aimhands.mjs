// "Hold to aim" switched off: one press up, one press down (src/core/input.js). node tools/aimhands.mjs
globalThis.innerWidth = 1280;
globalThis.innerHeight = 720;
const { Input } = await import('../src/core/input.js');
const I = Object.create(Input.prototype);
Object.assign(I, {
  held: new Map(),
  taps: new Set(),
  now: new Set(),
  was: new Set(),
  enabled: true,
  vmove: { x: 0, y: 0 },
  move: {},
  look: {},
  _lx: 0,
  _ly: 0,
  wheel: 0,
  scroll: 0,
  pointer: { out: true },
  device: 'mouse',
  G: { state: 'play' },
  stay: true,
  sighted: false,
  wasAim: false,
});
I._pad = () => null;
I._edges = () => {};
const out = [];
const t = (n = 1) => {
  for (let i = 0; i < n; i++) I.update(1 / 60);
  return I.down('aim');
};
const is = (what, got, want) => out.push(`${got === want ? 'ok  ' : 'FAIL'} ${what}`);
is('off to begin with', t(3), false);
I.press('aim', true);
is('up at the press', t(), true);
is('still up while held', t(20), true);
I.press('aim', false);
is('still up after letting go', t(20), true);
I.press('fire', true);
t();
is('fires while up', I.down('fire') && I.down('aim'), true);
I.press('fire', false);
I.press('aim', true);
is('down at the second press', t(), false);
is('stays down while held', t(10), false);
I.press('aim', false);
is('and after', t(5), false);
I.press('aim', true);
t();
I.press('aim', false);
I.press('sprint', true);
is('running puts it down', t(2), false);
I.press('sprint', false);
is('and it stays down', t(5), false);
I.tap('aim');
is('a tap is enough', t(3), true);
I.clear();
is('a break puts it down', t(3), false);
I.device = 'touch';
I.press('aim', true);
is('the button on the glass: on', t(3), true);
I.press('aim', false);
is('the button on the glass: off', t(3), false);
I.device = 'mouse';
I.stay = false;
I.press('aim', true);
is('with the setting on Hold: held', t(3), true);
I.press('aim', false);
is('with the setting on Hold: let go', t(3), false);
console.log(out.join('\n'));
process.exit(out.some((x) => x.startsWith('FAIL')) ? 1 : 0);
