// The lamps of a room, on a dimmer. They change as slowly as the person at the dimmer likes.
export class House {
  constructor(L, cell, k) {
    Object.assign(this, { L, cell, rate: 1 });
    L.add(this);
    this.set(k);
  }
  set(k) {
    this.k = this.want = k;
    this.L.setPower(this.cell, k);
    return this;
  }
  to(k, sec = 1) {
    this.want = k;
    this.rate = Math.abs(k - this.k) / Math.max(0.05, sec);
  }
  update(dt) {
    if (this.k === this.want) return;
    const d = this.want - this.k;
    this.k += Math.sign(d) * Math.min(Math.abs(d), this.rate * dt);
    this.L.setPower(this.cell, this.k);
  }
}
