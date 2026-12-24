// STAND-IN mode: finishes at once.
export function create() {
  let ok;
  const done = new Promise((r) => (ok = r));
  let t = 0;
  return {
    done,
    lock: true,
    update(dt) {
      if ((t += dt) > 1) ok({ win: true, score: 0 });
    },
    dispose() {},
  };
}
