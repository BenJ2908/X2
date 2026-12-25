// Test level for the front-of-house decks. Pick what to build with a query on the module path:
//   node tools/shot.mjs --mod "../tools/frontroom.js?room=bridge" --out /tmp/x --tier low --cam door:0,5.7,25,0,-0.05
// rooms: hub (the whole concourse, &n= Watches finished), great, shops, board, bridge, crew, swatch. &sky=card for a quick painted sky.
import * as THREE from 'three';
import { ModelBuilder } from '../src/gfx/builder.js';
import { Plan } from '../src/gfx/kit.js';
import { buildBridge } from '../src/gfx/decks/front/bridge.js';
import '../src/gfx/decks/front/console.js';
import { grandStair, medallion, mezzanine } from '../src/gfx/decks/front/hall.js';
import { concourse } from '../src/gfx/decks/front/great.js';
import { FlapBoard } from '../src/gfx/decks/front/flaps.js';
import { shopfront } from '../src/gfx/decks/front/shops.js';
import { makeShip } from '../src/gfx/ships.js';
import { board as boardText, DRAWINGS, DUTY, LOST, MENU, PAPERS, POSTERS } from '../src/story/notices.js';
import { antechamber } from '../src/gfx/decks/front/decor.js';
import '../src/gfx/decks/front/crew.js';
import * as C from '../src/gfx/decks/front/crewprops.js';
import { corkBoard } from '../src/gfx/decks/front/furniture.js';
import { departureBoard, hallClock } from '../src/gfx/decks/front/station.js';
import { basket, suitcase } from '../src/gfx/decks/front/goods.js';
import { makeBackdrop } from '../src/gfx/backdrop.js';
import { skyCard } from './frontsky.js';

const ask = new URL(import.meta.url).searchParams;
const want = ask.get('room') || 'swatch';
const ROOMS = {};

/** Surface samples: one panel a metre and a half across per material, under a plain lamp. */
ROOMS.swatch = {
  ambient: [0.05, 0.05, 0.05],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('main', { x: [-6, 6], z: [-6, 0], h: 4, style: 'service', pipes: false, bare: 'n' });
    p.build();
    b.inCell('main', () => {
      const list = [
        ['burl', null],
        ['parquet', null],
        ['tufted', 'oxblood'],
        ['lino', 'celadon'],
        ['walnut', null],
        ['carpet', null],
        ['leather', 'oxblood'],
        ['cloth', 'oxblood'],
      ];
      list.forEach(([m, t], i) => {
        const x = -4.4 + (i % 4) * 2.9;
        const y = i < 4 ? 1.9 : 0.1;
        b.box(m, { at: [x, y, -5.5], size: [2.6, 1.7, 0.1], tint: t, seg: 0.4 });
      });
      b.light({ at: [-3, 3, -2.4], power: 9, range: 12, color: 0xfff0dc });
      b.light({ at: [3, 3, -2.4], power: 9, range: 12, color: 0xfff0dc });
    });
  },
};

ROOMS.bridge = {
  ambient: [0.028, 0.022, 0.024],
  sky: [0.6, 0.38, 0.3],
  build(b, L) {
    // the real outside, or ?sky=card for the quick painted one
    L.backdrop = ask.get('sky') === 'card' || !L.G ? skyCard() : makeBackdrop(L.G, L, { view: 'bridge' });
    // the antechamber is an ordinary Plan room in the same style; the bridge brings its own door
    const p = new Plan(b, L);
    p.room('ante', {
      x: [-5.5, 5.5], z: [27.1, 40], y: 4.05, h: 4.6, style: 'console', runner: 'z', runnerW: 3.4, label: 'Antechamber',
      dress: (q, r) => antechamber(q, r, { south: true }),
    });
    p.cut('ante', 'n', { at: 0, w: 3.2, h: 3.4 });
    p.build();
    const F = (this.F = buildBridge(b, L, { from: { cell: 'ante', gap: 0.5, door: { type: 'louvre', tint: 'oxblood' } } }));
    if (want === 'bridge') console.log('frames', Object.keys(F).join(' '));
  },
};
/** The concourse at its real width, two thirds of its length. */
ROOMS.great = {
  ambient: [0.03, 0.03, 0.032],
  sky: [0.6, 0.45, 0.4],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-10, 10], z: [-64, 0], h: 9, rise: 5, ceil: 'vault', style: 'great', skirt: { w: 4.2 }, label: 'The Great' });
    p.build();
    b.inCell('hall', () => {
      medallion(b, { at: [0, 0, -32], r: 3 });
      mezzanine(b, { at: [-10, 0, -35], ry: Math.PI / 2, w: 50, gaps: [[-25, -22.6]], ends: [true, true] });
      grandStair(b, { at: [-5.66, 0, -3.2], rise: 4.2, landing: 2.4, open: 'left' });
    });
  },
};

