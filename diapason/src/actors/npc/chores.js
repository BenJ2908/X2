// What people do when nobody needs them. Every chore is a generator run by a Job (brains/job.js says what `yield` means), so it
// can be dropped in the middle and picked up again. `n` is the NPC.
//   fixed   it is done on a seat or against a wall: the NPC is put there and not pushed about
//   social  turns round to somebody who stops in front of it
import { angleDelta } from '../../core/util.js';
import { Job, chance, rnd, until } from '../brains/job.js';
import { inDoorway, placeOf } from './place.js';

const forEver = 1e9;

export const CHORES = {
  /** Stand about. The body has habits of its own; this adds a look round now and then. */
  idle: {
    social: true,
    *run(n) {
      for (;;) {
        yield rnd(4, 11);
        n.see(rnd(-0.9, 0.9), rnd(-0.1, 0.15), rnd(1.2, 2.8));
      }
    },
  },
  sit: {
    fixed: true,
    *run(n) {
      n.body.play('sit');
      n.useSeat();
      const sips = /^(mug|flask|pie)$/.test(n.held || '');
      for (;;) {
        yield rnd(6, 14);
        if (sips) n.body.play('drink');
        else n.see(rnd(-0.8, 0.8), rnd(-0.15, 0.1), rnd(1.5, 3));
      }
    },
  },
  lean: {
    fixed: true,
    *run(n) {
      n.body.play('lean');
      for (;;) {
        yield rnd(5, 13);
        n.see(rnd(-0.9, 0.9), 0, rnd(1.5, 3));
      }
    },
  },
  sleep: {
    fixed: true,
    *run(n) {
      n.asleep = true;
      try {
        n.body.play('sleep');
        n.useSeat();
        yield forEver;
      } finally {
        n.asleep = false;
      }
    },
  },
  /** At a desk or a panel: sitting if there is a seat under it, standing if there is not. */
  type: {
    fixed: (n, p) => n.seatAt(p) > 0,
    *run(n) {
      if (n.fixed) {
        n.body.play('sit');
        n.useSeat();
      }
      const at = { height: n.o.height };
      try {
        for (;;) {
          n.body.play('type', at);
          yield rnd(4, 10);
          n.handsOff();
          n.see(rnd(-0.35, 0.35), rnd(-0.05, 0.2), 1.6);
          yield rnd(1, 2.6);
        }
      } finally {
        n.handsOff();
      }
    },
  },
  drink: {
    social: true,
    *run(n) {
      for (;;) {
        yield rnd(1, 4);
        yield n.body.play('drink') || 3.4;
        yield rnd(3, 8);
      }
    },
  },
  /** Something needs mending. Hands in it, a turn of the wrench down low, a look at what that did. */
  work: {
    *run(n) {
      const low = n.o.low !== false;
      const at = { height: n.o.height };
      try {
        for (;;) {
          n.body.play('type', at);
          yield rnd(3, 6);
          n.body.play('idle');
          if (low && chance(0.5)) {
            n.prop('wrench');
            yield n.body.play('kneel') || 1.7;
            n.prop(null);
          } else {
            n.body.play('crank');
            yield 1.4;
          }
          n.see(rnd(-0.3, 0.3), rnd(0.1, 0.4), 1.8);
          yield rnd(1.4, 2.6);
        }
      } finally {
        n.prop(null);
        n.body.play('idle');
      }
    },
  },
  sweep: {
    *run(n) {
      const r = n.range || n.o.radius || 1.6;
      n.roam = r;
      n.slow = 0.34;
      n.tool('broom');
      try {
        n.body.play('sweep', { loop: true });
        for (;;) {
          yield rnd(3.5, 7);
          const p = n.L.nav?.random(n.place, r);
          if (!p || Math.abs(p.y - n.pos.y) > 0.3 || inDoorway(n.L, p.x, p.y, p.z)) continue;
          if (n.walkTo(p, { near: 0.2 })) yield until(() => !n.moving, 7);
        }
      } finally {
        n.roam = 0;
        n.slow = 1;
        n.tool(null);
        n.body.play('idle');
      }
    },
  },
  /** Keep a lookout along the mark's direction. */
  watch: {
    *run(n) {
      let side = chance(0.5) ? 1 : -1;
      for (;;) {
        n.see(side * rnd(0.35, 0.95), rnd(-0.05, 0.12), rnd(2.2, 4.5));
        yield rnd(2.5, 5);
        if (chance(0.16)) yield (n.body.play('look') || 2.6) + 0.5;
        side = -side;
      }
    },
  },
  /** Hold a crate. With a route, carry it round the route. */
  carry: {
    carries: true,
    *run(n) {
      n.tool('crate');
      n.body.play('carry', { loop: true, wide: 0.21 });
      try {
        yield forEver;
      } finally {
        n.tool(null);
        n.body.play('idle');
      }
    },
  },
  /** Down behind something, and staying there. */
  hide: {
    *run(n) {
      n.crouch = 1;
      try {
        for (;;) {
          yield rnd(1.5, 4);
          n.see(rnd(-1.1, 1.1), rnd(0, 0.3), rnd(0.8, 1.6));
        }
      } finally {
        n.crouch = 0;
      }
    },
  },
};

