// WATCH ONE. CLOCK IN. Stringworks, Saturday.
// Funny, busy, warm. It is a job. Everything the last Watch needs is hidden in here as a joke.
//
// Scenes ending in _idle, _miss, _bad and _good are lists: say one line at a time, in order, then stop.
// Everything else is a scene: S.talk(T.name).
export default {
  // ---- tram ---------------------------------------------------------------------------------------------------------

  // Tram car, crossing the Gap. The player can look out of both sides. A recording: leave 4 to 6 s between lines, and
  // let it talk over anything. It has no idea who is listening.
  tram_induction: [
    ['tannoy', 'Good morning, and welcome aboard the Diapason.'],
    ['tannoy', 'On your left is the Gap. On your right is also the Gap. It is four kilometres wide.'],
    ['tannoy', 'The Diapason is the largest instrument ever built. It plays one note, and plays it very well.'],
    ['tannoy', "At six o'clock every morning, everyone sings. One note, one minute. You will be told if you were flat."],
    ['tannoy', 'Red lamps mean an emergency. They also mean a drill. Please behave the same way in both.'],
    ['tannoy', 'The Quiet may speak to you. They are very polite. Do not answer. People have been known to chat.'],
    ['tannoy', 'Would whoever has borrowed the B flat please return it.'],
    ['tannoy', 'The strike is in eight days. You do not need to do anything.'],
    ['tannoy', 'Your shift began when you boarded. Your pay begins when you punch in.'],
  ],

  // After the second induction line. Something is under the bench.
  tram_squeak: [
    ['fipple', '[a squeak, from under the bench]'],
    ['forty', 'Hello?'],
    ['fipple', '[the same squeak, doing its best to sound like a hinge]'],
  ],

  // The player bends down and looks. The oil can is on the bench, in a bracket marked TRAM ONLY.
  tram_found: [
    ['fipple', '[one low note: occupied]'],
    ['forty', 'You want oiling.'],
    ['fipple', '[one high note: so do you]'],
  ],

  // The player oils it. It comes out and follows from here on.
  tram_oiled: [
    ['fipple', '[a long slide upward: oh, there it is]'],
    ['forty', "That's a bad dent."],
    ['fipple', '[one flat note: that is not a dent]'],
    ['forty', 'What is it?'],
    ['fipple', '[a small trill: it is where I was hit]'],
  ],

  // The moment the tannoy asks for the B flat, if Fipple is out from under the bench.
  tram_bflat: [['fipple', '[nothing at all, very carefully]']],

  // The car stops and the doors open.
  tram_stop: [
    ['tannoy', 'The Yoke. This is the Yoke. Everyone works here.'],
    ['fipple', '[three quick notes: go on, I am right behind you]'],
  ],

  // The squeak has been ignored.
  tram_squeak_idle: [
    ['fipple', '[the squeak again, with some feeling]'],
    ['fipple', '[the squeak, spelled out]'],
    ['fipple', '[a sigh, through a rusted pipe]'],
  ],

  // The doors are open and nobody has got off.
  tram_idle: [
    ['tannoy', 'The doors are open. They will not get any more open.'],
    ['tannoy', 'If you are waiting for somebody, they have gone in already.'],
    ['tannoy', 'This tram is going back for the others. There are no others. Please get off.'],
  ],

  // ---- punch --------------------------------------------------------------------------------------------------------

  // Platform. The player puts their card in the clock. It stamps.
  punch_clock: [['tannoy', 'Thank you, Forty. You are four minutes early. Early is not paid.']],

  // Platform, card not stamped yet.
  punch_clock_idle: [
    ['tannoy', 'Your card goes in the clock. The clock does the rest.'],
    ['tannoy', 'Until you punch in, you are a visitor. Visitors are not given tea.'],
  ],

  // Dunnock's desk in the punch hall. He is pouring tea and does not look up at first.
  punch_meet: [
    ['dunnock', "You'll be Forty."],
    ['forty', 'Yes.'],
    ['dunnock', "Sesqui, it says here. That's the one with the choir."],
    ['forty', "That's the one."],
    ['dunnock', "They can't be as bad as people say."],
    ['forty', 'They are.'],
    ['dunnock', "Right. Well. It's strings, here. Nobody'll ask you to sing."],
  ],

  // His kettle starts to whistle behind him.
  punch_kettle: [
    ['dunnock', "They tell me you've got the ears. What's my kettle?"],
    ['forty', 'B. Just under.'],
    ['dunnock', 'It was a C when I bought it.'],
  ],

  // Send the player to their locker for the pitch key.
  punch_locker: [
    ['dunnock', "Yours is the locker with no name on. There's a pitch key in it."],
    ['dunnock', "Don't lose it, don't lend it, don't hit things with it."],
  ],

  // The key is in the player's hand: a brass tuning fork the length of a forearm.
  punch_key: [
    ['forty', 'It looks like the station.'],
    ['dunnock', 'Other way about. That came first.'],
  ],

  // At the bell-plate beside the tool crib. This teaches Ring.
  punch_ring: [
    ['dunnock', 'Stand in front of that plate, by the crib.'],
    ['dunnock', "Everything's got a note. Find it, and it lets go."],
    ['dunnock', "So ring the key at it. Ring, mind. We don't say strike. That's taken."],
  ],

  // The crib shutter rolls up.
  punch_ring_done: [['dunnock', "There. That's the job. The rest of it's walking."]],

  punch_ring_idle: [
    ['dunnock', "Closer. It's not going to come over to you."],
    ['dunnock', "It's only a plate, Forty. It's more worried than you are."],
    ['dunnock', "Take your time. I've done thirty-one years, I can do another."],
  ],

  // Any other dawdling in the punch hall.
  punch_idle: [
    ['dunnock', "It's a locker. You open it."],
    ['dunnock', 'That notice board was last read in my fourth year.'],
    ['dunnock', "You can stand there if you like. It's how I got the job."],
  ],

  // ---- strings ------------------------------------------------------------------------------------------------------

  // Through the doors into the String Hall for the first time. Let them look before the first line.
  strings_in: [
    ['dunnock', 'There they are. One to Twelve, so nobody gets confused.', { hold: 1 }],
    ['forty', 'Are they always this loud?'],
    ['dunnock', "That's not loud. Loud, you don't hear. You just notice you're sat down."],
  ],

  // Optional: the player stops at the long window onto the Gap. Dunnock has his back to it. He always has.
  strings_window: [
    ['forty', "That's some view."],
    ['dunnock', 'So they tell me.'],
  ],

  // Off to the first string.
  strings_4_go: [['dunnock', 'Four first. Down the steps and past the capstan. Mind the ninth step.']],

  // On the ninth step, or just after it.
  strings_4_step: [
    ['forty', "What's wrong with the ninth step?"],
    ['dunnock', "Nothing. It's just not where you think."],
  ],

  // Hands on the peg of string four. Taught, slowly, while they turn.
  strings_4: [
    ['dunnock', "Key on the peg. Hear it wobbling? That's how far out it is."],
    ['dunnock', 'Turn it till the wobble slows. When it stops, you stop.'],
    ['dunnock', "That's the hard part. Stopping."],
  ],

  // Turned too far.
  strings_4_miss: [
    ['dunnock', "You've gone past it. Come back down. No harm done."],
    ['dunnock', 'Past it the other way. You two are just missing each other.'],
    ['dunnock', "Don't chase it. Let it come to you. Same as a cat."],
  ],

  // Four comes true.
  strings_4_done: [
    ['dunnock', 'Is it true?'],
    ['forty', "It's true."],
    ['dunnock', "That's all I'll ever ask you. I'd be obliged if you'd never guess."],
  ],

  // Somewhere on the walk between strings. He hums the main theme and leaves a gap at the end of every line.
  strings_hum: [
    ['forty', "What's that tune?"],
    ['dunnock', 'What tune?'],
    ['forty', 'You were humming.'],
    ['dunnock', "I don't hum."],
  ],

  // Up to seven, on the +5 walkway.
  strings_7_go: [['dunnock', "Seven's up a level. Stairs, then the bridge. Seven sulks, so go in quietly."]],

  // Hands on seven. They talk while Forty works, about 45 s. If it is tuned early, finish the talk at the peg.
  strings_7: [
    ['forty', "What's it for, all this?"],
    ['dunnock', 'Tension.'],
    ['forty', 'I meant the station.'],
    ['dunnock', "Oh. It's an instrument."],
    ['forty', 'What does it play?'],
    ['dunnock', 'A.'],
    ['forty', 'A what?'],
    ['dunnock', 'Just A.'],
    ['forty', 'Who listens to it?'],
    ['dunnock', "There's an audience."],
    ['forty', 'What sort?'],
    ['dunnock', 'Rocks, mostly.'],
    ['forty', 'Do they like it?'],
    ['dunnock', 'Never had a complaint.'],
  ],

  // Seven comes true.
  strings_7_done: [
    ['forty', 'True.'],
    ['dunnock', "Good. It won't thank you."],
  ],

  // To nine, by the crawl duct under the pit.
  strings_9_go: [
    ['dunnock', "Now Nine. Nine's been off since Tuesday and nobody can find out why."],
    ['dunnock', "There's a duct goes under the pit. It's quicker, and you'll find out what your knees are for."],
  ],

  // At the mouth of the duct. It is dark in there.
  strings_9_duct: [['fipple', '[two notes, falling: after you]']],

  // Hands on nine. The wobble slows, then runs away again, every time.
  strings_9: [
    ['forty', "It won't come true."],
    ['dunnock', 'Nine likes to be asked twice.'],
    ['forty', "I've asked it twice. There's something on it."],
    ['dunnock', "There's nothing on it. I went up it myself."],
  ],

  // The player follows the string up with their eyes and finds the clamp. Lamps drop to amber on the last line.
  strings_9_clamp: [
    ['forty', "It's felt."],
    ['dunnock', 'What did you feel?'],
    ['forty', "No. It's made of felt."],
    ['dunnock', 'Come away from there, Forty.', { hold: 1 }],
  ],

  // Dawdling anywhere in the hall between strings.
  strings_idle: [
    ['dunnock', "They've got numbers on. That's how we tell them apart."],
    ['dunnock', "I'm not rushing you. The tea is."],
    ['dunnock', "If you're lost, stand still. It's what I do. Somebody comes."],
    ['dunnock', "Thirty-one years. I've seen strings go slack waiting."],
  ],

  // Dunnock sees the tone card, if he is near when it is found. It sat on the ledge behind the cable drums.
  strings_card: [
    ['dunnock', 'Where did you get that?'],
    ['forty', 'Behind the drums.'],
    ['dunnock', 'I sweep behind those drums.', { hold: 1.2 }],
    ['dunnock', "Put it in your pocket. Don't show it me again."],
  ],

  // ---- breach -------------------------------------------------------------------------------------------------------

  // The end wall begins to smoke. A teal ring glows in it.
  breach_tannoy: [['tannoy', 'Attention, please. There is a small hole in the Stringworks. It is expected to get larger.']],

  // The first words the Quiet say in the game.
  breach_wall: [
    ['quiet', 'Excuse us. We are about to come through this wall. Would you mind standing back?', { radio: true }],
    ['dunnock', "That's them! That's the Quiet! Get behind something!"],
  ],

  // Three empties climb out. The player has only the pitch key.
  breach_ring: [
    ['dunnock', "Ring the key at them! They can't stand it!"],
    ['dunnock', "Then get to the crib! There's a carbine in the crib!"],
  ],

  // One of the empties, staggering, close to the player. The alarm takes the end of the sentence.
  breach_people: [
    ['quiet', 'Sorry to bother you. We only wanted to say, there are people'],
    ['dunnock', 'What was that?'],
    ['forty', 'Something about people.'],
    ['dunnock', "It's always something! Crib!"],
  ],

  // The carbine comes off its rack.
  breach_carbine: [
    ['forty', 'Will this kill them?'],
    ['dunnock', "There's nobody in them. It's suits. You're only sending the washing back."],
  ],

  // Still no carbine.
  breach_idle: [
    ['dunnock', 'The plate, Forty! Same as before, only quicker!'],
    ['dunnock', "It's a crib with a shutter on! You've met it!"],
    ['dunnock', 'You could hit them with the flask! No. Leave the flask.'],
  ],

  // ---- shift --------------------------------------------------------------------------------------------------------

  // Two more tuners run in and join the fight.
  shift_crew: [
    ['mabbutt', "They're through the wall!"],
    ['dunnock', "We know they're through the wall, Mabbutt!"],
    ['teale', 'I got one! No. I got the wall.'],
  ],

  // The first time a stray shot rings off a string.
  shift_strings: [['dunnock', "Round the strings! Shoot round them! What's Four ever done to you?"]],

  // Second group, from the top walkway.
  shift_top: [['dunnock', 'Up on the ten! Who showed them the stairs?']],

  // Third group, out of the crawl duct.
  shift_duct: [
    ['teale', "They're in the duct!"],
    ['dunnock', 'Then get out of the duct, Teale!'],
  ],

  // Ticks drop off the ceiling.
  shift_ticks: [
    ['mabbutt', "There's something on the ceiling!"],
    ['dunnock', "Ticks! Don't let one near your face! They get attached!"],
  ],

  // A run of good shooting.
  shift_good: [
    ['dunnock', 'Where did you learn to shoot like that?'],
    ['forty', 'Choir practice.'],
  ],

  // The player is badly hurt. One at a time, well apart.
  shift_bad: [
    ['dunnock', "Get behind something, Forty! You're no good to me lying down!"],
    ['dunnock', 'Sit out a verse! They can manage without you!'],
    ['teale', 'Dunnock! Your new one looks ever so pale!'],
  ],

  // Mabbutt is knocked cold.
  shift_down: [
    ['teale', "Mabbutt's down!"],
    ['dunnock', "He'll be up in an hour. He'll want the afternoon off, you watch."],
  ],

  // The floor is clear. For a moment.
  shift_clear: [
    ['teale', 'Is that all of them?'],
    ['dunnock', "Don't say that. Why would you say that?"],
  ],

  // ---- snap ---------------------------------------------------------------------------------------------------------

  // A Muffler and a Stopper settle on the far gantry, out of reach of everything.
  snap_gantry: [
    ['dunnock', "Far gantry. That big one's a Muffler. You'll not get through that from the front."],
    ['dunnock', "And that's a Stopper with it. When you see a teal line, don't be stood on it."],
  ],

  // String nine is going, strand by strand. The player hears it first. Dunnock sees what it could do.
  snap_fray: [
    ['forty', "Nine's dropping."],
    ['dunnock', "It's down to the last strand. If that goes, it goes the whole length of the hall.", { hold: 0.6 }],
    ['dunnock', 'The whole length of the hall.', { hold: 0.4 }],
    ['dunnock', 'Hit it!'],
    ['forty', 'With what?'],
    ['dunnock', 'The key!'],
    ['forty', 'You said not to hit things with it.'],
    ['dunnock', 'I know what I said!'],
  ],

  // The player has not hit it yet.
  snap_idle: [
    ['dunnock', "Nine, Forty! It's the one that's screaming!"],
    ['dunnock', "I can't do it! I've known it thirty-one years! It'll have to be you!"],
    ['teale', 'Whatever it is you two are deciding, could you decide it?'],
  ],

  // Nobody speaks while it goes. Leave five or six seconds of dust. Then this.
  snap_after: [
    ['teale', 'Can I get up?'],
    ['dunnock', 'Not yet.', { hold: 2 }],
    ['dunnock', "Thirty-one years I've been telling that string to hold on."],
    ['forty', 'Sorry.'],
    ['dunnock', "Went beautifully, though. Didn't it."],
  ],

  // Under the end of that, or as they walk back.
  snap_tannoy: [['tannoy', 'The hole in the Stringworks has been closed. Thank you for your patience.']],

  // ---- tea ----------------------------------------------------------------------------------------------------------

  // Dunnock's desk. He pours tea into the lid of the flask. The player sits, or picks up the lid.
  tea: [
    ['dunnock', 'Sit down. You can have the lid.'],
    ['forty', 'What were they after?'],
    ['dunnock', 'Strings.'],
    ['forty', 'What for?'],
    ['dunnock', "Strings don't care why. That's what I like about strings.", { hold: 1.5 }],
    ['forty', 'This is terrible tea.'],
    ['dunnock', "It is, isn't it. Never run out of it yet.", { hold: 1 }],
    ['dunnock', "There's nineteen minutes left on your shift."],
    ['forty', 'Are we working them?'],
    ['dunnock', 'Ten wants looking at.'],
  ],

  // The lid is on the desk and nobody has picked it up.
  tea_idle: [
    ['dunnock', "It's not getting any warmer. It's not getting any better, either."],
    ['fipple', '[a small steamy note: I would have some]'],
    ['dunnock', 'You have to hold a lid with both hands. That is the whole art of it.'],
  ],

  // ---- visitor's pass -----------------------------------------------------------------------------------------------

  // Free roam, no fighting.
  tour: [
    ['tannoy', 'Welcome to the Stringworks. There are twelve strings. Please do not pluck.'],
    ['dunnock', "Visitor, are you? You can try Four. Four doesn't mind."],
  ],
};
