// THE GRAND. Precentor Ambry's organ console, standing up: about 7 m of walnut, manuals like ribs, ranks of pipes across its
// back, piston legs in swell shoes, and Ambry behind glass in the middle of it, playing.
//
// setPose(name)    stand   breathing, pipes at rest
//                  walk    (also chosen by itself while speed > 0.2; good up to about 1.8 m/s)
//                  inhale  rears back, the great pipes spread, the lungs fill. Open the chests during this
//                  play    leans in, trumpets swing down to aim(), hands fly
//                  slam    lifts one shoe and stamps. The shoe lands SLAM_AT (0.95 s) after the call; returns to stand by itself
//                  kneel   down on one knee, chests hanging open, trumpets drooping
//                  ruin    finished: settles in 3.5 s and stays. fall() does this too
// pose             the current one, poseT seconds into it
// setChest(i, open) i 0 (its right flank), 1 (belly), 2 (its left flank); open 0..1. Shutters turn, the lung glows behind them
// breakChest(i)    that lung is gone: shutters hang, light out, it leaks steam. hurtChest(i) makes it flinch there
// aim(yaw, pitch)  the case turns up to 35 degrees and the trumpets swivel the rest of the way
// muzzle(out, i)   mouth of trumpet i, 0..9: 0-4 over its right shoulder, 5-9 over its left. `guns` = 10
// fire(i)          recoil, flash and a puff at trumpet i, and the matching key goes down
// hands(k)         0..1 how hard Ambry plays. Poses set this themselves; call it for a flourish
// foot(out, i)     where shoe i is (0 right, 1 left), for shock waves. onStep(i, point) is called as each shoe lands
// Parts for rayHit chest0 chest1 chest2 (only while more than a third open; shut they are body), head (the glass), body, leg
// size             { radius: 1.5, height: 6.4 }
import { Machine } from './machine.js';

export class Grand extends Machine {
  static size = { radius: 1.5, height: 6.4 };
  constructor(G) {
    super(G, 'grand', (b) => b.on('root', () => b.box('walnut', { at: [0, 2, 0], size: [3, 4, 1.6] })), { height: 6.4, shadow: 2.2 });
    this.shapes = [{ part: 'body', joint: 'root', box: [1.5, 2, 0.8], a: [0, 4, 0] }];
    this.broad = 4.5;
    this.pose = 'stand';
    this.poseT = 0;
    this.chests = [0, 0, 0];
    this.broken = [false, false, false];
    this.guns = 10;
    this.SLAM_AT = 0.95;
    this.onStep = null;
  }
  setPose(n) {
    this.pose = n;
    this.poseT = 0;
  }
  setChest(i, v) {
    this.chests[i] = v;
  }
  breakChest(i) {
    this.broken[i] = true;
  }
  hurtChest() {}
  fire() {}
  hands() {}
  foot(out) {
    return out.copy(this.root.position);
  }
}
