// Painted things for the front of house: portraits, charts, notices, menus, dials. Registered beside the kit's own signs.
import { FONTS, SIGN_STYLES, emblem } from '../../signs.js';
import { makeRng } from '../../../core/util.js';

const INK = '#1b1d1c';
const BONE = '#ece2c9';
const lines = (g, L, x, y, s, max) => L.forEach((l, i) => g.fillText(l, x, y + i * s, max));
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
const blob = (g, x, y, rx, ry, col, a = 1, rot = 0) => {
  g.globalAlpha = a;
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, 7);
  g.fill();
  g.globalAlpha = 1;
};
/** Old paper: warm ground, foxing, a darker edge. */
function paper(g, w, h, base = '#eadfc4', r = null) {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  const rng = r || makeRng('paper');
  for (let i = 0; i < 26; i++) blob(g, rng() * w, rng() * h, rng() * w * 0.12 + 2, rng() * h * 0.1 + 2, '#a9824a', 0.035);
  const e = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
  e.addColorStop(0, 'rgba(90,58,24,0)');
  e.addColorStop(1, 'rgba(90,58,24,0.28)');
  g.fillStyle = e;
  g.fillRect(0, 0, w, h);
}

const SKIN = [
  ['#e8bd98', '#8a5136'], ['#c98d63', '#5d3320'], ['#8f5a3a', '#38200f'], ['#6b4029', '#25140a'], ['#f0ceb0', '#9b6448'], ['#b67a50', '#4d2a18'],
];
const HAIR = ['#e9e4d8', '#6b4a2c', '#241913', '#a6927a', '#8b3f22', '#d2c8b4'];
const COAT = [['#6e1f1a', '#2b0c0a'], ['#23312f', '#0c1211'], ['#1f4a3f', '#0a1c17'], ['#3b3340', '#141018'], ['#5a4326', '#211608']];

