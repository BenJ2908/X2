// Every effect in the game, by name. The recipes live in sfx/*.js.
import guns from './sfx/guns.js';
import enemies from './sfx/enemies.js';
import bosses from './sfx/bosses.js';
import surfaces from './sfx/surfaces.js';
import station from './sfx/station.js';
import machines from './sfx/machines.js';
import moments from './sfx/moments.js';

export const SFX = { ...guns, ...enemies, ...bosses, ...surfaces, ...station, ...machines, ...moments };
