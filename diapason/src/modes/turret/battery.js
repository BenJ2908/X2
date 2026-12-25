// Battery Six as a thing that stands in a level: the gun, its cupola and the piece of sky it looks at. A level builds one
// in setup() so that people can walk round it; the mode borrows it when somebody sits down.
import { makeRest } from './rest.js';
import { Marks } from './marks.js';
import { FLEETS, casting, copyOf } from './models.js';
import { Mount } from './mount.js';
import { Sky } from './sky.js';
import { STREETS } from './waves.js';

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
    if (o.rest) this.addRest();
    for (const s of Object.values(STREETS)) this.sky.bd.setDistrict?.(s.i, 1);
    // one of everything in the first picture, which is drawn behind the loading card
    this.sky.warm(true);
    this.cold = 3;
    L.add(this);
  }
  addRest() {
    this.rest ||= makeRest(this.L.G, this.sky);
    if (this.cold) this.rest.root.visible = true;
    return this.rest;
  }
  /** Called with everything else in the level. The mode does the work while somebody is in the seat. */
  update(dt) {
    if (this.cold && !--this.cold) {
      this.sky.warm(false);
      if (this.rest && !this.inUse) this.rest.root.visible = false;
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
    this.sky.dispose();
  }
}
