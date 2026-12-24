// STAND-IN. Title, loading card, pause, pay slip, death card.
export class Menus {
  constructor(G, ui) {
    this.G = G;
    this.el = document.createElement('div');
    this.el.className = 'menu';
    this.el.hidden = true;
    ui.append(this.el);
  }
  _show(html, on = {}) {
    this.el.hidden = false;
    this.el.innerHTML = html;
    for (const [s, f] of Object.entries(on)) this.el.querySelector(s)?.addEventListener('click', f);
  }
  title() {
    this._show('<h1>Diapason</h1><button id="n">New game</button>', { '#n': () => this.G.newGame(1) });
  }
  loading(info) {
    this._show(`<h1>${info.title}</h1><p>${info.sub || ''}</p><p id="p"></p>`);
  }
  progress(p, s) {
    const e = this.el.querySelector('#p');
    if (e) e.textContent = `${Math.round(p * 100)}% ${s}`;
  }
  pause() {
    this._show('<h1>Paused</h1><button id="r">Resume</button>', { '#r': () => this.G.resume() });
  }
  back() {
    this.G.resume();
  }
  dead() {
    this._show('<h1>Out cold</h1><button id="r">Try again</button>', { '#r': () => this.G.restart() });
  }
  slip() {
    return new Promise((ok) => this._show('<h1>Pay slip</h1><button id="r">Continue</button>', { '#r': () => ok('next') }));
  }
  close() {
    this.el.hidden = true;
  }
}
