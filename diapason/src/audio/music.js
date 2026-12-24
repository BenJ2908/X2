// STAND-IN. Adaptive organ score.
export class Music {
  constructor(G) {
    this.G = G;
    this.beat = { bpm: 96, phase: 0, n: 0 };
  }
  set(name) {
    this.name = name;
  }
  update(dt) {
    const b = this.beat;
    b.phase += (dt * b.bpm) / 60;
    while (b.phase >= 1) {
      b.phase--;
      b.n++;
      this.G.events.emit('beat-tick', b.n);
    }
  }
}
