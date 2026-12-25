// WATCH SIX: THE ECHO. (map to come)
import { build } from './w6/place.js';
import { STEPS } from './w6/floors.js';
import { hang } from './w6/things.js';
import { ask } from './w6/ask.js';
import { down, find, rings } from './w6/rings.js';
import { cell, choice } from './w6/cell.js';
import { lobby, out } from './w6/out.js';
import { stand } from './w6/stand.js';
import { tour } from './w6/visit.js';

export default {
  id: 'w6',
  title: 'The Echo',
  start: 'start',
  ambient: [0.014, 0.0135, 0.014],
  fog: { color: [0.012, 0.011, 0.012], density: 0.016 },
  steps: STEPS,
  enemies: ['verger', 'officer', 'timpanist', 'hush', 'muffler'],
  crew: ['obuya', 'caesura', 'fipple', 'stroud', 'crew', 'cobb', 'lightowler', 'pruett'],
  build(b, L) {
    build(b, L);
  },
  async setup(S, L) {
    hang(S, L);
  },
  beats: [ask, down, rings, find, cell, choice, out, lobby, stand],
  tour,
};
