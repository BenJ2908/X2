// Bodies that are not people. Each file in machines/ says at the top what it responds to.
//   tick       the Quiet's leaping clamp            (0.5 m)   machines/tick.js
//   damper     the Quiet's silence machine          (2.4 m)   machines/damper.js
//   metronome  the station's walker                 (2.3 m)   machines/metronome.js
//   fipple     a kettle with opinions               (0.45 m)  machines/fipple.js
//   grand      Precentor Ambry's organ, standing up (7 m)     machines/grand.js
//   rest       the Quiet's champion                 (4.6 m)   machines/rest.js
// Every class has `static size = { radius, height }`: give those to the actor so that aiming, blasts and nav fit.
import { Tick } from './machines/tick.js';
import { Damper } from './machines/damper.js';
import { Metronome } from './machines/metronome.js';
import { Fipple } from './machines/fipple.js';
import { Grand } from './machines/grand.js';
import { Rest } from './machines/rest.js';

export const MACHINES = { tick: Tick, damper: Damper, metronome: Metronome, fipple: Fipple, grand: Grand, rest: Rest };
