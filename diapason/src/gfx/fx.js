// STAND-IN. Effects: tracers, sparks, blasts, rings, smoke, decals. Everything is asked for by name.
export class FX {
  constructor(G) {
    this.G = G;
  }
  enter(L) {
    this.L = L;
  }
  leave() {
    this.L = null;
  }
  reset() {}
  update() {}
}
