// Who works at Battery Six. They are deaf, and pleasant about it.
export function people(S, L, W) {
  W.threl = S.npc('threlkeld', 't-mess', { do: 'drink', held: 'mug', alert: 'stay' });
  W.bao = S.npc('bao', 'b-mess', { do: 'idle', alert: 'stay' });
  W.merri = S.npc('merriweather', 'sleeper', { do: 'sleep', alert: 'stay' });
  L.cells.get('mess').group.add(W.merri.body.root);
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
}