/** A naval beard: narrow sideburns that leave the cheeks alone, a parted moustache, and strands enough to say hair. */
function whiskers(g, cx, cy, hx, u, hair, r) {
  const dark = hair === '#e9e4d8' || hair === '#d2c8b4' ? '#8f8673' : '#120b08';
  g.fillStyle = hair;
  g.beginPath();
  g.moveTo(cx - hx * 1.02, cy - 1 * u);
  g.quadraticCurveTo(cx - hx * 0.84, cy + 6 * u, cx - 6.6 * u, cy + 9.6 * u);
  g.quadraticCurveTo(cx - 3.4 * u, cy + 12.2 * u, cx, cy + 12 * u);
  g.quadraticCurveTo(cx + 3.4 * u, cy + 12.2 * u, cx + 6.6 * u, cy + 9.6 * u);
  g.quadraticCurveTo(cx + hx * 0.84, cy + 6 * u, cx + hx * 1.02, cy - 1 * u);
  g.bezierCurveTo(cx + hx * 0.98, cy + 14 * u, cx + 7 * u, cy + 24 * u, cx + 0.6 * u, cy + 27 * u);
  g.bezierCurveTo(cx - 6 * u, cy + 24 * u, cx - hx * 0.98, cy + 14 * u, cx - hx * 1.02, cy - 1 * u);
  g.fill();
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx, cy + 6.7 * u);
    g.bezierCurveTo(cx + s * 3 * u, cy + 5.9 * u, cx + s * 6 * u, cy + 8.2 * u, cx + s * 8.2 * u, cy + 9.4 * u);
    g.bezierCurveTo(cx + s * 5 * u, cy + 10.6 * u, cx + s * 2 * u, cy + 9.6 * u, cx, cy + 8.4 * u);
    g.fill();
  }
  g.strokeStyle = dark;
  g.lineWidth = 0.45 * u;
  g.globalAlpha = 0.5;
  for (let i = 0; i < 26; i++) {
    const k = r() * 2 - 1;
    const y0 = cy + (13 + r() * 5) * u;
    g.beginPath();
    g.moveTo(cx + k * 8.4 * u, y0 - Math.abs(k) * 4 * u);
    g.quadraticCurveTo(cx + k * 7.4 * u, y0 + 3 * u, cx + k * 4.4 * u, y0 + (5 - Math.abs(k) * 3) * u);
    g.stroke();
  }
  g.globalAlpha = 1;
  // shade under the chin on the side away from the window
  blob(g, cx + 5 * u, cy + 17 * u, 5 * u, 7 * u, dark, 0.22, -0.4);
}
/** Half-length portrait in oils. The text only seeds the sitter; o.art picks: 'plain' | 'beard' | 'glasses' | 'bun' | 'cap'. */
function portrait(g, w, h, t, o) {
  const r = makeRng(`p:${t}`);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const u = w / 100;
  const cx = w * (0.49 + (r() - 0.5) * 0.05);
  const cy = h * 0.36;
  const skin = pick(SKIN);
  const hair = pick(HAIR);
  const coat = o.art === 'red' ? COAT[0] : pick(COAT);
  const art = o.art || pick(['plain', 'beard', 'glasses', 'bun', 'cap', 'plain']);
  // ground: brown soup with a glow behind the head
  let q = g.createRadialGradient(cx - 14 * u, cy - 6 * u, 4 * u, cx, cy + 10 * u, 95 * u);
  q.addColorStop(0, pick(['#7d6238', '#6a6240', '#7a5536']));
  q.addColorStop(0.55, '#3a2a18');
  q.addColorStop(1, '#120b07');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) blob(
    g, r() * w, r() * h * 0.8, (4 + r() * 12) * u, (1 + r() * 4) * u, r() < 0.5 ? '#8a6a3a' : '#1c120a', 0.05, r() * 3
  );
  // a drape, because there is always a drape
  g.globalAlpha = 0.55;
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? '#3d100d' : '#651d17';
    g.beginPath();
    g.moveTo(w, 0);
    g.lineTo(w - (4 + i * 5) * u, 0);
    g.quadraticCurveTo(w - (2 + i * 4) * u, h * 0.28, w - (i * 1.6 - 6) * u, h * (0.62 - i * 0.05));
    g.lineTo(w, h * 0.7);
    g.fill();
  }
  g.globalAlpha = 1;
  // shoulders
  q = g.createLinearGradient(cx - 36 * u, 0, cx + 34 * u, 0);
  q.addColorStop(0, coat[0]);
  q.addColorStop(0.45, coat[0]);
  q.addColorStop(1, coat[1]);
  g.fillStyle = q;
  const top = cy + 21 * u;
  g.beginPath();
  g.moveTo(cx - 44 * u, h + 2);
  g.bezierCurveTo(cx - 43 * u, top + 22 * u, cx - 34 * u, top + 9 * u, cx - 13 * u, top + 2 * u);
  g.lineTo(cx + 13 * u, top + 2 * u);
  g.bezierCurveTo(cx + 34 * u, top + 9 * u, cx + 42 * u, top + 24 * u, cx + 43 * u, h + 2);
  g.fill();
  // folds of sleeve
  g.strokeStyle = coat[1];
  g.lineWidth = 1.6 * u;
  g.globalAlpha = 0.6;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + s * 27 * u, top + 16 * u);
    g.quadraticCurveTo(cx + s * 24 * u, top + 38 * u, cx + s * 30 * u, h);
    g.stroke();
  }
  g.globalAlpha = 1;
  // neck, then stand collar
  g.fillStyle = skin[1];
  g.fillRect(cx - 7 * u, cy + 9 * u, 14 * u, 16 * u);
  g.fillStyle = '#e9e1cf';
  g.beginPath();
  g.moveTo(cx - 9.5 * u, top - 3 * u);
  g.quadraticCurveTo(cx, top + 5 * u, cx + 9.5 * u, top - 3 * u);
  g.lineTo(cx + 10 * u, top + 4 * u);
  g.lineTo(cx, top + 14 * u);
  g.lineTo(cx - 10 * u, top + 4 * u);
  g.fill();
  g.fillStyle = coat[1];
  g.globalAlpha = 0.85;
  g.beginPath();
  g.moveTo(cx - 10 * u, top + 2 * u);
  g.lineTo(cx, top + 16 * u);
  g.lineTo(cx + 10 * u, top + 2 * u);
  g.lineTo(cx + 15 * u, top + 4 * u);
  g.lineTo(cx + 3 * u, top + 40 * u);
  g.lineTo(cx - 3 * u, top + 40 * u);
  g.lineTo(cx - 15 * u, top + 4 * u);
  g.fill();
  g.globalAlpha = 1;
  for (let i = 0; i < 5; i++) {
    const y = top + (24 + i * 10) * u;
    for (const s of [-1, 1]) {
      blob(g, cx + s * (7 - i * 0.4) * u, y, 1.7 * u, 1.7 * u, '#7a541d');
      blob(g, cx + s * (7 - i * 0.4) * u - 0.5 * u, y - 0.5 * u, 0.8 * u, 0.8 * u, '#f3d692');
    }
  }
  // epaulettes and one decoration for long service
  for (const s of [-1, 1]) {
    blob(g, cx + s * 30 * u, top + 11 * u, 8 * u, 3 * u, '#8a6222', 1, s * 0.42);
    blob(g, cx + s * 30 * u - u, top + 10 * u, 6.5 * u, 1.6 * u, '#dcb665', 0.9, s * 0.42);
  }
  g.fillStyle = '#d8cba8';
  g.fillRect(cx - 24 * u, top + 26 * u, 7 * u, 2.6 * u);
  emblem(g, cx - 20.5 * u, top + 34 * u, 4 * u, '#d9ae58');
  // head
  const hx = 11.6 * u;
  const hy = 15.6 * u;
  if (art === 'bun') blob(g, cx + 5 * u, cy - 15 * u, 7 * u, 6 * u, hair);
  blob(g, cx, cy - 3 * u, hx * 1.15, hy * 1.06, hair);
  blob(g, cx - hx * 1.0, cy + 1.5 * u, 2 * u, 3.6 * u, skin[0]);
  blob(g, cx + hx * 0.99, cy + 1.5 * u, 2 * u, 3.6 * u, skin[1]);
  q = g.createLinearGradient(cx - hx, cy - hy * 0.3, cx + hx, cy + hy * 0.3);
  q.addColorStop(0, skin[0]);
  q.addColorStop(0.52, skin[0]);
  q.addColorStop(1, skin[1]);
  g.fillStyle = q;
  g.beginPath();
  g.moveTo(cx - hx, cy - 5 * u);
  g.bezierCurveTo(cx - hx, cy + 9 * u, cx - 6 * u, cy + hy, cx, cy + hy);
  g.bezierCurveTo(cx + 6 * u, cy + hy, cx + hx, cy + 9 * u, cx + hx, cy - 5 * u);
  g.bezierCurveTo(cx + hx * 0.95, cy - hy, cx - hx * 0.95, cy - hy, cx - hx, cy - 5 * u);
  g.fill();
  blob(g, cx - 5.5 * u, cy + 5 * u, 3.4 * u, 2.4 * u, '#b5533a', 0.22);
  blob(g, cx + 5.5 * u, cy + 5 * u, 3 * u, 2.2 * u, '#7a2e20', 0.22);
  // hairline
  if (art !== 'cap') {
    g.fillStyle = hair;
    g.beginPath();
    const part = (r() - 0.5) * 12 * u;
    const bald = r() < 0.3 && art !== 'bun';
    g.moveTo(cx - hx * 1.1, cy - 1 * u);
    g.bezierCurveTo(cx - hx * 1.12, cy - hy * 1.2, cx + hx * 1.12, cy - hy * 1.2, cx + hx * 1.1, cy - 1 * u);
    g.quadraticCurveTo(cx + hx * 0.98, cy - 8 * u, cx + hx * 0.6 + part * 0.2, cy - (bald ? 13 : 9) * u);
    g.quadraticCurveTo(cx + part, cy - (bald ? 16.5 : 12) * u, cx - hx * 0.65, cy - (bald ? 13 : 8) * u);
    g.quadraticCurveTo(cx - hx * 0.96, cy - 6 * u, cx - hx * 1.1, cy - 1 * u);
    g.fill();
  } else {
    g.fillStyle = '#161514';
    g.beginPath();
    g.ellipse(cx, cy - 10 * u, 14.5 * u, 8 * u, 0, Math.PI, 0);
    g.fill();
    blob(g, cx, cy - 9.6 * u, 14.8 * u, 2.7 * u, '#0b0a0a');
    for (let i = -1; i <= 1; i++) {
      g.fillStyle = '#d9ae58';
      g.fillRect(cx + (i * 2.6 - 0.8) * u, cy - (19.5 - Math.abs(i) * 1.6) * u, 1.6 * u, (8 - Math.abs(i) * 1.6) * u);
    }
  }
  // the features: brow, eyes, nose, mouth. Small marks; the light does the rest
  for (const s of [-1, 1]) {
    const ex = cx + s * 4.6 * u;
    blob(g, ex, cy - 0.6 * u, 3 * u, 1.9 * u, skin[1], 0.55);
    blob(g, ex, cy, 1.9 * u, 1.0 * u, '#efe4d2');
    blob(g, ex + 0.3 * u, cy, 0.95 * u, 1.0 * u, '#21160f');
    blob(g, ex, cy - 0.35 * u, 0.3 * u, 0.3 * u, '#fff');
    g.strokeStyle = hair === '#e9e4d8' ? '#b9ad98' : hair;
    g.lineWidth = 1.05 * u;
    g.beginPath();
    g.moveTo(ex - 3 * u, cy - 3.1 * u + (s < 0 ? 0.5 : -0.2) * u);
    g.quadraticCurveTo(ex, cy - 4.3 * u, ex + 3 * u, cy - 3.1 * u + (s > 0 ? 0.5 : -0.2) * u);
    g.stroke();
  }
  g.fillStyle = skin[1];
  g.globalAlpha = 0.6;
  g.beginPath();
  g.moveTo(cx + 0.4 * u, cy - 1.5 * u);
  g.quadraticCurveTo(cx + 3.2 * u, cy + 4.4 * u, cx + 2.6 * u, cy + 5.6 * u);
  g.quadraticCurveTo(cx, cy + 6.4 * u, cx - 1.8 * u, cy + 5.4 * u);
  g.fill();
  g.globalAlpha = 1;
  g.strokeStyle = '#6d2c20';
  g.lineWidth = 0.95 * u;
  g.beginPath();
  g.moveTo(cx - 3.2 * u, cy + 9 * u);
  g.quadraticCurveTo(cx, cy + (8.6 + r() * 1.4) * u, cx + 3.3 * u, cy + (8.7 + r()) * u);
  g.stroke();
  if (art === 'beard') whiskers(g, cx, cy, hx, u, hair, r);
  if (art === 'glasses') {
    g.strokeStyle = '#d9ae58';
    g.lineWidth = 0.7 * u;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(cx + s * 4.6 * u, cy + 0.2 * u, 3.3 * u, 0, 7);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(cx - 1.4 * u, cy);
    g.quadraticCurveTo(cx, cy - 0.9 * u, cx + 1.4 * u, cy);
    g.stroke();
  }
  // varnish: amber, a cool sheen high on one side, and a hundred years of cracks
  g.fillStyle = 'rgba(150,92,24,0.14)';
  g.fillRect(0, 0, w, h);
  q = g.createLinearGradient(0, 0, w, h);
  q.addColorStop(0, 'rgba(255,236,200,0.13)');
  q.addColorStop(0.32, 'rgba(255,236,200,0)');
  q.addColorStop(1, 'rgba(0,0,0,0.36)');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(10,5,2,0.22)';
  g.lineWidth = Math.max(0.4, 0.22 * u);
  for (let i = 0; i < 34; i++) {
    let x = r() * w;
    let y = r() * h;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) g.lineTo((x += (r() - 0.5) * 9 * u), (y += (r() - 0.2) * 7 * u));
    g.stroke();
  }
}

