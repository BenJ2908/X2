// Everything in the Great that does something when you press it, except the lift to work (home.js) and people (talk.js).
// None of it has to be done. Each thing is one small function below, in the order you would come across them.
import * as THREE from 'three';
import { addUse } from '../../world/script.js';
import { layGun } from '../../actors/pickups.js';
import { UPGRADES } from '../../actors/weapons.js';
import { CROSSWORD, LIFT, LOST, PAPERS, TANNOY, forWatch } from '../../story/notices.js';
import { teller } from '../../story/say.js';
import T from '../../story/lines/hub.js';
import { asSheet, decks, dutyBoard, JOBS, read, slips } from '../../ui/board.js';
import { issued, shop } from '../../ui/shop.js';
import { LEVELS } from '../index.js';
import { sitDown } from './organ.js';
import { floorOf } from './lifts.js';
import { still } from './moving.js';
import { lookOut } from './glass.js';
import { upTo } from './tonight.js';
import { KEEPSAKES } from './words.js';

export function things(S, L) {
  const free = () => !S.G.mode && !S.G.player.frozen && !S.G.talk.choice;
  /** Something to press. f: a frame or a point; out: how far out from it to look, along the frame's own z. */
  const press = (f, label, fn, o = {}) => {
    const q = f.q || [0, 0, 0, 1];
    const out = o.out || 0;
    const z = { x: 2 * (q[0] * q[2] + q[3] * q[1]), y: 2 * (q[1] * q[2] - q[3] * q[0]), z: 1 - 2 * (q[0] * q[0] + q[1] * q[1]) };
    return addUse(L, {
      pos: { x: f.x + z.x * out, y: f.y + z.y * out + (o.up || 0), z: f.z + z.z * out },
      reach: 2.4,
      cone: 0.86,
      when: free,
      label,
      fn,
      thru: true,
      ...o,
    });
  };
  bunk(S, L, press);
  counter(S, L);
  papers(S, L, press);
  lifts(S, L, press);
  workbench(S, L, press);
  odds(S, L, press);
}

// ---- your own room ------------------------------------------------------------------------------------------------------
function bunk(S, L, press) {
  const { G } = S;
  const { n } = L.tonight;
  const B = L.F.bunk;
  const letter = T[`letter_${n}`];
  if (letter) {
    const post = still(L, B.letter, (mb) =>
      mb.box('cloth', { at: [0.02, 0, -0.01], rot: [0, 0, -0.2], size: [0.012, 0.19, 0.14], tint: 'ivory', bevel: 0 }),
    );
    post.visible = !L.heard.has('letter');
    const u = press(
      B.letter,
      () => (L.heard.has('letter') ? 'Read it again' : 'A letter from home'),
      async () => {
        L.heard.add('letter');
        post.visible = false;
        G.audio.play('paper', { at: B.letter });
        u.off = true;
        await S.talk(letter);
        u.off = false;
      },
      { reach: 2, out: 0.08, up: 0.06 },
    );
  }
  const old = slips(G);
  const pin = B.board.items[0];
  if (pin && old.length)
    press(
      pin,
      old.length > 1 ? 'Your old pay slips' : 'Your first pay slip',
      () =>
        read(S, { title: old.length > 1 ? 'Pay, so far' : 'Your first pay', sub: 'Kept', sheets: old, at: old.length - 1, back: 'Pin it back up' }),
      { out: 0.1 },
    );
  for (const [k, f] of Object.entries(B.things)) press(f, KEEPSAKES[k][0], () => S.hint(KEEPSAKES[k][1], 5), { reach: 1.8, cone: 0.95 });
  const bed = B.bed.berths[0];
  press(bed, 'Have a lie down', () => sleep(S, L), { hold: 0.6, up: 0.1, reach: 2.2 });
}
/** Nothing is waiting and nothing is missed: the tram goes round, and the clock with it. */
async function sleep(S, L) {
  const P = S.G.player;
  P.frozen = true;
  S.sound('footlocker', L.F.bunk.letter, { gain: 0.5 });
  await S.fade(1, 0.9);
  S.sound('snore', null, { gain: 0.5 });
  await S.wait(2.6);
  L.H.tram.t = (L.H.tram.t + 31) % 74;
  S.sound('wake', null, { gain: 0.6 });
  P.frozen = false;
  await S.fade(0, 1.4);
  const nap = (L.naps = (L.naps || 0) + 1);
  S.hint(NAPS[(nap - 1) % NAPS.length], 5);
}
const NAPS = [
  'You slept. The Great did not notice, and it is still today.',
  'You slept again. The tram has been round twice.',
  'You have now slept more than anybody on this corridor.',
];

