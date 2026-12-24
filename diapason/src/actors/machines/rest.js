// THE REST. The Quiet's champion: 4.6 m of layered felt with a muffled bell for a head, two piano dampers for fists, hung
// with old wax seals. Slow, sad, unstoppable.
//
// setPose(name)    stand     breathes, head low
//                  walk      (also chosen by itself while speed > 0.15; good up to about 1.5 m/s)
//                  raise     both fists go up over its head and stay there. Give it 1.1 s before slam
//                  slam      down they come. They land SLAM_AT (0.32 s) after the call; it stays bent for a second, then stands
//                  hush      opens its arms and the bell swings: the wave leaves at HUSH_AT (1.0 s) of 2.4 s, then stands
//                  sweep     one arm goes round in front of it, lands across at SWEEP_AT (0.55 s) of 1.5 s
//                  kneel     sinks on its knees and holds its head
//                  collapse  finished: sits, folds, lies down in 4 s and stays. fall() does this too
// pose             the current one, poseT seconds into it
// aim(yaw, pitch)  the head turns to look (60 degrees)
// hideSeal(i)      seal i cracks off (0 chest, 1 its right shoulder, 2 its left shoulder, 3 belly, 4 back). seals[i] is false after
// fist(out, i)     where fist i is (0 right, 1 left). onStep(i, point) is called as each foot lands
// Parts for rayHit seal0..seal4 (while they hang), head, body, arm, leg
// muzzle/head      the glass eye that hangs under the bell where a clapper would be
// size             { radius: 1.05, height: 4.4 }
import { Machine } from './machine.js';

export class Rest extends Machine {
  static size = { radius: 1.05, height: 4.4 };
  constructor(G) {
    super(G, 'rest', (b) => b.on('root', () => b.cyl('felt', { at: [0, 0, 0], r: 1, r2: 0.5, h: 4 })), { height: 4.4, shadow: 1.7 });
    this.shapes = [{ part: 'body', joint: 'root', a: [0, 1, 0], b: [0, 3.4, 0], r: 0.9 }];
    this.broad = 3.4;
    this.pose = 'stand';
    this.poseT = 0;
    this.seals = [true, true, true, true, true];
    this.SLAM_AT = 0.32;
    this.HUSH_AT = 1;
    this.SWEEP_AT = 0.55;
    this.onStep = null;
  }
  setPose(n) {
    this.pose = n;
    this.poseT = 0;
  }
  hideSeal(i) {
    this.seals[i] = false;
  }
  fist(out) {
    return out.copy(this.root.position);
  }
}