/** Seascape of dust: the station from outside, painted by somebody who was proud of it. */
function landscape(g, w, h, t) {
  const r = makeRng(`l:${t}`);
  let q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#6d4a3c');
  q.addColorStop(0.45, '#c98a62');
  q.addColorStop(0.8, '#e8b98a');
  q.addColorStop(1, '#8a4f36');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) blob(
    g, r() * w, h * (0.15 + r() * 0.8), w * (0.05 + r() * 0.2), h * (0.01 + r() * 0.04), r() < 0.55 ? '#f3cfa4' : '#8d4f38', 0.1,
    (r() - 0.5) * 0.3
  );
  const px = w * (0.2 + r() * 0.1);
  const py = h * 0.4;
  const R = h * 0.24;
  blob(g, px, py, R, R, '#e9cfae');
  g.save();
  g.beginPath();
  g.arc(px, py, R, 0, 7);
  g.clip();
  for (let i = -5; i < 6; i++) blob(g, px, py + (i * R) / 5, R * 1.1, R * 0.07, i % 2 ? '#c98a72' : '#f0dcc0', 0.7, -0.15);
  blob(g, px + R * 0.5, py + R * 0.2, R, R * 1.1, '#4a2418', 0.4);
  g.restore();
  g.strokeStyle = 'rgba(240,215,180,0.75)';
  g.lineWidth = h * 0.012;
  g.beginPath();
  g.ellipse(px, py, R * 1.9, R * 0.36, -0.28, -0.35, Math.PI + 0.35);
  g.stroke();
  // the fork, in three-quarter view
  g.fillStyle = '#3c2a22';
  const s = w * 0.0035;
  const x0 = w * 0.46;
  const y0 = h * 0.62;
  g.save();
  g.translate(x0, y0);
  g.rotate(-0.09);
  g.fillRect(-60 * s, -7 * s, 70 * s, 14 * s);
  for (const k of [-1, 1]) {
    g.beginPath();
    g.moveTo(0, k * 6 * s);
    g.quadraticCurveTo(14 * s, k * 26 * s, 34 * s, k * 24 * s);
    g.lineTo(150 * s, k * 15 * s);
    g.lineTo(150 * s, k * 11 * s);
    g.lineTo(34 * s, k * 13 * s);
    g.quadraticCurveTo(20 * s, k * 12 * s, 12 * s, 0);
    g.fill();
    g.fillStyle = '#f6d28e';
    for (let i = 0; i < 26; i++) if (r() < 0.7) g.fillRect((38 + i * 4.2) * s, k * (18.5 - i * 0.24) * s, 1.6 * s, 1.1 * s);
    g.fillStyle = '#3c2a22';
  }
  g.restore();
  g.fillStyle = 'rgba(150,92,24,0.12)';
  g.fillRect(0, 0, w, h);
  q = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7);
  q.addColorStop(0, 'rgba(0,0,0,0)');
  q.addColorStop(1, 'rgba(20,8,2,0.5)');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
}

