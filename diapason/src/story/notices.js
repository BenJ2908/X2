// EVERYTHING PINNED UP, PAINTED ON OR READ OUT. By Watch where it changes: n is how many Watches are finished, 0 to 7, and
// it is always the morning after. 1 is Sunday, 5 is Thursday, 7 is Saturday.
// The admin office wrote most of it. It is helpful and slightly put out, it is never sorry, and by Friday it is explaining
// things nobody asked about.
//
// Text for signs is in the shape gfx/signs.js and gfx/decks/front/signs.js already draw:
//   poster  'HEADLINE|smaller text' with art: fork ear waves hand cup      notice  'HEADING|body'
//   menu    'TITLE|item .. price|item .. price'                            rota    'TITLE|a,b,c|a,b,c'
//   drawing 'CAPTION'                                                      plate   'LINE\nLINE'
// For anything keyed by Watch, forWatch(LIST, n, path) gives the newest entry that is not later than n, and prefers one
// marked for the player's path.

/** list: { 0: x, 3: y, '6_dissent': z }. */
export function forWatch(list, n, path) {
  for (let i = n; i >= 0; i--) {
    const hit = (path && list[`${i}_${path}`]) ?? list[i];
    if (hit !== undefined) return hit;
  }
  return null;
}

// ---- the tannoy -----------------------------------------------------------------------------------------------------

// Six o'clock, every morning. Everybody aboard stops and sings one long A, and is then told how it was.
export const SIX = {
  call: "It is six o'clock. One note, please, everybody.",
  verdict: {
    1: 'Thank you. That was nearly true. Would bunk 640 please see somebody.',
    2: 'Thank you. That was flat. We think it was bunk 640.',
    3: 'Thank you. Battery Six did very well, but at five past.',
    4: 'Thank you. That was nearly true. Bunk 640 has been given a different job.',
    5: 'Thank you. That was true, except for one person. You know who you are, and so do we.',
    6: 'Thank you. That was true.',
    7: 'Thank you. That was true. The same again tomorrow, please, and nobody look round.',
  },
};

// Said over the Great now and then. No more than one every couple of minutes.
export const TANNOY = {
  0: [
    'Visitors are welcome in the Great. Visitors are welcome in most of it.',
    'The tram to the North Tine leaves in nine minutes. It always leaves in nine minutes.',
  ],
  1: [
    'Would the owner of a large pudding please return to the canteen. It has been claimed by somebody else.',
    'The ninth step on the Stringworks stairs is exactly where it has always been.',
    'If you were asleep in the Stringworks yesterday and have not yet woken up, please report to sick bay.',
  ],
  2: [
    'Swell Deck smells of eyebrows. It will pass.',
    'Would whoever has parked a cutter on the floor of Swell Deck please move it.',
    'The tea urn on Swell Deck has been winged. There will be a collection.',
  ],
  3: [
    'Battery Six would like to thank everyone for the flowers. Battery Six has not been told what they are for.',
    'Staff visiting Battery Six are reminded to bring their own cheese.',
    'If you are in the dark, please stay where you are. Somebody will be along with a lamp, or without one.',
  ],
  4: [
    'The promenade window will be cleaned until Sunday. It is a very large window.',
    'Anyone who was outside yesterday should not mention it at dinner.',
    'There is no need to look at the moon. It is still there.',
  ],
  5: [
    'Cups may be collected from under things.',
    'Thank you for your kind words about the proving. They have been passed to the bridge.',
    'Clapping is permitted. It has been noticed that some people did not.',
  ],
  '6_dissent': [
    'Forty, badge 40-117, please report to the nearest Verger. If you are standing behind one, tap him on the shoulder.',
    'Staff are asked not to discuss who is or is not in the Echo. Nobody is in the Echo. This is now accurate.',
    'If you are hiding, please hide somewhere clean.',
  ],
  '6_loyal': [
    'There is nobody at large. Thank you to the person who saw to it.',
    'Staff are asked to stop asking who eats the soup.',
    'Dinner is served. Cantors first.',
  ],
  7: [
    'Please check that your cups are away, your children are in, and your curtains are drawn.',
    'Lost property will close at five to six and will not be keeping anything after that.',
    'There will be a cooked breakfast from ten past six.',
    'If you have any questions about tomorrow, please do not have them in the lift.',
  ],
};

