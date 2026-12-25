// Everything the admin office has to say to the player. Short, plain, faintly put out. No em dashes.
// {action} tokens are drawn as the right key, pad button or touch button.

export const TAGLINE = ['You got the job.', 'Nobody said what the station does.'];

export const SHIFTS = [
  { name: 'Day', pitch: '2', line: 'Knocks do about half. For the sights and the story.' },
  { name: 'Swing', pitch: '4', line: 'The usual. Keep near cover and you will be home for tea.' },
  { name: 'Graveyard', pitch: '16', line: 'Knocks do half as much again, and nobody stops to help.' },
];

/** How the incident form describes what put you on the floor. Keyed by hit.kind. */
export const INCIDENTS = {
  fall: [
    'You left the deck without using the stairs.',
    'The railings on this deck are not ornamental.',
    'Gravity on this station is supplied free of charge.',
  ],
  air: ['Air is issued at the posts. You passed some.', 'You were found blue. The suit has been returned to stores.'],
  hush: ['You were asked to lie down, and in the end you did.', 'An empty suit got the better of you. It happens.'],
  stopper: [
    'Somebody a long way off had been waiting for you to stand still.',
    'A Stopper. You will not have heard it. That is the point of them.',
  ],
  tick: ['Something small jumped on you and went off.', 'It was the size of a teapot. We have written “teapot” on the form.'],
  mine: ['The item marked DO NOT TOUCH was touched.', 'You were standing next to a mine. It has been noted.'],
  verger: ['The Vergers would like it known that they asked twice.', 'You have been cautioned, at some speed.'],
  officer: ['An officer dealt with you personally. Some would be flattered.'],
  mortar: ['It came down from above. Things do.', 'You were in the circle when the circle was in use.'],
  metronome: ['You were out of time.'],
  grand: ['The organ is not to be approached while it is being played.'],
  rest: ['It leaned on you.'],
  blast: ['You were close to something that stopped being there.', 'Clappers are to be thrown away from the thrower.'],
  clapper: ['Clappers are to be thrown away from the thrower.'],
  pulse: ['The proving pulse runs to a timetable. The timetable was on the wall.'],
  strike: ['You were in front of it.'],
  crash: [
    'The cutter has been returned in more pieces than it was issued.',
    'Mind the walls. They are sixty kilometres long and were there first.',
  ],
  turret: ['The battery was knocked off its mounting with you inside it.'],
  '': ['You were found on the floor by a colleague, who stepped over you to finish the shift.', 'You have had an hour off. It was not a rest.'],
};
export const FOUND = ['a colleague', 'the tea trolley', 'the cleaner', 'the next shift', 'Dunnock', 'a passing Verger'];