/** Navigator's chart: rings, bearings, pencil and one coffee cup. */
function chart(g, w, h, t) {
  const r = makeRng(`c:${t}`);
  paper(g, w, h, '#e6dcc2', r);
  const cx = w * (0.4 + r() * 0.2);
  const cy = h * (0.45 + r() * 0.15);
  g.strokeStyle = '#3e5b57';
  g.lineWidth = Math.max(0.6, w * 0.0016);
  g.globalAlpha = 0.55;
  for (let i = 1; i < 9; i++) {
    g.beginPath();
    g.arc(cx, cy, (i * w) / 13, 0, 7);
    g.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * w * 0.05, cy + Math.sin(a) * w * 0.05);
    g.lineTo(cx + Math.cos(a) * w * 0.8, cy + Math.sin(a) * w * 0.8);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#a5331f';
  g.lineWidth = Math.max(0.8, w * 0.003);
  g.beginPath();
  g.moveTo(w * 0.08, h * 0.85);
  for (let i = 1; i < 7; i++) g.lineTo(w * (0.08 + i * 0.13), h * (0.85 - i * 0.1 + (r() - 0.5) * 0.07));
  g.stroke();
  blob(g, w * 0.72, h * 0.3, w * 0.03, w * 0.03, '#2c4844');
  g.strokeStyle = '#7b4a22';
  g.globalAlpha = 0.4;
  g.lineWidth = w * 0.007;
  g.beginPath();
  g.arc(w * 0.2, h * 0.25, w * 0.055, 0.4, 6.4);
  g.stroke();
  g.globalAlpha = 1;
  g.fillStyle = INK;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.font = `${h * 0.05}px ${FONTS.sign}`;
  g.fillText(t || 'OTTAVA, NORTH', w * 0.05, h * 0.07, w * 0.6);
}

