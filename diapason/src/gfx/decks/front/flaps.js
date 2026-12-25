// The live half of departureBoard(): rows of split flaps that riffle round to new letters.
//
//   const F = departureBoard(b, { at: [0, 5.4, -34], both: true, hang: 4 });          // in build
//   const board = new FlapBoard(L, F.faces);  board.set(notices.board(n));            // in setup
//   board.update(dt) every frame; board.busy is true while it clatters; board.dispose()
import * as THREE from 'three';
import { FONTS } from '../../signs.js';

const COLS = 27;
const HEAD = 0.62;
const ROW = 0.4;
const GAP = 0.05;
const ROWS = 8;
const W = 8.4;
const lines = [];
for (let i = 0; i < ROWS; i++) lines.push({ y: (ROWS - 1 - i) * (ROW + GAP), h: ROW });
lines.unshift({ y: ROWS * (ROW + GAP) + GAP, h: HEAD });
/** Size of the flap area, metres. lines[0] is the heading, then eight rows from the top. */
export const FLAPS = { w: W, h: ROWS * (ROW + GAP) + GAP + HEAD, lines, cols: COLS, headCols: 18 };
const ABC = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ.0123456789';

export class FlapBoard {
  /** faces: from departureBoard(). o: ink, amber (colour of the heading), speed (1) */
  constructor(L, faces, o = {}) {
    this.L = L;
    this.o = o;
    const px = 1024 / W;
    this.c = document.createElement('canvas');
    this.c.width = 1024;
    this.c.height = Math.round(FLAPS.h * px);
    this.g = this.c.getContext('2d');
    this.px = px;
    this.tex = new THREE.CanvasTexture(this.c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    // the printed face behind it is a decal, pulled forward by the same trick: pull harder
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -12 });
    this.geo = new THREE.PlaneGeometry(W, FLAPS.h).translate(0, FLAPS.h / 2, 0);
    this.meshes = faces.map((f) => {
      const m = new THREE.Mesh(this.geo, this.mat);
      m.position.set(f.x, f.y, f.z);
      m.quaternion.fromArray(f.q);
      L.scene.add(m);
      return m;
    });
    // every cell: what it shows, what it should show, how long it still has to riffle
    this.cells = lines.map((_, r) => Array.from({ length: r ? COLS : FLAPS.headCols }, () => ({ now: ' ', want: ' ', t: 0 })));
    this.busy = false;
    this.clock = 0;
    this.cells.forEach((row, r) => row.forEach((_, i) => this._draw(r, i)));
  }
  /** say: { head: [left, right], rows: [[left, right], ...] }, as story/notices.js board() gives it. now: no riffling. */
  set(say, now = false) {
    const put = (r, a, b) => {
      const n = this.cells[r].length;
      const s = String(a || '').toUpperCase();
      const e = String(b || '').toUpperCase();
      const line = (s.padEnd(n).slice(0, Math.max(0, n - e.length)) + e).slice(0, n);
      this.cells[r].forEach((c, i) => {
        c.want = line[i];
        if (c.want === c.now) return;
        c.t = now ? 0 : 0.25 + i * 0.028 + r * 0.09 + Math.random() * 0.25;
        if (now) {
          c.now = c.want;
          this._draw(r, i);
        } else this.busy = true;
      });
    };
    put(0, say.head?.[0], say.head?.[1]);
    for (let i = 0; i < ROWS; i++) put(i + 1, ...(say.rows?.[i] || ['', '']));
    this.tex.needsUpdate = true;
  }
  update(dt) {
    if (!this.busy) return;
    this.clock += dt;
    if (this.clock < 0.05) return;
    const step = this.clock;
    this.clock = 0;
    this.busy = false;
    this.cells.forEach((row, r) =>
      row.forEach((c, i) => {
        if (c.now === c.want && c.t <= 0) return;
        c.t -= step * (this.o.speed || 1);
        c.now = c.t <= 0 ? c.want : ABC[(ABC.indexOf(c.now) + 1 + ((r + i) % 3)) % ABC.length];
        if (c.t > 0) this.busy = true;
        this._draw(r, i, c.t > 0);
      }),
    );
    this.tex.needsUpdate = true;
  }
  _draw(r, i, moving) {
    const g = this.g;
    const l = lines[r];
    const n = this.cells[r].length;
    const w = this.c.width / n;
    const h = l.h * this.px;
    const x = i * w;
    const y = this.c.height - (l.y + l.h) * this.px;
    g.fillStyle = '#090a09';
    g.fillRect(x, y - 1, w, h + 2);
    const q = g.createLinearGradient(0, y, 0, y + h);
    q.addColorStop(0, '#2a2c29');
    q.addColorStop(0.49, '#1b1d1b');
    q.addColorStop(0.5, '#262826');
    q.addColorStop(1, '#141614');
    g.fillStyle = q;
    g.fillRect(x + w * 0.05, y + h * 0.04, w * 0.9, h * 0.92);
    const ch = this.cells[r][i].now;
    if (ch !== ' ') {
      g.fillStyle = r ? this.o.ink || '#efe4c8' : this.o.amber || '#ffb648';
      g.globalAlpha = moving ? 0.75 : 1;
      g.font = `700 ${h * 0.86}px ${FONTS.ui}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(ch, x + w / 2, y + h * 0.54, w * 0.88);
      g.globalAlpha = 1;
    }
    g.fillStyle = '#050605';
    g.fillRect(x + w * 0.05, y + h * 0.49, w * 0.9, Math.max(1, h * 0.028));
  }
  dispose() {
    for (const m of this.meshes) m.removeFromParent();
    this.geo.dispose();
    this.mat.dispose();
    this.tex.dispose();
  }
}