export const SETTINGS_FORM = [
  {
    id: 'picture',
    name: 'Picture',
    rows: [
      {
        key: 'quality',
        name: 'Finish',
        line: 'How much polish the station gets. Changing it restarts the page. Your last checkpoint is kept.',
        pick: [
          ['auto', 'Auto'],
          ['low', 'Plain'],
          ['medium', 'Good'],
          ['high', 'Best'],
        ],
        restart: true,
      },
      { key: 'bright', name: 'Brightness', line: 'Turn it up until you can read the corners.', range: [0, 1, 0.05], pct: true },
      { key: 'fov', name: 'Field of view', line: 'Wider shows more and makes it all look further off.', range: [60, 110, 1], unit: '°' },
      { key: 'shake', name: 'Camera shake', line: 'How much the floor may move you.', range: [0, 1, 0.05], pct: true },
      { key: 'reduce', name: 'Reduced motion', line: 'No head bob, no shaking, no freezing on a hit, calmer menus.', toggle: true },
      { key: 'full', name: 'Full screen', line: 'Fills the screen. Esc brings you back.', toggle: true, special: 'full' },
    ],
  },
  {
    id: 'sound',
    name: 'Sound',
    rows: [
      {
        key: 'master',
        name: 'Everything',
        // only iPhones and iPads know both words, and there a page falls silent with the ringer
        line: 'The main valve.' + (navigator.audioSession && navigator.maxTouchPoints ? ' Silent mode on this device shuts it as well.' : ''),
        range: [0, 1, 0.05],
        pct: true,
      },
      { key: 'sfx', name: 'Machinery and guns', line: '', range: [0, 1, 0.05], pct: true },
      { key: 'music', name: 'Organ', line: '', range: [0, 1, 0.05], pct: true },
      { key: 'voice', name: 'Voices', line: 'Everyone aboard speaks in an instrument. The words are printed.', range: [0, 1, 0.05], pct: true },
    ],
  },
  {
    id: 'reading',
    name: 'Reading',
    rows: [
      {
        key: 'subtitles',
        name: 'Printed speech',
        line: 'The size of what people say.',
        pick: [
          [0, 'Off'],
          [1, 'Regular'],
          [1.25, 'Large'],
          [1.55, 'Larger'],
        ],
        sample: true,
      },
    ],
  },
  {
    id: 'handling',
    name: 'Handling',
    rows: [
      { key: 'sens', name: 'Turning speed', line: 'For mouse, right stick and thumb alike.', range: [0.2, 3, 0.05], times: true },
      { key: 'invert', name: 'Invert up and down', line: 'Push forward to look down.', toggle: true },
      { key: 'hold', name: 'Hold to crouch', line: 'Off: one press down, one press up.', toggle: true },
      { key: 'aimhold', name: 'Hold to aim', line: 'Off: one press up, one press down. Easier on a trackpad.', toggle: true },
      { key: 'assist', name: 'Steady hand', line: 'A little help lining up, on a pad or a touch screen.', toggle: true },
      { key: 'autofire', name: 'Fire by itself', line: 'On a touch screen, the gun fires when it is pointed at someone.', toggle: true },
    ],
  },
  { id: 'keys', name: 'Keys', keys: true },
];

export const CREDITS = [
  { h: 'Diapason', sub: 'Order of service', lines: [] },
  {
    h: 'On shift',
    pairs: [
      ['Tuner, badge 40-117', 'Forty'],
      ['Foreman of the Stringworks', 'Dunnock'],
      ['Service unit', 'Fipple'],
      ['Canteen, and everything that falls off the back of it', 'Mother Pell'],
      ['Cutter pilot', 'Achterberg'],
      ['Captain of Vergers', 'Stroud'],
      ['Precentor', 'Ambry'],
      ['Plot officer', 'Obuya'],
      ['Designer of the instrument', 'Caesura'],
      ['Station announcements', 'A recording'],
      ['The Quiet', 'Eleven million and some'],
    ],
  },
  {
    h: 'Made by',
    lines: [
      'Written, drawn, built, lit, scored and voiced in code by Claude.',
      'There are no photographs, no recordings and no models in it. Every plate, pipe and note is worked out on your machine when you ask for it.',
    ],
  },
  {
    h: 'With thanks to',
    pairs: [
      ['Three.js, which puts the picture on the glass', 'its authors, MIT licence'],
      ['Federo, the lettering', 'Cyreal, SIL Open Font License'],
      ['Sofia Sans Semi Condensed, the small print', 'Lettersoup, SIL Open Font License'],
    ],
  },
];
/** The foot of the programme. After a strike nobody is in the mood; after the mute the B flat has turned up. */
export const LAST_LINES = {
  '': ['Nobody was hurt in the making of this station.', 'Would whoever has borrowed the B flat please return it.'],
  strike: [],
  mute: ['Nobody was hurt in the making of this station.', 'The B flat is no longer missing. Please leave it where it is.'],
};

/** First words of the programme after each ending. */
export const LAST_WORDS = {
  strike: 'It was very quiet.',
  mute: 'The instrument is out of order. There is a notice on it.',
  listen: 'Somebody answered.',
  turn: 'Somebody answered.',
};

export const pickLine = (list, seed) => list[Math.abs(Math.floor(seed)) % list.length];
