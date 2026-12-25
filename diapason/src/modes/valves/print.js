// Everything printed, enamelled or scribbled in a wind-chest, drawn once onto one sheet.
import * as THREE from 'three';
import { makeRng } from '../../core/util.js';

const INK = '#231d17';
const BONE = '#efe5cd';
const GREEN = '#1f4a3f';
const RED = '#a5331f';
const SIGN = '"Federo","Gill Sans",sans-serif';
const HAND = '"Sofia Sans Semi Condensed","Arial Narrow",sans-serif';

/** A sheet of printing. add(name, w, h, draw(g, w, h)) reserves a place; uv(name) says where it is once finished. */
export class Sheet {
  constructor(size = 1024) {
    this.size = size;
    this.c = document.createElement('canvas');
    this.c.width = this.c.height = size;
    this.g = this.c.getContext('2d');
    this.x = this.y = this.row = 0;
    this.at = new Map();
  }
  add(name, w, h, draw) {
    if (this.x + w > this.size) {
      this.x = 0;
      this.y += this.row;
      this.row = 0;
    }
    const { g, x, y, size } = this;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    draw(g, w, h);
    g.restore();
    this.at.set(name, [(x + 1) / size, 1 - (y + h - 1) / size, (x + w - 1) / size, 1 - (y + 1) / size]);
    this.x += w;
    this.row = Math.max(this.row, h);
    return this;
  }
  uv(name) {
    return this.at.get(name);
  }
  texture() {
    const t = new THREE.CanvasTexture(this.c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
}

function lines(g, text, x, y, w, h, font, max = 1, weight = '') {
  const l = String(text).split('\n');
  let s = Math.min(h / (l.length * 1.02), h * max);
  g.font = `${weight}${s}px ${font}`;
  const widest = Math.max(...l.map((t) => g.measureText(t).width));
  s *= Math.min(1, w / widest);
  g.font = `${weight}${s}px ${font}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  l.forEach((t, i) => g.fillText(t, x, y + (i - (l.length - 1) / 2) * s * 1.02 + s * 0.05));
  return s;
}
const plate = (bg, fg, edge) => (text) => (g, w, h) => {
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = edge || fg;
  g.lineWidth = h * 0.03;
  g.strokeRect(h * 0.075, h * 0.075, w - h * 0.15, h * 0.85);
  g.fillStyle = fg;
  lines(g, text, w / 2, h / 2, w - h * 0.42, h * 0.72, SIGN, 0.56);
};
/** Green plate for the customers. */
export const namePlate = plate(GREEN, BONE);
/** Bone plate for the people who only think they are: small, so in the plainest letters there are. */
export const otherPlate = (text) => (g, w, h) => {
  g.fillStyle = BONE;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = RED;
  g.lineWidth = h * 0.05;
  g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
  g.fillStyle = INK;
  lines(g, text, w / 2, h / 2, w - h * 0.3, h * 0.78, HAND, 0.62, '800 ');
};

/** Pressure dial. mark: where the green begins (0..1 on the scale of the needle, see NEEDLE). */
export const dial = (mark, text) => (g, w) => {
  const r = w / 2;
  g.fillStyle = '#f1e8d2';
  g.fillRect(0, 0, w, w);
  g.translate(r, r);
  const a = (k) => -Math.PI / 2 - 2.25 + 4.5 * k;
  const band = (from, to, col, r0, wd) => {
    g.strokeStyle = col;
    g.lineWidth = r * wd;
    g.beginPath();
    g.arc(0, 0, r * r0, a(from), a(to));
    g.stroke();
  };
  band(mark * FULL, 1, '#3f8a67', 0.76, 0.2);
  band(0, 0.12, RED, 0.8, 0.12);
  g.strokeStyle = INK;
  for (let i = 0; i <= 20; i++) {
    const t = a(i / 20);
    const big = i % 5 === 0;
    g.lineWidth = r * (big ? 0.045 : 0.022);
    g.beginPath();
    g.moveTo(Math.cos(t) * r * 0.9, Math.sin(t) * r * 0.9);
    g.lineTo(Math.cos(t) * r * (big ? 0.66 : 0.78), Math.sin(t) * r * (big ? 0.66 : 0.78));
    g.stroke();
  }
  g.fillStyle = INK;
  lines(g, text || 'WIND', 0, r * 0.62, r * 0.8, r * 0.26, SIGN);
};
/** Where full pressure stands on that dial. Past it there is only enthusiasm. */
export const FULL = 0.86;

/** Clock for a job that is late: the hand starts at the top and comes round. The last quarter is red. */
export const clockFace = () => (g, w) => {
  const r = w / 2;
  g.fillStyle = '#f1e8d2';
  g.fillRect(0, 0, w, w);
  g.translate(r, r);
  g.fillStyle = '#d9694b';
  g.beginPath();
  g.moveTo(0, 0);
  g.arc(0, 0, r * 0.88, Math.PI, Math.PI * 1.5);
  g.fill();
  g.fillStyle = '#f1e8d2';
  g.beginPath();
  g.arc(0, 0, r * 0.6, 0, 7);
  g.fill();
  g.strokeStyle = INK;
  for (let i = 0; i < 60; i++) {
    const t = (i / 60) * Math.PI * 2;
    const big = i % 15 === 0;
    g.lineWidth = r * (big ? 0.06 : i % 5 ? 0.014 : 0.035);
    g.beginPath();
    g.moveTo(Math.cos(t) * r * 0.9, Math.sin(t) * r * 0.9);
    g.lineTo(Math.cos(t) * r * (big ? 0.68 : 0.8), Math.sin(t) * r * (big ? 0.68 : 0.8));
    g.stroke();
  }
  g.fillStyle = INK;
  lines(g, 'TIME', 0, -r * 0.32, r * 0.6, r * 0.2, SIGN);
  lines(g, 'ALLOWED', 0, r * 0.34, r * 0.66, r * 0.17, SIGN);
};

/** A brown luggage tag somebody has written on in pencil. */
export const tag =
  (text, seed = 1) =>
  (g, w, h) => {
    const rng = makeRng(seed);
    g.fillStyle = '#cdb27c';
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.16;
    for (let i = 0; i < 70; i++) {
      g.fillStyle = rng() < 0.5 ? '#8a6a38' : '#e6d2a4';
      g.fillRect(rng() * w, rng() * h, rng() * 26, 1 + rng() * 1.5);
    }
    // somebody put a mug down on it
    g.globalAlpha = 0.2;
    g.strokeStyle = '#6b4420';
    g.lineWidth = h * 0.035;
    g.beginPath();
    g.arc(w * 0.92, h * 0.94, h * 0.42, 0, 7);
    g.stroke();
    g.globalAlpha = 1;
    const l = String(text).split('\n');
    let s = (h * 0.8) / l.length;
    const width = (t, z) => {
      g.font = `italic 600 ${z}px ${HAND}`;
      return g.measureText(t).width * 1.06;
    };
    s = Math.min(s, h * 0.34, ...l.map((t) => (s * (w * 0.88)) / Math.max(1, width(t, s))));
    g.fillStyle = '#2b3150';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    l.forEach((t, i) => {
      let x = w * 0.06 + rng() * w * 0.03;
      const y = h * 0.5 + (i - (l.length - 1) / 2) * s * 1.0;
      const tilt = (rng() - 0.6) * 0.05;
      for (const ch of t) {
        const z = s * (0.94 + rng() * 0.12);
        g.font = `italic 600 ${z}px ${HAND}`;
        g.save();
        g.translate(x, y + tilt * (x - w / 2) + (rng() - 0.5) * s * 0.09);
        g.rotate((rng() - 0.5) * 0.14 + tilt);
        g.fillText(ch, 0, 0);
        g.restore();
        x += g.measureText(ch).width * 1.05 + (rng() - 0.5) * s * 0.03;
      }
    });
  };
