// Battery Six as a thing that stands in a level: the gun, its cupola and the piece of sky it looks at. A level builds one
// in setup() so that people can walk round it; the mode borrows it when somebody sits down.
import { makeRest } from './rest.js';
import { Marks } from './marks.js';
import { FLEETS, casting, copyOf } from './models.js';
import { Mount } from './mount.js';
import { Sky } from './sky.js';
import { Streets } from './streets.js';
import { STREETS } from './waves.js';

/** Everything it will want to be heard doing, the first things first, so that nothing has to be made in the middle of a fight. */
const SOUNDS = `impact_leather clamp_release turret_turn turret_fire latch tick click vent turret_overheat lever bell_plate whiz near_miss
  hull_hit impact_glass glass_break glass_note explosion_far metal_crash impact_felt suit_down power_down power_up rest_hush
  damper_break`.split(/\s+/);

export class Battery {
  /** o: { at: [x, y, z], yaw, rest: true if the Long Rest is coming, dome: false if the room has its own cupola } */
  constructor(L, o = {}) {
    this.L = L;
    this.sky = new Sky(L.G, L, o);
    this.mount = new Mount(L, o);
    for (const [name, spec] of Object.entries(FLEETS)) {
      const [make, max, opt] = spec;
      this.sky.fleet(name, copyOf(casting(`sky ${name}`, make)), max, opt);
    }
    this.marks = new Marks(L.G, L);
    this.streets = new Streets(this.sky);
    for (const s of Object.values(STREETS)) this.light(s.i, 1);
    // one of everything in the first picture, which is drawn behind the loading card
    this.sky.warm(true);
    this.cold = 3;
    if (o.rest) this.addRest();
    L.G.audio?.need?.(SOUNDS);
    L.add(this);
  }
  /** District i has k (0 to 1) of its lamps: the terrace the gunner can see, and that stretch of the tine behind it. */
  light(i, k) {
    this.streets.light(i, k);
    this.sky.bd.setDistrict?.(i, k);
  }
  addRest() {
    if (this.rest) return this.rest;
    this.rest = makeRest(this.L.G, this.sky);
    this._warm(true);
    this.cold ||= 3;
    return this.rest;
  }
  /** Have it drawn once, a long way off in the thick of the dust, so that nothing has to be compiled when it comes. */
  _warm(on) {
    const r = this.rest;
    if (!r || r.busy) return;
    r.root.visible = on;
    r.root.position.set(0, 400, -9000);
    r.root.traverse((m) => m.isMesh && (m.frustumCulled = !on));
  }
  /** Called with everything else in the level. The mode does the work while somebody is in the seat. */
  update(dt) {
    if (this.cold && !--this.cold) {
      this.sky.warm(false);
      this._warm(false);
    }
    if (this.inUse) return;
    this.mount.update(dt);
    this.sky.begin(dt);
    this.sky.end();
  }
  dispose() {
    this.mount.dispose();
    this.marks.dispose();
    this.rest?.dispose();
    this.streets.dispose();
    this.sky.dispose();
  }
}