/** The whole concourse as the hub will have it, with the script's own texts. ?room=hub&n=0 */
ROOMS.hub = {
  ambient: [0.03, 0.03, 0.032],
  sky: [0.6, 0.45, 0.4],
  build(b, L) {
    L.backdrop = ask.get('sky') === 'card' || !L.G ? skyCard() : makeBackdrop(L.G, L, { view: 'gap' });
    const n = +(ask.get('n') || 0);
    const p = new Plan(b, L);
    F = concourse(p, {
      cards: Object.values(DUTY),
      menu: MENU[n],
      posters: POSTERS[0],
      papers: [...PAPERS[0], ...PAPERS[1], ...(PAPERS[n] || [])].slice(0, 7),
      drawing: DRAWINGS[0],
      lost: LOST[0],
      dim: n > 5 ? 0.6 : 1,
      bunting: n > 4 ? 6 : 0,
      shops: n > 4 ? { boots: { closed: true, chalk: 'GONE TO THE TINES FOR A BIT' }, umbrellas: { closed: true, chalk: 'IT DID NOT' } } : {},
    });
    // two doors off the hall, as in docs/KIT-FRONT.md
    const E = Math.PI / 2;
    p.room('bunk', { x: [10.5, 14], z: [-37.2, -33.4], h: 2.7, style: 'crew', scheme: 'rose', bay: 4, lampPower: 4, dress(q) {
      C.bunk(q, { at: [12.9, 0, -37.2], tiers: 1 });
      C.shelfOfThings(q, { at: [14, 0, -34.8], ry: -E, w: 1.2, ys: [1.5], things: ['jar', 'book', 'cup'] });
      corkBoard(q, { at: [12.2, 1.2, -33.4], ry: Math.PI, w: 1.2, h: 0.8 });
    } }); // prettier-ignore
    p.link('hall', 'bunk', { at: -35.4, w: 1.1, h: 2.2, door: { type: 'louvre' } });
    p.room('practice', {
      x: [-15, -10.5], z: [-78, -74], h: 2.9, style: 'crew', scheme: 'blue',
      dress: (q) => (F.organ = C.practiceOrgan(q, { at: [-15, 0, -76], ry: E, live: true })),
    });
    p.link('hall', 'practice', { at: -76, w: 1.1, h: 2.2, door: { type: 'louvre' } });
    p.build();
    this.F = F;
  },
  lab(G, L) {
    new FlapBoard(L, F.board).set(boardText(+(ask.get('n') || 0)), true);
    const tram = makeShip(G, 'tram', {});
    const q = F.tram.berth;
    tram.root.position.set(q.x, q.y, q.z);
    tram.root.quaternion.fromArray(q.q);
    L.scene.add(tram.root);
    // the practice organ's keys, one geometry for the whites and one for the blacks
    const geo = [false, true].map((black) => {
      const mb = new ModelBuilder();
      C.organKey(mb, { black });
      return mb.geometry();
    });
    const u = G.engine.mats.actorUniforms();
    const mat = G.engine.mats.actor(u, {});
    L.light(u, F.organ.music.x, F.organ.music.y, F.organ.music.z);
    for (const f of F.organ.keys) {
      const m = new THREE.Mesh(geo[+f.black], mat);
      m.position.set(f.x, f.y, f.z);
      m.quaternion.fromArray(f.q);
      if (f.note === 9) m.rotateX(0.06); // somebody is holding the A
      L.scene.add(m);
    }
  },
};
let F;

/** Every shop in two facing rows, for close looks. ?room=shops */
ROOMS.shops = {
  ambient: [0.03, 0.03, 0.032],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-8, 8], z: [-42, 0], h: 7, style: 'great', ceil: 'vault', rise: 3, skirt: { w: 4.2, e: 4.2 } });
    p.build();
    b.inCell('hall', () => {
      const west = [['canteen', 10], ['barber'], ['buns'], ['hats']];
      const east = [['post'], ['umbrellas'], ['boots'], ['tickets'], ['workbench']];
      for (const [list, s] of [[west, -1], [east, 1]]) {
        let z = -0.6;
        for (const [kind, w = 7.7] of list) {
          shopfront(b, { at: [s * 8, 0, z - w / 2], ry: (-s * Math.PI) / 2, kind, w });
          z -= w + 0.3;
        }
        mezzanine(b, { at: [s * 8, 0, -21], ry: (-s * Math.PI) / 2, w: 41, lamps: false, every: 8.2 });
      }
      shopfront(b, { at: [-8, 0, -38.2], ry: Math.PI / 2, kind: 'stores', w: 5, closed: true, chalk: 'GONE TO THE TINES FOR A BIT' });
    });
  },
};

