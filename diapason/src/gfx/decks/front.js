// Front-of-house decks: the Great (concourse), the Console (bridge) and the crew's own rooms.
// Importing this registers the deck styles `great`, `console` and `crew` with the kit, and the painted sign styles.
// Catalogue with options, sizes, costs and examples: docs/KIT-FRONT.md.
import './front/signs.js';

// the Console
export { BRIDGE, buildBridge, stageLamp } from './front/bridge.js';
export { bowlLamp, runner } from './front/console.js';
export { DIM, giants, inscription, panelling, pilaster, proscenium } from './front/shell.js';
export * from './front/desks.js';
export * from './front/strike.js';
export * from './front/organ.js';
export { orrery, orreryMoon, orreryPlanet, orreryRing, orreryStation } from './front/orrery.js';
export * from './front/decor.js';
export { drape, windowWall } from './front/window.js';

// the Great
export * from './front/hall.js';
export { concourse, GREAT_FREE } from './front/great.js';
export { awning, barberChair, coneLamp, counter, grille, rollShutter, SHOP, shopfront, workbench } from './front/shops.js'; // prettier-ignore
export * from './front/station.js';
export * from './front/furniture.js';
export { FLAPS, FlapBoard } from './front/flaps.js';

// the crew's rooms
import './front/crew.js';
export * from './front/crewprops.js';
// small things, for anywhere
export * from './front/goods.js';
export {
  arcRail, brassRail, jewel, keys, knob, lever, pictureLamp, pipe, pipeRow, readingLamp, sconce, speakingTube, tablet,
} from './front/parts.js'; // prettier-ignore
export { coarse, cushion, frameMould, frameOf, polished, surface } from './front/util.js';
