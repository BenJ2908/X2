// Who works at Battery Six. They are deaf, and pleasant about it.
import T from '../../story/lines/w3.js';
import { ears } from './place.js';
import { Mover } from '../../world/mover.js';
import { SOFA } from './map.js';

export function people(S, L, W) {
  const add = (cell, who, at, o) => {
    const n = S.npc(who, at, { alert: 'stay', ...o });
    if (cell) L.cells.get(cell).group.add(n.body.root);
    return n;
  };
  W.threl = add(null, 'threlkeld', 't-mess', { do: 'drink', held: 'mug' });
  W.bao = add(null, 'bao', 'b-mess', { do: 'work', low: false });
  W.merri = add('mess', 'merriweather', 'sleeper', { do: 'sleep' });
  W.coat = coat(L);
  snores(L);
  // off watch, and answering whatever they think you said
  add('mess', 'gunner', 'g-one', { do: 'sit', held: 'mug', seed: 2, name: 'Gunner', chat: T.mess_one });
  add('mess', 'gunner', 'g-two', { do: 'sit', seed: 5, name: 'Gunner', chat: T.mess_two });
  // the reason you are here, on his way down with a handkerchief
  add('low', 'gunner', 'sprake', { do: 'sit', seed: 7, name: 'Gunner Sprake', chat: T.sprake });
  /** Both of them beside the gun, where they stay until the tea is made. */
  W.atGun = (now) => {
    for (const [n, at] of [
      [W.threl, 't-gun'],
      [W.bao, 'b-gun'],
    ]) {
      if (now) n.warp(at);
      else n.goToMark(at, { do: 'watch' });
    }
  };
  W.pair = new Mover(L, { at: [0.62, 1.02, 9.12], ry: Math.PI / 2, build: (b) => ears(b, [0, 0, 0], 'oxblood') });
  W.pair.root.visible = false;
}

/** Through anything. It is the only way to tell that there is somebody under the coat. */
function snores(L) {
  const at = { x: SOFA.at[0] - 0.4, y: 0.8, z: SOFA.at[2] - 0.5 };
  let t = 2;
  L.add({
    update(dt) {
      if ((t -= dt) > 0) return;
      t = 4.6 + L.rng() * 1.6;
      if (!L.G.mode) L.G.audio?.at?.('snore', at, { vol: 0.4, range: 9, rate: 0.94 + L.rng() * 0.1 });
    },
    dispose() {},
  });
}

/** Whoever is under it has not moved since Thursday. */
function coat(L) {
  return new Mover(L, {
    at: [SOFA.at[0] - 0.46, 0.5, SOFA.at[2]],
    ry: Math.PI / 2,
    build(b) {
      // a heap with a head end and a foot end, higher over the shoulder
      const rows = [];
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        const x = -0.55 + u * 1.25;
        const h = 0.2 + 0.1 * Math.sin(Math.PI * Math.min(1, u * 1.5)) - 0.07 * u;
        rows.push([x, h]);
      }
      for (let i = 0; i < 8; i++) {
        const [x0, h0] = rows[i];
        const [x1, h1] = rows[i + 1];
        b.box('cloth', {
          at: [(x0 + x1) / 2, -0.02, 0],
          size: [x1 - x0 + 0.05, (h0 + h1) / 2 + 0.02, 0.5 - 0.05 * Math.abs(i - 3)],
          tint: 'slate',
          bevel: 0.07,
        });
      }
    },
  });
}
