// One small picture per deck, cut for two-colour printing: flat inks, no shading. The loading ticket shows one large;
// the visitor's section drawing sets all of them into the walls of the station.
// Every picture fills a 200 x 130 box. Ink classes: vi ink, vb bone, vc cream, vp paper, vr brass, vo oxide, vg bottle, vt celadon, vl line.
const r1 = (v) => Math.round(v * 10) / 10;
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const rect = (c, x, y, w, h) => `<path class="${c}" d="M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}z"/>`;
const disc = (c, x, y, r) => `<circle class="${c}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"/>`;
const line = (d, w = 1.6, c = 'vl') => `<path class="${c}" stroke-width="${w}" d="${d}"/>`;

/** Somebody in a shift coat, `h` tall, standing with their feet at (x, y). */
const person = (x, y, h, c = 'vi') =>
  `<path class="${c}" transform="translate(${r1(x)} ${r1(y)}) scale(${r1(h) / 100})" d="M0-100c5 0 8 4 8 9s-3 10-8 10-8-5-8-10 3-9 8-9zM-5-79H5c9 1 12 5 13 13l4 28-6 2-5-22 1 22 2 11H8l1 22 4 3H2L1-25h-2L-2 0h-11l4-3 1-22h-6l2-11 1-22-5 22-6-2 4-28c1-8 4-12 13-13z"/>`;

/** An organ front: pipes on a chest, tallest at the edges or in the middle. */
function pipes(x, y, w, h, n, { c = 'vr', middle = false } = {}) {
  const pw = w / n;
  return range(n, (i) => {
    const u = Math.abs((i / (n - 1)) * 2 - 1);
    const t = h * (0.62 + 0.38 * (middle ? 1 - u : u));
    const px = x + i * pw + pw * 0.12;
    const bw = pw * 0.76;
    return (
      `<path class="${c}" d="M${r1(px)} ${r1(y - t)}h${r1(bw)}v${r1(t - bw * 0.9)}l${r1(-bw * 0.32)} ${r1(bw * 0.9)}h${r1(-bw * 0.36)}l${r1(-bw * 0.32)} ${r1(-bw * 0.9)}z"/>` +
      `<path class="vi" d="M${r1(px + bw * 0.2)} ${r1(y - bw * 1.9)}h${r1(bw * 0.6)}l${r1(-bw * 0.3)} ${r1(-bw * 0.7)}z"/>`
    );
  });
}

/** A cutter seen from the front, hanging or flying, `w` across. */
const cutter = (x, y, w, tilt = 0) =>
  `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${tilt}) scale(${r1(w) / 100})">` +
  '<path class="vi" d="M-50 6-20-8c4-12 11-18 20-18s16 6 20 18L50 6 22 12C16 22 9 26 0 26s-16-4-22-14z"/>' +
  '<path class="vr" d="M-12-8c2-8 6-12 12-12s10 4 12 12z"/><circle class="vo" cx="-34" cy="4" r="5"/><circle class="vo" cx="34" cy="4" r="5"/></g>';

