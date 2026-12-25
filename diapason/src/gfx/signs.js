// Every painted sign, stencil, number, poster and dial face in a level, packed into one canvas atlas.
import * as THREE from 'three';

export const FONTS = { sign: '"Federo","Gill Sans","Trebuchet MS",sans-serif', ui: '"Sofia Sans Semi Condensed","Arial Narrow",Arial,sans-serif' };
const INK = '#1b1d1c',
  BONE = '#ece2c9',
  RED = '#a5331f',
  GREEN = '#1f4a3f',
  BRASS = '#c79a45';

/** The Unison's mark: one note sitting on one line. */
export function emblem(g, x, y, r, col) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = g.fillStyle = col;
  g.lineWidth = r * 0.13;
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.stroke();
  g.fillRect(-r * 0.78, -r * 0.055, r * 1.56, r * 0.11);
  g.save();
  g.rotate(-0.32);
  g.beginPath();
  g.ellipse(0, 0, r * 0.34, r * 0.25, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillRect(r * 0.25, -r * 0.72, r * 0.09, r * 0.7);
  g.restore();
}

const wrap = (g, text, w) => {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const t = line ? `${line} ${word}` : word;
      if (g.measureText(t).width > w && line) {
        out.push(line);
        line = word;
      } else line = t;
    }
    out.push(line);
  }
  return out;
};

