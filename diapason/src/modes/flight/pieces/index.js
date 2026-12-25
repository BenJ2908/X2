// Every kind of piece a course can be made of.
import { Run, Drop, Tram } from './run.js';
import { Coupler } from './coupler.js';
import { Chase, Quarry } from './duel.js';
import { Squeeze } from './squeeze.js';
import { Patrol } from './patrol.js';
import { Door } from './door.js';

export const PIECES = {
  run: Run,
  drop: Drop,
  tram: Tram,
  coupler: Coupler,
  chase: Chase,
  quarry: Quarry,
  squeeze: Squeeze,
  patrol: Patrol,
  door: Door,
};