/** Two pages' worth of notes on staves. */
function music(g, w, h, t) {
  const r = makeRng(`m:${t}`);
  paper(g, w, h, '#d9cfb6', r);
  g.strokeStyle = g.fillStyle = INK;
  const sys = 7;
  for (let s = 0; s < sys; s++) {
    const y = h * (0.12 + (s * 0.84) / sys);
    const k = h * 0.0125;
    g.lineWidth = Math.max(0.5, h * 0.0018);
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(w * 0.07, y + i * k);
      g.lineTo(w * 0.93, y + i * k);
      g.stroke();
    }
    let x = w * 0.14;
    while (x < w * 0.9) {
      const p = Math.floor(r() * 7);
      const ny = y + p * k * 0.62;
      blob(g, x, ny, k * 0.62, k * 0.46, INK, 1, -0.35);
      g.fillRect(x + k * 0.5, ny - k * 3, Math.max(0.5, k * 0.14), k * 3);
      if (r() < 0.35) g.fillRect(x + k * 0.5, ny - k * 3, w * 0.045, k * 0.42);
      x += w * (0.045 + r() * 0.03);
    }
    if (s === 4) {
      g.strokeStyle = '#a5331f';
      g.lineWidth = h * 0.004;
      g.beginPath();
      g.ellipse(w * 0.55, y + k * 2, w * 0.1, k * 4, 0.06, 0, 7);
      g.stroke();
      g.strokeStyle = INK;
    }
  }
}

/** Typed memo. 'HEADING|body'. o.fg colours the heading. */
function notice(g, w, h, t, o) {
  const [a, c = ''] = String(t).split('|');
  g.fillStyle = o.bg || '#efe7d2';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(80,50,20,0.10)';
  g.fillRect(0, h * 0.94, w, h * 0.06);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let s = Math.min(w * 0.135, h * 0.17);
  g.font = `${s}px ${FONTS.sign}`;
  let L = wrap(g, a, w * 0.88);
  while (L.length > 2 && s > 6) {
    s *= 0.9;
    g.font = `${s}px ${FONTS.sign}`;
    L = wrap(g, a, w * 0.88);
  }
  g.fillStyle = o.fg || '#7c2118';
  lines(g, L, w / 2, h * 0.07 + s * 0.6, s * 1.05, w * 0.9);
  const y0 = h * 0.07 + s * 1.05 * L.length + s * 0.5;
  g.fillRect(w * 0.1, y0, w * 0.8, Math.max(1, h * 0.008));
  let f = Math.min(w * 0.085, h * 0.12);
  g.fillStyle = INK;
  let B;
  do {
    g.font = `500 ${f}px ${FONTS.ui}`;
    B = wrap(g, c, w * 0.84);
    f *= 0.93;
  } while (B.length * f * 1.22 > h * 0.93 - y0 - f && f > 5);
  g.textAlign = 'left';
  lines(g, B, w * 0.08, y0 + f * 1.3, f * 1.24, w * 0.86);
}