// ---- the decks -------------------------------------------------------------------------------------
function great() {
  // a barrel vault, looking down its length to the organ
  const cx = 100;
  const arch = (k) => {
    const w = 104 * k;
    const spring = 74 - 34 * k;
    return `M${r1(cx - w)} ${r1(74 + 62 * k)}V${r1(spring)}A${r1(w)} ${r1(52 * k)} 0 0 1 ${r1(cx + w)} ${r1(spring)}V${r1(74 + 62 * k)}`;
  };
  const ks = [1, 0.76, 0.58, 0.45];
  return (
    rect('vc', 0, 0, 200, 130) +
    `<path class="vg" d="M0 130V96L58 86v16zM200 130V96l-58-10v16z"/>` +
    `<path class="vb" d="M53 102h94l53 28H0z"/>` +
    line('M100 102v28M76 102 38 130M124 102l38 28M62 107h76M42 115h116', 0.9) +
    ks.map((k, i) => line(arch(k), [3.4, 2.6, 2, 1.6][i])).join('') +
    line('M53 60h94', 1.4) +
    pipes(66, 100, 68, 46, 13) +
    rect('vi', 62, 99, 76, 4) +
    disc('vi', 100, 41, 9) +
    disc('vb', 100, 41, 7) +
    line('M100 41v-5M100 41h4', 1.4) +
    // kiosk with an awning, and people who have somewhere to be
    rect('vi', 8, 82, 34, 34) +
    rect('vb', 12, 92, 26, 12) +
    range(6, (i) => `<path class="${i % 2 ? 'vb' : 'vo'}" d="M${5 + i * 6.8} 80h6.8l1 9a4 4 0 0 1-7.8 0z"/>`) +
    person(58, 122, 27) +
    person(66, 121, 24, 'vo') +
    person(152, 124, 30) +
    person(131, 109, 13) +
    line('M168 118h24M170 118v8M190 118v8M168 111h24', 2.4) +
    line('M100 0v16', 1.4) +
    range(7, (i) => disc('vr', 79 + i * 7, 19 + Math.sin((i / 6) * Math.PI) * 5, 2.7))
  );
}

function stringworks() {
  // twelve strings going down out of sight and up out of sight, one of them sounding
  const xs = [10, 27, 43, 58, 72, 85, 97, 108, 118, 127, 135, 142];
  const w = [9, 8.4, 7.6, 7, 6.2, 5.6, 5, 4.4, 3.8, 3.3, 2.9, 2.5];
  return (
    rect('vg', 0, 0, 200, 130) +
    `<path class="vc" d="M0 0h200v22L148 40 0 12zM0 130h200v-14l-52-12L0 124z"/>` +
    line('M0 12 148 40 200 22M0 124l148-20 52 12M148 40v64', 1.6) +
    xs
      .map((x, i) =>
        i === 4
          ? `<path class="vr" d="M${x} 0c11 44 11 86 0 130-11-44-11-86 0-130z"/>` + line(`M${x} 0V130`, 2)
          : rect('vi', x - w[i] / 2, 0, w[i], 130) + rect('vr', x - w[i] / 2 + w[i] * 0.18, 0, w[i] * 0.2, 130),
      )
      .join('') +
    // bridges the strings pass through
    `<path class="vo" d="M0 30 148 50v5L0 38zM0 104l148-8v5L0 112z"/>` +
    line('M0 30 148 50v5L0 38M0 104l148-8v5L0 112', 1) +
    // gantry, rail and a tuner with a key
    rect('vi', 150, 86, 50, 4) +
    line('M152 86V70h48M164 86V70M176 86V70M188 86V70', 1.8) +
    person(170, 86, 33) +
    line('M163 63 146 60M146 55v10', 2.6) +
    line('M80 40c5-3 5-9 0-12M86 44c8-5 8-15 0-20', 1.6, 'vl vlb')
  );
}

function swell() {
  const boats = [
    [34, 52, 50],
    [84, 49, 40],
    [124, 47, 32],
  ];
  return (
    rect('vc', 0, 0, 200, 130) +
    `<path class="vg" d="M0 104h200v26H0z"/>` +
    // the louvres, half open, with the outside behind them
    `<path class="vr" d="M150 22h50v82h-50z"/>` +
    range(8, (i) => `<path class="vi" d="M150 ${24 + i * 10}l50-7v5l-50 7z"/>`) +
    line('M150 14v92', 3) +
    // rails across the roof
    line('M0 20 200 6M0 30 150 20', 2.4) +
    range(9, (i) => line(`M${i * 22} ${r1(18.5 - i * 1.5)}l9 8`, 1.2)) +
    boats
      .map(
        ([x, y, w]) =>
          line(`M${x} ${r1(28 - x * 0.065)}v${r1(y - 32 + x * 0.065)}`, 2.4) + disc('vo', x, 28 - x * 0.065, 3) + cutter(x, y + w * 0.12, w),
      )
      .join('') +
    // the deck: a tug, a stack of drums, two people arguing
    line('M0 112h200M0 121h200', 1, 'vl vlb') +
    rect('vo', 10, 92, 26, 14) +
    rect('vi', 14, 84, 12, 8) +
    disc('vi', 16, 107, 4) +
    disc('vi', 31, 107, 4) +
    person(66, 112, 25) +
    person(77, 112, 26, 'vb') +
    person(112, 109, 20) +
    range(3, (i) => rect(i % 2 ? 'vr' : 'vo', 128 + i * 6, 97, 5, 9))
  );
}

