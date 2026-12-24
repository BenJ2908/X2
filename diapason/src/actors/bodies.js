// One door for every kind of body: people and suits from body.js, machines from machines.js.
import { Body } from './body.js';
import { MACHINES } from './machines.js';

/** look: a name from looks.js or machines.js. o: { team, scale, … } */
export const makeBody = (G, look, o = {}) => (MACHINES[look] ? new MACHINES[look](G, look, o) : new Body(G, look, o));