// ---- Pell ---------------------------------------------------------------------------------------------------------------
/** She does the talking (talk.js); this is what is under the counter. */
function counter(S, L) {
  L.shop = () => {
    const { pell } = L.who;
    return shop(S, {
      pell,
      visitor: L.tonight.visitor,
      view: { eye: [-6.35, 1.58, -44.75], at: [-8.4, 1.36, -46.75], fov: 50 },
      bought: (id, k) => S.toast(`${UPGRADES[id].tiers[k - 1].name}. The workbench is by the lifts`),
    });
  };
}

// ---- paper --------------------------------------------------------------------------------------------------------------
function papers(S, L, press) {
  const { G } = S;
  const { n, path, visitor } = L.tonight;
  const { F } = L;
  const duty = async () => {
    const id = await dutyBoard(S, { visitor });
    if (id) await away(S, L, () => G.sideJob(JOBS[id].level, JOBS[id].job));
  };
  press({ x: 7.6, y: 1.5, z: -0.3 }, 'The duty board', duty, { reach: 2.8, cone: 0.8 });
  const pinned = upTo(PAPERS, n, path).slice(0, 7).map(asSheet);
  press({ x: -7.55, y: 1.6, z: -0.3 }, 'Read the notices', () => read(S, { title: 'Notices', sub: 'Please do not add your own', sheets: pinned }), {
    reach: 2.8,
    cone: 0.8,
  });

  // lost property, on its own list
  const lost = upTo(LOST, n, path).slice(0, 9);
  press(F.lost.list, 'What has been handed in', () =>
    read(S, {
      title: 'Lost property', sub: 'Most of it is gloves', back: 'None of it is mine',
      sheets: [{ text: lost, foot: 'Owners may collect between nine and ten. The clock is with the mender.' }],
    }), { out: 0.1, reach: 2.6 }); // prettier-ignore
  crossword(S, L, press);
}
/** One clue is left every day, and everybody has the wrong answer to it. */
function crossword(S, L, press) {
  const [clue, right, wrong] = CROSSWORD[L.tonight.n];
  const f = L.F.kiosk.counter;
  const u = press(
    { x: f.x, y: f.y + 0.1, z: f.z + 0.5 },
    () => (L.heard.has('crossword') ? 'The crossword. It is finished' : 'The crossword, all but one'),
    async () => {
      if (L.heard.has('crossword')) return S.hint('It is finished. It is still wrong in the corner, but that was not you.', 4);
      u.off = true;
      const options = [right, wrong].filter((w, i, a) => w && a.indexOf(w) === i).map((w) => ({ id: w, text: w }));
      if (options.length > 1 && L.tonight.n % 2) options.reverse();
      const said = await S.choose(clue, options);
      S.sound('page');
      if (said === right) L.heard.add('crossword');
      S.hint(said === right ? 'It fits. Nobody had thought of that.' : 'It fits if you write the last letter small.', 4);
      u.off = false;
    },
  );
}
/** Leave the hall for somewhere else, in the dark. */
async function away(S, L, go) {
  S.G.player.frozen = true;
  await S.fade(1, 0.6);
  return go();
}

// ---- the other two lifts ----------------------------------------------------------------------------------------------------
function lifts(S, L, press) {
  const { G } = S;
  const d = G.save.data;
  const no = teller(
    S,
    LIFT.locked.map((t) => ['tannoy', t]),
    0,
    true,
  );
  const ride = async (i, id) => {
    if (!id) return;
    L.H.lifts.send(i, floorOf(id));
    G.audio.play('lift_run', { at: L.F.lifts[i].door });
    await away(S, L, () => G.tour(id));
  };
  const shut = (i) => {
    G.audio.play('denied', { at: L.F.lifts[i].call });
    no();
  };
  press(L.F.lifts[0].call, 'Other decks', async () => ride(0, await decks(S, { locked: LIFT.locked })), { out: 0.06 });
  const upstairs = () => d.chapter >= 5 && !LEVELS.w5.soon && !L.tonight.visitor;
  press(
    L.F.lifts[2].call,
    () => (upstairs() ? 'To the Console' : 'Call the lift'),
    () => (upstairs() ? ride(2, 'w5') : shut(2)),
    { out: 0.06 },
  );
}

