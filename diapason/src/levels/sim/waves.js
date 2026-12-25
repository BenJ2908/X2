// WHAT COMES OUT OF THE CUPBOARDS. Every wave is a question, and there is a good answer to it. The first ten are always the same, so
// that they can be learnt; from eleven on they come out of a box, and the box gets heavier.
//
//   { id, name, room, par, push: [[[kind, how many, o], ...], ...], left }
// id: its line in story/lines/sim.js (ask). par: seconds a brisk person needs. left: the next push comes when so many are standing.
// o.door: 0 is the cupboard furthest from you, 5 the nearest; without it they share the three furthest. o.drop: out of the ceiling.
// o.up: they go and stand on the upper floor. The rest of o goes to spawnEnemy.
const drop = { drop: true };
const near = { door: 4 };

/** What beats it, for whoever has not answered that one yet. */
export const TIPS = {
  look: 'The thin line takes nearly two seconds. Step out of it, or hit them first.',
  ankles: 'Strike a Tick with the key. If one has hold of you, strike again, or Ring.',
  shield: 'Three or four Rings break the shield. Or get behind it.',
  silence: 'There is no Ring inside its dome. Shoot the eye when it opens.',
  whistle: 'The officer gives the orders. Officer first.',
  floor: 'A ring on the floor is where it lands. The tank on their back takes double.',
  backs: 'A Muffler turns slowly. Keep moving round it.',
  count: 'It fires on the beat. The weight on its arm and the drum behind are soft.',
  rest: 'Only the wax seals matter. When it holds its breath, get behind something.',
  grand: 'Three chests open when it breathes. Nothing else hurts it.',
};

export const FIRST = [
  { id: 'corridor', name: 'Three men and a corridor', room: 'lanes', par: 26, push: [[['hush', 3, { door: 0 }]]] },
  { id: 'look', name: 'A long look', room: 'ring', par: 30, push: [[['stopper', 1, { door: 0, up: true }], ['hush', 2, { door: 2 }]], [['hush', 2, near]]] },
  { id: 'ankles', name: 'Ankles', room: 'maze', par: 30, push: [[['tick', 3, drop], ['hush', 1]], [['tick', 3, near], ['hush', 2, { door: 1 }]]] },
  { id: 'shield', name: 'He has a shield', room: 'lanes', par: 42, push: [[['muffler', 1, { door: 1 }], ['stopper', 2, { door: 0 }]], [['hush', 2, near]]] },
  { id: 'silence', name: 'No sound at all', room: 'maze', par: 45, push: [[['damper', 1, { door: 0 }], ['tick', 3, drop]], [['tick', 3, near], ['hush', 2, { door: 1 }]]] },
  { id: 'whistle', name: 'The one with the whistle', room: 'ring', par: 45, push: [[['officer', 1, { door: 0 }], ['verger', 3, { door: 0 }]], [['verger', 2, near]]] },
  { id: 'middle', name: 'In the middle', room: 'lanes', par: 45, push: [[['verger', 4, { door: 0 }], ['hush', 4, { door: 5 }]], [['officer', 1, { door: 1 }], ['stopper', 1, near]]] },
  { id: 'floor', name: 'Mind the floor', room: 'maze', par: 55, push: [[['timpanist', 1, { door: 0 }], ['verger', 2, { door: 2 }]], [['verger', 3, near]]] },
  { id: 'backs', name: 'Two backs', room: 'ring', par: 60, push: [[['muffler', 2], ['hush', 2, { door: 0 }]], [['hush', 2, near], ['stopper', 1, { door: 0, up: true }]]] },
  { id: 'count', name: 'Counting to four', room: 'lanes', par: 65, push: [[['metronome', 1, { door: 0 }], ['tick', 4, drop]], [['metronome', 1, { door: 1 }], ['tick', 4, drop]]] },
]; // prettier-ignore

