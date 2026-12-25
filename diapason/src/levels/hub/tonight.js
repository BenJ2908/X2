// Which morning it is in the Great, and for whom. Everything in the hall is built from this one answer.
import { WATCHES } from '../index.js';

/**
 * { n        Watches finished, 0 to 7: the number the words are kept under. After the last Watch it stays the last morning,
 *            because the desk is where Continue goes back to and nothing there is decided yet
 *   path     'dissent' | 'loyal' | null before anybody had to choose
 *   hidden   true while the player is wanted
 *   next     the Watch the lift is waiting to go to
 *   visitor  on a visitor's pass from the title: no job, no Watch, everything open }
 */
export function tonight(G) {
  const d = G?.save?.data || {};
  const visitor = !!G?.menus?.visiting;
  const done = visitor ? 0 : Math.max(0, d.chapter | 0);
  const n = Math.min(done, WATCHES.length - 1);
  const path = n >= 6 ? d.path || 'dissent' : null;
  return { n, path, visitor, hidden: path === 'dissent', next: WATCHES[n] };
}

/** Everything in a list of notices so far, the newest first: they are pinned over one another, and nobody takes the old ones down. */
export function upTo(list, n, path) {
  const out = [];
  for (let i = n; i >= 0; i--) out.push(...((path && list[`${i}_${path}`]) || list[i] || []));
  return out;
}
