// STAND-IN. On-screen information during play.
export class Hud {
  constructor(G, ui) {
    this.G = G;
    this.el = document.createElement('div');
    this.el.className = 'hud';
    this.el.innerHTML =
      '<div class="h-obj"></div><div class="h-sub"></div><div class="h-prompt"></div><div class="h-hp"></div><div class="h-choice"></div><div class="h-dot"></div>';
    ui.append(this.el);
    this.q = (s) => this.el.querySelector(s);
    this.markers = new Map();
  }
  show(on) {
    this.el.hidden = !on;
  }
  reset() {
    this.markers.clear();
    this.objective(null);
    this.prompt(null);
  }
  objective(text) {
    this.q('.h-obj').textContent = text || '';
  }
  marker(id, fn) {
    fn ? this.markers.set(id, fn) : this.markers.delete(id);
  }
  prompt(text) {
    const t = text ? `[${this.G.input.label('use')}] ${text}` : '';
    if (this._p !== t) this.q('.h-prompt').textContent = this._p = t;
  }
  subtitle(s) {
    this.q('.h-sub').textContent = s ? `${s.name}: ${s.text}` : '';
  }
  choice(c) {
    this.q('.h-choice').textContent = c ? c.prompt + ' ' + c.options.map((o, i) => `${i === c.index ? '>' : ''}${i + 1}. ${o.text}`).join('   ') : '';
  }
  toast() {}
  hint() {}
  hurt() {}
  hit() {}
  boss() {}
  timer() {}
  gauge() {}
  letterbox() {}
  update() {
    const P = this.G.player;
    const t = `${Math.ceil(P.shield)} | ${Math.ceil(P.hp)}`;
    if (this._h !== t) this.q('.h-hp').textContent = this._h = t;
  }
}