/** Mess, bunks, office, a corridor and the practice room. ?room=crew */
ROOMS.crew = {
  ambient: [0.03, 0.028, 0.026],
  build(b, L) {
    const p = new Plan(b, L);
    const W = Math.PI / 2;
    p.room('mess', { x: [0, 9], z: [-6.6, 0], h: 2.9, style: 'crew', dress: mess });
    p.room('bunks', { x: [9.5, 14.7], z: [-6.6, 0], h: 2.8, style: 'crew', scheme: 'rose', lampPower: 6, dress: bunks });
    p.room('office', { x: [-5.3, -0.5], z: [-4.4, 0], h: 2.8, style: 'crew', scheme: 'cream', dress: office });
    p.room('practice', { x: [15.2, 19.2], z: [-4.4, 0], h: 2.9, style: 'crew', scheme: 'blue', lampPower: 6, dress: practice });
    p.room('way', { x: [-5.3, 19.2], z: [0.5, 2.8], h: 2.5, style: 'crew', dado: 1.2, scheme: 'green' });
    for (const [r, at] of [
      ['mess', 4.5], ['bunks', 12.1], ['office', -2.9], ['practice', 17.2],
    ]) p.link(r, 'way', { at, w: 1.1, h: 2.1, style: 'service' });
    p.build();
    for (const [n, x, z] of [
      ['way', 6, 1.6], ['mess', 4.6, -1.2], ['bunks', 11.4, -1.2], ['office', -4.6, -1.4], ['practice', 16.2, -1.2],
    ]) L.mark(n, x, 0, z);
    function mess(q) {
      C.messTable(q, { at: [3.1, 0, -2.9], seed: 0 });
      C.messTable(q, { at: [6.2, 0, -2.9], seed: 1 });
      C.stove(q, { at: [1.6, 0, -6.6], h: 2.9 });
      C.sink(q, { at: [3.6, 0, -6.6] });
      C.shelfOfThings(q, { at: [5.3, 0, -6.6], w: 1.7 });
      C.radiator(q, { at: [7.7, 0, -6.6] });
      C.piano(q, { at: [9, 0, -3.9], ry: -W });
      C.sofa(q, { at: [0, 0, -4.1], ry: W });
      C.gramophone(q, { at: [0.35, 0, -2.6], ry: W });
      C.ragRug(q, { at: [1.55, 0, -4.4], ry: W });
      C.washingLine(q, { from: [0.4, 2.36, -5.2], to: [8.6, 2.3, -5.1] });
      corkBoard(q, { at: [2.0, 1.42, 0], ry: Math.PI, w: 2.4, h: 0.95, title: null, lamp: true });
    }
    function bunks(q) {
      for (const z of [-5.4, -3.1, -0.9 - 0.2]) C.bunk(q, {
        at: [9.5, 0, z], ry: W, made: z !== -3.1, seed: -z | 0, tint: z < -4 ? ['bottle', 'mustard'] : undefined,
        plate: z === -3.1 ? undefined : '40-118\nALSO ONE',
      });
      C.coatRow(q, { at: [14.7, 0, -4.9], ry: -W, n: 6 });
      C.radiator(q, { at: [14.7, 0, -2.4], ry: -W });
      C.cardTable(q, { at: [12.8, 0, -3.2] });
      suitcase(q, { at: [13.9, 0, -6.2], text: 'NOT WANTED' });
      basket(q, { at: [12.6, 0, -6.2], fill: 0xd8cdb4 });
    }
    function office(q) {
      C.officeDesk(q, { at: [-2.9, 0, -2.6], ry: Math.PI, text: 'Dear Sir or Madam,\nno.' });
      C.filingCabinet(q, { at: [-4.8, 0, -4.4], open: 1 });
      C.filingCabinet(q, { at: [-4.3, 0, -4.4], label: ['E', 'E AGAIN', 'F TO Z', 'LUNCH'], top: false });
      C.shelfOfThings(q, { at: [-2.6, 0, -4.4], w: 1.5, things: ['book', 'book', 'book', 'jar', 'book', 'radio'], seed: 0 });
      C.radiator(q, { at: [-0.5, 0, -2.2], ry: -W, socks: false });
      C.bentChair(q, { at: [-2.7, 0, -1.2], ry: Math.PI });
    }
    function practice(q) {
      C.practiceOrgan(q, { at: [17.2, 0, -4.4] });
      C.radiator(q, { at: [19.2, 0, -2.2], ry: -W });
      C.shelfOfThings(q, { at: [15.2, 0, -2.2], ry: W, w: 1.4, seed: 4 });
      C.ragRug(q, { at: [17.2, 0, -2.2], w: 2.2, d: 1.4 });
    }
  },
};

/** The departure board close to, with its words. ?room=board&n=3 */
ROOMS.board = {
  ambient: [0.05, 0.048, 0.045],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-6, 6], z: [-10, 0], h: 5.4, style: 'great', lampEvery: 5 });
    p.build();
    b.inCell('hall', () => {
      F = { board: departureBoard(b, { at: [0, 0.9, -7.6], legs: 0.9 }).faces };
      hallClock(b, { at: [-4.6, 0, -9.9], wall: 3.2, r: 0.7, flat: true });
    });
    this.F = F;
  },
  lab(G, L) {
    window.flaps = new FlapBoard(L, F.board);
    window.flaps.set(boardText(+(ask.get('n') || 0)), true);
  },
};

export default { id: 'front', ambient: [0.03, 0.028, 0.026], ...ROOMS[want] };
