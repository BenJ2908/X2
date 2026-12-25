// Paint that says something: numbers, crests, tallies. One small sheet, drawn once, shared by the whole fleet.
import * as THREE from 'three';
import { cloudlight } from './kit.js';

const S = 1024;
// name: [x, y, w, h] in sixteenths of the sheet
const CELLS = {
  n1: [0, 0, 2, 2],
  n2: [2, 0, 2, 2],
  n3: [4, 0, 2, 2],
  n4: [6, 0, 2, 2],
  n5: [8, 0, 2, 2],
  n6: [10, 0, 2, 2],
  crest: [12, 0, 4, 4],
  pies: [0, 2, 6, 2],
  hands: [6, 2, 6, 1],
  lift: [6, 3, 3, 1],
  heater: [9, 3, 3, 1],
  rest: [0, 4, 3, 4],
  tram: [3, 4, 3, 3],
  dept: [6, 4, 8, 1],
  guns: [6, 5, 4, 1],
  stripes: [6, 6, 4, 2],
  height: [10, 5, 6, 3],
  dials: [0, 8, 16, 4],
  ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [`d${i}`, [(i % 4) * 2, i < 4 ? 8 : 10, 2, 2]])),
  balance: [8.48, 8.4, 7.04, 1.36],
  tally: [8.48, 10.24, 3.2, 1.44],
  chart: [0, 12, 6, 4],
  photo: [6, 12, 2, 2],
  form: [8, 12, 3, 4],
  postcard: [11, 12, 4, 3],
};
let sheet = null;

export const cell = (name) => {
  const [x, y, w, h] = CELLS[name];
  const e = 0.75 / S;
  return [x / 16 + e, 1 - (y + h) / 16 + e, (x + w) / 16 - e, 1 - y / 16 - e];
};

