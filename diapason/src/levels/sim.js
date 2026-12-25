// THE SIMULATOR. A drill hall tiled in grey that turns itself into other rooms. No Watch is set here: it is on the duty board (one
// go after another, for a score) and on a visitor's pass (every gun, and plates to fire them at).
//
//      c3 = = = = = = board = = = = = = c4          34 by 26 m, 8.6 m high. North is up.
//      |                                 |          c1..c6  the cupboards they come out of, 2.6 m wide
//      c2                               c5          hatch   the kitchen: Pell and the trolley, every third wave
//      |          (the floor:            |          o       the plate you stand on when you are ready
//      |           lanes, gallery,       []         []      the booth, high up: a gramophone, and nobody
//      |           kitchen, ballroom)    |          way     changing room: the rack with three guns, and the way out
//      c1                               c6
//      |              o                  |          The rooms are lists of padded blocks in sim/map.js. They come up through the
//      = = =hatch= = way = = = = = = = = =          floor and down through lids in the ceiling (sim/blocks.js); sim/waves.js says
//            [ ]    [   ]                           who comes out of which cupboard, and what that is a question about.
import { build } from './sim/room.js';
import { Blocks, prepare } from './sim/blocks.js';
import { drill } from './sim/run.js';
import { visit } from './sim/visit.js';

export default {
  id: 'sim',
  title: 'The Simulator',
  start: 'start',
  ambient: [0.022, 0.022, 0.022],
  enemies: ['hush', 'muffler', 'stopper', 'tick', 'damper', 'verger', 'officer', 'timpanist', 'metronome', 'grand', 'rest'],
  crew: ['pell', 'binns'],
  build,
  async setup(S, L) {
    L.sim ||= prepare(L);
    L.blocks = new Blocks(S, L);
    // in here nobody is anybody's friend
    for (const id of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'hatch', 'in']) S.door(id).lock();
    L.G.combat.setHostile('verger', 'player');
  },
  beats: [],
  jobs: { drill },
  tour: visit,
};
