// Rows of instance data in one interleaved buffer. A row is written once, when something is born, and the graphics
// card works out the rest from the clock. Most frames upload nothing at all.
import * as THREE from 'three';

const NEAR = 40; // rows this close together are sent as one span

export class Pool {
  /**
   * rows: how many. names: attribute names, four floats each.
   * keep: rows at the front that take() never hands out, for things that are rewritten every frame.
   * packed: always fill the first gap, so that only the front of the buffer needs drawing. For the heavier shapes.
   */
  constructor(rows, names, keep = 0, packed = false) {
    this.packed = packed;
    this.rows = rows;
    this.names = names;
    this.keep = keep;
    this.stride = names.length * 4;
    this.data = new Float32Array(rows * this.stride);
    this.dies = new Float32Array(rows).fill(-1);
    this.head = keep;
    this.last = -1; // the moment the last thing in here dies; after that there is nothing to draw
    this.spans = [
      { start: 0, count: 0, a: 1e9, b: -1 },
      { start: 0, count: 0, a: 1e9, b: -1 },
    ];
    this.buffer = new THREE.InstancedInterleavedBuffer(this.data, this.stride, 1).setUsage(THREE.DynamicDrawUsage);
    this.buffer.onUploadCallback = () => this._sent();
  }

  /** Geometry with this pool as its instances. base: a BufferGeometry with the shape to repeat. */
  geometry(base) {
    const g = new THREE.InstancedBufferGeometry();
    g.setIndex(base.index);
    for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    this.names.forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buffer, 4, i * 4)));
    g.instanceCount = this.rows;
    return g;
  }

  /** Claim a row until `dies`. Prefers one that has finished; otherwise the one nearest its end. Returns its offset in `data`. */
  take(now, dies) {
    const from = this.packed ? this.keep : this.head;
    const tries = this.packed ? this.rows - this.keep : 6;
    let best = from;
    for (let i = 0; i < tries; i++) {
      let r = from + i;
      if (r >= this.rows) r += this.keep - this.rows;
      if (this.dies[r] <= now) {
        best = r;
        break;
      }
      if (this.dies[r] < this.dies[best]) best = r;
    }
    this.head = best + 1 >= this.rows ? this.keep : best + 1;
    this.dies[best] = dies;
    if (dies > this.last) this.last = dies;
    this.touch(best);
    return best * this.stride;
  }

  /** How many rows from the front have to be drawn to show everything that is alive. */
  used(now) {
    let r = this.rows;
    while (r > 0 && this.dies[r - 1] <= now) r--;
    return r;
  }

  /** Mark a row as changed. */
  touch(row) {
    const [p, q] = this.spans;
    const s = p.b < 0 || (row >= p.a - NEAR && row <= p.b + NEAR) ? p : q;
    if (row < s.a) s.a = row;
    if (row > s.b) s.b = row;
  }

  /** Hand the changed rows to three.js. Call once a frame, after everything has been written. */
  flush() {
    if (this.spans[0].b < 0) return;
    const list = this.buffer.updateRanges;
    list.length = 0;
    for (const s of this.spans) {
      if (s.b < 0) continue;
      s.start = s.a * this.stride;
      s.count = (s.b - s.a + 1) * this.stride;
      list.push(s);
    }
    this.buffer.needsUpdate = true;
  }
  _sent() {
    for (const s of this.spans) {
      s.a = 1e9;
      s.b = -1;
    }
  }

  /** Forget everything. */
  clear() {
    this.dies.fill(-1);
    this.head = this.keep;
    this.last = -1;
    this.data.fill(0);
    this.spans[0].a = 0;
    this.spans[0].b = this.rows - 1;
  }

  /** Move every birth back by `sec`, so the clock can be wound back before it loses precision. slot: which float holds the birth. */
  rewind(sec, slot = 3) {
    for (let r = 0; r < this.rows; r++) {
      this.data[r * this.stride + slot] -= sec;
      this.dies[r] -= sec;
    }
    this.last -= sec;
    this.spans[0].a = 0;
    this.spans[0].b = this.rows - 1;
  }
}

/** Unit quad as an instancing base. `corner` runs -1..1 both ways. */
export function quadBase() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('corner', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}
