// Every state the interface can be in, set up by hand for tools/ui.mjs. Never part of the shipped game.
const G = window.diapason;
const ROOMS = { hall: [0, -4, 0], dark: [0, 18, 0], wall: [0, -22, 1.2] };

const LONG = {
  line: 'That one is nine. Nine has never once come true on a Tuesday, and I have been here thirty-one years, so do not take it personally if it argues with you.',
  duty: 'Hold the three shutters on the port side until Achterberg has the tender clear of the rails',
  note: 'Shutter two is half wound. {use} to crank, and it keeps the turns you have given it.',
};

async function room(name) {
  if (G.level?.id !== 'ui') {
    const { LEVELS } = await import('/src/levels/index.js');
    LEVELS.ui = {
      title: 'Clock In',
      sub: 'First Watch · Stringworks',
      watch: 1,
      load: async () => {
        const def = (await import('/tools/testroom.js')).default;
        return {
          default: {
            ...def,
            build(b, L) {
              def.build(b, L);
              L.mark('start', 0, 0, 20, 0);
              for (const [n, c] of L.cells) c.label = n === 'hall' ? 'String Hall' : 'Punch hall';
            },
            async tour(S) {
              await S.later;
            },
          },
        };
      },
    };
    G.manual = true;
    G.engine.adaptive = false;
    await G.goto('ui', null, { tour: true });
  }
  if (G.state !== 'play') {
    G.menus.close();
    G.setState('play');
    G.hud.show(true);
  }
  if (G.mode) {
    G.mode = null;
    G.events.emit('mode', null);
  }
  const [x, z, yaw] = ROOMS[name] || ROOMS.hall;
  G.level.reset();
  G.hud.reset();
  G.talk.reset();
  G.player.spawn({ x, y: 0, z, yaw });
  G.level.setPower('all', name === 'dark' ? 0.12 : 1);
  G.engine.post.u.fade.value = 0;
  G.player.hp = 100;
  G.player.shield = 50;
}
/** Let the HUD's clock run without the game doing anything of its own. */
function settle(sec = 0.6) {
  for (let t = 0; t < sec; t += 1 / 30) {
    G.input.update(1 / 30);
    G.time += 1 / 30;
    G.level.update(1 / 30);
    G.player._camera(1 / 30);
    G.hud.update(1 / 30);
  }
  G.draw();
}
const foe = (kind, x, z) => G.spawnEnemy(kind, { x, y: 0, z, yaw: 0 }, { alert: false, asleep: true });
/** Run the hands as well, with these buttons held. */
function hands(sec, ...held) {
  for (const b of held) G.input.press(b, true, 'ui');
  for (let t = 0; t < sec; t += 1 / 30) {
    G.input.update(1 / 30);
    G.weapons.update(1 / 30);
    G.hud.update(1 / 30);
  }
}
/** Put a gun in the player's hands with this much in it. */
function gun(name = 'carbine', mag, spare = 90) {
  const W = G.weapons;
  const list = ['carbine', 'shutter', name].filter((n, i, l) => n !== 'key' && l.indexOf(n) === i);
  for (const b of ['aim', 'fire', 'sprint']) G.input.press(b, false, 'ui');
  W.restore({ cur: name, list, ammo: {}, grenades: 3, pouch: true, ring: true });
  if (W.ammo[name]) Object.assign(W.ammo[name], { mag: mag ?? W.def(name).mag, spare });
  W.holster(false);
  hands(1.5);
}

/** Paper held up in the world, by somebody who has done six Watches and been paid for them. */
async function paper(open) {
  await room('hall');
  campaign();
  Object.assign(G.save.data, { chapter: 6, unlocked: 6, scrip: 740 });
  open({ mode: (id, o) => G.runMode(id, o) });
  while (!G.menus.top) await new Promise((ok) => setTimeout(ok, 50));
}

