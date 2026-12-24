// Makes instrument tones off the main thread. In: { stop, zone } or { room, rate }. Out: the same, with samples.
import { render, room } from './tones.js';

self.onmessage = (e) => {
  const q = e.data;
  try {
    const out = q.room ? { ch: room(q.room, q.rate) } : render(q.stop, q.zone);
    self.postMessage({ ...q, out }, [...new Set(out.ch.map((c) => c.buffer))]);
  } catch (err) {
    self.postMessage({ ...q, err: String(err?.stack || err) });
  }
};
