// What is said in Watch Eight, and on which road.
import T from '../../story/lines/w8.js';

export { T };
export const loyal = (S) => S.G.save.data.path === 'loyal';
/** The scene for the road the player is on: on(S, 'pedal') is pedal_dissent or pedal_loyal. */
export const on = (S, key) => T[`${key}_${loyal(S) ? 'loyal' : 'dissent'}`] || T[key] || [];

/** A list that is said one line at a time, in order, and then stops. again: go on with the last one. */
export class Lines {
  constructor(S, list, o = {}) {
    Object.assign(this, { S, list: list || [], i: 0, o });
  }
  get over() {
    return this.i >= this.list.length;
  }
  /** Say the next one in passing. False if there is none, or somebody else is speaking. */
  next() {
    const { S, list } = this;
    if (this.over || S.G.talk.now || S.G.talk.choice) return false;
    const [who, text, o] = list[this.i++];
    S.bark(who, text, o);
    return true;
  }
}
/** Say the lines of a list now and then for as long as test() holds. */
export function chatter(S, list, gap, test, first = 4) {
  const l = new Lines(S, list);
  let t = S.time + first;
  return S.until(() => {
    if (S.time > t) t = S.time + (l.next() ? gap : 1);
    return l.over || !test();
  });
}
/** A spot a little to one side of a mark, for the second and third person through a door. */
export function beside(L, mark, x = 0, z = 0) {
  const m = L.marks.get(mark);
  return { x: m.x + x, y: m.y, z: m.z + z, yaw: m.yaw };
}
