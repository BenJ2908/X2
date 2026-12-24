// DAMPER. The Quiet's silence machine: a great felt bell turning under a parasol of ribs, on a tripod of pistons, 2.4 m tall.
//
// Reads from the actor
//   speed          walks on its three pistons, one foot at a time. Looks right up to about 1.4 m/s
//   aiming         true opens the eye and holds the bell still, facing aim()
// open             0..1 or null. Set body.open yourself to drive the eyelids; null (default) follows `aiming`
// aim(yaw, pitch)  the bell turns so that the eye faces that way. With nobody aiming it turns slowly like a lighthouse
// play('pulse')    one beat of silence: the hem draws in, then snaps out. The snap is at body.PULSE_AT (0.62) of 1.3 s
// play('alert')    ribs flick up, eye goes wide (0.8 s); play('stagger') lurches, eye shut (1.2 s)
// Parts for rayHit head (the eye, only while more than a third open), body (felt), leg (pistons)
// eyeOpen          0..1, how open it is right now
// muzzle/head      the eye. Sound is thinnest within `quiet` metres (8) of it
// fall             the crown lets go: the felt drops round the tripod like a curtain, ribs sag, legs sink. 2.4 s
// size             { radius: 0.62, height: 2.4 }
import { Machine } from './machine.js';

export class Damper extends Machine {
  static size = { radius: 0.62, height: 2.4 };
  constructor(G) {
    super(G, 'damper', (b) => b.on('root', () => b.cyl('felt', { at: [0, 0.8, 0], r: 0.62, r2: 0.2, h: 1.3 })), { height: 2.4, shadow: 0.8 });
    this.shapes = [
      { part: 'body', joint: 'root', a: [0, 1.1, 0], b: [0, 1.9, 0], r: 0.5 },
      { part: 'head', joint: 'root', a: [0, 1.4, -0.45], r: 0.2 },
    ];
    this.clips = { pulse: { dur: 1.3 }, alert: { dur: 0.8 }, stagger: { dur: 1.2 } };
    this.open = null;
    this.eyeOpen = 0;
    this.PULSE_AT = 0.62;
    this.quiet = 8;
  }
}
