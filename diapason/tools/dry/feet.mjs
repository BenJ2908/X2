// Where walking gets nobody anywhere. The pilot is patient and always arrives, so a player who is held back, or put back again
// and again, does not show in a run that finished: this does. Every two seconds of wanting to walk should be at least a metre.

const LOOK = 2;
const LEAST = 1;

export function feet(G) {
  const slow = new Map(); // beat -> { sec, at: Map(place -> sec) }
  const back = new Map(); // beat -> times
  let t = 0;
  let from = null;
  let last = null;
  let was = '';
  const name = () => `${G.level?.id} ${G.script?.beat || ''}`;
  return {
    step(dt) {
      const P = G.player;
      const here = name();
      if (G.state !== 'play' || G.mode || P.dead || here !== was) {
        was = here;
        from = last = null;
        return;
      }
      const p = P.pos;
      // further in one step than anybody can run or fall: somebody has moved them
      if (last && Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) > 0.8 + 30 * dt) back.set(here, (back.get(here) || 0) + 1);
      last = p.clone();
      const m = G.input.vmove;
      if (Math.hypot(m.x, m.y) < 0.6) return void (from = null);
      if (!from) return void ((from = p.clone()), (t = 0));
      if ((t += dt) < LOOK) return;
      if (Math.hypot(p.x - from.x, p.z - from.z) < LEAST && Math.abs(p.y - from.y) < LEAST) {
        const s = slow.get(here) || slow.set(here, { sec: 0, at: new Map() }).get(here);
        const place = `${Math.round(p.x)},${Math.round(p.y)},${Math.round(p.z)}`;
        s.sec += t;
        s.at.set(place, (s.at.get(place) || 0) + t);
      }
      from = null;
    },
    /** Lines worth reading: more than `sec` seconds in one beat, or put back more than `times`. */
    tell(sec = 5, times = 3) {
      const out = [];
      for (const [b, s] of slow) {
        if (s.sec < sec) continue;
        const at = [...s.at].sort((x, y) => y[1] - x[1]).slice(0, 4);
        out.push(`${b}: walked without getting on for ${Math.round(s.sec)} s, at ${at.map(([q, n]) => `${q} (${Math.round(n)} s)`).join('  ')}`);
      }
      for (const [b, n] of back) if (n > times) out.push(`${b}: moved by something else ${n} times`);
      return out;
    },
  };
}