/** Chalk on slate. 'TITLE|line|line'. A line with '..' is split into item and price. */
function menu(g, w, h, t, o) {
  g.fillStyle = o.bg || '#26332f';
  g.fillRect(0, 0, w, h);
  const r = makeRng(`mn:${t}`);
  for (let i = 0; i < 24; i++) blob(g, r() * w, r() * h, w * 0.2 * r(), h * 0.06 * r(), '#dfe6da', 0.025, r());
  const [a, ...rest] = String(t).split('|');
  g.fillStyle = o.fg || '#f0ead8';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  const k = h / (rest.length + 2.2);
  g.font = `${Math.min(k * 1.15, w * 0.13)}px ${FONTS.sign}`;
  g.fillText(a, w / 2, k * 0.95, w * 0.92);
  g.fillRect(w * 0.12, k * 1.62, w * 0.76, Math.max(1, h * 0.006));
  g.font = `${Math.min(k * 0.78, w * 0.082)}px ${FONTS.sign}`;
  rest.forEach((l, i) => {
    const y = k * (2.25 + i);
    const [p, c] = l.split('..');
    g.textAlign = c ? 'left' : 'center';
    g.fillText(p.trim(), c ? w * 0.07 : w / 2, y, w * (c ? 0.68 : 0.9));
    if (c) {
      g.textAlign = 'right';
      g.fillStyle = '#f0c98a';
      g.fillText(c.trim(), w * 0.93, y, w * 0.24);
      g.fillStyle = o.fg || '#f0ead8';
    }
  });
}

/** Ruled table. 'TITLE|a,b,c|a,b,c'. First row is the heading. */
function rota(g, w, h, t, o) {
  const [a, ...rows] = String(t).split('|');
  paper(g, w, h, o.bg || '#ece3cb');
  g.fillStyle = o.fg || '#1f4a3f';
  g.fillRect(0, 0, w, h * 0.13);
  g.fillStyle = BONE;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${h * 0.085}px ${FONTS.sign}`;
  g.fillText(a, w / 2, h * 0.07, w * 0.94);
  const n = rows.length;
  const k = (h * 0.84) / n;
  const cols = rows[0].split(',').length;
  g.strokeStyle = 'rgba(27,29,28,0.5)';
  g.lineWidth = Math.max(0.6, h * 0.004);
  rows.forEach((row, i) => {
    const y = h * 0.145 + k * i;
    g.fillStyle = INK;
    g.font = `${i ? 500 : 700} ${Math.min(k * 0.6, (w / cols) * 0.21)}px ${FONTS.ui}`;
    row.split(',').forEach((c, j) => g.fillText(c.trim(), (w * (j + 0.5)) / cols, y + k * 0.5, (w / cols) * 0.94));
    g.beginPath();
    g.moveTo(w * 0.02, y + k);
    g.lineTo(w * 0.98, y + k);
    g.stroke();
  });
  for (let j = 1; j < cols; j++) {
    g.beginPath();
    g.moveTo((w * j) / cols, h * 0.145);
    g.lineTo((w * j) / cols, h * 0.98);
    g.stroke();
  }
}

/** Half-round lift dial. text = comma list of floors, left to right. */
function floors(g, w, h, t, o) {
  g.clearRect(0, 0, w, h);
  const R = Math.min(w / 2, h) * 0.97;
  g.fillStyle = o.bg || '#efe6d2';
  g.beginPath();
  g.arc(w / 2, h, R, Math.PI, 0);
  g.fill();
  const F = String(t).split(',');
  g.fillStyle = g.strokeStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = R * 0.02;
  F.forEach((f, i) => {
    const a = Math.PI + (Math.PI * (i + 0.5)) / F.length;
    g.save();
    g.translate(w / 2 + Math.cos(a) * R * 0.74, h + Math.sin(a) * R * 0.74);
    g.rotate(a + Math.PI / 2);
    g.font = `${R * 0.19}px ${FONTS.sign}`;
    g.fillText(f.trim(), 0, 0);
    g.restore();
    const c = Math.PI + (Math.PI * i) / F.length;
    if (i) {
      g.beginPath();
      g.moveTo(w / 2 + Math.cos(c) * R * 0.88, h + Math.sin(c) * R * 0.88);
      g.lineTo(w / 2 + Math.cos(c) * R * 0.97, h + Math.sin(c) * R * 0.97);
      g.stroke();
    }
  });
  g.beginPath();
  g.arc(w / 2, h, R * 0.5, Math.PI, 0);
  g.stroke();
}

/** One tile of the emblem frieze: the note on its line, between two bars. Repeats along x. */
function frieze(g, w, h, t, o) {
  g.clearRect(0, 0, w, h);
  g.fillStyle = o.fg || '#c79a45';
  const n = Math.max(1, Math.round(w / h / 1.15));
  for (let i = 0; i < n; i++) {
    const x = (w * (i + 0.5)) / n;
    emblem(g, x, h / 2, h * 0.3, o.fg || '#c79a45');
    const m = (w * (i + 1)) / n;
    if (i < n - 1 || t === 'loop') for (const d of [-0.12, 0, 0.12]) g.fillRect(
      m + d * h - h * 0.02, h * (d ? 0.3 : 0.2), h * 0.04, h * (d ? 0.4 : 0.6)
    );
  }
}

/** The mark between two rising reeds, in gold: one panel of a balcony front. */
function balcony(g, w, h, t, o) {
  const c = o.fg || '#b0803a';
  emblem(g, w / 2, h / 2, h * 0.43, c);
  g.fillStyle = c;
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const l = h * (0.7 - i * 0.17);
      const x = w / 2 + s * (h * 0.62 + i * h * 0.115);
      g.beginPath();
      g.ellipse(x, h / 2, h * 0.022, l / 2, 0, 0, 7);
      g.fill();
    }
}

/** Gold leaf lettering straight on glass or wood, with a dark edge. */
function gilt(g, w, h, t, o) {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const L = String(t).split('\n');
  let s = (h * 0.84) / L.length;
  g.font = `${s}px ${FONTS.sign}`;
  const m = Math.max(...L.map((l) => g.measureText(l).width));
  if (m > w * 0.96) s *= (w * 0.96) / m;
  g.font = `${s}px ${FONTS.sign}`;
  L.forEach((l, i) => {
    const y = h * 0.53 + (i - (L.length - 1) / 2) * s * 1.04;
    g.fillStyle = 'rgba(30,14,4,0.9)';
    g.fillText(l, w / 2 + s * 0.035, y + s * 0.045);
    const q = g.createLinearGradient(0, y - s * 0.5, 0, y + s * 0.5);
    q.addColorStop(0, '#f7dd9a');
    q.addColorStop(0.5, '#d6a44c');
    q.addColorStop(1, '#a87427');
    g.fillStyle = o.fg || q;
    g.fillText(l, w / 2, y);
  });
}

/** Barber's or postal lozenge: coloured field, thick border, one line of type under a drawing. 'TEXT|mark' */
function shop(g, w, h, t, o) {
  const bg = o.bg || '#1f4a3f';
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, 'rgba(255,255,255,0.10)');
  q.addColorStop(0.5, 'rgba(255,255,255,0)');
  q.addColorStop(1, 'rgba(0,0,0,0.18)');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = o.fg || '#e0b765';
  g.lineWidth = Math.max(1, h * 0.035);
  g.strokeRect(h * 0.1, h * 0.1, w - h * 0.2, h * 0.8);
  gilt(g, w, h, t, { fg: o.fg });
}

/** Front page. 'MASTHEAD|headline'. The rest is grey lines, as it is in life. */
function paperFront(g, w, h, t) {
  const [a, c = ''] = String(t).split('|');
  paper(g, w, h, '#e6dcc4');
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${h * 0.17}px ${FONTS.sign}`;
  g.fillText(a, w / 2, h * 0.13, w * 0.92);
  g.fillRect(w * 0.04, h * 0.245, w * 0.92, Math.max(1, h * 0.01));
  g.font = `700 ${h * 0.1}px ${FONTS.ui}`;
  wrap(g, c, w * 0.9).slice(0, 2).forEach((l, i) => g.fillText(l, w / 2, h * (0.33 + i * 0.11), w * 0.92));
  const r = makeRng(`np:${t}`);
  g.globalAlpha = 0.55;
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < 9; i++) {
      if (k === 1 && i < 5) continue;
      g.fillRect(w * (0.05 + k * 0.232), h * (0.54 + i * 0.048), w * 0.205 * (i % 4 === 3 ? 0.4 + r() * 0.4 : 1), Math.max(1, h * 0.016));
    }
  g.fillRect(w * 0.282, h * 0.53, w * 0.205, h * 0.22);
  g.globalAlpha = 1;
}