/** Any other clip name is a chore too: it is played over and over. */
export function choreOf(name) {
  return (CHORES[name] ||= {
    *run(n) {
      try {
        n.body.play(name, { loop: true });
        yield forEver;
      } finally {
        n.body.play('idle');
      }
    },
  });
}
const isFixed = (n, c, p) => (typeof c.fixed === 'function' ? c.fixed(n, p) : !!c.fixed);

/** Run another generator for so many seconds, then drop it. */
function* during(it, sec) {
  const j = new Job();
  j.start('part', it);
  try {
    yield (dt) => {
      sec -= dt;
      return sec <= 0 || !j.step(dt);
    };
  } finally {
    j.stop();
  }
}

/** Walk somewhere, trying a few times. */
export function* walk(n, p, o = {}) {
  for (let i = 0; i < 4; i++) {
    if (n.walkTo(p, o)) {
      yield () => !n.moving;
      if (n.distTo(p) < (o.near ?? 0.35) + 0.35) return true;
    }
    yield rnd(0.6, 1.6);
  }
  return false;
}

/** Be in this place, the right way round, on the seat if it is that sort of job. */
function* getTo(n, p, fixed, o) {
  if (fixed) {
    if (!n.fixed || n.distTo(p) > 0.1) {
      const foot = n.footOf(p);
      if (n.distTo(p) > 0.9 && n.distTo(foot) > 0.35) yield* walk(n, foot, { ...o, near: 0.2 });
      n.turnTo(p.yaw);
      yield until(() => Math.abs(angleDelta(n.yaw, p.yaw)) < 0.4, 1.2);
      n.slideTo(p, true);
      yield () => !n.slide;
    }
  } else {
    if (n.fixed) {
      if (n.distTo(p) < 0.1) Object.assign(p, n.footOf(p), { yaw: p.yaw });
      n.getOff();
      yield () => !n.slide;
    }
    if (n.distTo(p) > 0.3) yield* walk(n, p, o);
  }
  if (p.yaw !== undefined) n.turnTo(p.yaw);
}

/** Go somewhere and do something there. */
export function* doAt(n, p, name, sec = forEver, o) {
  const c = choreOf(name);
  n.settled = false;
  n.place = p;
  yield* getTo(n, p, isFixed(n, c, p), o);
  n.settled = true;
  n.doing = c;
  try {
    yield* during(c.run(n), sec);
  } finally {
    n.settled = false;
    n.doing = null;
  }
}

/** A stop on a route: a mark, or { at: mark, wait: seconds | [from, to], do: chore }. */
export function stopOf(G, s) {
  const o = s && s.at !== undefined ? s : { at: s };
  return { p: placeOf(G, o.at), wait: o.wait, do: o.do };
}

/** Round and round. Whatever interrupts it, it goes on to the stop it was on its way to. */
export function* patrol(n) {
  const load = choreOf(n.chore).carries ? new Job() : null;
  load?.start('load', choreOf(n.chore).run(n));
  try {
    load?.step(0);
    for (;;) {
      const s = n.route[n.leg % n.route.length];
      const w = s.wait ?? n.o.pause ?? [2, 5];
      const sec = Array.isArray(w) ? rnd(w[0], w[1]) : w;
      yield* doAt(n, s.p, s.do || (load ? 'idle' : n.chore), sec);
      n.leg++;
    }
  } finally {
    load?.stop();
  }
}

/** Potter about within `range` metres of home. */
export function* stroll(n) {
  const home = { ...n.place };
  try {
    for (;;) {
      yield* doAt(n, n.place, n.chore, rnd(3, 9));
      for (let i = 0; i < 6; i++) {
        const p = n.L.nav?.random(home, n.range);
        if (!p || Math.abs(p.y - n.pos.y) > 1.2 || n.distTo(p) < 1.2 || inDoorway(n.L, p.x, p.y, p.z)) continue;
        n.place = { x: p.x, y: p.y, z: p.z, yaw: Math.random() * Math.PI * 2 };
        break;
      }
    }
  } finally {
    n.place = home;
  }
}