// Background for the working decks, before anything goes wrong. Recorded, and never about what is happening.
export const DECKS = {
  w1: [
    'Tuners are reminded that a string is not a washing line.',
    'It is a quarter past. We cannot say of what. The clock is with the mender.',
    'Whistling is not permitted on this deck. Twelve is easily led.',
  ],
  w2: [
    'Please stay inside the yellow lines. Please stay out of the red ones. The green ones were left over.',
    'A cutter is not a coat hook. Several cutters have been found with coats on.',
  ],
  w3: ['This announcement is for Battery Six. It has been written down and is on the slate.', 'The funicular is resting. It is a long way up.'],
  w4: [
    'The hull is open. The hull is always open. That is what is the matter with it.',
    'Anyone taking the airlock for a lift is asked to let go of the handle.',
  ],
  w5: [
    'The bridge is receiving. Please have your question ready, and a different question in case that one has been asked.',
    'Would whoever is breathing on the big window please breathe the other way.',
  ],
  w6: ['This is the last announcement on this deck. There is no point.'],
  w7: ['The Gap is closed to pleasure traffic. If you are enjoying yourself, please turn round.'],
  w8: ['All tuners to their strings. All cups to their shelves. Everybody else, thank you.', 'The strike is at six. It will be over by six.'],
};

// ---- the departure board --------------------------------------------------------------------------------------------

// Flaps. Eight rows: where, and how it is getting on. Upper case, no more than fourteen letters and then twelve.
const ROWS = ['NORTH TINE', 'SOUTH TINE', 'CANDLEWICK', 'REEDHAM', 'OTTAVA RINGS', 'SESQUI', 'TACET FERRY', 'ELSEWHERE'];
const SAYS = {
  0: ['9 MINS', '4 MINS', 'ON TIME', 'ON TIME', 'TUESDAYS', 'ON TIME', 'DELAYED', 'PLEASE ASK'],
  2: ['9 MINS', '4 MINS', 'ON TIME', 'ON TIME', 'TUESDAYS', 'ORGANS ONLY', 'DELAYED', 'PLEASE ASK'],
  '3_dark': ['9 MINS', 'STAIRS', 'NO LAMPS', 'BRING A LAMP', 'TODAY', 'ORGANS ONLY', 'DELAYED', 'PLEASE ASK'],
  3: ['9 MINS', '4 MINS', 'ON TIME', 'ON TIME', 'TODAY', 'ORGANS ONLY', 'DELAYED', 'PLEASE ASK'],
  4: ['9 MINS', '4 MINS', 'ON TIME', 'ON TIME', 'TUESDAYS', 'VERGERS ONLY', 'DELAYED', 'PLEASE ASK'],
  5: ['9 MINS', '4 MINS', 'ON TIM', 'ON TIME', 'TUESDAYS', 'VERGERS ONLY', 'DELAYED', 'DO NOT ASK'],
  6: ['9 MINS', '4 MINS', 'ON TIME', 'ON TIME', 'CANCELLED', 'SINGLES ONLY', 'DELAYED', 'DO NOT ASK'],
  7: ['KEEP CLEAR', 'KEEP CLEAR', 'STAY IN', 'STAY IN', 'CANCELLED', 'MONDAY', 'DELAYED', 'NOWHERE ELSE'],
  strike: ['ON TIME', 'ON TIME', 'ON TIME', 'ON TIME', 'ON TIME', 'MONDAY', 'CANCELLED', 'PLEASE ASK'],
  mute: ['SAT DOWN', 'SAT DOWN', 'SINGING', 'SINGING', 'TUESDAYS', 'ON TIME', 'BOARDING', 'ANYWHERE'],
  turn: ['STILL', 'STILL', 'LISTENING', 'LISTENING', 'TUESDAYS', 'ON TIME', 'BOARDING', 'ANYWHERE'],
};
const DAYS = { 0: '8 DAYS', 1: '7 DAYS', 2: '6 DAYS', 3: '5 DAYS', 4: '4 DAYS', 5: '3 DAYS', 6: '2 DAYS', 7: 'TOMORROW 6.00' };
/** What the board says. n: Watches finished, or an ending. dark: Battery Six lost a street. { head: [2], rows: [[where, says]] } */
export function board(n, dark = false) {
  const says = (dark && SAYS[`${n}_dark`]) || SAYS[n] || forWatch(SAYS, +n || 0);
  return { head: ['THE STRIKE', DAYS[n] ?? ''], rows: ROWS.map((r, i) => [r, says[i]]) };
}

