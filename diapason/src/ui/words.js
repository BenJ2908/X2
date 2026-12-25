// Everything the admin office has to say to the player. Short, plain, faintly put out. No em dashes.
// {action} tokens are drawn as the right key, pad button or touch button.

export const TAGLINE = ['You got the job.', 'Nobody said what the station does.'];

export const SHIFTS = [
  { name: 'Day', pitch: '2', line: 'Knocks do about half. For the sights and the story.' },
  { name: 'Swing', pitch: '4', line: 'The usual. Keep near cover and you will be home for tea.' },
  { name: 'Graveyard', pitch: '16', line: 'Knocks do half as much again, and nobody stops to help.' },
];

/** What the loading ticket says while you wait. `for` limits a notice to certain decks. */
export const TIPS = [
  { text: '{ring} rings the pitch key. It staggers anything close, and for a few seconds you hear people through walls.' },
  { text: 'Your vest mends itself if nothing hits you for a few seconds. Your wind does not.' },
  { text: 'Heads count double. This is a matter of acoustics.' },
  { text: 'Hold {sprint} to run. You cannot run, aim and be careful.' },
  { text: '{crouch} makes you smaller and a good deal quieter.' },
  { text: 'Hold {aim} to steady the gun. The gap in the crosshair is how much it wanders.' },
  { text: '{melee} strikes with the key. From behind, once is enough.' },
  { text: '{reload} before you need to, not after.' },
  { text: '{map} shows your duty again, if you were not listening.' },
  { text: 'Lost? The brass diamond on the bearing strip is where you are supposed to be.' },
  { text: 'Every deck has one brass punched card that is not on the inventory. Accounts would rather you had not seen it.' },
  { text: 'Nobody is hurt. They are out cold for an hour and there is a form.' },
  { text: 'Staff are reminded that whistling on the String Deck is a disciplinary matter. The strings join in.' },
  { text: 'Breakages are taken from your pay. So is soup.' },
  { text: 'Would whoever has borrowed the B flat please return it.' },
  { text: 'Strings are tuned from below. Do not stand where the string would like to be.', for: ['w1'] },
  { text: 'A shutter keeps the turns you have given it. Let go if you must, and come back.', for: ['w2'] },
  { text: 'Aim ahead of a moving boat. The shot has further to go than you think.', for: ['w3', 'w7'] },
  { text: 'Barrels get hot. Short bursts, and they will still be barrels at the end.', for: ['w3'] },
  { text: 'Air is refilled at the posts. Hold {use}. You have about two minutes between them.', for: ['w4'] },
  { text: 'When the lamps on the plating run toward you, get behind something bent.', for: ['w4'] },
  { text: 'There is only so much wind on the bridge. What the guns have, the shutters do not.', for: ['w5'] },
  { text: 'Foam swallows footsteps. Plate does not.', for: ['w6'] },
  { text: 'Sound does not carry in the Echo. Yours does.', for: ['w6'] },
  { text: 'The Bellows breathes in for four seconds and out for five. Walk with it.', for: ['w8'] },
];

/** The same, for people who are only here to look. */
export const VISITOR_TIPS = [
  { text: 'Everything on the walls works. Hold or press {use} and find out.' },
  { text: 'The small organ in the Great is in tune on weekdays.' },
  { text: 'Visitors may not be shot at. If it happens, tell someone.' },
  { text: 'You may run. {sprint} is the key for it. Nobody will be pleased.' },
  { text: 'If you are lost, that is the Echo. If you are not lost, it is still the Echo.' },
  { text: 'Please do not lean on the strings.' },
  { text: '{pause} hands the pass back.' },
];

/** How the incident form describes what put you on the floor. Keyed by hit.kind. */
export const INCIDENTS = {
  fall: ['You left the deck without using the stairs.', 'The railings on this deck are not ornamental.', 'Gravity on this station is supplied free of charge.'],
  air: ['Air is issued at the posts. You passed some.', 'You were found blue. The suit has been returned to stores.'],
  hush: ['You were asked to lie down, and in the end you did.', 'An empty suit got the better of you. It happens.'],
  stopper: ['Somebody a long way off had been waiting for you to stand still.', 'A Stopper. You will not have heard it. That is the point of them.'],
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
  crash: ['The cutter has been returned in more pieces than it was issued.', 'Mind the walls. They are sixty kilometres long and were there first.'],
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
      { key: 'master', name: 'Everything', line: 'The main valve.', range: [0, 1, 0.05], pct: true },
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
  { h: '', lines: ['Nobody was hurt in the making of this station.', 'Would whoever has borrowed the B flat please return it.'] },
];

/** First words of the programme after each ending. */
export const LAST_WORDS = {
  strike: 'It was very quiet.',
  mute: 'The instrument is out of order. There is a notice on it.',
  listen: 'Somebody answered.',
  turn: 'Somebody answered.',
};

export const pickLine = (list, seed) => list[Math.abs(Math.floor(seed)) % list.length];
