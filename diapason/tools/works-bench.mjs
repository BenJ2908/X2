// A Builder and a stand-in Level that work in Node, for tools/works-check.mjs and tools/works-studio.mjs.
import { register } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const three = pathToFileURL(resolve(root, 'vendor/three.module.min.js')).href;
register(`data:text/javascript,${encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c); }`)}`);
globalThis.self ||= globalThis;

const { Builder } = await import('../src/gfx/builder.js');
const { RECIPES } = await import('../src/gfx/texgen.js');
await import('../src/gfx/decks/works.js');
export const TIERS = { low: { detail: 0, seg: 1.7 }, medium: { detail: 1, seg: 1.4 }, high: { detail: 1, seg: 1.1 } };

export function bench(tierName = 'medium') {
  const tier = TIERS[tierName];
  const b = new Builder({ tileOf: (n) => RECIPES[n]?.tile || 1, detail: tier.detail, seg: tier.seg });
  const asked = new Set();
  b.signs = {
    region(t, style, w, h) {
      asked.add(`${style}|${t}|${w.toFixed(2)}x${h.toFixed(2)}`);
      return [0, 0, 1, 1];
    },
  };
  b.asked = asked;
  const cells = new Map();
  const L = {
    b,
    cells,
    portals: [],
    marks: new Map(),
    zones: new Map(),
    navBoxes: [],
    cell(name, o = {}) {
      const c = { name, ...o, links: [], group: { add() {} }, u: {} };
      cells.set(name, c);
      return c;
    },
    portal(p, q, box, door = null) {
      this.portals.push({ a: p, b: q, box, door });
    },
    mark(n, x, y, z, yaw = 0) {
      this.marks.set(n, { x, y, z, yaw });
    },
    zone(n, z) {
      this.zones.set(n, z);
    },
  };
  return { b, L };
}
