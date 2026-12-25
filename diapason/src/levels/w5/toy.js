// What the four desks have in common when somebody sits down to one: where the eyes go, and how to get up again.
import { View, promise } from '../../modes/common.js';
import { clamp } from '../../core/util.js';
import { pointOf } from './live.js';

/** "Step back": for a finger or a mouse there has to be something to press. */
export function stepBack(G, fn, text = 'Step back') {
  const b = document.createElement('button');
  b.type = 'button';
  const key = G.input.label?.('crouch');
  b.textContent = key && G.input.device !== 'touch' ? `${text}  (${key})` : text;
  b.style.cssText =
    'position:fixed;right:calc(env(safe-area-inset-right,0px) + 18px);bottom:calc(env(safe-area-inset-bottom,0px) + 16px);z-index:42;min-height:44px;padding:0 18px;' +
    'border:2px solid #17130f;border-radius:22px;background:#f3ead6;color:#17130f;font:600 15px/1 inherit;font-family:inherit;letter-spacing:.02em;' +
    'box-shadow:0 2px 0 #17130f;cursor:pointer;touch-action:manipulation';
  for (const e of ['pointerdown', 'mousedown', 'touchstart']) b.addEventListener(e, (x) => x.stopPropagation(), { passive: true });
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    fn();
  });
  document.body.append(b);
  return b;
}

export class Toy5 {
  /** o.free: nobody is waiting for anything. Otherwise it finishes by itself with { win: true }. */
  constructor(G, L, o = {}) {
    Object.assign(this, { G, L, S: L.script, W: L.W5, o, t: 0, lock: false, player: false });
    [this.done, this.finish] = promise();
    this.view = new View(G);
    this.view.sway = 0.45;
    this.btn = stepBack(G, () => this.leave({}));
    G.touch?.layout?.('point');
  }
  /** Go and look: eye and target in a frame's own axes. wide: how many degrees across have to be in the picture, on any screen. */
  look(f, eye, at, fov, wide = 0, sec = 1) {
    this.shot = [f, eye, at, fov, wide];
    this.aspect = innerWidth / innerHeight;
    const need = (2 * Math.atan(Math.tan((wide * Math.PI) / 360) / this.aspect) * 180) / Math.PI;
    return this.view.to(pointOf(f, ...eye), pointOf(f, ...at), clamp(Math.max(fov, need), fov, 98), sec);
  }
  update(dt) {
    this.t += dt;
    if (this.shot && !this.leaving && Math.abs(innerWidth / innerHeight - this.aspect) > 0.05) this.look(...this.shot, 0.3);
    this.view.update(dt);
    if (this.leaving) return;
    if (this.G.input.hit('crouch') && this.t > 0.4) return void this.leave({});
    this.work(dt);
  }
  work() {}
  async leave(r = {}, sec = 0.9) {
    if (this.leaving) return;
    this.leaving = true;
    this.btn.remove();
    this.G.hud.prompt(null);
    this.letGo?.();
    await this.view.back(sec);
    this.finish(r);
  }
  dispose() {
    this.btn.remove();
    this.G.hud.prompt(null);
    this.letGo?.();
    this.gone?.();
    this.G.input.press?.('fire', false, 'bot');
    this.G.touch?.layout?.('walk');
  }
}

/** One line of a list for each kind of mistake, and never two at once: the lists say one thing each, about one thing each. */
export function remark(S, list, gap = 7) {
  let at = -99;
  const said = new Set();
  return (i) => {
    if (S.time < at + gap || S.G.talk.now) return false;
    const n = said.has(i) ? list.findIndex((_, k) => !said.has(k)) : i;
    if (n < 0) return false;
    said.add(n);
    at = S.time;
    S.bark(...list[n]);
    return true;
  };
}
