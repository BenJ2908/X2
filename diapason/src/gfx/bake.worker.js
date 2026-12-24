// One of several bakers sharing a level. See bake.js for the conversation.
import { Baker } from './bake-core.js';

let baker = null;
self.onmessage = (e) => {
  const { op, id, a } = e.data;
  try {
    const tick = (p) => self.postMessage({ id, p });
    let out = null;
    const tr = [];
    if (op === 'open') baker = new Baker(a.job);
    else if (op === 'direct') {
      out = baker.direct(a.segments, tick);
      tr.push(out.keys.buffer, out.vals.buffer);
    } else if (op === 'probes') {
      out = baker.probes(a.rad, a.k0, a.k1, tick);
      tr.push(out.sh.buffer, out.ind.buffer, out.ok.buffer);
    } else if (op === 'combine') {
      out = baker.combine(a.ind, a.ok);
      for (const m of out) tr.push(m.L0.buffer, m.L1.buffer);
      baker = null;
    }
    self.postMessage({ id, out }, tr);
  } catch (err) {
    self.postMessage({ id, err: String((err && err.stack) || err) });
  }
};