/** k: 1 at eleven, and one more every three waves. */
const LATER = [
  { id: 'laundry', name: 'Everybody from the laundry', room: 'lanes', par: 60, push: (k) => [[['hush', 4 + k]], [['hush', 4 + k, near], ['stopper', 1]], [['muffler', 1], ['hush', 2 + k]]] },
  { id: 'carpet', name: 'When did we have a carpet', room: 'maze', par: 45, push: (k) => [[['tick', 7 + k, drop]], [['tick', 7 + k, near], ['hush', 2]], [['tick', 8 + k, drop], ['damper', 1]]] },
  { id: 'cooks', name: 'Too many cooks', room: 'maze', par: 70, push: (k) => [[['timpanist', 1, { door: 0 }], ['verger', 3 + k]], [['officer', 1], ['verger', 3 + k, near]], [['timpanist', 1]]] },
  { id: 'unheard', name: 'What you did not hear', room: 'ring', par: 65, push: (k) => [[['damper', 2], ['tick', 4 + k, drop]], [['stopper', 2, { up: true }], ['hush', 2 + k, near]]] },
  { id: 'gallery', name: 'Both galleries', room: 'ring', par: 60, push: (k) => [[['stopper', 2, { up: true }], ['hush', 3 + k]], [['stopper', 2, { up: true, door: 4 }], ['muffler', 1], ['hush', k]]] },
  { id: 'clocks', name: 'Two clocks', room: 'lanes', par: 70, push: (k) => [[['metronome', 2]], [['verger', 3 + k, near], ['officer', 1]]] },
  { id: 'behind', name: 'All six cupboards', room: 'maze', par: 70, push: (k) => [[['hush', 2, { door: 0 }], ['hush', 2, { door: 5 }], ['hush', 2, { door: 2 }]], [['muffler', 1, { door: 0 }], ['muffler', 1, { door: 5 }], ['hush', 1 + k, { door: 3 }]]] },
  { id: 'argument', name: 'An argument from upstairs', room: 'ring', par: 70, push: (k) => [[['verger', 4 + k, { door: 0 }], ['hush', 4 + k, { door: 5 }]], [['timpanist', 1, { door: 0 }], ['muffler', 1, { door: 5 }], ['officer', 1]], [['metronome', 1], ['damper', 1, near]]] },
]; // prettier-ignore
const HARD = {
  note: { id: 'note', name: 'Everybody else', room: 'maze', par: 95, push: (k) => [[['muffler', 2], ['hush', 3]], [['timpanist', 1], ['verger', 3], ['officer', 1]], [['damper', 1], ['tick', 5 + k, drop], ['stopper', 2]], [['metronome', 1], ['muffler', 1], ['hush', 2 + k, near]]] },
  rest: { id: 'rest', name: 'It came with the building', room: 'ballroom', par: 110, boss: 'rest', push: () => [[]] },
  grand: { id: 'grand', name: 'Mind the ceiling', room: 'ballroom', par: 130, boss: 'grand', push: () => [[]] },
}; // prettier-ignore

/** Shakes the box. known: has this person met the two large ones upstairs? */
export class Questions {
  constructor(known) {
    this.known = known;
    this.box = [];
    this.last = '';
  }
  get(n) {
    const w = { ...this._pick(n) };
    if (typeof w.push === 'function') w.push = w.push(Math.min(5, Math.floor((n - 8) / 3)));
    // past twenty nobody has ever seen what happens, and it happens a little harder each time
    w.hp = n > 10 ? 1 + 0.035 * (n - 10) : 1;
    this.last = w.room;
    return w;
  }
  _pick(n) {
    if (n <= FIRST.length) return FIRST[n - 1];
    if (n % 5 === 0) return HARD[!this.known ? 'note' : n % 10 ? 'rest' : 'grand'];
    if (!this.box.some((w) => w.room !== this.last)) this.box = LATER.map((w) => [Math.random(), w]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); // prettier-ignore
    const i = this.box.findIndex((w) => w.room !== this.last);
    return this.box.splice(i, 1)[0];
  }
}