// Each style draws into a w x h cell. px = texels per metre is chosen by the caller.
export const SIGN_STYLES = {
  /** Raised enamel plate with a border: deck and room names. */
  plate(g, w, h, t, o) {
    const bg = o.bg || GREEN,
      fg = o.fg || BONE;
    g.fillStyle = bg;
    rr(g, 2, 2, w - 4, h - 4, h * 0.12);
    g.fill();
    g.strokeStyle = fg;
    g.lineWidth = Math.max(1.5, h * 0.028);
    rr(g, h * 0.09, h * 0.09, w - h * 0.18, h * 0.82, h * 0.07);
    g.stroke();
    fit(g, t, w / 2, h * 0.53, w - h * 0.5, h * 0.52, fg, FONTS.sign);
    bolts(g, w, h, fg);
  },
  /** Paint through a stencil, straight on the wall. */
  stencil(g, w, h, t, o) {
    fit(g, t, w / 2, h * 0.53, w * 0.98, h * 0.86, o.fg || INK, FONTS.sign);
    g.globalCompositeOperation = 'destination-out';
    for (let x = h * 0.45; x < w; x += h * 0.62) g.fillRect(x, 0, Math.max(1, h * 0.028), h);
    speck(g, w, h);
    g.globalCompositeOperation = 'source-over';
  },
  paint(g, w, h, t, o) {
    fit(g, t, w / 2, h * 0.53, w * 0.98, h * 0.86, o.fg || BONE, FONTS.sign);
  },
  small(g, w, h, t, o) {
    g.fillStyle = o.bg || BONE;
    rr(g, 1, 1, w - 2, h - 2, h * 0.08);
    g.fill();
    g.fillStyle = o.fg || INK;
    const n = String(t).split('\n').length,
      s = Math.min((h * 0.8) / n / 1.12, h * 0.5);
    g.font = `600 ${s}px ${FONTS.ui}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const L = wrap(g, t, w * 0.9);
    L.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (L.length - 1) / 2) * s * 1.1, w * 0.92));
  },
  hazard(g, w, h, t, o) {
    g.fillStyle = o.bg || '#c98f2c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = INK;
    const s = h * 0.9;
    for (let x = -h; x < w + h; x += s * 1.6) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + s * 0.8, h);
      g.lineTo(x + s * 0.8 + h, 0);
      g.lineTo(x + h, 0);
      g.fill();
    }
    g.globalCompositeOperation = 'destination-out';
    speck(g, w, h);
    g.globalCompositeOperation = 'source-over';
  },
  line(g, w, h, t, o) {
    g.fillStyle = o.fg || BONE;
    g.fillRect(0, h * 0.1, w, h * 0.8);
    g.globalCompositeOperation = 'destination-out';
    speck(g, w, h);
    g.globalCompositeOperation = 'source-over';
  },
  arrow(g, w, h, t, o) {
    g.fillStyle = o.fg || BONE;
    g.beginPath();
    const m = h / 2;
    g.moveTo(w * 0.04, m - h * 0.12);
    g.lineTo(w * 0.58, m - h * 0.12);
    g.lineTo(w * 0.58, h * 0.08);
    g.lineTo(w * 0.97, m);
    g.lineTo(w * 0.58, h * 0.92);
    g.lineTo(w * 0.58, m + h * 0.12);
    g.lineTo(w * 0.04, m + h * 0.12);
    g.fill();
  },
  emblem(g, w, h, t, o) {
    emblem(g, w / 2, h / 2, Math.min(w, h) * 0.44, o.fg || BONE);
  },
  banner(g, w, h, t, o) {
    g.fillStyle = o.bg || '#7c2118';
    g.fillRect(0, 0, w, h);
    const e = w * 0.07;
    g.fillStyle = o.fg || BONE;
    g.fillRect(e, 0, w * 0.018, h);
    g.fillRect(w - e - w * 0.018, 0, w * 0.018, h);
    emblem(g, w / 2, w * 0.62, w * 0.3, o.fg || BONE);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const L = String(t || '').split('\n'),
      s = w * 0.17;
    g.font = `${s}px ${FONTS.sign}`;
    L.forEach((l, i) => g.fillText(l, w / 2, h - w * 0.42 - (L.length - 1 - i) * s * 1.12, w * 0.74));
  },
  /** t = 'HEADLINE|smaller text' */
  poster(g, w, h, t, o) {
    const [a, b = ''] = String(t).split('|');
    const bg = o.bg || '#d9c79c',
      fg = o.fg || '#7c2118',
      dk = o.dk || INK;
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    (POSTER_ART[o.art] || POSTER_ART.fork)(g, w, h * 0.62, fg, bg, dk);
    g.fillStyle = dk;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let s = w * 0.15;
    g.font = `${s}px ${FONTS.sign}`;
    let L = wrap(g, a, w * 0.88);
    while (L.length * s > h * 0.24) {
      s *= 0.9;
      g.font = `${s}px ${FONTS.sign}`;
      L = wrap(g, a, w * 0.88);
    }
    L.forEach((l, i) => g.fillText(l, w / 2, h * 0.69 + i * s * 1.02, w * 0.9));
    g.font = `600 ${w * 0.056}px ${FONTS.ui}`;
    wrap(g, b, w * 0.86).forEach((l, i) => g.fillText(l, w / 2, h * 0.885 + i * w * 0.062, w * 0.9));
    g.strokeStyle = dk;
    g.lineWidth = w * 0.012;
    g.strokeRect(w * 0.03, w * 0.03, w * 0.94, h - w * 0.06);
  },
  keys(g, w, h) {
    g.fillStyle = '#efe6d0';
    g.fillRect(0, 0, w, h);
    const n = Math.round((w / h) * 5.5),
      k = w / n;
    g.fillStyle = '#8c826c';
    for (let i = 1; i < n; i++) g.fillRect(i * k - 1, 0, 2, h);
    g.fillStyle = '#15120f';
    for (let i = 0; i < n; i++) if (![2, 6].includes(i % 7)) g.fillRect((i + 0.68) * k, 0, k * 0.62, h * 0.6);
  },
};
const POSTER_ART = {
  fork(g, w, h, fg, bg, dk) {
    g.fillStyle = fg;
    g.beginPath();
    g.arc(w / 2, h * 0.52, w * 0.36, 0, 7);
    g.fill();
    g.fillStyle = bg;
    const x = w / 2,
      t = w * 0.055;
    g.fillRect(x - w * 0.13 - t / 2, h * 0.14, t, h * 0.48);
    g.fillRect(x + w * 0.13 - t / 2, h * 0.14, t, h * 0.48);
    g.beginPath();
    g.arc(x, h * 0.6, w * 0.13 + t / 2, 0, Math.PI);
    g.arc(x, h * 0.6, w * 0.13 - t / 2, Math.PI, 0, true);
    g.fill();
    g.fillRect(x - t / 2, h * 0.7, t, h * 0.24);
  },
  ear(g, w, h, fg, bg, dk) {
    g.fillStyle = dk;
    g.beginPath();
    g.ellipse(w / 2, h * 0.56, w * 0.2, w * 0.27, 0, 0, 7);
    g.fill();
    g.fillStyle = fg;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(w / 2 + s * w * 0.22, h * 0.56, w * 0.085, w * 0.13, 0, 0, 7);
      g.fill();
    }
    g.strokeStyle = fg;
    g.lineWidth = w * 0.045;
    g.beginPath();
    g.arc(w / 2, h * 0.5, w * 0.235, Math.PI * 1.05, Math.PI * 1.95);
    g.stroke();
  },
  waves(g, w, h, fg, bg, dk) {
    g.strokeStyle = fg;
    g.lineWidth = w * 0.03;
    for (let i = 1; i < 6; i++) {
      g.beginPath();
      g.arc(w * 0.5, h * 0.95, w * 0.12 * i, Math.PI * 1.12, Math.PI * 1.88);
      g.stroke();
    }
    g.fillStyle = dk;
    g.beginPath();
    g.arc(w / 2, h * 0.92, w * 0.05, 0, 7);
    g.fill();
  },
  hand(g, w, h, fg, bg, dk) {
    g.fillStyle = fg;
    g.fillRect(w * 0.2, h * 0.2, w * 0.6, h * 0.64);
    g.fillStyle = bg;
    for (let i = 0; i < 4; i++) g.fillRect(w * (0.3 + i * 0.105), h * 0.3, w * 0.075, h * 0.26);
    g.fillRect(w * 0.3, h * 0.5, w * 0.39, h * 0.24);
    g.fillRect(w * 0.7, h * 0.48, w * 0.05, h * 0.2);
  },
  cup(g, w, h, fg, bg, dk) {
    g.fillStyle = fg;
    g.beginPath();
    g.moveTo(w * 0.28, h * 0.42);
    g.lineTo(w * 0.7, h * 0.42);
    g.lineTo(w * 0.63, h * 0.82);
    g.lineTo(w * 0.35, h * 0.82);
    g.fill();
    g.strokeStyle = fg;
    g.lineWidth = w * 0.035;
    g.beginPath();
    g.arc(w * 0.71, h * 0.56, w * 0.08, -1.4, 1.6);
    g.stroke();
    g.strokeStyle = dk;
    g.lineWidth = w * 0.02;
    for (const x of [0.4, 0.49, 0.58]) {
      g.beginPath();
      g.moveTo(w * x, h * 0.37);
      g.bezierCurveTo(w * (x - 0.05), h * 0.3, w * (x + 0.05), h * 0.24, w * x, h * 0.16);
      g.stroke();
    }
  },
};
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
}
function fit(g, t, x, y, w, h, col, font) {
  g.fillStyle = col;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const L = String(t).split('\n');
  let s = h / L.length;
  g.font = `${s}px ${font}`;
  const m = Math.max(...L.map((l) => g.measureText(l).width));
  if (m > w) s *= w / m;
  g.font = `${s}px ${font}`;
  L.forEach((l, i) => g.fillText(l, x, y + (i - (L.length - 1) / 2) * s * 1.04));
}
function bolts(g, w, h, c) {
  g.fillStyle = c;
  g.globalAlpha = 0.55;
  for (const x of [h * 0.17, w - h * 0.17]) {
    g.beginPath();
    g.arc(x, h / 2, h * 0.03, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
}
let sp = 7;
const rnd = () => (sp = (sp * 16807) % 2147483647) / 2147483647;
function speck(g, w, h) {
  const n = Math.min(900, (w * h) / 240);
  for (let i = 0; i < n; i++) {
    const r = rnd() * rnd() * 2.6 + 0.3;
    g.globalAlpha = 0.35 + rnd() * 0.6;
    g.fillRect(rnd() * w, rnd() * h, r, r * (0.5 + rnd()));
  }
  g.globalAlpha = 1;
}

export class SignAtlas {
  constructor(size = 2048) {
    this.size = size;
    this.c = document.createElement('canvas');
    this.c.width = this.c.height = size;
    this.g = this.c.getContext('2d');
    this.map = new Map();
    this.free = [[0, 0, size, size]]; // empty rectangles, largest possible, overlapping each other
    this.full = false;
  }
  /** UV rectangle [u0,v0,u1,v1] for this sign, drawing it on first use. w,h in metres. */
  region(text, style, w, h, o = {}) {
    const key = `${style}|${text}|${w.toFixed(2)}x${h.toFixed(2)}|${o.bg || ''}${o.fg || ''}${o.art || ''}`;
    let r = this.map.get(key);
    if (r) return r;
    let px = Math.min(o.px || 150, 900 / Math.max(w, h)) * (this.size / 2048);
    if (h * px < 26) px = 26 / h;
    if (w * px > this.size * 0.9) px = (this.size * 0.9) / w;
    let W, H, row;
    // when it gets crowded, small print is better than the wrong sign
    for (let i = 0; i < 4 && !row; i++, px *= 0.7) {
      W = Math.max(4, Math.round(w * px));
      H = Math.max(4, Math.round(h * px));
      row = this._place(W + 4, H + 4);
    }
    if (!row) {
      if (!this.full) console.warn('Sign atlas is full; reusing the last sign.');
      this.full = true;
      return [...this.map.values()].pop() || [0, 0, 0.01, 0.01];
    }
    const g = this.g;
    g.save();
    g.translate(row.x, row.y);
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    (SIGN_STYLES[style] || SIGN_STYLES.plate)(g, W, H, text, o);
    g.restore();
    const e = 0.75,
      s = this.size;
    r = [(row.x + e) / s, 1 - (row.y + H - e) / s, (row.x + W - e) / s, 1 - (row.y + e) / s];
    this.map.set(key, r);
    return r;
  }
  /** Room for w x h pixels in the tightest empty rectangle, or null. */
  _place(w, h) {
    let m = null;
    for (const [x, y, fw, fh] of this.free) {
      const k = Math.min(fw - w, fh - h);
      if (fw >= w && fh >= h && (!m || k < m.k)) m = { k, x, y };
    }
    if (!m) return null;
    const { x, y } = m;
    const out = [];
    for (const f of this.free) {
      const [a, c, fw, fh] = f;
      if (x >= a + fw || x + w <= a || y >= c + fh || y + h <= c) {
        out.push(f);
        continue;
      }
      if (x > a) out.push([a, c, x - a, fh]);
      if (x + w < a + fw) out.push([x + w, c, a + fw - x - w, fh]);
      if (y > c) out.push([a, c, fw, y - c]);
      if (y + h < c + fh) out.push([a, y + h, fw, c + fh - y - h]);
    }
    const inside = (p, q) => q[0] <= p[0] && q[1] <= p[1] && q[0] + q[2] >= p[0] + p[2] && q[1] + q[3] >= p[1] + p[3];
    this.free = out.filter((p, i) => p[2] > 8 && p[3] > 8 && !out.some((q, j) => i !== j && inside(p, q) && (j < i || !inside(q, p))));
    return m;
  }
  texture(aniso = 4) {
    const t = new THREE.CanvasTexture(this.c);
    t.onUpdate = () => (this.c.width = this.c.height = 1); // the card has it now: four megabytes the page need not keep
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  }
}