export function decalSheet() {
  if (sheet) return sheet;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const at = (name, fn) => {
    const [x, y, w, h] = CELLS[name].map((v) => (v * S) / 16);
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    fn(w, h);
    g.restore();
  };
  const INK = '#1d1714';
  const BONE = '#efe4ca';
  const BRASS = '#d9a441';
  const RED = '#a83a28';
  const text = (s, x, y, size, col = INK, font = 'Federo, Georgia, serif', align = 'center', wide = 9999) => {
    g.fillStyle = col;
    g.font = `${size}px ${font}`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, x, y, wide);
  };
  const SANS = '"Sofia Sans Semi Condensed", "Arial Narrow", sans-serif';
  for (let i = 1; i <= 6; i++)
    at(`n${i}`, (w, h) => {
      g.fillStyle = BONE;
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.47, 0, 7);
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.41, 0, 7);
      g.stroke();
      text(String(i), w / 2, h * 0.54, h * 0.7);
    });
  // the Vergers: three small pipes, a laurel of nothing in particular
  at('crest', (w, h) => {
    g.fillStyle = BRASS;
    g.beginPath();
    g.moveTo(w * 0.14, h * 0.1);
    g.lineTo(w * 0.86, h * 0.1);
    g.lineTo(w * 0.86, h * 0.56);
    g.quadraticCurveTo(w * 0.84, h * 0.82, w * 0.5, h * 0.95);
    g.quadraticCurveTo(w * 0.16, h * 0.82, w * 0.14, h * 0.56);
    g.fill();
    g.fillStyle = '#5d1d16';
    g.beginPath();
    g.moveTo(w * 0.18, h * 0.14);
    g.lineTo(w * 0.82, h * 0.14);
    g.lineTo(w * 0.82, h * 0.56);
    g.quadraticCurveTo(w * 0.8, h * 0.78, w * 0.5, h * 0.9);
    g.quadraticCurveTo(w * 0.2, h * 0.78, w * 0.18, h * 0.56);
    g.fill();
    g.fillStyle = BRASS;
    for (const [x, t] of [[0.33, 0.34], [0.5, 0.2], [0.67, 0.34]]) {
      g.beginPath();
      g.moveTo(w * (x - 0.055), h * t);
      g.lineTo(w * (x + 0.055), h * t);
      g.lineTo(w * (x + 0.055), h * 0.62);
      g.lineTo(w * x, h * 0.76);
      g.lineTo(w * (x - 0.055), h * 0.62);
      g.fill();
      g.clearRect(w * (x - 0.032), h * 0.52, w * 0.064, h * 0.045);
    }
  });
  // one pie for every run she has been paid for
  at('pies', (w, h) => {
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 8; i++) {
        if (r * 8 + i > 12) continue;
        const [x, y] = [w * (0.065 + i * 0.124), h * (0.28 + r * 0.46)];
        g.fillStyle = BONE;
        g.beginPath();
        g.arc(x, y, 18, Math.PI, 0);
        g.lineTo(x + 14, y + 13);
        g.lineTo(x - 14, y + 13);
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 2.5;
        for (const d of [-7, 0, 7]) {
          g.beginPath();
          g.moveTo(x + d, y - 12);
          g.lineTo(x + d * 0.8, y - 5);
          g.stroke();
        }
      }
  });
  const label = (name, s, bg, fg, k = 0.6) =>
    at(name, (w, h) => {
      g.fillStyle = bg;
      g.fillRect(3, 6, w - 6, h - 12);
      text(s, w / 2, h * 0.54, h * k, fg, SANS);
    });
  label('hands', 'MIND YOUR HANDS', RED, BONE);
  label('lift', 'LIFT HERE', BONE, INK);
  label('heater', 'HEATER', BONE, INK);
  label('guns', 'GUNS', RED, BONE);
  label('dept', 'SWELL DECK  ·  PROPERTY OF THE UNISON', 'rgba(0,0,0,0)', BONE, 0.44);
  at('rest', (w, h) => {
    // the sign for silence, as sewn by several different people
    g.strokeStyle = '#d8cfe8';
    g.lineWidth = 15;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.setLineDash([17, 21]);
    g.beginPath();
    g.moveTo(w * 0.4, h * 0.1);
    g.lineTo(w * 0.64, h * 0.32);
    g.quadraticCurveTo(w * 0.4, h * 0.46, w * 0.68, h * 0.66);
    g.quadraticCurveTo(w * 0.3, h * 0.58, w * 0.52, h * 0.9);
    g.stroke();
  });
  at('tram', (w, h) => text('9', w / 2, h * 0.55, h * 0.95, BRASS));
  at('stripes', (w, h) => {
    for (let i = -4; i < 14; i++) {
      g.fillStyle = i & 1 ? INK : BRASS;
      g.beginPath();
      g.moveTo(i * 32, 0);
      g.lineTo(i * 32 + 32, 0);
      g.lineTo(i * 32 + 32 - h, h);
      g.lineTo(i * 32 - h, h);
      g.fill();
    }
  });
  at('height', (w, h) => {
    g.fillStyle = BONE;
    g.fillRect(4, 4, w - 8, h - 8);
    g.strokeStyle = RED;
    g.lineWidth = 10;
    g.strokeRect(14, 14, w - 28, h - 28);
    text('HEADROOM', w / 2, h * 0.33, 52, INK, SANS);
    text('AS SHOWN', w / 2, h * 0.68, 62, RED, SANS);
  });
  // eight dial faces in two rows
  at('dials', (w, h) => {
    const names = ['REVS', 'STEAM', 'HUM', 'PIE', 'TRIM', 'HEAT', 'OWED', 'UP'];
    names.forEach((s, i) => {
      const r = h * 0.235;
      const [x, y] = [w * ((i % 4) + 0.5) * 0.125, h * (i < 4 ? 0.25 : 0.75)];
      g.fillStyle = '#efe3c4';
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      g.strokeStyle = INK;
      for (let k = 0; k <= 20; k++) {
        const a = (-225 + k * 13.5) * (Math.PI / 180);
        g.lineWidth = k % 5 ? 1.5 : 3.5;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
        g.lineTo(x + Math.cos(a) * r * (k % 5 ? 0.8 : 0.7), y + Math.sin(a) * r * (k % 5 ? 0.8 : 0.7));
        g.stroke();
      }
      g.strokeStyle = RED;
      g.lineWidth = 6;
      g.beginPath();
      g.arc(x, y, r * 0.85, 0.35, 0.785);
      g.stroke();
      text(s, x, y + r * 0.45, r * 0.27, INK, SANS);
    });
    // and a long scale for the balance of the two arms
    g.fillStyle = '#efe3c4';
    g.fillRect(w * 0.53, h * 0.1, w * 0.44, h * 0.34);
    g.strokeStyle = INK;
    for (let k = -20; k <= 20; k++) {
      g.lineWidth = k % 5 ? 1.5 : 3;
      const x = w * (0.75 + k * 0.0102);
      g.beginPath();
      g.moveTo(x, h * 0.14);
      g.lineTo(x, h * (k % 5 ? 0.21 : 0.26));
      g.stroke();
    }
    text('LEFT', w * 0.572, h * 0.36, 25, INK, SANS, 'center', w * 0.07);
    text('MIDDLE', w * 0.75, h * 0.36, 26, RED, SANS);
    text('RIGHT', w * 0.926, h * 0.36, 25, INK, SANS, 'center', w * 0.075);
    g.fillStyle = '#efe3c4';
    g.fillRect(w * 0.53, h * 0.56, w * 0.2, h * 0.36);
    text('0 0 4 1 7', w * 0.63, h * 0.75, 44, INK, SANS);
  });
  at('chart', (w, h) => {
    g.fillStyle = '#e9dcb9';
    g.fillRect(2, 2, w - 4, h - 4);
    g.strokeStyle = '#7d5a3a';
    g.lineWidth = 2;
    for (let i = 1; i < 8; i++) {
      g.beginPath();
      g.moveTo((w * i) / 8, 8);
      g.lineTo((w * i) / 8, h - 8);
      g.moveTo(8, (h * i) / 8);
      g.lineTo(w - 8, (h * i) / 8);
      g.globalAlpha = 0.35;
      g.stroke();
    }
    g.globalAlpha = 1;
    g.lineWidth = 9;
    g.strokeStyle = INK;
    g.beginPath();
    g.moveTo(w * 0.12, h * 0.36);
    g.lineTo(w * 0.7, h * 0.36);
    g.arc(w * 0.7, h * 0.5, h * 0.14, -Math.PI / 2, Math.PI / 2);
    g.lineTo(w * 0.12, h * 0.64);
    g.moveTo(w * 0.8, h * 0.5);
    g.lineTo(w * 0.95, h * 0.5);
    g.stroke();
    g.strokeStyle = RED;
    g.lineWidth = 4;
    g.setLineDash([10, 8]);
    g.beginPath();
    g.moveTo(w * 0.7, h * 0.5);
    g.quadraticCurveTo(w * 0.4, h * 0.4, w * 0.06, h * 0.52);
    g.stroke();
    g.setLineDash([]);
    text('pies', w * 0.45, h * 0.82, 30, RED, '"Segoe Script", "Comic Sans MS", cursive');
    g.beginPath();
    g.arc(w * 0.45, h * 0.66, 16, 0, 7);
    g.stroke();
    // where a mug has been
    g.strokeStyle = 'rgba(110,60,25,.4)';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(w * 0.82, h * 0.2, 34, 0.4, 6);
    g.stroke();
  });
  at('photo', (w, h) => {
    g.fillStyle = BONE;
    g.fillRect(4, 4, w - 8, h - 8);
    const s = g.createLinearGradient(0, 14, 0, h - 26);
    s.addColorStop(0, '#d9a06a');
    s.addColorStop(1, '#6a3a2a');
    g.fillStyle = s;
    g.fillRect(14, 14, w - 28, h - 42);
    g.fillStyle = '#2a1a16';
    for (const [x, r] of [[0.36, 15], [0.62, 13]]) {
      g.beginPath();
      g.arc(w * x, h * 0.42, r, 0, 7);
      g.fill();
      g.fillRect(w * x - r * 1.4, h * 0.52, r * 2.8, h * 0.26);
    }
  });
  at('form', (w, h) => {
    g.fillStyle = '#f0e8d2';
    g.fillRect(2, 2, w - 4, h - 4);
    text('FORM 12b', w / 2, 30, 30, INK, SANS);
    text('HAVE YOU BEEN', w / 2, 66, 21, INK, SANS);
    text('INSIDE A WALL?', w / 2, 90, 21, INK, SANS);
    g.strokeStyle = INK;
    g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      g.strokeRect(20, 118 + i * 21, 11, 11);
      g.beginPath();
      g.moveTo(42, 128 + i * 21);
      g.lineTo(w - 20 - ((i * 37) % 50), 128 + i * 21);
      g.stroke();
    }
    g.strokeStyle = RED;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(18, 122);
    g.lineTo(25, 130);
    g.lineTo(38, 110);
    g.stroke();
  });
  at('postcard', (w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, '#e9c79a');
    s.addColorStop(0.6, '#c8794f');
    s.addColorStop(1, '#5a2d22');
    g.fillStyle = BONE;
    g.fillRect(2, 2, w - 4, h - 4);
    g.fillStyle = s;
    g.fillRect(12, 12, w - 24, h - 24);
    g.strokeStyle = BONE;
    g.lineWidth = 7;
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.62, w * 0.4, h * 0.13, -0.18, 0, 7);
    g.stroke();
    g.fillStyle = '#f3dfb8';
    g.beginPath();
    g.arc(w * 0.5, h * 0.62, h * 0.25, 0, 7);
    g.fill();
    text('WISH YOU WERE LOUDER', w / 2, h * 0.17, 24, INK, SANS, 'center', w * 0.84);
  });
  sheet = new THREE.CanvasTexture(c);
  sheet.colorSpace = THREE.SRGBColorSpace;
  sheet.anisotropy = 4;
  return sheet;
}

