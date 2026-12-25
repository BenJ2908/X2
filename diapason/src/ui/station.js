// The station on paper. One table of decks feeds the visitor's section drawing, the loading ticket and the compass,
// so the Swell is to your left in the corridor because it is to the left on the drawing.
import { wrapAngle } from '../core/util.js';

/**
 * at: centre of the deck on the section drawing (1000 x 520). Right on the drawing is forward down the Gap (-z in the world),
 * up on the drawing is to the left of someone facing that way.
 */
export const DECKS = {
  hub: { name: 'The Great', sign: 'Great', at: [262, 268], line: 'Concourse, canteen, shops, and a small organ anyone may play.' },
  w1: { name: 'Stringworks', sign: 'Stringworks', at: [416, 262], line: 'Twelve strings under tension. Please do not lean on them.' },
  w2: { name: 'Swell Deck', sign: 'Swell', at: [262, 118], line: 'The hangar. Cutters hang on rails, like coats.' },
  w3: { name: 'Battery Six', sign: 'Battery Six', at: [690, 66], line: 'A gun with a chair in it. The chair turns.' },
  w4: { name: 'The Hull', sign: 'Hull', at: [470, 26], line: 'Outside. A suit is provided and must be returned.' },
  w5: { name: 'The Console', sign: 'Console', at: [540, 262], line: 'The bridge. Every desk works. Sit anywhere.' },
  w6: { name: 'The Echo', sign: 'Echo', at: [130, 372], line: 'The brig. Very quiet. Bring something to think about.' },
  w7: { name: 'The Gap', sign: 'The Gap', at: [800, 262], line: 'Four kilometres of nothing. Mind it.' },
  w8: { name: 'Pedal and Choir', sign: 'Choir', at: [276, 408], line: 'The Bellows, and the gallery where the Note is made.' },
};
export const TOUR_ORDER = ['hub', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w8'];
/** Places that are only ever a direction. */
const FAR = [{ sign: 'The Gap', at: [860, 262] }];
const APART = 0.5; // radians between two names, so they never print over each other

/** Names round the compass from a deck: [{ yaw, text }]. A level can hand in its own as def.compass = [[yaw, 'Name'], ...]. */
export function bearings(id, own) {
  if (own) return own.map(([yaw, text]) => ({ yaw, text: text.toUpperCase() }));
  if (!DECKS[id]) id = 'hub';
  const here = DECKS[id].at;
  const all = [...FAR, ...TOUR_ORDER.filter((k) => k !== id).map((k) => DECKS[k])].map((d) => {
    const ahead = d.at[0] - here[0];
    const right = d.at[1] - here[1];
    return { yaw: Math.atan2(-right, ahead), text: d.sign.toUpperCase(), far: Math.hypot(ahead, right) };
  });
  // the Gap always gets its place, then the nearest decks
  const [gap, ...rest] = all;
  rest.sort((a, b) => a.far - b.far);
  const out = [];
  for (const d of id === 'w5' || id === 'w3' || id === 'w7' ? [gap, ...rest] : [...rest, gap])
    if (out.every((o) => Math.abs(wrapAngle(o.yaw - d.yaw)) > APART)) out.push(d);
  return out;
}