const STATES = {
  async 'play-calm'() {
    await room('hall');
    gun('carbine');
    G.hud.objective('Punch in at the desk');
    G.hud.marker('goal', () => ({ x: 2.6, y: 1.5, z: -20 }));
    settle(1);
    G.hud.compass.announce('String Hall');
  },
  async 'play-dark'() {
    await room('dark');
    gun('carbine', 9, 60);
    G.hud.objective(LONG.duty, LONG.note);
    G.hud.marker('goal', () => ({ x: 9, y: 1.5, z: 24 }));
    G.hud.hint('{ring} rings the pitch key. It staggers anything close, and shows you who is about.', 60);
    settle(1);
  },
  async 'play-hurt'() {
    await room('hall');
    gun('carbine', 4, 30);
    G.player.hp = 74;
    settle(1);
    G.player.hp = 18;
    G.player.shield = 0;
    G.level.setAlert('red');
    G.hud.objective('Put them down', 'Four left');
    G.hud.hurt(0.7, 1);
    G.hud.hurt(-2.2, 0.5);
    settle(0.12);
    G.hud.hit('down');
    settle(0.07);
  },
  /** A boss and the longest duty there is, for the squarer windows. */
  async 'play-both'() {
    await room('hall');
    gun('bell', 3, 9);
    G.hud.boss('The Long Rest', 0.62);
    G.hud.objective(LONG.duty, LONG.note);
    G.hud.toast('Tone card found', { icon: 'card', sec: 9 });
    settle(0.6);
  },
  async 'play-boss'() {
    await room('hall');
    gun('chorus', 21, 80);
    G.hud.boss('The Long Rest', 1);
    settle(0.5);
    G.hud.boss('The Long Rest', 0.58);
    G.hud.timer('Strike in', 83.2);
    G.hud.gauge('air', { label: 'Air', value: 0.62 });
    G.hud.gauge('heat', { label: 'Barrels', value: 0.91, warn: true });
    G.hud.gauge('noise', { label: 'Noise', value: 0.3 });
    G.hud.gauge('tine', { label: 'Tine', value: 0.74 });
    G.hud.toast('Tone card found', { icon: 'card', sec: 60 });
    G.hud.toast('Twelve scrip, and a look', { icon: 'scrip', sec: 60 });
    settle(1);
  },
  async 'use-press'() {
    await room('dark');
    gun('key');
    G.hud.prompt('Punch in');
    settle(0.4);
    G.hud.prompt('Punch in');
  },
  async 'use-hold'() {
    await room('hall');
    gun('shutter', 5, 18);
    G.hud.prompt('Crank the shutter', 0.62);
    settle(0.4);
  },
  async 'use-locked'() {
    await room('hall');
    gun('bell', 0, 9);
    G.hud.prompt('Locked. Try the plate beside it', -1, true);
    settle(0.6);
  },
  async 'talk-line'() {
    await room('hall');
    gun('carbine');
    G.hud.objective('Tune string seven');
    G.hud.subtitle({ who: 'dunnock', name: 'Dunnock', color: '#e0b36a', text: LONG.line });
    settle();
  },
  async 'talk-radio'() {
    await room('dark');
    gun('reed', 4, 12);
    G.hud.subtitle({
      who: 'achterberg',
      name: 'Achterberg',
      color: '#a9c4e8',
      text: 'I can see you. You are the small one next to the enormous one.',
      radio: true,
    });
    settle();
  },
  async 'talk-whistle'() {
    await room('hall');
    gun('key');
    G.hud.subtitle({ who: 'fipple', name: 'Fipple', color: '#9fd8c2', text: '[two notes, falling: no]' });
    settle();
  },
  async 'talk-bark'() {
    await room('hall');
    gun('carbine');
    G.hud.subtitle({ who: 'quiet', name: 'The Quiet', color: '#7f8fd6', text: 'Excuse us. Going round, if we may.', bark: true });
    settle();
  },
  async 'talk-choice'() {
    await room('hall');
    gun('carbine');
    G.talk.choose('She is waiting, with some interest.', [
      { id: 'a', text: 'I was told you would be taller.' },
      { id: 'b', text: 'What does it do? Not the pamphlet. What does it do.' },
      {
        id: 'c',
        text: 'I have a sister who writes like you talk. She leaves the important bit until after the signature, and then she underlines it.',
      },
      { id: 'd', text: 'Say nothing.' },
    ]);
    G.talk.choice.index = 1;
    G.hud.choice(G.talk.choice);
    settle();
  },
  async 'scene-bars'() {
    await room('hall');
    G.cineCam = {};
    G.hud.letterbox(true, true);
    G.hud.subtitle({ who: 'ambry', name: 'Precentor Ambry', color: '#f5dfa8', text: 'Forty. From Sesqui. How is your mother’s chest?' });
    settle(0.6);
    G.hud.bars.progress(0.6);
    G.cineCam = null;
  },
  async 'sneak-ears'() {
    await room('hall');
    gun('key');
    const one = foe('verger', -2, -13);
    const two = foe('verger', 3, -19);
    const three = foe('hush', 1, -9);
    for (const e of [one, two, three]) e.revealed = 5;
    settle(0.1);
    const back = foe('verger', 4, 1);
    for (const e of [one, two, back]) e.foe = G.player; // not each other
    for (const [actor, level] of [
      [one, 0.6],
      [two, 0.4],
      [back, 0.35],
    ])
      G.events.emit('noticed', { actor, level });
    G.events.emit('spotted', { actor: two, target: G.player });
    settle(0.6);
    for (const e of [one, two, three]) e.revealed = 5;
    G.draw();
  },
  async 'aim-scope'() {
    await room('hall');
    gun('reed', 3, 12);
    hands(1, 'aim');
    settle(0.4);
  },
  async 'mode-turret'() {
    await room('dark');
    gun('carbine');
    G.mode = { name: 'turret', lock: true, update() {}, dispose() {} };
    G.weapons.holster(true);
    G.events.emit('mode', 'turret');
    G.hud.reticle('turret', { spread: 0.02 });
    G.hud.objective('Keep the tenders off the hull', 'Aim in front of them. {fire} fires, {aim} looks closer.');
    G.hud.gauge('heat', { label: 'Barrels', value: 0.46 });
    G.hud.gauge('tine', { label: 'Tine', value: 0.81 });
    hands(1.2);
    settle(0.4);
  },
  async 'look-click'() {
    await room('dark');
    gun('key');
    settle();
    G.hud.lookAt.hidden = false;
  },
};

