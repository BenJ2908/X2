// What happens to your guns. You are off shift when it starts, and where you are going they would rattle: Obuya has sent them down
// under the cloth of the soup trolley, and there they stay until there is something to be done with them.
const LEFT = 'left6'; // kept in the save, so that going to bed in the middle does not lose them
const USUAL = ['carbine', 'shutter', 'bell', 'reed'];

export function disarm(S) {
  const { weapons: W, save } = S.G;
  if (W.list.length > 1) save.data[LEFT] = W.snapshot();
  W.take('all');
  W.grenades = 0;
  W.select('key');
}
export function rearm(S) {
  const { weapons: W, save } = S.G;
  if (W.list.length > 1) return;
  const left = save.data[LEFT];
  if (left) W.restore(left);
  for (const g of USUAL) S.issue(g);
  S.issue('clapper', 1);
  W.select('carbine', { show: true });
}