/** Chalk, by hand, on whatever is there. */
function chalk(g, w, h, t, o) {
  g.fillStyle = o.fg || '#f4efe0';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let s = h * 0.62;
  g.font = `${s}px ${FONTS.ui}`;
  const L = wrap(g, t, w * 0.94).length > 1 && t.length > 16 ? halves(t) : [t];
  s = Math.min((h * 0.8) / L.length, h * 0.6);
  g.font = `italic 600 ${s}px ${FONTS.ui}`;
  const m = Math.max(...L.map((l) => g.measureText(l).width));
  if (m > w * 0.94) s *= (w * 0.94) / m;
  g.font = `italic 600 ${s}px ${FONTS.ui}`;
  g.save();
  g.translate(w / 2, h / 2);
  g.rotate(-0.025);
  lines(g, L, 0, (-(L.length - 1) * s * 1.1) / 2, s * 1.1, w * 0.96);
  g.restore();
  // drag a dry cloth over it
  g.globalCompositeOperation = 'destination-out';
  const r = makeRng(`ch:${t}`);
  for (let i = 0; i < 260; i++) blob(g, r() * w, r() * h, 0.6 + r() * w * 0.008, 0.4 + r() * 1.1, '#000', 0.3 + r() * 0.5, r());
  g.globalCompositeOperation = 'source-over';
}
const halves = (t) => {
  const W = t.split(' ');
  const k = Math.ceil(W.length / 2);
  return [W.slice(0, k).join(' '), W.slice(k).join(' ')];
};