// ---- menus --------------------------------------------------------------------------------------------------
const campaign = () => {
  const d = G.save.data;
  Object.assign(d, { chapter: 5, unlocked: 6, rank: 4, scrip: 312.5, tones: ['w1', 'w2', 'w4'], difficulty: 1 });
  Object.assign(d.stats, { shots: 900, hits: 460, kills: 143, deaths: 6, time: 9200 });
  d.shift = { level: 'w3', shots: 500, hits: 260, kills: 120, deaths: 4, time: 8000, breaks: 0 };
  d.at = { level: 'w6', beat: 'cell', kit: null };
  d.slips = Object.fromEntries(['w1', 'w2', 'w3', 'w4', 'w5'].map((k, i) => [k, { total: 21.5 + i * 13.25, accuracy: 0.31 + i * 0.06 }]));
};
const fresh = () => {
  G.save.data.at = null;
  G.save.data.unlocked = 0;
};
/** Put a menu up without its state being entered for real. */
async function menu(state) {
  G.manual = true;
  G.hud.show(false);
  G.setState(state);
  G.menus.real = G.real;
}
/** Let menus' own clock run on. */
function wait(sec) {
  for (let t = 0; t < sec; t += 1 / 30) {
    G.real += 1 / 30;
    G.menus.update(1 / 30);
  }
}
const TALLY = { time: 872, shots: 400, hits: 188, kills: 23, deaths: 1, breaks: 2, accuracy: 0.47 };
Object.assign(STATES, {
  async 'menu-title-new'() {
    fresh();
    await G.title();
    G.menus.drawTitle();
  },
  async 'paper-shop'() {
    await paper(async (S) => (await import('../src/ui/shop.js')).shop(S, {}));
  },
  async 'paper-board'() {
    await paper(async (S) => (await import('../src/ui/board.js')).dutyBoard(S, {}));
  },
  async 'paper-decks'() {
    await paper(async (S) => (await import('../src/ui/board.js')).decks(S, {}));
  },
  async 'paper-letter'() {
    const { default: T } = await import('../src/story/lines/w6.js');
    const long = Object.values(T)
      .map((l) => (Array.isArray(l) ? l.filter((x) => x[0] === 'post').map((x) => x[1]) : []))
      .sort((a, b) => b.join('').length - a.join('').length)[0];
    await paper(async (S) => (await import('../src/ui/board.js')).read(S, { title: 'Held post', sub: 'Tacet', sheets: [{ text: long }, { text: long }] }));
  },
  async 'menu-title'() {
    campaign();
    await G.title();
  },
  async 'menu-shift'() {
    campaign();
    await G.title();
    document.querySelectorAll('.stop')[1].click();
    wait(0.4);
    document.querySelectorAll('.stop')[1].focus();
  },
  async 'menu-pass'() {
    await G.title();
    G.menus.open('pass');
  },
  async 'menu-soon'() {
    campaign();
    await G.title();
    G.menus.soon('w3');
  },
  async 'menu-roster'() {
    campaign();
    await G.title();
    G.menus.open('roster');
  },
  async 'menu-roster-8'() {
    campaign();
    Object.assign(G.save.data, { chapter: 8, unlocked: 8, path: 'loyal' });
    await G.title();
    G.menus.open('roster');
  },
  async 'menu-settings-1'() {
    await G.title();
    G.menus.open('settings');
  },
  async 'menu-settings-2'() {
    await STATES['menu-settings-1']();
    document.querySelectorAll('.se-tab')[1].click();
  },
  async 'menu-settings-3'() {
    await STATES['menu-settings-1']();
    document.querySelectorAll('.se-tab')[2].click();
  },
  async 'menu-settings-4'() {
    campaign();
    await STATES['menu-settings-1']();
    document.querySelectorAll('.se-tab')[3].click();
  },
  async 'menu-settings-5'() {
    await STATES['menu-settings-1']();
    document.querySelectorAll('.se-tab')[4].click();
  },
  async 'menu-credits'() {
    await G.title();
    G.menus.open('credits');
  },
  async 'load-watch'() {
    await menu('loading');
    const { LEVELS } = await import('/src/levels/index.js');
    G.menus.loading(LEVELS.w3, {});
    G.menus.progress(0.6, 'Hanging lamps');
  },
  async 'load-visit'() {
    await menu('loading');
    const { LEVELS } = await import('/src/levels/index.js');
    G.menus.loading(LEVELS.w8, { tour: true });
    G.menus.progress(0.2, 'Mixing paint');
  },
  async 'load-failed'() {
    await menu('loading');
    const { LEVELS } = await import('/src/levels/index.js');
    G.menus.failed(LEVELS.w2, () => {});
  },
  async 'stop-pause'() {
    await room('hall');
    campaign();
    G.hud.objective(LONG.duty, LONG.note);
    settle(0.3);
    G.pause();
  },
  async 'stop-pause-tour'() {
    await room('dark');
    G.touring = true;
    settle(0.3);
    G.pause();
    G.touring = false;
  },
  async 'stop-dead'() {
    await room('hall');
    campaign();
    settle(0.2);
    G.setState('dead');
    G.menus.real = G.real;
    G.menus.dead({ kind: 'hush' });
    wait(1.6);
    G.draw();
  },
  async 'slip-printing'() {
    await room('hall');
    campaign();
    await menu('slip');
    G.menus.slip({ level: 'w1', watch: 1, tally: TALLY, rank: 1, promoted: true, notes: [['Tip, from Pell', 2]] });
    wait(2.6);
  },
  async 'slip-done'() {
    await STATES['slip-printing']();
    wait(6);
  },
  /** The slip after an ending: shown and not kept. */
  async 'slip-ending'() {
    await menu('slip');
    campaign();
    const d = G.save.data;
    Object.assign(d, { chapter: 8, unlocked: 8 });
    d.slips.w8 = undefined;
    const before = JSON.stringify([d.scrip, d.slips]);
    G.menus.slip({ level: 'w8', watch: 8, ending: 'mute', tally: TALLY, rank: 5, promoted: false });
    wait(9);
    if (JSON.stringify([d.scrip, d.slips]) !== before) console.error('the ending was banked');
  },
  async 'slip-end-strike'() {
    await foot('strike');
  },
  async 'slip-end-mute'() {
    await foot('mute');
  },
  async 'slip-score'() {
    await room('hall');
    await menu('slip');
    const lines = [
      ['Boats sent home', 31],
      ['Best run', 9],
      ['Barrels overheated', 2],
    ];
    G.menus.card({ title: 'Battery practice', score: 4210, unit: 'points', best: 4210, record: true, pay: 40, medal: 'Silver', lines });
  },
});

