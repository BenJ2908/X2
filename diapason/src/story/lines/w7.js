// WATCH SEVEN. THE GAP. Friday, late.
// Fast, loud and frightened. Two different nights with the same geography.
//   _dissent  everybody helps, and it costs them something
//   _loyal    nobody stops you, and it costs you something
//
// Forty flies from the back seat. Achterberg is in front with the charts and the food. All other voices are by wireless.
// Scenes ending in _idle, _close, _hit, _good and _bad are lists: say one line at a time, in order, then stop.
export default {
  // ---- scramble (dissent) -------------------------------------------------------------------------------------------

  // The back of the stores on Swell Deck. Red coats everywhere. Achterberg is already in the cutter on rail four.
  scramble_dissent: [
    ['achterberg', "There you are. Rail four. I've kept it warm. I've also eaten your sandwich.", { radio: true }],
    ['forty', "There's Vergers all over the deck."],
    ['achterberg', 'Yes. I should have led with that.', { radio: true }],
  ],

  // Deckhands, as the player runs past them. None of them will stop you. She owes them all money.
  scramble_deck_dissent: [
    ['crew', 'Go on, go on. She owes me nineteen.'],
    ['crew', "They went left! Not you. I'm telling them."],
    ['crew', "If she gets arrested I'll never see that twelve."],
    ['crew', 'Mind the wet paint. There is no wet paint. I put that there for them.'],
  ],

  // Past the stores counter.
  scramble_wicks_dissent: [
    ['wicks', "I haven't seen anybody. I'm counting washers."],
    ['wicks', "If you happen to be there, she still owes me forty."],
  ],

  // Up on the rail, at the cutter. It has been mended by somebody very careful.
  scramble_seat_dissent: [
    ['forty', 'This is the one we dropped.'],
    ['achterberg', "Wicks mended it in his dinner hours. It's not on the books. Nobody can say we took it."],
    ['achterberg', "Get in the back. You're flying."],
    ['forty', "You're the best flyer aboard."],
    ['achterberg', "I'm grounded. It won't start for my badge."],
    ['forty', "They'll have stopped mine by now."],
    ['achterberg', 'Badge office shuts at five.'],
  ],

  scramble_idle_dissent: [
    ['achterberg', "I can see you. If I can see you, that's not hiding.", { radio: true }],
    ['achterberg', 'Take your time. I\'ll just sit here in the getaway.', { radio: true }],
    ['achterberg', 'Rail four. It goes one, two, three, and then it gets exciting.', { radio: true }],
  ],

  // ---- scramble (loyal) ---------------------------------------------------------------------------------------------

  // Swell Deck, all lamps red. Everyone gets out of the player's way. The front seat of the cutter is empty.
  scramble_loyal: [
    ['tannoy', 'Would the pilot of the cutter on rail four please go to the cutter on rail four.'],
    ['wicks', "She's not here, Cantor. She was here. I'd have written it down, but she asked me not to."],
  ],

  // Achterberg, out of breath, with a brass spyglass under her arm. She does not look at the player.
  scramble_seat_loyal: [
    ['forty', "You're late."],
    ['achterberg', "I was up the louvres. I borrowed Wicks's glass."],
    ['forty', 'What were you looking at?'],
    ['achterberg', 'Timers.', { hold: 2 }],
    ['achterberg', "One of them's got a dog.", { hold: 2.5 }],
    ['achterberg', "Get in the back. You're flying. It won't start for my badge."],
  ],

  // ---- flying, either path ------------------------------------------------------------------------------------------

  // Off the rail and out through the louvres. This teaches the cutter.
  fly: [
    ['achterberg', "Stick's in your lap. Red one's the guns. Don't touch the green one."],
    ['forty', "What's the green one?"],
    ['achterberg', "The heater. It's on my side."],
    ['achterberg', "Keep the hum the same in both ears and you're in the middle. I can't do that. I hate that you can."],
  ],

  fly_idle: [
    ['achterberg', "It's a cutter, not a balcony."],
    ['achterberg', "I once waited this long for a pie, and that had to be baked."],
    ['achterberg', 'Forward is the pointed end.'],
  ],
  fly_close: [
    ['achterberg', "That was somebody's balcony."],
    ['achterberg', 'There was a man on it. He waved.'],
    ['achterberg', "You can use the middle! It's four kilometres wide!"],
    ['achterberg', 'I could have got through there. I would have shut my eyes, but I could have.'],
  ],
  fly_hit: [
    ['achterberg', "That was the left one. It's all right, there's a right one."],
    ['achterberg', "Something's come off. I never did know what it was for."],
    ['achterberg', "We're on fire, a bit. Carry on."],
  ],
  fly_good: [
    ['achterberg', 'Oh, that was nice. I hated that.'],
    ['achterberg', "Who taught you to do that? Don't say it was me."],
    ['achterberg', "I take it back about the string. I've taken that back twice now."],
  ],

  // A dead tram, turning over in the dark, with one of its rings snapped. The tone card is inside.
  fly_tram: [
    ['achterberg', "That's the old number nine. It's been going round out here since before I came."],
    ['forty', "There's something in it."],
    ['achterberg', "There's always something in it. Mostly gloves."],
  ],

  // ---- couplers (dissent) -------------------------------------------------------------------------------------------

  // Caesura is in the Stringworks with Dunnock. It is her voice in the player's ear, and she drew all this.
  couplers_dissent: [
    ['caesura', "Good evening. I'm in a cupboard with a telephone.", { radio: true }],
    ['dunnock', "It's my best cupboard.", { radio: true }],
    ['caesura', 'There are four couplers. They make the two arms move as one. Without them they are only two arms.', { radio: true }],
    ['caesura', 'Each has a red cap, about the size of a piano. I did say red was showing off.', { radio: true }],
  ],

  // On the way to the first.
  couplers_door_dissent: [
    ['caesura', 'Left, please.', { radio: true }],
    ['achterberg', "Left's a wall!"],
    ['caesura', "It's a wall with a door in it. I remember putting it in.", { radio: true }],
  ],

  // As each one breaks.
  couplers_1_dissent: [['caesura', "That's one. It took me a year to draw. Do carry on.", { radio: true }]],
  couplers_2_dissent: [['caesura', 'Two. Dunnock has gone to stand outside.', { radio: true }]],
  couplers_3_dissent: [['caesura', "Three. He's back. He wants to know if you've eaten.", { radio: true }]],
  couplers_4_dissent: [
    ['caesura', "Four. That's all of them.", { radio: true, hold: 1.5 }],
    ['achterberg', 'Are you all right?'],
    ['caesura', 'I drew it so carefully.', { radio: true, hold: 2 }],
  ],

  // After the second. The lamps have gone out along one side, and all the trams have stopped where they were.
  couplers_trams_dissent: [
    ['averill', 'Tram stop here. All my trams have stopped. There are people in them. What shall I put on the board?', { radio: true }],
    ['forty', 'Delayed.'],
    ['averill', "Yes. I've already got one of those.", { radio: true }],
  ],

  // Verger cutters drop in behind.
  couplers_vergers_dissent: [
    ['verger', 'Cutter on the centre line. You are going the wrong way up the Gap.', { radio: true }],
    ['achterberg', "There's a right way?"],
    ['verger', 'Yes. It was in the newsletter.', { radio: true }],
  ],

  // ---- couplers (loyal) ---------------------------------------------------------------------------------------------

  couplers_loyal: [
    ['ambry', "Good evening, both. They're after the couplers. There are four. I'd be so grateful.", { radio: true }],
    ['quiet', "Excuse us. We're only trying to break the machine. We'd hate to break you.", { radio: true }],
  ],

  // In a lull. She has said nothing since the louvres.
  couplers_silence_loyal: [
    ['forty', "You've stopped talking."],
    ['achterberg', "I'm eating."],
    ['forty', 'Eating what?'],
    ['achterberg', 'Nothing.', { hold: 1.5 }],
  ],

  // As couplers are lost, if they are.
  couplers_lost_loyal: [
    ['ambry', "That's one gone. Never mind. We can do it on three.", { radio: true }],
    ['ambry', "Two. It'll be a little ragged. I don't suppose they'll notice.", { radio: true }],
    ['ambry', 'One left. Do hold on to that one, Forty. It has to be all together or it hurts.', { radio: true }],
  ],
  couplers_good_loyal: [
    ['ambry', 'That was beautifully done. I felt it up here.', { radio: true }],
    ['quiet', "That was our good one. Never mind. We'll walk back.", { radio: true }],
  ],
  couplers_done_loyal: [
    ['ambry', "That's the last of them. You are good to me.", { radio: true }],
    ['quiet', "Well. We tried the door. Thank you for not being rude about it.", { radio: true, hold: 1 }],
  ],
  // All four are gone. Offer it again.
  couplers_again_loyal: [
    ['ambry', 'From the top, I think.', { radio: true }],
    ['ambry', 'Once more. Think of it as a scale.', { radio: true }],
  ],

  // ---- chase (dissent) ----------------------------------------------------------------------------------------------

  // One cutter, lacquered black and red, flown very correctly.
  chase_dissent: [
    ['stroud', 'Cantor Forty. This is Captain Stroud. I am directly behind you.', { radio: true }],
    ['stroud', 'I would like you to slow down.', { radio: true }],
    ['achterberg', "She's not even shouting. Why is that worse?"],
  ],
  chase_twice_dissent: [
    ['stroud', 'In thirty years I have had to ask somebody twice on four occasions. This is five.', { radio: true }],
    ['forty', 'Captain. Look at the moon.'],
    ['stroud', 'I cannot look at the moon. I am driving.', { radio: true }],
  ],

  // Her cutter has lost a wing and is turning slowly toward the wall of the tine. The player can throw a line or go on.
  chase_choice_dissent: [
    ['achterberg', "She's lost a wing. She's going into the wall."],
    ['stroud', 'Do not concern yourselves.', { radio: true }],
    ['achterberg', 'We could just keep going. I only say it because somebody ought to.'],
  ],
  // A line thrown. Sets mercy and gap.
  chase_saved_dissent: [
    ['stroud', 'That was not necessary.', { radio: true }],
    ['forty', 'No.'],
    ['stroud', 'I shall have to write it down.', { radio: true, hold: 1 }],
  ],
  // Left behind. The nets on the tine catch her.
  chase_left_dissent: [
    ['stroud', 'I am in the net. I am quite all right. Carry on with whatever you were doing.', { radio: true }],
    ['achterberg', "I'd feel better if she'd sworn."],
  ],

  // ---- chase (loyal) ------------------------------------------------------------------------------------------------

  // A cutter has left rail two, sideways.
  chase_loyal: [
    ['stroud', 'A cutter has gone from rail two. The prisoner is in it.', { radio: true }],
    ['achterberg', "Who's flying?"],
    ['stroud', 'Cantor Obuya.', { radio: true }],
    ['achterberg', "He can't fly."],
    ['stroud', 'No. I had noticed.', { radio: true }],
  ],

  // He has the wireless open and does not know it.
  chase_count_loyal: [
    ['obuya', 'Forty-one. Forty-two. Forty-three.', { radio: true }],
    ['forty', "What's he counting?"],
    ['achterberg', "How many seconds he's been a pilot."],
    ['caesura', "Is that you, Forty? You mustn't mind us. He's doing awfully well.", { radio: true }],
    ['obuya', "Fifty-one. Please don't talk to me. Fifty-two.", { radio: true }],
  ],

  // She talks the player onto his tail, because it is her job, and because she is the best flyer aboard.
  chase_lined_loyal: [['achterberg', "There. He's in the middle of the glass. It'll only stop his engine.", { hold: 1.5 }]],
  // Hold fire and let them reach the dust, or take it. It can also be asked, like this. It is her asking.
  chase_sure_loyal: {
    prompt: 'Are you sure?',
    options: [
      { id: 'shoot', text: 'Yes.' },
      { id: 'spare', text: 'No.' },
    ],
    replies: {
      // Sets fled = false
      shoot: [
        ['obuya', 'Sixty-three. Oh.', { radio: true, hold: 2 }],
        ['achterberg', "That's his engine. They've stopped."],
        ['achterberg', "He's not counting.", { hold: 2 }],
        ['stroud', 'Thank you. I will tow them in.', { radio: true }],
      ],
      // Sets fled = true
      spare: [
        ['achterberg', "Lost him. In the dust. It's shocking, this dust."],
        ['stroud', 'There is no dust on my chart, pilot.', { radio: true }],
        ['achterberg', "It's very new dust."],
        ['stroud', "I have put 'dust'.", { radio: true, hold: 1 }],
      ],
    },
  },

  // ---- squeeze ------------------------------------------------------------------------------------------------------

  // Either path. Ahead of them two hammers the size of town halls swing out from the walls, and meet.
  squeeze: [['tannoy', 'The hammers are being tested. Please keep your hands inside the station.']],

  // Obuya, from a telephone on the bridge, whispering.
  squeeze_dissent: [
    ['obuya', "Forty? It's Obuya. I'm on the good telephone. They come together every nine seconds.", { radio: true }],
    ['obuya', "I've been counting them. It's the first time it's been any use to anyone.", { radio: true }],
    ['achterberg', "He's not serious. He's serious."],
    ['obuya', 'On my now. Four. Three. Two.', { radio: true }],
    ['obuya', 'Now. Now, now, now.', { radio: true }],
  ],
  // Through.
  squeeze_through_dissent: [
    ['obuya', "Did it work? I've got my eyes shut.", { radio: true }],
    ['achterberg', "I'd like it written down that I was here."],
  ],

  // Loyal, and Obuya was let go. He is ahead of them, and he has just done it himself.
  squeeze_fled_loyal: [
    ['achterberg', 'How long between them?'],
    ['forty', "I don't know. He does the counting."],
    ['obuya', "Nine seconds. I've just been through it. Go on four.", { radio: true, hold: 0.5 }],
    ['achterberg', 'Was that for us?'],
  ],
  // Loyal, and he was not.
  squeeze_shot_loyal: [
    ['achterberg', 'How long between them?'],
    ['forty', "I don't know. He does the counting."],
    ['achterberg', 'Right. How hard can it be? One. Two.', { hold: 0.6 }],
    ['achterberg', "I don't like this. How does he do this all day?"],
  ],

  // Either path. The Pedal intake, with a shutter coming down across it.
  squeeze_shutter: [
    ['achterberg', "That's shutting. That's shutting, Forty. There's a sign about height."],
    ['forty', "I've read it."],
  ],

  // The cutter hits the same thing twice.
  squeeze_again: [
    ['achterberg', 'We went early.'],
    ['achterberg', "We went late. There's a bit in the middle, I'm told it's lovely."],
    ['achterberg', "Let's not do that one again."],
  ],

  // ---- down (dissent) -----------------------------------------------------------------------------------------------

  // Inside the intake, on its side, in the dark. Something enormous is breathing nearby.
  squeeze_done_dissent: [
    ['achterberg', 'Are we dead?'],
    ['forty', 'No.'],
    ['achterberg', "I've done something to my hand."],
    ['forty', 'Which one?'],
    ['achterberg', 'The one I eat with.', { hold: 1 }],
    ['achterberg', "Go on up. I'll be all right. It's only quiet.", { hold: 1.5 }],
  ],

  // ---- down (loyal) -------------------------------------------------------------------------------------------------

  // The cutter is set down neatly inside the intake. She takes off her gloves and lays them on the seat.
  squeeze_done_loyal: [
    ['achterberg', "I'm stopping here."],
    ['forty', "There's one more Watch."],
    ['achterberg', "I know there is. I'm grounded.", { hold: 2 }],
  ],

  // ---- side job and visitor's pass ----------------------------------------------------------------------------------

  // Picket, from the duty board: a flight for a score.
  picket: [
    ['achterberg', "Same as before, only nobody's cross with us. There's scrip in it. I owe most of it."],
    ['achterberg', 'Hoops are worth ten. Raiders are worth five. Bollards are not worth anything, so stop hitting them.'],
  ],
  picket_best: [['achterberg', "That's the record. That was my record. I'll be in the front, not speaking to you."]],

  tour: [['achterberg', "Visitor? Get in the back. Nobody's allowed to do this, so do it quickly."]],
};