function battery() {
  return (
    rect('vp', 0, 0, 200, 130) +
    `<path class="vc" d="M0 26c40-14 70 6 112-4s60-10 88-2v46c-44-12-72 10-116 4S26 60 0 70z"/>` +
    // rings of flak and the things it is meant for
    range(3, (i) => `<circle class="vl" stroke-width="${2 - i * 0.4}" cx="156" cy="30" r="${8 + i * 7}"/>`) +
    disc('vo', 156, 30, 4) +
    `<circle class="vl" stroke-width="1.6" cx="116" cy="16" r="6"/>` +
    cutter(178, 66, 22, -14) +
    cutter(24, 20, 15, 10) +
    // the hull it sits on
    `<path class="vi" d="M0 108c30-12 60-16 92-16s74 6 108 18v20H0z"/>` +
    range(12, (i) => rect('vr', 8 + i * 16, 119, 6, 3)) +
    // the blister: a ball of glass with a person in a chair in it
    `<path class="vg" d="M34 96a40 40 0 0 1 80 0z"/>` +
    `<path class="vb" d="M42 92a32 32 0 0 1 64 0z"/>` +
    line('M34 96a40 40 0 0 1 80 0zM74 56v36M52 66l14 26M96 66 82 92M42 92h64', 2) +
    `<path class="vi" d="M56 92V76h5v10h16v6z"/>` +
    `<path class="vi" d="M64 66a5 5 0 1 1 10 0 5 5 0 0 1-10 0zM62 74c6-3 12-2 14 4l12-4 1 4-13 6H62z"/>` +
    // barrels
    `<g transform="rotate(-33 92 78)"><path class="vi" d="M86 68h64v5H86zM86 80h64v5H86z"/><path class="vr" d="M100 66h8v21h-8zM146 66h5v21h-5z"/></g>` +
    line('M168 22l14-8M172 34h16M164 42l10 10', 2)
  );
}

function hull() {
  // a course of plates following the curve of the hull, with its joints staggered against the one above
  const course = (y, off) =>
    `M0 ${y}C46 ${y - 14} 138 ${y - 14} 200 ${y + 6}` +
    range(7, (i) => {
      const x = off + i * 31;
      const t = x / 200;
      return `M${x} ${r1(y - 42 * t * (1 - t) + 6 * t * t * t)}v11`;
    });
  return (
    rect('vp', 0, 0, 200, 130) +
    // Ottava, near and enormous
    `<circle class="vb" cx="146" cy="44" r="52"/><path class="vo" d="M99 22h94l4 10H96zM94 44h104v8H95z"/>` +
    `<g transform="rotate(-16 146 44)"><ellipse class="vl" stroke-width="4" cx="146" cy="44" rx="82" ry="15"/></g>` +
    `<path class="vb" d="M98 24a52 52 0 0 1 96 0L98 46z"/><path class="vo" d="M106 11h80l7 11h-94z"/>` +
    `<circle class="vl" stroke-width="2" cx="146" cy="44" r="52"/>` +
    // plating, lapped like slates
    `<path class="vi" d="M0 92c46-14 138-14 200 6v32H0z"/>` +
    line(course(100, 12), 1.3, 'vl vlb') +
    line(course(111, 27), 1.3, 'vl vlb') +
    line(course(122, 12), 1.3, 'vl vlb') +
    // a suit, its line, and something that should not be there
    `<path class="vb" d="M48 34c10 0 16 7 16 15 0 5-2 8-5 11 9 2 13 8 14 16l3 14-8 2-5-12-2 6 5 20H54l-4-14-3 14H36l3-22-2-7-6 11-7-3 5-14c2-8 6-12 11-13-4-3-6-6-6-10 0-9 5-14 14-14z"/>` +
    line(
      'M48 34c10 0 16 7 16 15 0 5-2 8-5 11 9 2 13 8 14 16l3 14-8 2-5-12-2 6 5 20H54l-4-14-3 14H36l3-22-2-7-6 11-7-3 5-14c2-8 6-12 11-13-4-3-6-6-6-10 0-9 5-14 14-14z',
      2,
    ) +
    `<path class="vg" d="M42 45c1-4 4-6 9-6s8 3 9 8c-5 3-13 3-18-2z"/>` +
    line('M27 88C14 78 10 104 0 94', 2) +
    line('M126 92V70M118 74h16M120 80h12', 2.4) +
    `<path class="vo" d="M150 92l5-9h12l5 9z"/><circle class="vr" cx="161" cy="80" r="3.6"/>`
  );
}