// ---- the workbench --------------------------------------------------------------------------------------------------------------
/** Your guns, laid out properly, and whatever you have bought from Pell to be fitted to them. */
function workbench(S, L, press) {
  const { G } = S;
  const d = G.save.data;
  const { mat } = L.F.shops.workbench;
  layOut(G, L, mat, G.weapons.snapshot().list.slice(0, 4));
  const bag = () => (d.flags.bag ||= []);
  /** What the next thing in the bag is called: the last one fitted counts back from how many you own. */
  const part = () => {
    const [id] = bag();
    const same = bag().filter((q) => q === id).length;
    return UPGRADES[id].tiers[(d.up[id] | 0) - same];
  };
  press(
    mat,
    () => (bag().length ? `Fit it: ${part().name}` : 'See to your things'),
    async () => {
      if (!bag().length) return read(S, { title: 'Yours', sub: 'The workbench', sheets: [{ rows: fitted(G) }], back: 'Leave it all as it is' });
      const p = part();
      bag().shift();
      G.save.write();
      G.audio.play('upgrade', { at: mat });
      G.fx?.sparks?.({ x: mat.x, y: mat.y + 0.08, z: mat.z }, { x: -0.3, y: 1, z: 0 }, 10);
      S.toast(`${p.name}, fitted. The range is through the green door`);
      return null;
    },
    { hold: 0.5, up: 0.06, reach: 2.6, cone: 0.8 },
  );
}
/** On their sides on the mat, barrels to the left, each with its middle in the middle of its place. */
function layOut(G, L, mat, list) {
  const hall = L.cells.get('hall').group;
  const box = new THREE.Box3();
  list.forEach((kind, i) => {
    const row = list.length > 2 ? (i >> 1 ? 0.125 : -0.125) : 0;
    const x = mat.x + row;
    const z = mat.z + (list.length > 1 ? ((i & 1) - 0.5) * 0.76 : 0);
    const g = layGun(G, kind, { x, y: mat.y + 0.03, z, yaw: 0, roll: -Math.PI / 2 }, { give: false });
    g.use.remove();
    hall.add(g.root);
    g.root.updateMatrixWorld();
    box.setFromObject(g.root);
    g.root.position.x += x - (box.min.x + box.max.x) / 2;
    g.root.position.z += z - (box.min.z + box.max.z) / 2;
    g.root.position.y += mat.y + 0.002 - box.min.y;
  });
}
/** One line for each thing you carry, and the last thing done to it. */
function fitted(G) {
  const have = issued(G);
  return Object.entries(UPGRADES).filter(([id]) => have.has(id)).map(([id, u]) => {
    const n = G.save.data.up[id] | 0;
    return [u.name, n ? u.tiers.slice(0, n).map((t) => t.name).join(', ') : 'As issued'];
  }); // prettier-ignore
}

// ---- everything else ----------------------------------------------------------------------------------------------------------------
function odds(S, L, press) {
  const { G } = S;
  const { F } = L;
  const { n } = L.tonight;
  const K = F.organ.keys;
  press({ x: K[18].x + 0.12, y: K[18].y + 0.08, z: K[18].z }, 'Play the organ', () => sitDown(S, L), { reach: 2.4, cone: 0.8 });

  const eye = F.telescope.eye;
  press(
    eye,
    'Look through the telescope',
    () => {
      if (n < 4 || n === 7) return lookOut(S, L);
      return S.hint('You have a very good view of the back of a curtain.', 4);
    },
    { reach: 2.2, cone: 0.8 },
  );

  // it always leaves in nine minutes
  press(
    { x: F.tram.gate.x - 0.25, y: 1.2, z: F.tram.gate.z },
    'Ask about the tram',
    () => {
      G.audio.play('tannoy_chime', { vol: 0.5 });
      S.bark('tannoy', TANNOY[0][1]);
    },
    { reach: 2.6, cone: 0.8 },
  );
}

// ---- what is in the air ------------------------------------------------------------------------------------------------------------
/** Announcements, and things said in passing, seldom enough to be listened to. */
export class Airs {
  constructor(S, L) {
    this.S = S;
    this.L = L;
    const { n, path } = L.tonight;
    this.news = [...forWatch(TANNOY, n, path)];
    this.chat = [...(T[`chatter_${n}`] || [])];
    this.t = 38;
    this.turn = 0;
    L.add(this);
  }
  update(dt) {
    const { G } = this.S;
    if (G.mode || G.talk.now || G.talk.choice || G.player.frozen) return;
    if ((this.t -= dt) > 0) return;
    this.t = 46;
    const list = this.turn++ % 2 ? this.news : this.chat.length ? this.chat : this.news;
    if (!list.length) return;
    const q = list.shift();
    if (typeof q === 'string') {
      G.audio.play('tannoy_chime', { vol: 0.4 });
      this.S.bark('tannoy', q);
    } else if (this._near()) this.S.bark(...q);
    else list.unshift(q);
  }
  /** Something said in passing needs somebody to pass. */
  _near() {
    const p = this.S.G.player.pos;
    return this.L.crowd.some((c) => c.pos && Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 6);
  }
}
