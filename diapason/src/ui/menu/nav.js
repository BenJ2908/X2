// Getting about a menu without a mouse: arrows or WASD, a pad's stick, Tab. Whatever has focus is the current item, and
// pointing at something with a mouse focuses it too, so there is only ever one lit thing on the page.
const FOCUS = 'button:not([disabled]), input:not([disabled])';
export const DIRS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
};

/** Everything in `root` that can take focus and can be seen, in reading order. */
export const items = (root) => [...root.querySelectorAll(FOCUS)].filter((e) => e.tabIndex >= 0 && e.getClientRects().length);

const outOfLine = (a0, a1, b0, b1) => Math.max(0, b0 - a1, a0 - b1);

/** The nearest item in a direction. At the end of a column it comes round to the other end. */
export function neighbour(root, dir) {
  const list = items(root);
  const from = document.activeElement;
  if (!list.length) return null;
  if (!list.includes(from)) return list[0];
  const vertical = dir === 'up' || dir === 'down';
  const sign = dir === 'down' || dir === 'right' ? 1 : -1;
  const a = from.getBoundingClientRect();
  let best = null;
  let bestScore = Infinity;
  let far = null;
  let farthest = 0;
  for (const e of list) {
    if (e === from) continue;
    const b = e.getBoundingClientRect();
    const ahead = sign * (vertical ? b.top + b.bottom - a.top - a.bottom : b.left + b.right - a.left - a.right) * 0.5;
    const off = vertical ? outOfLine(a.left, a.right, b.left, b.right) : outOfLine(a.top, a.bottom, b.top, b.bottom);
    if (ahead > 4) {
      const gap = vertical ? outOfLine(a.top, a.bottom, b.top, b.bottom) : outOfLine(a.left, a.right, b.left, b.right);
      const score = gap + off * 3 + ahead * 0.01;
      if (score < bestScore) [best, bestScore] = [e, score];
    } else if (vertical && !off && ahead < farthest) [far, farthest] = [e, ahead];
  }
  return best || far;
}

/** Controls that use left and right for themselves. Returns true when the press was used up. */
export function adjust(e, dir) {
  const sign = dir === 'right' ? 1 : -1;
  if (e.type === 'range') {
    const was = e.value;
    if (sign > 0) e.stepUp();
    else e.stepDown();
    if (e.value !== was) e.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }
  if (e.getAttribute('role') === 'switch') {
    if ((e.getAttribute('aria-checked') === 'true') !== sign > 0) e.click();
    return true;
  }
  const group = e.closest('[role="radiogroup"]');
  if (!group) return false;
  const opts = [...group.querySelectorAll('[role="radio"]')];
  const next = opts[opts.indexOf(e) + sign];
  if (next) {
    next.click();
    next.focus({ preventScroll: true });
  }
  return true;
}

/** Next or previous in reading order, for Tab and a pad's shoulder buttons. */
export function along(root, sign) {
  const list = items(root);
  if (!list.length) return null;
  const i = list.indexOf(document.activeElement);
  return list[(i + sign + list.length) % list.length] || list[0];
}
