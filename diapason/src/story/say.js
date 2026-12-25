// Three small ways of saying the lists in lines/. Which list is for what, and when: docs/SCRIPT.md.

/** Tonight's version of a hub scene: pick(T, 'pell', 6, 'loyal') is T.pell_6_loyal, or else T.pell_6, or else undefined. */
export const pick = (T, who, n, path) => T[`${who}_${n}_${path}`] || T[`${who}_${n}`];

/**
 * For _miss _good _bad _hit and the like: returns next(), to call whenever the thing happens. It mutters the next line of the
 * list and returns true. It returns false, and says nothing, if somebody is talking, if it spoke less than `gap` seconds ago,
 * or if there is nothing left. No line is ever said twice, so a joke stays a joke.
 * round: true starts the list again when it runs out, for people in the Great, who can be spoken to all day.
 *   const good = teller(S, T.hold_good); ... good();
 */
export function teller(S, list, gap = 8, round = false) {
  let i = 0;
  let at = -1e9;
  return () => {
    const { now, choice } = S.G.talk;
    if (now || choice || S.time - at < gap) return false;
    if (i >= list.length) {
      if (!round) return false;
      i = 0;
    }
    at = S.time;
    S.bark(...list[i++]);
    return true;
  };
}

/**
 * A recording: talks by itself while the player gets on with something, `gap` seconds of nothing between lines, and waits while
 * anybody else is speaking. Do not await it unless you want to be there at the end. until: fn, true to give up early.
 *   recording(S, T.tram_induction, 4);
 */
export async function recording(S, list, gap = 4, until = null) {
  for (const l of list) {
    await S.until(() => until?.() || (!S.G.talk.now && !S.G.talk.choice));
    if (until?.()) return;
    await S.say(...l);
    await S.wait(gap);
  }
}
