// TUNING. The player's trade: a pitch key on a peg, a strobe drum in front of you, a cable as thick as a tree behind it.
//
//   const r = await S.mode('tuning', { string: 4, at: 'string4', lesson: true });
//
// (Being built. What is written here is what it will do; the parts that do not work yet are marked with a *.)
//
// WHAT HAPPENS
//   The strobe is a slotted brass disc lit by the string's own movement. Flat, the pattern runs to the left; sharp, it runs to
//   the right; true, it stands still. The player turns the key (mouse, A and D, wheel, either stick, a thumb) until the outer
//   rings stand still and holds them while a ring of small brass louvres claps shut round them, then does the same again,
//   finer, for the inner rings. Then the cable sings: a wave runs up it, dust jumps off the railings, the hall answers.
//
// OPTIONS
//   string    what the plate says: 4 -> STRING 4, 'BOURDON' -> as it stands. Also picks the note.
//   at        where the player stands: a mark whose yaw looks at the string, or { at: [x, y, z], ry }, or what placeStrobe()
//             returned. The mark for a tuningStand(b, { at, ry }) is L.mark('string4', x, y, z, ry), the same numbers.
//   reach     metres from the mark to the middle of the string, straight ahead (1.9, the same as tuningStand)
//   cable     the thing that moves: what placeString() returned, or anything with sing(k, dt), or an Object3D.
//             Without one the mode brings its own to stand in front of the static string: r and up say how big (0.3, 20).
//   kind      'string' (default) or 'pipe'
//   frame     for a pipe: what tuningPipe(b, …) returned. Build the pipe with live: true and the mode brings the collar.
//   lesson    teach it: one short hint at a time, a slower string
//   partials  1 or 2 (default 2): rough, then fine
//   drift     how hard it tries to creep away while you hold it (1)
//   clamped   true, or the point [x, y, z] where something is holding the string. It will not come true. See RESULT.
//   clock     seconds. When they run out the string slips and you start again, with a little longer each time.
//   note      hertz, or a name such as 'A2' or 'F#3'
//   helper    who offers to finish it after a few misses ('Dunnock')
//   quick     a short finish, for one of many
//   on        fn(what, info): the moments a level may want to talk over. See MOMENTS.
//
// RESULT
//   { cents, time, perfect, misses, helped }   cents: how far out it was left, time: seconds of work, perfect: never past it
//   { clamped: true, time }                    once it is clear that it will not come
//
// MOMENTS (o.on)
//   'start'                the key is on the peg                  'near'   the pattern has slowed to a crawl, first time
//   'over'  { n }          turned past it                         'stage'  { n } a ring has closed
//   'slip'  { n, why }     the string slipped ('clock', 'tight', 'clamp')
//   'offer'                somebody offers to finish it           'true'   it is true; the cable starts to sing
//
// ROOM. A stand the size of an engine-room telegraph, on the mark, and 1.2 m clear behind the player. Nothing else.
//
// EXPORTS
//   create(G, L, o)            the mode
//   placeString(L, o)          * a whole string that can move, to use in setup() instead of string() in build()
//   placeStrobe(L, o)          * the instrument, standing there from the start
//   stringRound(S, L, marks)   * the duty-board job: eight strings against the clock
import { promise } from './common.js';

export function create() {
  const [done, finish] = promise();
  let t = 0;
  return {
    done,
    lock: true,
    update(dt) {
      if ((t += dt) > 1) finish({ cents: 0, time: 1, perfect: false, misses: 0, helped: false });
    },
    auto() {},
    dispose() {},
  };
}
