// For whoever has stopped: what is wanted, said again.

/**
 * One line at a time, each after `sec` seconds in which they have hardly moved (and each a little later than the one before). Stops
 * as soon as something else is wanted. when: a test, for places where nobody can be heard.
 */
export function dawdle(S, lines, sec = 24, when = () => true) {
  const { goal, G } = S;
  const P = G.player;
  const from = P.pos.clone();
  let still = 0;
  let was = S.time;
  let i = 0;
  S.until(() => {
    if (S.goal !== goal || i >= lines.length) return true;
    still += S.time - was;
    was = S.time;
    if (P.pos.distanceTo(from) > 5) {
      from.copy(P.pos);
      still = 0;
    }
    if (still < sec * (1 + i * 0.3) || G.talk.now || G.talk.choice || !when()) return false;
    S.bark(...lines[i++]);
    still = 0;
    return false;
  });
}