/** The last page of the programme after this ending. */
async function foot(ending) {
  await menu('slip');
  G.menus.credits({ ending });
  const roll = document.querySelector('.cr-roll');
  roll.scrollTop = roll.scrollHeight;
  roll.dispatchEvent(new Event('wheel'));
}

export const names = () => Object.keys(STATES);
export async function show(name, over) {
  if (over) ROOMS.hall = ROOMS[over] || ROOMS.hall;
  await new Promise((r) => requestAnimationFrame(r));
  const note = await STATES[name]();
  if (G.menus.top) wait(0.5); // for what a form sees to a moment later, such as "More below"
  return note;
}
/** Run every one-off movement to its end, so a picture never catches one half way. */
export function still() {
  for (const a of document.getAnimations()) {
    const n = a.effect?.getComputedTiming().iterations;
    if (n !== Infinity) a.finish();
  }
}

/** Pieces of the HUD that lie across each other or hang off the window. */
export function overlaps() {
  const root = document.querySelector('.menu:not([hidden])') || document;
  const list = [
    ...root.querySelectorAll(
      '.h-dial, .gauge, .r-plate, .r-disc, .c-strip, .duty, .h-hint .card, .chit, .h-timer, .jamb, .boss-n, .cap, .ask-row, .pr-text, .tb, .stop, .stub, .c-slide, .c-box, .c-pick, .se-say, .se-tab, .ky-row, .ps-row, .ro-row, .wordmark, .band-say, .tp-full, .in-stamp, .in-line, .tk-main > *, .load-tip',
    ),
  ];
  const seen = list
    .map((e) => ({ e, r: e.getBoundingClientRect(), n: e.className.baseVal ?? e.className }))
    .filter(({ e, r }) => r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity !== '0');
  const out = [];
  for (const e of root.querySelectorAll('.jp-rows, .ps-list, .ro-list, .se-pane, .duty-card'))
    if (e.scrollHeight - e.clientHeight > 2) out.push(`${e.className} scrolls by ${e.scrollHeight - e.clientHeight}`);
  for (const { r, n } of seen)
    if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`${n} off the window`);
  for (let i = 0; i < seen.length; i++)
    for (let j = i + 1; j < seen.length; j++) {
      const a = seen[i].r;
      const b = seen[j].r;
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 3 && h > 3 && !seen[i].e.contains(seen[j].e) && !seen[j].e.contains(seen[i].e))
        out.push(`${seen[i].n} x ${seen[j].n} (${Math.round(w)}x${Math.round(h)})`);
    }
  return out;
}
export { gun, hands, room, settle };