/** Painted outlines of the tools that belong on a workbench board, so everybody knows what is missing. */
function tools(g, w, h) {
  const k = h / 1.07;
  g.strokeStyle = g.fillStyle = '#4a2f22';
  g.lineWidth = 0.012 * k;
  g.lineJoin = 'round';
  for (const [x, y, s, kind] of BOARD) {
    const X = w / 2 + x * k;
    const Y = h - y * k;
    g.globalAlpha = kind === 'gone' ? 1 : 0.7;
    g.beginPath();
    if (kind === 'gone' || kind === 'fork') {
      const a = 0.052 * s * k;
      g.moveTo(X - a, Y - 0.36 * s * k);
      g.lineTo(X - a, Y - 0.1 * s * k);
      g.quadraticCurveTo(X, Y - 0.02 * s * k, X + a, Y - 0.1 * s * k);
      g.lineTo(X + a, Y - 0.36 * s * k);
      if (kind === 'gone') {
        g.moveTo(X, Y - 0.05 * s * k);
        g.lineTo(X, Y + 0.02 * k);
      }
    } else g.rect(X - 0.05 * k, Y - (kind === 'driver' ? 0.33 : 0.36) * s * k, 0.1 * k, (kind === 'driver' ? 0.35 : 0.39) * s * k);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = '#a5331f';
  g.textAlign = 'center';
  g.font = `600 ${0.05 * k}px ${FONTS.ui}`;
  const gone = BOARD.find((q) => q[3] === 'gone');
  if (gone) g.fillText('B FLAT. WHO HAS IT', w / 2 + gone[0] * k, h - 0.62 * k);
}
const BOARD = [];
/** The workbench tells the painter where its hooks are. */
export const setToolBoard = (list) => BOARD.splice(0, BOARD.length, ...list);

/** Black flaps in a row of cells: the rest state of a departure board. */
function flaps(g, w, h) {
  g.fillStyle = '#0e0f0e';
  g.fillRect(0, 0, w, h);
  const ch = h * 0.92;
  const cw = ch * 0.62;
  const n = Math.max(1, Math.floor(w / cw));
  const k = w / n;
  for (let i = 0; i < n; i++) {
    const x = i * k + k * 0.06;
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#2b2d2a');
    q.addColorStop(0.48, '#1d1f1d');
    q.addColorStop(0.5, '#050505');
    q.addColorStop(0.53, '#262826');
    q.addColorStop(1, '#171917');
    g.fillStyle = q;
    g.fillRect(x, h * 0.05, k * 0.88, h * 0.9);
  }
}

/** Plaid cloth and gingham for tables and beds. o.fg and o.bg are the two threads. */
function check(g, w, h, t, o) {
  g.fillStyle = o.bg || '#efe6d2';
  g.fillRect(0, 0, w, h);
  const n = +t || 8;
  const k = w / n;
  g.fillStyle = o.fg || '#a5331f';
  g.globalAlpha = 0.5;
  for (let i = 0; i < n; i += 2) g.fillRect(i * k, 0, k, h);
  for (let y = 0; y < h; y += k * 2) g.fillRect(0, y, w, k);
  g.globalAlpha = 1;
}

/** Child's crayon drawing. Every pinboard has one. */
function drawing(g, w, h, t) {
  const r = makeRng(`d:${t}`);
  g.fillStyle = '#f3ecda';
  g.fillRect(0, 0, w, h);
  g.lineCap = 'round';
  const rub = (col, lw, pts) => {
    g.strokeStyle = col;
    g.lineWidth = lw * w;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)));
    g.stroke();
  };
  for (let i = 0; i < 9; i++) rub('#d9834f', 0.02, [[0.03, 0.05 + i * 0.04], [0.97, 0.06 + i * 0.04 + r() * 0.02]]);
  rub('#3d6b62', 0.05, [[0.3, 0.9], [0.3, 0.5], [0.34, 0.42], [0.44, 0.42], [0.48, 0.5], [0.48, 0.9]]);
  blob(g, w * 0.78, h * 0.3, w * 0.12, w * 0.12, '#e7c25a');
  for (const [x, s, c] of [[0.62, 1, '#a5331f'], [0.78, 0.7, '#2f5d7a']]) {
    blob(g, w * x, h * (0.72 - s * 0.12), w * 0.05 * s, w * 0.05 * s, '#d9a07a');
    rub(c, 0.045 * s, [[x, 0.72 - s * 0.05], [x, 0.72 + s * 0.08]]);
    rub(INK, 0.012, [[x, 0.72 + s * 0.08], [x - 0.04 * s, 0.9]]);
    rub(INK, 0.012, [[x, 0.72 + s * 0.08], [x + 0.04 * s, 0.9]]);
    rub(INK, 0.012, [[x - 0.07 * s, 0.72], [x + 0.07 * s, 0.7]]);
  }
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.font = `${h * 0.09}px ${FONTS.ui}`;
  g.fillText(t, w / 2, h * 0.975, w * 0.9);
}

Object.assign(SIGN_STYLES, {
  balcony, portrait, landscape, chart, music, notice, menu, rota, floors, frieze, gilt, shop, flaps, check, drawing, chalk, tools,
  paper: paperFront,
});
