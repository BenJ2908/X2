// Things people shout, mutter and apologise for. BARKS[team][event] = [lines]
//
// Teams: quiet, verger, officer, crew. Officers are on the Verger team: look them up by kind first.
// Events: spot, flank, flanked, cover, hurt, down (a friend falls), lost, search, refound (found you again), asleep_found
// (found a friend on the floor), reload, grenade, push, rush, retreat, last (only one left), curious, calm, alarm, order,
// wake, ally_hit (hit by their own side), chat (one short conversation, taken in turns).
// Vergers also have arrest, flash, present, mortar, yield, leave. The Quiet have shield and damper. Crew have cheer.
//
// The words are in barks/. This file adds the other names the brains ask for them by.
import quiet from './barks/quiet.js';
import crew from './barks/crew.js';
import { officer, verger } from './barks/vergers.js';

/** name asked for -> list to give. `found` in the brains means finding a friend asleep, so that is what it gets. */
const ALSO = { throw: 'grenade', look: 'search', hear: 'curious', back: 'retreat', found: 'asleep_found', halt: 'arrest', again: 'refound' };

// only an officer ever gives an order, and the brains ask for it by team
export const BARKS = { quiet, verger: { ...verger, order: officer.order }, officer: { ...verger, ...officer }, crew };
for (const team of Object.values(BARKS)) for (const [name, from] of Object.entries(ALSO)) if (!team[name] && team[from]) team[name] = team[from];