function bridge() {
  return (
    rect('vg', 0, 0, 200, 130) +
    // the window, straight down the Gap
    `<path class="vr" d="M22 8h156v74H22z"/><path class="vc" d="M22 40c40-10 60 6 90-2s46-6 66-2v30c-30-8-50 6-80 0s-50 2-76 4z"/>` +
    `<path class="vi" d="M22 8h26l40 32v10L22 82zM178 8h-26l-40 32v10l66 32z"/>` +
    range(5, (i) => line(`M22 ${22 + i * 12}L86 ${r1(42 + i * 1.6)}M178 ${22 + i * 12}L114 ${r1(42 + i * 1.6)}`, 1, 'vl vlr')) +
    disc('vb', 100, 45, 7) +
    line('M22 8h156v74H22zM61 8v74M139 8v74', 3) +
    // desks like organ consoles
    `<path class="vi" d="M44 130V94h112v36z"/><path class="vo" d="M36 130V88h10v42zM154 130V88h10v42z"/>` +
    range(3, (j) => rect('vb', 54, 97 + j * 8, 92, 5) + range(22, (i) => rect('vi', 56.4 + i * 4.2, 97 + j * 8, 1.7, 3))) +
    range(2, (s) => range(8, (i) => disc('vb', (s ? 157 : 39) + (i % 2) * 5 - 0.6, 94 + (i >> 1) * 9, 1.9))) +
    person(100, 124, 44, 'vi') +
    person(18, 122, 32, 'vb') +
    person(186, 124, 34, 'vb')
  );
}

function echo() {
  // wedges on every surface
  const row = (y, n, w, h, flip) =>
    range(n, (i) => `<path class="${i % 2 ? 'vi' : 'vg'}" d="M${r1(i * w)} ${y}h${w}l${r1(-w / 2)} ${flip ? -h : h}z"/>`);
  const col = (x, n, h, d) => range(n, (i) => `<path class="${i % 2 ? 'vi' : 'vg'}" d="M${x} ${r1(26 + i * h)}v${h}l${d} ${r1(-h / 2)}z"/>`);
  return (
    rect('vp', 0, 0, 200, 130) +
    row(0, 10, 20, 24, false) +
    row(130, 10, 20, 22, true) +
    col(0, 5, 15.6, 24) +
    col(200, 5, 15.6, -24) +
    // mesh to stand on
    rect('vi', 20, 100, 160, 2.4) +
    range(26, (i) => line(`M${22 + i * 6} 102.4l3 5`, 0.9)) +
    // the box, and the person who designed the place
    `<path class="vt" d="M66 42h68v58H66z"/>` +
    line('M66 42h68v58H66zM88 42v58M112 42v58', 2.2) +
    rect('vi', 100, 88, 26, 3) +
    `<path class="vo" d="M112 60a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM104 88V78c0-5 3-7 8-7s8 2 8 7v10h-3v11h-4V88z"/>` +
    person(44, 100, 38) +
    line('M100 24v14M94 38h12', 2) +
    disc('vr', 100, 40, 2.6)
  );
}

