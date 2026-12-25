// The office's rubber-stamp set: small line drawings on a 24 unit grid. `.f` parts are filled, everything else is drawn.
const DRAWINGS = {
  // things you do
  fire:
    '<path d="M2.6 9.6h4.6c3.4 0 5.4-1.8 7.2-5v14.8c-1.8-3.2-3.8-5-7.2-5H2.6z" class="f"/>' +
    '<path d="M17.2 8.6a5 5 0 0 1 0 6.8M20 5.8a9 9 0 0 1 0 12.4"/>',
  aim: '<circle cx="12" cy="12" r="6.6"/><path d="M12 1.6v6M12 16.4v6M1.6 12h6M16.4 12h6"/><circle class="f" cx="12" cy="12" r="1.3"/>',
  reload: '<path d="M19.6 13.4A7.8 7.8 0 1 1 17.4 6.4"/><path d="M18.4 2v5.2h-5.2"/><path d="M12 8.4v4.4l2.8 1.8"/>',
  ring:
    '<path d="M8.6 2v8.2a3.4 3.4 0 0 0 6.8 0V2M12 13.6v5.2"/><circle class="f" cx="12" cy="20.4" r="1.7"/>' +
    '<path d="M4.8 4.2a11 11 0 0 0 0 7.6M19.2 4.2a11 11 0 0 1 0 7.6"/>',
  clapper: '<circle cx="12" cy="3.6" r="1.9"/><path d="M12 5.5v8"/><circle class="f" cx="12" cy="16.4" r="4.4"/><path d="M12 20v2.6"/>',
  melee: '<path d="M5.2 18.8 15.4 8.6M12.2 5.4l6.4 6.4"/><path d="M3 10.4A10 10 0 0 1 8.6 3.6M21 13.6a10 10 0 0 1-5.6 6.8"/>',
  jump: '<path d="M12 16.6V4.4M6.4 10 12 4.4l5.6 5.6M5 21h14"/>',
  crouch: '<path d="M12 3v12.2M6.4 9.6l5.6 5.6 5.6-5.6M5 21h14"/>',
  swap: '<path d="M7.4 20.4V4.4M3.4 8.4l4-4 4 4M16.6 3.6v16M12.6 15.6l4 4 4-4"/>',
  use:
    '<path d="M9.8 13.2V4a1.7 1.7 0 0 1 3.4 0v6.6M13.2 10.8V9.2a1.6 1.6 0 0 1 3.2 0v2M16.4 11.2v-.8a1.5 1.5 0 0 1 3 0v5.2' +
    'c0 3.8-2.3 6-5.9 6-3 0-4.5-1.3-5.9-3.7L4.8 13.4a1.6 1.6 0 0 1 2.6-1.8l2.4 2.8"/>',
  lamp: '<path d="M4 9.4h5.4l4.6-3.6v12.4l-4.6-3.6H4z" class="f"/><path d="M17 7.4l4-2.2M17.4 12H22M17 16.6l4 2.2"/>',
  pause: '<path class="f" d="M6.4 4.6h3.8v14.8H6.4zM13.8 4.6h3.8v14.8h-3.8z"/>',
  sprint: '<path d="M4 6l6 6-6 6M12 6l6 6-6 6"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  // things there are
  goal: '<path class="f" d="M12 3.6 20.4 12 12 20.4 3.6 12z"/>',
  key: '<path d="M4.6 4.4h14.8" stroke-width="3"/><path d="M12 4.4v12.4"/><path class="f" d="M9 16.8h6v5H9z"/>',
  card: '<path d="M2.8 5.6h15l3.4 3.4v9.4H2.8z"/><path class="f" d="M6 9h1.8v2.4H6zM10 9h1.8v2.4H10zM14 12.8h1.8v2.4H14zM6 12.8h1.8v2.4H6zM10 12.8h1.8v2.4H10z"/>',
  scrip:
    '<circle cx="12" cy="12" r="9"/><path d="M5.4 12h13.2"/><ellipse class="f" cx="11.2" cy="12" rx="3.2" ry="2.3" transform="rotate(-18 11.2 12)"/><path d="M13.9 11V5.8"/>',
  badge:
    '<path d="M3 6.6h18v10.8H3z"/><path d="M7.6 12h8.8"/><circle class="f" cx="5.4" cy="12" r=".9"/><circle class="f" cx="18.6" cy="12" r=".9"/>',
  gun: '<path class="f" d="M2.6 9h14.8l4-2v7l-4-2h-5.2l-1 2H8.6l-1.8 5.4H3.6l1.6-7.4H2.6z"/>',
  lock: '<path d="M5.6 10.8h12.8v9.8H5.6z"/><path d="M8.4 10.8V7.6a3.6 3.6 0 0 1 7.2 0v3.2"/><path d="M12 14.2v3.2" stroke-width="2.4"/>',
  tick: '<path d="M4 12.8l5.2 5.2L20 6.4" stroke-width="2.6"/>',
  cross: '<path d="M5.4 5.4l13.2 13.2M18.6 5.4 5.4 18.6" stroke-width="2.6"/>',
  warn: '<path d="M12 3.4 22 20.6H2z"/><path d="M12 9.4v5.4" stroke-width="2.4"/><circle class="f" cx="12" cy="17.6" r="1.3"/>',
  note: '<path d="M14.8 17V4.2l4.6 2.4"/><ellipse class="f" cx="10.8" cy="17.4" rx="4.4" ry="3.1" transform="rotate(-20 10.8 17.4)"/>',
  // a riveted plate, for whatever keeps the outside out
  shield: '<path d="M5 4.6h14v8.2c0 3.6-3 5.9-7 7.6-4-1.7-7-4-7-7.6z"/><path d="M12 8.2v8M8.6 11h6.8"/>',
  medal: '<circle cx="12" cy="15" r="5.8"/><path d="M8.4 10.4 6 2.6h12l-2.4 7.8M12 2.6v6.6"/><circle class="f" cx="12" cy="15" r="2"/>',
  // what the gauges measure
  air: '<path d="M2.6 8.4h11a2.8 2.8 0 1 0-2.8-2.8M2.6 12.4h15.8a3 3 0 1 1-3 3M2.6 16.4h7.2a2.6 2.6 0 1 1-2.6 2.6"/>',
  heat: '<path d="M9.8 13.4V5a2.2 2.2 0 0 1 4.4 0v8.4a4.5 4.5 0 1 1-4.4 0z"/><circle class="f" cx="12" cy="17.2" r="2.2"/><path d="M12 8v8"/>',
  ear:
    '<path d="M6.4 9.4a5.6 5.6 0 0 1 11.2 0c0 3.6-3.4 4.4-3.4 7.6a3.5 3.5 0 0 1-6.6 1.6"/>' +
    '<path d="M9.4 9.8a2.6 2.6 0 0 1 5.2 0c0 1.8-2 2-2 3.8"/>',
  fork: '<path d="M7.4 2v8.6a4.6 4.6 0 0 0 9.2 0V2M12 15.2v5"/><circle class="f" cx="12" cy="21" r="1.5"/>',
  clock: '<circle cx="12" cy="12.6" r="8.6"/><path d="M12 7.4v5.2l3.6 2.2M9.4 1.8h5.2"/>',
  horn: '<path class="f" d="M3 9.4h3.6L15 4.2v15.6l-8.4-5.2H3z"/><path d="M18 8.4a5.4 5.4 0 0 1 0 7.2"/><path d="M6.6 14.6 8 20.4h2.6"/>',
  back: '<path d="M20 12H5M11 5.6 4.6 12l6.4 6.4"/>',
  save: '<path class="f" d="M9.2 2.8h5.6l-1.2 7.4h6v5H4.4v-5h6z"/><path d="M4.4 19.8h15.2"/>',
  turn: '<path d="M2.8 10h18.4v10H2.8z"/><path d="M17.6 13v4"/><path d="M4.6 6.4A8.6 8.6 0 0 1 14 3.6M14.6 7.4 14.4 3.4l-4-.2"/>',
};