// ---- posters --------------------------------------------------------------------------------------------------------

// Put up over the old ones, not instead of them. { text, art }
export const POSTERS = {
  0: [
    { text: "SIX O'CLOCK|One note. One minute. Everybody.", art: 'waves' },
    { text: 'STRINGS WANT TUNERS|Good ears. Own boots.', art: 'fork' },
    { text: 'IS THIS YOUR CUP?|Then wash it.', art: 'cup' },
    { text: 'DO NOT CHAT|The Quiet are only being polite.', art: 'hand' },
    { text: 'ARE YOU FLAT?|See somebody. It need not take long.', art: 'ear' },
  ],
  2: [
    { text: 'WAS IT YOU?|The B flat. As long as your arm. No questions.', art: 'fork' },
    { text: 'ENGINES|Out of doors, please.', art: 'hand' },
  ],
  4: [
    { text: 'IF YOU SEE A LIGHT|It is the sun, on something.', art: 'hand' },
    { text: 'HOLD ON TO YOUR CUP|Proving, tonight, seven sharp.', art: 'cup' },
  ],
  5: [
    { text: 'IT IS AN EMPTY MOON|Thank you for asking.', art: 'ear' },
    { text: 'WE ARE ALL SINGING|Listening is not singing.', art: 'waves' },
  ],
  '6_dissent': [
    { text: 'FORTY|If you see them, ask them to sit down.', art: 'hand' },
    { text: 'WHO HAVE YOU TOLD?|Do not tell us. Tell a Verger.', art: 'ear' },
  ],
  '6_loyal': [
    { text: 'THANK YOU, FORTY|From everybody.', art: 'fork' },
    { text: 'WHO HAVE YOU TOLD?|Do not tell us. Tell a Verger.', art: 'ear' },
  ],
  7: [
    { text: 'FACE THE WALL|Sunday, five to six. For comfort.', art: 'hand' },
    { text: 'BREAKFAST|Sunday, ten past six.', art: 'cup' },
  ],
};

// ---- the noticeboard ------------------------------------------------------------------------------------------------

// Papers. 'HEADING|body'. Pin the new ones over the edges of the old.
export const PAPERS = {
  0: [
    'THE NINTH STEP|We know.',
    'FOR SALE|One accordion. One set of earplugs. Will not split.',
    'BUNKS|A bunk is for one person. We are not going to say this again.',
  ],
  1: [
    'THE B FLAT|It is a pipe, as long as your arm. It belongs to the organ on the bridge. He has not said anything. That is how we know he minds.',
    'STRING NINE|There will be eleven strings until there are twelve.',
    'CHOIR PRACTICE|Tuesdays. We will be doing A.',
  ],
  2: [
    'ENGINES|Are not to be lit indoors. This was always the rule. It is now also a notice.',
    'HAZARD PAY|Forms are to be signed before the hazard.',
    'MISSING|Pies, eleven. We think it is a rat with good manners.',
  ],
  3: [
    'CANDLES|The stores have none. The stores would like to know where they went. They are not cross.',
    'TO THE GUNNERS|The noise after ten is not the guns. The noise after ten is you.',
    'WANTED|Lift to Sesqui for one, not a singer.',
  ],
  4: [
    'THE PROMENADE WINDOW|Will be cleaned until Sunday. There is nothing to see, and you will be able to see it on Monday.',
    'REFLECTIONS|Staff working outside may see lights where there are none. This is the sun. Please do not write them down.',
    'TELESCOPES|Are to be handed in at the badge office.',
  ],
  5: [
    "CUPS|Everybody has lost a cup. Please do not take somebody else's. They have lost one too.",
    'A LETTER E|Found on the floor by the tram stop. It has not come off anything.',
    'WELL DONE|To all who clapped.',
  ],
  '6_dissent': [
    'SOUP|From today the canteen will send down one bowl fewer.',
    'THE TACET FERRY|After Sunday this will be shown as cancelled. We are sorry for the wait.',
    'POST|There has never been any held post. It will be cleared on Saturday.',
  ],
  '6_loyal': [
    'THE SPOON|Has stopped coming back clean. Would whoever used to wash it please carry on.',
    'THE TACET FERRY|After Sunday this will be shown as cancelled. We are sorry for the wait.',
    'POST|There has never been any held post. It will be cleared on Saturday.',
  ],
  7: [
    'SUNDAY|Up at five. Cups away at half past. Face the wall at five to six. Breakfast at ten past.',
    'WHAT YOU WILL HEAR|Nothing. That is how you will know.',
    'MONDAY|Everyone is thanked in advance for their patience about Monday.',
  ],
};

