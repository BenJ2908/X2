// Battery Six by itself: a lit gun-house on the outer tine, and every script the gun knows.
//   node tools/play.mjs --mod ../../tools/turretroom.js --beat moths --tier low --size 960x540 --sheet /tmp/x.png
//   node tools/play.mjs --mod ../../tools/turretroom.js --job survival
//   node tools/shot.mjs --mod ../tools/turretroom.js --cam room:3.4,1.7,3.6,0.7,0.12,78 --cam gun:-3,3.6,4,-0.6,-0.1,60
import { makeBackdrop, sunIn } from '../src/gfx/backdrop.js';
import { Battery } from '../src/modes/turret/battery.js';
import { gunHouse } from '../src/modes/turret/house.js';

/**
 * What there is to talk about, for reading in the log. `window.snapOn = { peel: 1.2 }` (through --eval) takes a picture for
 * the contact sheet 1.2 seconds after each event of that name; a list takes several.
 */
const hear = (name, info = {}) => {
  const G = globalThis.diapason;
  (globalThis.gunlog ||= []).push([G?.time || 0, name, info]);
  for (const s of [globalThis.snapOn?.[name] ?? []].flat()) (globalThis.snaps ||= []).push((G?.time || 0) + s);
  // `window.handsOff = true`: nobody fires, to see what happens to people who do not
  if (name === 'seated' && globalThis.handsOff) G.mode.auto = () => {};
  globalThis.onGun?.(name, info, G.mode?.T);
  if (['hit', 'peel', 'glint', 'enter', 'swallow'].includes(name)) return;
  const text = JSON.stringify(info, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v?.isVector3 ? undefined : v));
  console.log(`[gun ${(G?.time || 0).toFixed(1)}] ${name} ${text}`);
};
/** The play tool takes a picture when the clock passes window.snapAt: hand it our list one at a time. */
const snaps = {
  update() {
    const q = globalThis.snaps;
    if (!q?.length || globalThis.snapAt) return;
    q.sort((a, c) => a - c);
    globalThis.snapAt = q.shift();
  },
  dispose() {},
};
const beat = (id, o) => ({
  id,
  at: 'foot',
  async run(S, L) {
    const before = L.scene.children.length;
    const r = await S.mode('turret', { house: L.six, onEvent: hear, ...o });
    console.log('[gun] result', id, JSON.stringify(r));
    globalThis.result = r;
    if (L.scene.children.length !== before) console.warn('LEFT BEHIND in the scene:', L.scene.children.length - before);
    await S.wait(0.5);
    S.end?.({ next: null });
  },
});

export default {
  id: 'turretroom',
  title: 'Battery Six',
  start: 'foot',
  ambient: [0.05, 0.042, 0.038],
  sky: [[0.62, 0.42, 0.33], [0.2, 0.12, 0.1]], // prettier-ignore
  sunShadow: { dir: sunIn('battery'), color: [1, 0.82, 0.58], power: 2.5, radius: 10 },
  music: 'calm',
  build(b, L) {
    L.backdrop = makeBackdrop(L.G, L, { view: 'battery' });
    const h = gunHouse(b, L, { door: 'blind' });
    L.mark('foot', ...h.foot);
  },
  async setup(S, L) {
    L.six = window.six = new Battery(L, { rest: true });
    L.add(snaps);
  },
  beats: [
    beat('drill', { waves: 'drill', lesson: true }),
    beat('moths', { waves: 'moths' }),
    beat('bombers', { waves: 'bombers' }),
    beat('tenders', { waves: 'tenders' }),
    beat('rest', { waves: 'rest' }),
    beat('alone', { waves: 'drill', house: null }),
    {
      // sits down, is thrown out half way, and sits down again: nothing may be left behind
      id: 'interrupt',
      at: 'foot',
      async run(S, L) {
        const n = (globalThis.interrupts = (globalThis.interrupts || 0) + 1);
        const p = S.mode('turret', { house: L.six, waves: n < 3 ? ['moths', 'rest'] : 'drill', onEvent: hear });
        if (n < 3) {
          await S.wait(n === 1 ? 7 : 0.4);
          setTimeout(() => S.G.restart(), 0);
          return new Promise(() => {});
        }
        await p;
        S.end?.({ next: null });
      },
    },
  ],
  jobs: {
    async survival(S, L) {
      const r = await S.mode('turret', { house: L.six, survival: true, onEvent: hear });
      console.log('[gun] result survival', JSON.stringify(r));
      S.jobDone({ score: r.score, note: `${r.wave} waves`, won: true });
    },
  },
  /** For tools/shot.mjs: the room with nobody in it. `fire()` and `turn(yaw, pitch)` work the gun. */
  async lab(G, L) {
    const six = (L.six = new Battery(L, { rest: false }));
    window.six = six;
    window.turn = (yaw, pitch) => {
      six.mount.aim(yaw, pitch);
      for (let i = 0; i < 240; i++) six.mount.step(1 / 60);
    };
  },
};
