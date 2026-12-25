// Hands to controls. Mouse, thumb, stick or keys all move the same aim; what they feel like differs, what they can do does not.
//   mouse   look to steer · fire · hold aim to lock, let go to throw · W or Shift boost · S or C brake · A D slide · V outside
//   keys    arrows steer · Space fires · F locks
//   pad     left stick steers (so does the right) · RT fire · LT lock · A or L3 boost · B brake · bumpers slide · Y outside
//   touch   left thumb steers, dragging looks · buttons for fire, boost, brake · touch Lock once: it throws by itself
import { clamp, damp } from '../../core/util.js';

const RATE = 1.75; // radians a second at full stick

export class Helm {
  constructor(F) {
    this.F = F;
    this.sx = this.sy = 0;
    this.ctl = { fire: false, lock: false, boost: 0, brake: 0, side: 0, use: false, view: false };
  }
  read(dt) {
    const { G, boat } = this.F;
    const I = G.input;
    const c = this.ctl;
    const keys = I.device === 'mouse';
    const pad = I.device === 'pad';
    const held = (k) => (I.held.has(`k${k}`) ? 1 : 0);
    let [x, y] = [0, 0];
    let [side, thrust] = [0, 0];
    if (keys) {
      x = held('ArrowRight') - held('ArrowLeft');
      y = held('ArrowUp') - held('ArrowDown');
      // the arrows also count as walking: take them out again
      side = clamp(I.move.x, -1, 1) - (I.move.x ? x : 0);
      thrust = clamp(I.move.y, -1, 1) - (I.move.y ? y : 0);
    } else {
      x = I.move.x;
      y = I.move.y;
      if (pad) side = (I.down('grenade') ? 1 : 0) - (I.down('ring') ? 1 : 0);
    }
    // arrow keys are a blunter tool than a mouse, and get the help a stick gets
    this.arrows = I.look.x || I.look.y || !keys ? 0 : x || y ? 2.5 : Math.max(0, (this.arrows || 0) - dt);
    if (I.invert) y = -y;
    const soft = keys ? 7 : 16; // keys come up to full deflection; a stick is already where the thumb put it
    this.sx = damp(this.sx, x, soft, dt);
    this.sy = damp(this.sy, y, soft, dt);
    const bend = (v) => v * (0.45 + 0.55 * Math.abs(v));
    const rate = RATE * (1 + 0.55 * boat.brake) * dt;
    boat.steer(-bend(this.sx) * rate - I.look.x, bend(this.sy) * rate * 0.85 - I.look.y);
    c.side = Math.abs(side) > 0.2 ? clamp(side, -1, 1) : 0;
    const jump = I.down('jump');
    c.boost = I.down('sprint') || thrust > 0.4 || (pad && jump) ? 1 : 0;
    c.brake = I.down('crouch') || thrust < -0.4 ? 1 : 0;
    if (c.brake) c.boost = 0;
    c.fire = I.down('fire') || (keys && jump);
    c.lock = I.down('aim') || (!pad && I.down('ring'));
    // the Lock button on the glass stays down until it is touched again: let it go for them once the rings have closed
    if (c.lock && I.device === 'touch' && this.F.shots.lockK >= 1) {
      this.full = (this.full || 0) + dt;
      if (this.full > 0.22) {
        c.lock = false;
        G.touch?._latch?.(false);
      }
    } else this.full = 0;
    c.use = I.down('use');
    c.view = I.hit('melee') || (pad && I.hit('next'));
    return c;
  }
  /** How far the stick is over, for the hand in the cockpit. */
  get lean() {
    const b = this.F.boat;
    return clamp((b.yaw - b.aimYaw) * 2, -1, 1);
  }
  get tip() {
    const b = this.F.boat;
    return clamp((b.aimPitch - b.pitch) * 2.4, -1, 1);
  }
}
