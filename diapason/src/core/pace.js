// How sharp the picture may be on this machine, judged only by how late the frames come. tools/pace.mjs tries it on a dozen
// imaginary machines.
// It softens quickly when frames are late. When they have been on time for a while it tries one step sharper, and waits twice
// as long before the next try if that was too much. If going all the way down has bought nothing, the time is being lost
// somewhere else (or the browser is saving power and draws thirty a second whatever we do), and the picture goes back to
// where it was.
const LATE = 22; // milliseconds: too long for a frame
const PROMPT = 17.8; // on time
const WAIT = 300; // punctual frames before trying a sharper picture
const LOW = 0.5;

export class Pace {
  /** set(scale): the scale has changed. strained(): once, when nothing helps and frames have been far too late for long. */
  constructor(set, strained = () => {}) {
    this.set = set;
    this.strained = strained;
    this.scale = 1;
    this.late = LATE; // raised when softening does not help
    this.ms = 16; // smoothed
    this.n = 0; // frames since the last change
    this.wait = WAIT;
    this.tried = false; // the last change was a try upwards
    this.from = null; // where this run of softening began: { scale, ms }
    this.strain = 0;
    this.told = false;
  }
  frame(ms) {
    if (ms > 250) return; // a long stop is a tab in the background or something loading
    this.ms += (ms - this.ms) * 0.05;
    this._strain(ms);
    if (++this.n < 45) return;
    const f = this.ms;
    if (f < 27) this.late = LATE;
    if (f > this.late) this._softer(f);
    else {
      this.from = null;
      const prompt = this.late > LATE ? this.late * 0.84 : PROMPT;
      if (f < prompt && this.scale < 1 && this.n > this.wait) this._to(this.scale + 0.1, true);
    }
  }
  _softer(f) {
    if (this.scale > LOW) {
      if (this.tried && this.n < 600) this.wait = Math.min(7200, this.wait * 2);
      this.from ??= { scale: this.scale, ms: f };
      this.from.ms = Math.max(this.from.ms, f);
      this._to(this.scale - (f > this.late * 1.6 ? 0.2 : 0.1), false);
    } else if (this.from) {
      const { scale, ms } = this.from;
      this.from = null;
      if (f < ms * 0.9) return;
      this.late = f * 1.25;
      this._to(scale, false);
    }
  }
  _strain(ms) {
    const hard = (this.scale <= LOW && this.ms > 30) || (this.late > LATE && this.ms > 36);
    this.strain = hard ? this.strain + ms : Math.max(0, this.strain - ms * 2);
    if (this.told || this.strain < 15e3) return;
    this.told = true;
    this.strained();
  }
  _to(k, tried) {
    this.scale = Math.round(Math.max(LOW, Math.min(1, k)) * 100) / 100;
    this.tried = tried;
    this.n = 0;
    this.ms = Math.min(this.ms, 20);
    this.set(this.scale);
  }
}
