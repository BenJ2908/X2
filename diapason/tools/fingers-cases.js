// Runs in the page, in both engines: what a finger should do to everything that can be pressed while playing.
const G = window.diapason;
const clicks = (window.clicks = []);
addEventListener(
  'click',
  (e) => clicks.push(String(e.target.closest('button')?.className || e.target.className?.baseVal || e.target.className || e.target.tagName)),
  true,
);
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 15000) => {
  const t = performance.now();
  while (!f()) {
    if (performance.now() - t > ms) return false;
    await nap(50);
  }
  return true;
};
const seen = (q) =>
  [...document.querySelectorAll(q)].filter(
    (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05,
  );
const at = (x, y, e) => {
  const top = document.elementFromPoint(x, y);
  return {
    at: [x, y],
    clear: !e || e === top || e.contains(top),
    top: top ? `${top.tagName}.${top.className?.baseVal ?? top.className}` : 'nothing',
  };
};
const spot = (e) => {
  if (!e) return { no: true };
  const r = e.getBoundingClientRect();
  return at(r.x + r.width / 2, r.y + r.height / 2, e);
};
const word = (t, q = 'button') => seen(q).find((e) => e.textContent.includes(t));
const flat = (p) => {
  const cam = G.engine.camera;
  cam.updateMatrixWorld(true);
  const v = cam.position.clone();
  Array.isArray(p) ? v.fromArray(p) : v.copy(p);
  v.project(cam);
  return at((v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight);
};
const live = () => {
  G.manual = false;
  G.engine.adaptive = false;
  G.draw = () => {};
  G.input.setDevice('touch');
  G.touch.refresh();
  clicks.length = 0;
};
let UI;
const show = async (s) => {
  UI ||= await import('/tools/ui-states.js');
  G.engine.adaptive = false;
  await UI.show(s);
  live();
};
const I = G.input;
const has = (a) => [...I.held.values()].includes(a);
G.events.on(
  'died',
  (h) =>
    (window.died = `${JSON.stringify(h, (k, v) => (k && v && typeof v === 'object' ? v.kind || v.name || [v.x, v.y, v.z].map((q) => +(+q).toFixed(1)).join() : v))} at ${G.player.pos.toArray().map((v) => v.toFixed(1))}`),
);
const S = () => G.level.script;
const gone = () => !G.mode || `still in it (${document.querySelectorAll('.ct-strip').length} strips, state ${G.state})`;
const L = (window.FINGERS = []);
const add = (group, name, o) => L.push({ group, name, ...o });
for (const ms of [15, 60, 400, 1500]) {
  add('ui', `break button, finger down for ${ms} ms`, {
    hold: ms,
    prep: () => show('play-calm'),
    where: () => spot(seen('.tb-pause')[0]),
    after: () => (G.state === 'pause' && !clicks.length) || `state ${G.state}, clicks: ${clicks}`,
  });
  add('ui', '  and "Back to work" in the menu', {
    wait: 1200,
    prep: async () => {
      await nap(500);
      clicks.length = 0;
    },
    where: () => spot(word('Back to work') || word('Back')),
    after: () => G.state === 'play' || `state ${G.state}, clicks: ${clicks}`,
  });
}
for (const a of ['fire', 'aim', 'reload', 'ring', 'grenade', 'jump', 'crouch', 'melee', 'next'])
  add('ui', `thumb button ${a}`, {
    hold: 200,
    prep: () => show(a === 'reload' ? 'play-dark' : 'play-calm'),
    where: () => spot(seen('.tb-' + a)[0]),
    during: () => has(a) || `not held: ${[...I.held.values()]}`,
    after: () => (a === 'aim' ? has(a) : !has(a)) || 'wrong after letting go',
  });
add('ui', 'skip, in a scene', {
  hold: 200,
  prep: () => show('scene-bars'),
  where: () => spot(seen('.bar-skip')[0]),
  during: () => I.down('skip') || 'not held',
  after: () => !I.down('skip') || 'stays down',
});
add('ui', 'second answer of a choice', {
  prep: async () => {
    await show('talk-choice');
    window.picked = null;
    const was = G.talk.pick;
    G.talk.pick = function (i) {
      window.picked = i;
      return was.call(this, i);
    };
  },
  where: () => spot(seen('.ask-row')[1]),
  after: () => (window.picked === 1 && !G.talk.choice) || `picked ${window.picked}`,
});
const bar = async () => {
  await show('play-calm');
  const { strip } = await import('/src/ui/counter.js');
  window.got = [];
  document.querySelectorAll('.ct-strip').forEach((e) => e.remove());
  strip(G, { mouse: ['Look about'], touch: ['Look about'] }, 'Step back', () => got.push('back'), { text: 'Nearer', go: () => got.push('nearer') });
};
add('ui', 'strip along the bottom, "Nearer"', {
  prep: bar,
  where: () => spot(word('Nearer')),
  after: () => String(got) === 'nearer' || `got: ${got}`,
});
add('ui', 'strip along the bottom, "Step back"', {
  prep: bar,
  where: () => spot(word('Step back')),
  after: () => (document.querySelectorAll('.ct-strip').forEach((e) => e.remove()), String(got) === 'back' || `got: ${got}`),
});
add('ui', '"Step back" of toy.js', {
  prep: async () => {
    await show('play-calm');
    const { stepBack } = await import('/src/levels/w5/toy.js');
    window.got = [];
    window.btn = stepBack(G, () => got.push('back'));
  },
  where: () => spot(btn),
  after: () => (btn.remove(), String(got) === 'back' || `got: ${got}`),
});
for (const [n, w] of [
  ['stop-dead', /Back|again|up/i],
  ['slip-done', /./],
  ['slip-score', /./],
  ['stop-pause', /Back to work|Back/],
])
  add('ui', `screen ${n}`, {
    prep: async () => {
      G.deadT = 0;
      await show(n);
      await nap(2600);
      clicks.length = 0;
      window.old = G.menus.top;
    },
    where: () => spot(seen('.menu button:not([disabled])').find((e) => w.test(e.textContent) && !/Settings|quit|Title/i.test(e.textContent))),
    wait: 900,
    after: () =>
      (clicks.length > 0 && (G.menus.top !== old || G.state !== 'pause')) || `clicks ${clicks}, screen ${G.menus.top?.name}, state ${G.state}`,
  });
// ---- the real rooms
const enter = (id, tour) => async () => {
  G.engine.mats.gen.size = 64;
  G.manual = true;
  G.engine.adaptive = false;
  await (tour ? G.tour(id) : G.goto(id));
  if (id === 'w2') G.player.spawn(G.level.marks.get('lift'));
  live();
  await until(() => G.state === 'play' && !G.opening, 60000);
  await nap(2500);
};
const open = (name, o) => async () => {
  live();
  if (G.mode) {
    G.mode.finish?.();
    await until(() => !G.mode, 4000);
  }
  void S().mode(name, typeof o === 'function' ? o() : o);
  await until(() => G.mode, 5000);
  await nap(1700);
};
add('hub', 'the Great opens', { prep: enter('hub'), where: () => at(5, 5), after: () => G.state === 'play' || G.state });
add('hub', 'Pell: a row', {
  prep: async () => {
    live();
    void G.level.shop();
    await until(() => seen('.ct-row').length, 6000);
    await nap(900);
    window.was = document.querySelector('.ct-say')?.textContent;
  },
  where: () => spot(seen('.ct-row:not([disabled])')[0]),
  after: () => document.querySelector('.ct-say')?.textContent !== was || clicks.length > 0 || 'nothing happened',
});
add('hub', 'Pell: leave', { prep: () => {}, where: () => spot(seen('.ct-leave')[0]), wait: 1500, after: gone });
add('hub', 'duty board: leave', {
  prep: async () => {
    live();
    const { dutyBoard } = await import('/src/ui/board.js');
    window.board = 0;
    void dutyBoard(S(), { visitor: false }).then((v) => (window.board = v ?? 'put down'));
    await until(() => seen('.ct-leave').length, 6000);
    await nap(900);
  },
  where: () => spot(seen('.ct-leave')[0]),
  wait: 1500,
  after: () => (window.board === 'put down' && !G.mode) || `board: ${window.board}, mode ${!!G.mode}`,
});
const dir = () => G.engine.camera.getWorldDirection(G.engine.camera.position.clone());
const atBoard = async () => {
  live();
  if (G.menus.top) {
    G.mode?.finish?.();
    await until(() => !G.mode, 4000);
  }
  G.player.spawn({ x: 7.6, y: 0, z: -1.9, yaw: Math.PI });
  await until(() => G.player.focus, 6000);
  await nap(700);
};
const sheet = () => (G.mode?.name === 'counter' && !!G.menus.top) || `focus ${!!G.player.focus}, mode ${G.mode?.name}, held ${[...I.held.values()]}`;
add('hub', 'the duty board, by the thumb button', { hold: 250, prep: atBoard, where: () => spot(seen('.tb-use')[0]), wait: 1300, after: sheet });
add('hub', 'the duty board, by the prompt itself', { hold: 250, prep: atBoard, where: () => spot(seen('.h-prompt')[0]), wait: 1300, after: sheet });
add('hub', '  and put it down', { prep: () => nap(600), where: () => spot(seen('.ct-leave')[0]), wait: 1500, after: gone });
add('hub', 'telescope: a finger looks about', {
  drag: [-220, 0],
  prep: async () => {
    await open('glass', () => ({ eye: G.level.F.telescope.eye }))();
    window.d0 = dir();
    window.f0 = G.engine.camera.fov;
  },
  where: () => at(innerWidth * 0.5, innerHeight * 0.4),
  wait: 900,
  after: () =>
    dir().angleTo(d0) > 0.02 ||
    `the view turned by ${dir().angleTo(d0).toFixed(3)} rad; the finger met ${at(innerWidth * 0.5, innerHeight * 0.4).top}, touch layer hidden: ${G.touch.el.hidden}`,
});
add('hub', 'telescope: "Nearer"', {
  prep: () => (window.f0 = G.engine.camera.fov),
  where: () => spot(word('Nearer')),
  wait: 1500,
  after: () => G.engine.camera.fov < f0 - 2 || `field of view ${f0.toFixed(1)} to ${G.engine.camera.fov.toFixed(1)}`,
});
add('hub', 'telescope: "Step back"', { prep: () => {}, where: () => spot(word('Step back')), wait: 1200, after: gone });
const keys = async () => {
  await open('practice', () => ({ organ: G.level.H.organ }))();
  window.org = G.level.H.organ;
  window.held = [];
  if (!org.heard) {
    org.heard = org.hold;
    org.hold = function (id, k) {
      held.push(k);
      return org.heard.call(this, id, k);
    };
  }
  held.length = 0;
};
add('hub', 'practice organ: one key', {
  hold: 300,
  prep: keys,
  where: () => {
    const k = org.F.keys.find((q, i) => i > 13 && !q.black);
    return flat([k.x + org.toward.x * 0.1, k.y, k.z + org.toward.z * 0.1]);
  },
  during: () => held.some((k) => k >= 0) || `no key: ${held}`,
  after: () => held.at(-1) === -1 || `not let go: ${held}`,
});
add('hub', 'practice organ: sliding along the keys', {
  drag: [150, 0],
  prep: () => (held.length = 0),
  where: () => {
    const k = org.F.keys.find((q, i) => i > 13 && !q.black);
    return flat([k.x + org.toward.x * 0.1, k.y, k.z + org.toward.z * 0.1]);
  },
  after: () => (new Set(held).size > 3 && held.at(-1) === -1) || `keys: ${held}`,
});
add('hub', 'practice organ: "Get up"', { prep: () => {}, where: () => spot(word('Get up')), wait: 1500, after: gone });
add('w5', 'the Console opens', { prep: enter('w5', true), where: () => at(5, 5), after: () => G.state === 'play' || G.state });
for (const n of ['wind5', 'plot5', 'signals5', 'helm5', 'organ5', 'chair5'])
  add('w5', `${n}: "Step back"`, {
    prep: open(n, { intro: Promise.resolve(), free: true }),
    where: () => spot(word('Step back', '.h-step')),
    wait: 2200,
    after: gone,
  });
add('w2', 'the Hangar opens', { prep: enter('w2', true), where: () => at(5, 5), after: () => G.state === 'play' || `${G.state}: ${window.died}` });
const W2 = () => G.level.w2;
add('w2', 'wind-chest: a pipe turns', {
  prep: async () => {
    await open('valves', () => ({ cabinet: W2().chest, leave: true }))();
    await nap(900);
    window.t0 = W2().chest.board.turns;
  },
  where: () => {
    const t = G.mode.cur.targets.find((q) => q.id === 'fit' && !q.off && !q.f?.c?.rust);
    return t ? flat(t.at) : { no: true };
  },
  wait: 700,
  after: () => W2().chest.board.turns > t0 || `turns ${t0} to ${W2().chest.board.turns}`,
});
add('w2', 'wind-chest: a way out', { prep: () => {}, where: () => spot(word('Step back')), wait: 2200, after: gone });
add('w2', 'crane: "Step back"', {
  prep: async () => {
    if (G.mode) {
      I.press('crouch', true, 'x');
      await nap(300);
      I.press('crouch', false, 'x');
      await until(() => !G.mode, 6000);
    }
    await open('crane', () => ({ crane: W2().crane, booth: 'booth', free: true, helper: null, leave: true }))();
  },
  where: () => spot(word('Step back')),
  wait: 2600,
  after: gone,
});
window.readyFingers = true;
