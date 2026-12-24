// METRONOME. The station's walker: a tall walnut metronome on three brass legs, 2.3 m. The arm keeps the music's time.
//
// The arm swings with G.music.beat, one side to the other per beat, and is at the end of its swing exactly on the beat.
//   swing          -1..1, where the arm is now (its own left is -1)
//   side           -1 | 1, the side it reached last;  tock: how many ends of swing so far
//   onTock(side, n) set this and it is called at each end of the swing. That is when to fire, from muzzle()
// Reads from the actor
//   speed          walks on three legs, right up to about 2 m/s
//   aiming         true opens the case doors, lights the lens in the weight and widens the swing
// aim(yaw, pitch)  turns and tilts the case (30 degrees up or down); the weight's lens points along it
// play('fire')     recoil and flash at the end of the arm; call it from onTock when it shoots
// play('wind')     it has run down: the arm hangs, the key on its back spins (2.6 s). The honest moment to hit it
// play('alert')    a run of quick ticks (0.8 s); play('stagger') (0.9 s)
// Parts for rayHit head (the weight on the arm, a moving target), tank (the spring barrel behind), body (case), leg
// muzzle(out)      the lens in the weight, wherever the arm is. Shot kind: 'metronome'
// fall             the spring lets go: arm whirls, doors burst, it folds onto its knees and topples. 2.6 s
// size             { radius: 0.5, height: 2.3 }
import { Machine } from './machine.js';

export class Metronome extends Machine {
  static size = { radius: 0.5, height: 2.3 };
  constructor(G) {
    super(G, 'metronome', (b) => b.on('root', () => b.cyl('walnut', { at: [0, 0.9, 0], r: 0.4, r2: 0.16, h: 1.3, seg: 4 })), {
      height: 2.3,
      shadow: 0.62,
    });
    this.shapes = [{ part: 'body', joint: 'root', a: [0, 1.1, 0], b: [0, 2, 0], r: 0.34 }];
    this.clips = { fire: { dur: 0.3 }, wind: { dur: 2.6 }, alert: { dur: 0.8 }, stagger: { dur: 0.9 } };
    this.swing = 0;
    this.side = 1;
    this.tock = 0;
    this.onTock = null;
  }
  update(dt, a) {
    const m = this.G.music?.beat || { bpm: 96, phase: (this.t * 1.6) % 1, n: Math.floor(this.t * 1.6) };
    const s = m.n % 2 ? -1 : 1;
    this.swing = s * Math.cos(Math.PI * m.phase);
    if (m.n !== this._n) {
      this._n = m.n;
      this.side = s;
      this.tock++;
      if (!a.down) this.onTock?.(s, this.tock);
    }
    super.update(dt, a);
  }
}