/** Markup for a drawing. Size comes from the text around it (1em) unless the class says otherwise. */
export function icon(name, cls = '') {
  const d = DRAWINGS[name];
  return d ? `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>` : '';
}
export const hasIcon = (name) => name in DRAWINGS;
export const iconNames = () => Object.keys(DRAWINGS);

/** A mouse with one button filled in: 0 left, 1 wheel, 2 right, -1 none. */
export function mouseIcon(button) {
  const fill = [
    '<path class="f" d="M11.4 2.6v8.2H5.6V8.4a5.8 5.8 0 0 1 5.8-5.8z"/>',
    '<path class="f" d="M10.4 5h3.2v5h-3.2z"/>',
    '<path class="f" d="M12.6 2.6v8.2h5.8V8.4a5.8 5.8 0 0 0-5.8-5.8z"/>',
  ];
  return (
    '<svg class="ic ic-mouse" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 8.6a6.4 6.4 0 0 1 12.8 0v6.8a6.4 6.4 0 0 1-12.8 0z"/>' +
    `<path d="M5.6 10.8h12.8M12 2.2v8.6"/>${fill[button] || ''}</svg>`
  );
}

/** The same mouse with its wheel being turned. */
export const wheelIcon = () =>
  '<svg class="ic ic-mouse" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.6 9.6a4.9 4.9 0 0 1 9.8 0v4.8a4.9 4.9 0 0 1-9.8 0z"/>' +
  '<path class="f" d="M11.3 9.4h2.4v5.2h-2.4zM12.5.4l3 3.4h-6zM12.5 23.6l3-3.4h-6z"/></svg>';

/** Face buttons on a pad that is labelled with shapes instead of letters. */
const SHAPES = {
  A: '<path d="M6 6l12 12M18 6 6 18"/>',
  B: '<circle cx="12" cy="12" r="7"/>',
  X: '<path d="M6 6h12v12H6z"/>',
  Y: '<path d="M12 5l8 13H4z"/>',
};
export const shapeIcon = (letter) => (SHAPES[letter] ? `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${SHAPES[letter]}</svg>` : letter);

/**
 * The Unison's mark: one note sitting on one line, in a ring. Drawn in a 100 unit box, in the current colour.
 */
export const emblem = (cls = '') =>
  `<svg class="emblem ${cls}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" fill="none" stroke="currentColor" stroke-width="5.6"/>` +
  '<path fill="currentColor" d="M16 47.6h68v4.8H16zM60.6 19h3.9v30.4h-3.9z"/>' +
  '<ellipse cx="50" cy="50" rx="14.8" ry="10.8" fill="currentColor" transform="rotate(-18 50 50)"/></svg>';
