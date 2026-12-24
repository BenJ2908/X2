// A gamepad's buttons as menu commands, with key repeat. Play itself reads the pad through core/input.js.
const NAMES = { 0: 'ok', 1: 'back', 2: 'alt', 4: 'prev', 5: 'next', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const REPEATS = new Set(['up', 'down', 'left', 'right']);

export class PadNav {
  constructor() {
    this.held = new Map(); // command -> seconds until it repeats
  }
  /** Commands that fired since the last call. dt in seconds. */
  poll(dt) {
    const out = [];
    let p = null;
    try {
      p = [...(navigator.getGamepads?.() || [])].find((g) => g && g.connected && g.mapping === 'standard');
    } catch {
      return out;
    }
    if (!p) {
      this.held.clear();
      return out;
    }
    const on = new Set();
    p.buttons.forEach((b, i) => (b.pressed || b.value > 0.5) && NAMES[i] && on.add(NAMES[i]));
    const [x = 0, y = 0] = p.axes;
    if (Math.abs(x) > 0.6 || Math.abs(y) > 0.6) on.add(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up');
    this.scroll = Math.abs(p.axes[3] || 0) > 0.2 ? p.axes[3] : 0;
    for (const c of on) {
      if (!this.held.has(c)) {
        this.held.set(c, 0.42);
        out.push(c);
      } else if (REPEATS.has(c)) {
        const t = this.held.get(c) - dt;
        this.held.set(c, t > 0 ? t : 0.11);
        if (t <= 0) out.push(c);
      }
    }
    for (const c of [...this.held.keys()]) if (!on.has(c)) this.held.delete(c);
    return out;
  }
  /** Treat whatever is held right now as already dealt with, so one press does not run through two screens. */
  swallow() {
    this.poll(0);
  }
}