function gap() {
  return (
    rect('vp', 0, 0, 200, 130) +
    `<path class="vc" d="M40 24c40-12 80 8 120-2v84c-40 10-80-8-120 2z"/>` +
    disc('vb', 100, 60, 10) +
    `<path class="vi" d="M0 0h34l52 46v26L0 130zM200 0h-34l-52 46v26l86 58z"/>` +
    range(9, (i) => line(`M0 ${10 + i * 13}L84 ${r1(49 + i * 2.4)}M200 ${10 + i * 13}L116 ${r1(49 + i * 2.4)}`, 1.6, 'vl vlr')) +
    range(4, (i) => rect('vi', 20 + i * 18, 0, 3, 130) + rect('vi', 177 - i * 18, 0, 3, 130)) +
    line('M84 52q16-6 32 0M74 48q26-10 52 0', 2.4) +
    cutter(112, 92, 60, -13) +
    line('M84 112 70 122M94 116l-8 10M142 98l14 8', 1.8) +
    disc('vo', 60, 70, 3)
  );
}

function choir() {
  // the Bellows, mid-breath, with the ranks of the Choir stepping away above it
  const folds = 6;
  return (
    rect('vc', 0, 0, 200, 130) +
    range(20, (i) => line(`M${i * 10 + 5} 66v64`, 0.6)) +
    range(6, (i) => line(`M0 ${72 + i * 10}h200`, 0.6)) +
    pipes(4, 60, 56, 54, 9, { c: 'vb' }) +
    pipes(66, 60, 68, 46, 13, { c: 'vr' }) +
    pipes(140, 60, 56, 54, 9, { c: 'vb' }) +
    rect('vi', 0, 58, 200, 5) +
    // the lung
    `<path class="vi" d="M46 66h108v8H46zM40 124h120v6H40z"/>` +
    range(folds, (i) => {
      const y = 74 + i * 8.4;
      return `<path class="${i % 2 ? 'vo' : 'vi'}" d="M52 ${r1(y)}h96l12 4.2-12 4.2H52l-12-4.2z"/>`;
    }) +
    range(folds, (i) => line(`M40 ${r1(78.2 + i * 8.4)}h120`, 1, 'vl vlb')) +
    range(3, (i) => rect('vr', 70 + i * 26, 70, 6, 56)) +
    // a gallery and somebody checking a gauge
    line('M0 104h34M4 104V92h30M16 104V92M28 104V92', 1.8) +
    person(14, 104, 26) +
    line('M166 104h34M170 104V92h30M182 104V92', 1.8) +
    disc('vb', 184, 80, 7) +
    `<circle class="vl" stroke-width="2" cx="184" cy="80" r="7"/>` +
    line('M184 80l4-3', 1.6)
  );
}

function simulator() {
  return (
    rect('vg', 0, 0, 200, 130) +
    rect('vi', 20, 14, 160, 88) +
    rect('vp', 26, 20, 148, 76) +
    range(3, (i) => `<circle class="vl" stroke-width="2.4" cx="100" cy="58" r="${10 + i * 12}"/>`) +
    disc('vo', 100, 58, 5) +
    line('M58 58h84M100 20v76', 1.2) +
    person(60, 90, 40) +
    person(146, 88, 30) +
    rect('vr', 0, 110, 200, 4) +
    person(30, 130, 34, 'vb') +
    person(170, 130, 36, 'vb')
  );
}

const ART = { hub: great, w1: stringworks, w2: swell, w3: battery, w4: hull, w5: bridge, w6: echo, w7: gap, w8: choir, sim: simulator };
const made = new Map();
/** The picture's contents, without an <svg> round it. */
export function vignette(id) {
  if (!made.has(id)) made.set(id, (ART[id] || great)());
  return made.get(id);
}
export const vignetteSvg = (id, cls = '') =>
  `<svg class="vig ${cls}" viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${vignette(id)}</svg>`;