/** Stick a decal to a surface: fn(s, t) gives a point for s, t in 0..1 (left to right, bottom to top as you read it). */
export function stick(b, name, fn, o = {}) {
  const tint = o.tint ?? 0xffffff;
  const [u0, v0, u1, v1] = cell(name);
  const [n, m] = o.grid || [4, 3];
  const [pos, nor, uv, idx] = [[], [], [], []];
  const at = (s, t) => fn(s, t);
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const [s, t] = [i / n, j / m];
      const p = at(s, t);
      const [a, c] = [at(Math.min(1, s + 0.05), t), at(Math.max(0, s - 0.05), t)];
      const [d, e] = [at(s, Math.min(1, t + 0.05)), at(s, Math.max(0, t - 0.05))];
      const [x, y] = [a.map((v, k) => v - c[k]), d.map((v, k) => v - e[k])];
      const q = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      const l = Math.hypot(...q) || 1;
      const lift = o.lift ?? 0.006;
      pos.push(...p.map((v, k) => v + (q[k] / l) * lift));
      nor.push(...q.map((v) => v / l));
      uv.push(u0 + (u1 - u0) * s, v0 + (v1 - v0) * t);
    }
  const w = n + 1;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const k = j * w + i;
      idx.push(k, k + 1, k + w + 1, k, k + w + 1, k + w);
    }
  b.mesh('enamel', { pos, nor, uv, idx, rawUV: true, tint, wear: 0, gloss: 1.5 });
}

/** The fleet's paint, lit like the hull under it. */
export function decalMaterial(G, u, env) {
  const m = G.engine.mats.actor(u, { env, weave: false });
  m.map = decalSheet();
  m.transparent = true;
  m.depthWrite = false;
  m.polygonOffset = true;
  m.polygonOffsetFactor = m.polygonOffsetUnits = -2;
  const inner = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    inner(s, r);
    cloudlight(s);
  };
  const key = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => `${key()}|decal`;
  m.name = 'decals';
  return m;
}