// Lost property, at the tram stop. The list is not in any order.
export const LOST = {
  0: ['Glove, left.', 'Glove, left.', 'Umbrella. It has never rained.', 'Teeth, upper.', 'Key. We have tried it in everything.'],
  2: ['Eyebrow pencil, much used, Swell Deck.', 'Hat, singed.'],
  3: ['Suit, felt, blue, very small. Half a sandwich in the pocket.', 'Whistle. It does not belong to the kettle.'],
  5: ['Cups, 214.', 'The letter E.'],
  6: ['Napkin, with a number on it. Owner has been told.', "Coat, lady's, grey. Handed in six years ago. Still nice."],
  7: ['Ticket, single, to Tacet. Folded very small.', 'Teeth, upper. Collected.'],
};

/** Slate behind Pell's counter. Thursday is the day with the carrot, and it is the day of Watch Six. */
export const MENU = {
  0: 'TODAY|Soup .. 1|Pie .. 2|Pie, from yesterday .. 1|Pudding .. 1|Second pudding .. ask',
  1: 'SUNDAY|Soup .. 1|Pie .. 2|Pudding .. 1|Third pudding .. no',
  2: 'MONDAY|Soup .. 1|Pie, some .. 2|Pie, whole .. gone|Pudding .. 1',
  3: 'TUESDAY|Soup .. 1|Pie .. 2|Cheese .. gone to the guns|Pudding .. 1',
  4: 'WEDNESDAY|Soup .. 1|Fish, not dry .. 3|Pudding .. 1|Its sauce .. free',
  5: 'THURSDAY|Soup, with a carrot .. 1|Soup, in a cup .. no cups|Fish, last of .. 2',
  6: 'FRIDAY|Soup .. 1|Pie .. 2|Pudding .. 1',
  '6_loyal': 'FRIDAY|Soup .. off|Pie .. 2|Pudding .. off',
  7: 'SATURDAY|Soup .. 1|Whatever there is .. 1|Pay on Monday .. if you like',
};

/** The crossword on the canteen wall. One a day. [clue, answer, what somebody has pencilled in]. */
export const CROSSWORD = {
  0: ['Two oxen share it. Sounds like breakfast (4)', 'YOKE', 'EGGS'],
  1: ['Organ that does not play (3)', 'EAR', 'OLD'],
  2: ['Stop work, or hit something (6)', 'STRIKE', 'WALLOP'],
  3: ['What is left, once you stop (4)', 'REST', 'WIND'],
  4: ['Silent, shaken up (6)', 'LISTEN', ''],
  5: ['A dune, ice, all over the place (8)', 'AUDIENCE', 'DEMOLISH'],
  6: ['A pause, in the middle of a line (7)', 'CAESURA', 'TEATIME'],
  7: ['It says nothing, in the music (5)', 'TACET', 'TACET'],
};

/** Crayon, on the board by the stairs. Same hand, all week. */
export const DRAWINGS = {
  0: 'OUR TRAM',
  2: 'A SHIP COMING IN. IT IS SORRY',
  4: 'THE MOON WITH ITS LIGHTS ON',
  6: 'MY GRAN HOLDING A CUP',
};

