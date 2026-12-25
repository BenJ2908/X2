// The gun, for as long as somebody sits at it. A beat asks for the next thing in the sky and it comes; between beats the
// player keeps the seat, the handles and the view, and only gets up when the story does.
//
//   await W.seat.play('moths', (name, info) => { … })     sits down first if nobody is sitting; resolves when the sky is empty
//   await W.seat.up()                                     out of the seat, standing behind it at 'foot'
export class Seat {
  constructor(S, L, W) {
    Object.assign(this, { S, L, W });
    this.on = false;
    this.lost = []; // streets that are dark
  }
  /** The mode itself, while somebody is sitting there. */
  get T() {
    return this.on ? this.S.G.mode?.T : null;
  }
  play(waves, hear, o = {}) {
    this.hear = hear;
    return new Promise((ok) => {
      this.ready = ok;
      if (this.T) this.T.more(waves);
      else this._sit({ waves, ...o });
    });
  }
  async _sit(o) {
    this.on = true;
    const { six } = this.L;
    this.over = this.S.mode('turret', { house: six, stay: true, lost: this.lost, onEvent: (n, i) => this._event(n, i), ...o });
    await this.over;
    this.on = false;
  }
  _event(name, info) {
    if (name === 'dark' && !this.lost.includes(info.street)) this.lost.push(info.street);
    if (name === 'ready') {
      const go = this.ready;
      this.ready = null;
      go?.(info);
    }
    return this.hear?.(name, info);
  }
  async up() {
    this.hear = null;
    if (!this.T) return;
    // however far off somebody was when they sat down, there is one ladder: they get out at the foot of it, and whoever has
    // come to meet them can be seen from there
    const { pos, eye } = this.S.G.player;
    const { x, y, z } = this.L.marks.get('foot');
    eye.set(eye.x + x - pos.x, eye.y + y - pos.y, eye.z + z - pos.z);
    pos.set(x, y, z);
    this.T.up();
    await this.over;
  }
}
