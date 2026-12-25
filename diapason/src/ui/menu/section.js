// The visitor's drawing: the Yoke cut through, lying on its side, with the tines running off to the right.
// Deck positions agree with DECKS in ../station.js, which the compass in the HUD uses too.
import { TOUR_ORDER } from '../station.js';
import { vignette } from './vignettes.js';

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

/** Rooms cut into the walls: [x, y, w, h, number at x, number at y]. */
const ROOMS = {
  hub: [160, 206, 196, 118, 160, 206],
  w1: [378, 184, 92, 158, 378, 184],
  w2: [172, 74, 188, 98, 172, 74],
  w5: [488, 202, 108, 120, 488, 202],
  w6: [98, 338, 84, 62, 98, 338],
  w8: [192, 350, 190, 104, 192, 350],
};
/** Places outside the walls, drawn by hand. */
const OUTSIDE = {
  w3: [644, 2, 100, 72, 640, 40],
  w4: [418, 0, 92, 58, 420, 34],
};

// the fork's outline: round the yoke and along both tines, which stop at a torn edge
const FORK =
  'M936 53H196C116 53 62 104 62 190v38H20a12 12 0 0 0-12 12v44a12 12 0 0 0 12 12h42v38c0 86 54 137 134 137h740' +
  'l-9-14 14-15-13-14 12-16-10-15 9-15-12-16 9-12-4-20H636c-22 0-34-12-34-34v-80c0-22 12-34 34-34h300l4-20-9-12 12-16-9-15 10-15-12-16 13-14-14-15z';

/** Lit storeys along the tines, dimmer in number the further out they are. */
function storeys(y0, rows, from) {
  return range(rows, (j) =>
    range(34, (i) => {
      const x = from + i * 10 + (j % 2) * 5;
      if (x > 914 || (i * 7 + j * 5) % 11 === 0) return '';
      return `<path class="vr" d="M${x} ${y0 + j * 15}h6v5h-6z"/>`;
    }),
  );
}
const corridor = (d) => `<path class="sec-way" d="${d}"/>`;

function battery() {
  return (
    '<path class="vg" d="M656 53a37 37 0 0 1 74 0z"/><path class="vb" d="M663 53a30 30 0 0 1 60 0z"/>' +
    '<path class="vi" d="M680 53V40h4v7h9v6zM686 32a4.4 4.4 0 1 1 8.8 0 4.4 4.4 0 0 1-8.8 0zM684 38h10l10-5 1 4-11 7H684z"/>' +
    '<g transform="rotate(-38 704 38)"><path class="vi" d="M700 30h44v4h-44zM700 39h44v4h-44z"/><path class="vr" d="M709 27h6v19h-6zM741 28h4v17h-4z"/></g>' +
    '<path class="vl" stroke-width="2" d="M656 53a37 37 0 0 1 74 0M693 16v24"/>'
  );
}
function outsideWork() {
  return (
    '<path class="vl" stroke-width="2.2" d="M500 53V12M488 18h24M491 26h18M430 53V38h22"/>' +
    '<path class="vo" d="M424 53l4-7h12l4 7z"/>' +
    '<g transform="translate(466 53) scale(.42)"><path class="vb" stroke="#17130f" stroke-width="4" d="M0-100c12 0 19 8 19 18 0 6-2 10-6 13 11 3 15 10 17 20l3 16-9 2-6-14-2 7 6 38H6L0-22-6 0h-16l6-38-2-7-6 14-9-2 3-16c2-10 6-17 17-20-4-3-6-7-6-13 0-10 7-18 19-18z"/>' +
    '<path class="vg" d="M-9-84c2-6 6-8 12-8s11 3 12 9c-7 5-17 5-24-1z"/></g>' +
    '<path class="vl" stroke-width="1.8" d="M457 34c-12 10-14-6-22 6"/>'
  );
}

/** One place a visitor can go. */
function deck(id, n) {
  const room = ROOMS[id];
  const [x, y, w, h, nx, ny] = room || OUTSIDE[id];
  const art = room
    ? `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice">${vignette(id)}</svg>` +
      `<rect class="sec-room" x="${x}" y="${y}" width="${w}" height="${h}"/>`
    : (id === 'w3' ? battery() : outsideWork()) + `<rect class="sec-room sec-open" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  return (
    `<g class="sec-deck" data-id="${id}">${art}` +
    `<g class="sec-no" transform="translate(${nx} ${ny})"><circle r="16"/><text y="7">${n}</text></g></g>`
  );
}

export function sectionSvg() {
  return `
  <svg class="section" viewBox="0 0 1000 520" role="img" aria-label="Section through the station">
    <path class="sec-dust" d="M20 60C130-4 300 22 430 12s300-22 550 40c-190 12-330 8-480 10S180 66 20 60z"/>
    <path class="sec-dust" d="M612 222c100-22 200 8 380 34-150 40-260 46-380 40z"/>
    <path class="sec-dust" d="M70 494c150-34 300-6 470-12s290-6 430 8c-150 18-300 20-450 20s-330 4-450-16z"/>
    <path class="vi" d="${FORK}"/>
    ${storeys(86, 5, 606)}${storeys(376, 6, 606)}
    <path class="sec-seam" d="M936 60H198C122 60 70 108 70 190v44H22M936 464H198C122 464 70 416 70 334v-44H22"/>
    ${corridor('M20 262H160M356 262h22M470 262h18M262 172v34M286 324v26M182 376h10M360 124h328v-71M464 124V53')}
    <path class="sec-line" d="M20 262H160M356 262h22M470 262h18M262 172v34M286 324v26M182 376h10M360 124h328v-71M464 124V53"/>
    <path class="sec-quay" d="M20 250v24"/>
    <g transform="translate(722 264) rotate(-6)"><path class="vi" d="M-50 6-20-8c4-12 11-18 20-18s16 6 20 18L50 6 22 12C16 22 9 26 0 26s-16-4-22-14z"/>
      <path class="vr" d="M-12-8c2-8 6-12 12-12s10 4 12 12z"/><circle class="vo" cx="-34" cy="4" r="5"/><circle class="vo" cx="34" cy="4" r="5"/></g>
    <circle class="vb" cx="974" cy="262" r="16"/><circle class="vl" stroke-width="2" cx="974" cy="262" r="16"/>
    <g class="sec-words"><text x="806" y="260">THE GAP</text><text class="sec-small" x="806" y="280">4 km across. No visitors.</text>
      <text class="sec-small" x="940" y="512" text-anchor="end">The tines go on for sixty kilometres. The drawing does not.</text></g>
    ${TOUR_ORDER.map((id, i) => deck(id, i + 1)).join('')}
  </svg>`;
}