// ---- shops, doors and plates ----------------------------------------------------------------------------------------

/** Shop fronts in the Great, port side and then starboard. closed: when the shutter comes down, and what is chalked on it. */
export const SHOPS = [
  { sign: "MOTHER PELL'S", sub: 'Soup and others' },
  { sign: 'HONE', sub: 'Hair. A trim, or a trim' },
  { sign: 'BOOTS', sub: 'Mended, within reason', closed: 5, chalk: 'GONE TO THE TINES FOR A BIT' },
  { sign: 'FORKS & UMBRELLAS', sub: 'It may rain', closed: 4, chalk: 'IT DID NOT' },
  { sign: 'POST', sub: 'Letters in', closed: 0, chalk: 'NOT TODAY' },
  { sign: 'HATS', sub: 'One size', closed: 6, chalk: 'BACK MONDAY' },
  { sign: 'BUNS', sub: 'Also bread', closed: 7, chalk: 'EATEN' },
  { sign: 'TRAMS & FERRIES', sub: 'Trams' },
];

/** Enamel plates. Wherever they fit, and some that only fit one place. */
export const PLATES = {
  desk: 'PLEASE LEAVE THIS DESK AS YOU FOUND IT', // the strike desk. It is the question at the end of the game: exact words.
  telescope: 'SIGNALS\nNOT FOR LOOKING THROUGH',
  bath: 'PLEASE LEAVE THIS BATH\nAS YOU FOUND IT',
  gap: 'MIND THE GAP\nIT IS FOUR KILOMETRES WIDE',
  bunk: '40-117\nONE PERSON ONLY',
  bench: 'WORKBENCH\nPUT IT BACK HOW IT WAS, BUT BETTER',
  organ: 'PRACTICE ORGAN\nIT HAS HEARD WORSE',
  board: 'DUTY BOARD\nNOBODY IS MAKING YOU',
  chorus: 'CHORUS\nFOR SIX PLAYERS',
  choir: 'THIS KEY DOES NOT PLAY',
  engines: 'NO ENGINES\nINDOORS',
  echo: 'THE ECHO\nTHERE IS NOT ONE',
  cell: 'C 11\nVACANT', // her door in the Echo, and the number on the napkin
  held: 'HELD POST\nNOBODY SENT THIS',
  hut: 'MAINTENANCE\nKEEP THE DOOR SHUT. THERE IS NO AIR EITHER SIDE',
  lee: 'LEE\nWAIT HERE',
  gunners: 'BATTERY SIX\nPLEASE KNOCK LOUDLY. NO, LOUDER',
};

/** The duty board. Side jobs: a title, one line of what it is, one of small print. */
export const DUTY = {
  sim: { title: 'Simulator', line: 'Pretend to be shot at, for money.', small: 'Medals at five, ten and twenty. No previous bruises necessary.' },
  battery: { title: 'Battery Six, again', line: 'Sprake still has a cold.', small: 'Raiders until you are tired of them. Bring cheese.' },
  strings: {
    title: 'String round',
    line: 'Tune as many as you can before the kettle boils.',
    small: 'Dunnock will be listening. He will say he was not.',
  },
  picket: { title: 'Picket', line: 'Fly round the hoops. Come back.', small: 'Hoops ten, raiders five, bollards nothing. The pilot is to be fed.' },
};

/** Lift bank. What it says about a deck the player may not visit yet, and once about each they may. */
export const LIFT = {
  locked: [
    'This lift is not going there. Neither are you.',
    'That deck is for people who have been to that deck.',
    'You do not have the badge for this. It is a nice badge.',
  ],
  open: {
    w1: 'Stringworks. Mind the ninth step.',
    w2: 'Swell Deck. Please do not start anything.',
    w3: 'Battery Six. Going up. Cover your ears now.',
    w4: 'The hull. Out. This lift does not go out. It goes near.',
    w5: 'The Console. Please have clean feet.',
    w6: 'The Echo.',
    w7: 'Swell Deck, and then you are on your own.',
    w8: 'Pedal, the Choir and the Console, in that order. Good night.',
  },
};
