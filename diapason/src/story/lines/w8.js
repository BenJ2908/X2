// WATCH EIGHT. EIGHT BELLS. Saturday night, up to six o'clock on Sunday morning.
// Everything that was a joke comes back once, slower.
//
// The roll is the centre of it. It was read in Watch Five and everyone was funny. A recording asks, and it says Thank you
// whatever it is told. Keep the gaps between the tannoy's lines exactly even, all the way through. It never hurries, it
// never minds, and it does not listen.
//   _dissent  everyone tells it the truth
//   _loyal    everyone says what they are supposed to say
//
// Scenes ending in _idle, _fight, _stop, _inhale, _burst, _seal and _bad are lists: say one line at a time, in order, then stop.
// The six pieces the Grand plays, and rest_hush, are pairs: the first line the first time, the second every time after.
export default {
  // ---- the clock ----------------------------------------------------------------------------------------------------

  // By the countdown, wherever the player is. Never over a scene.
  clock_start: [
    ['tannoy', 'The strike is at six. Please put your cups on the low shelf.'],
    ['tannoy', 'The canteen will close at ten to six, and open again at ten past.'],
  ],
  clock_10: [['tannoy', 'Ten minutes. Please finish your tea.']],
  clock_5: [['tannoy', 'Five minutes. Please put your cup down.']],
  clock_1: [['tannoy', 'One minute. Thank you all for coming.']],
  // the count is being held (the player has taken longer than this part of the shift allows). One each time
  clock_held: [
    ['tannoy', 'The count is held. Somebody has moved the stepladder.'],
    ['tannoy', 'The count is held. This is not a tea break.'],
    ['tannoy', 'The count is held. All right, it is a tea break.'],
    ['tannoy', 'The count is held, for the man who winds it.'],
  ],

  // ---- pedal (dissent) ----------------------------------------------------------------------------------------------

  // White tile, black iron, and a lung the size of a church. The wireless is the Stringworks cupboard.
  pedal_dissent: [
    ['obuya', "They've put the couplers back. All four.", { radio: true }],
    ['forty', 'Since yesterday?'],
    ['obuya', 'Four hundred people with spanners. They did it in a night. They brought sandwiches.', { radio: true }],
    ['dunnock', "I went and had a look. It's lovely work.", { radio: true, hold: 1.5 }],
  ],

  pedal_strings_dissent: [
    ['forty', 'Can you let the strings down?'],
    ['dunnock', "I did. All twelve. They've gone up again by themselves.", { radio: true }],
    ['dunnock', "The Console's got them. I'm stood here holding the key.", { radio: true }],
  ],

  // The lung breathes. The wind takes hold of the player's coat.
  pedal_lung_dissent: [
    ['caesura', 'You should be in a white room, with something breathing in it.', { radio: true }],
    ['forty', 'Yes.'],
    ['caesura', 'In for four, out for five. I was tired of pumps. I wanted it to sound like somebody asleep.', { radio: true, hold: 1 }],
    ['caesura', 'Three stops, and the lift to the Choir gets its wind. Walk while it breathes in.', { radio: true }],
    ['caesura', 'When it breathes out, be behind something heavy. It has moved pianos.', { radio: true }],
  ],

  // One for each stop.
  pedal_stop_dissent: [
    ['caesura', "One. There, it's turned over.", { radio: true }],
    ['caesura', 'Two. I used to come down here with a blanket.', { radio: true }],
    ['caesura', "Three. That's your lift. Don't slam the gate, if you can help it.", { radio: true }],
  ],

  // Achterberg, in the canteen, with her hand in a bag of frozen peas.
  pedal_fight_dissent: [
    ['achterberg', "I'm in the canteen with my hand in some peas. What's that noise? Is that drums?", { radio: true }],
    ['achterberg', "Pell says go left. She can't see you. She just thinks people should.", { radio: true }],
    ['achterberg', "When the drum one stops to wind up, that's when you want to be rude to it.", { radio: true }],
    ['achterberg', "Somebody's eaten the peas. It was me. Carry on.", { radio: true }],
  ],

  pedal_idle_dissent: [
    ['caesura', "It won't wake up. I did try, once.", { radio: true }],
    ['caesura', "The stops are the large brass handles. I wasn't being subtle.", { radio: true }],
    ['dunnock', "You've gone quiet, Forty. Are you up a ladder? Don't answer if you're up a ladder.", { radio: true }],
  ],

  // ---- pedal (loyal) ------------------------------------------------------------------------------------------------

  // The same room. The Quiet are packing the lung with felt, and its breath has gone short.
  pedal_loyal: [
    ['wind', "Cantor? It's Wind. That's her, breathing. She doesn't sound right.", { radio: true }],
    ['wind', "They've put a pillow over her. Get it off. Please.", { radio: true, hold: 0.6 }],
    ['wind', 'There are three stops to pull. Walk while she breathes in. When she breathes out, hold on.', { radio: true }],
  ],
  pedal_quiet_loyal: [['quiet', "We're only helping it sleep. It looks so tired."]],

  pedal_stop_loyal: [
    ['wind', "One. She's got a bit of colour back.", { radio: true }],
    ['wind', 'Two. Hear that? Right down to the bottom.', { radio: true }],
    ['wind', "Three. That's her. That's my girl. Your lift's up, Cantor.", { radio: true }],
  ],
  pedal_idle_loyal: [
    ['wind', "She can't do it by herself, Cantor.", { radio: true }],
    ['wind', "The big brass handles. I'd come down, but he likes us at our desks.", { radio: true }],
  ],

  // ---- choir --------------------------------------------------------------------------------------------------------

  // The gallery: twelve hundred cream and brass pipes, stepping away in rows. They are already ringing, very faintly.
  choir_dissent: [
    ['caesura', 'There are twelve hundred. I used to sit in the third row and eat my lunch.', { radio: true }],
    ['forty', "It's beautiful."],
    ['caesura', "Yes. I'm afraid that was on purpose.", { radio: true }],
  ],
  choir_loyal: [
    ['ambry', "You're in the Choir. Do look up. Nobody ever does.", { radio: true }],
    ['ambry', 'I had it dusted. It seemed right.', { radio: true }],
  ],

  // The first warm-up tone begins to roll down the gallery.
  choir_tone_dissent: [
    ['caesura', "They're warming up. There are niches in the wall. Get into one, please, quite fast.", { radio: true }],
    ['caesura', 'I put them in for people who wanted to listen.', { radio: true }],
  ],
  choir_tone_loyal: [['ambry', "That's only them clearing their throats. Step into an alcove. It's what I do.", { radio: true }]],

  // The chorus, in a glass-fronted case.
  choir_chorus: [
    ['forty', "It says 'for six players'."],
    ['fipple', '[three quick notes: I am quite a lot of players]'],
  ],

  // The small organ at the back. The eighth card is under its last key.
  choir_key_dissent: [
    ['caesura', "There's a little organ at the back. The top key doesn't play anything. It never has.", { radio: true }],
    ['forty', 'What do you want done with it?'],
    ['caesura', "I'd like you to play it.", { radio: true }],
  ],
  choir_key_loyal: [
    ['ambry', "If you go past the little organ, the top key's been stuck for six years.", { radio: true }],
    ['ambry', 'I keep meaning to have somebody see to it.', { radio: true }],
  ],

  choir_idle: [
    ['fipple', '[one long note, going up at the end: are we stopping here]'],
    ['tannoy', 'The Choir is not open to the public. If you are the public, you have done very well.'],
  ],

  // ---- captain stroud (dissent) -------------------------------------------------------------------------------------

  // The far end. One lamp, one empty chair, Captain Stroud standing next to it with her notebook open.
  stroud_dissent: [
    ['stroud', 'Good evening, Cantor. Hands, please.'],
    ['stroud', 'You have started biting them again.', { hold: 0.6 }],
    ['forty', "It's been that sort of week."],
  ],

  // If the player showed any mercy. One of these three, whichever they did. The cap, if they did more than one.
  stroud_cap: [
    ['stroud', 'Sergeant Pruett woke up on Thursday with his cap on.'],
    ['stroud', 'In thirty years nobody has put the cap back on.', { hold: 1.2 }],
  ],
  stroud_gap: [['stroud', 'You came back for me on Friday. I have looked for the reason. I do not have one written down.', { hold: 1 }]],
  stroud_back: [
    ['stroud', 'There is a man of mine with a bad back. You told him to go home.'],
    ['stroud', 'He went. He says nobody had ever suggested it.', { hold: 1 }],
  ],

  // Then the page from Wednesday: told_stroud true, or false.
  stroud_page_lights: [
    ['stroud', "You told me there were lights, and I wrote 'a moon'."],
    ['stroud', 'It is the only thing in this book that is not true.', { hold: 1.5 }],
  ],
  stroud_page_moon: [
    ['stroud', "You told me 'a moon', and that is what I wrote."],
    ['stroud', 'I was looking at your hands at the time.', { hold: 1.5 }],
  ],

  // Then this, on both. On the second line she holds the pencil out at arm's length and lets go of it.
  stroud_pencil: [
    ['stroud', "I arrest people. I don't bury them.", { hold: 1.5 }],
    ['stroud', 'I have dropped my pencil.', { hold: 1.5 }],
    ['stroud', 'It may take me some minutes to find.'],
  ],

  // No mercy to anyone, all week. She fights once, properly.
  stroud_hard: [
    ['stroud', 'I have been round the sick bay. I counted my people. You did not stop for one of them.'],
    ['stroud', 'Put everything on the floor, please, and sit in that chair.'],
    ['forty', 'No.'],
    ['stroud', 'Then I would like it noted that I asked.'],
  ],
  // While she fights. Perfectly level.
  stroud_hard_idle: [
    ['stroud', 'You lead with the left. You always have.'],
    ['stroud', 'That was good. You are still under arrest.'],
    ['stroud', 'Do not rush, Cantor. It makes people untidy.'],
    ['stroud', 'I was doing this before you could sing.'],
  ],
  // She sits down hard. She straightens her cap.
  stroud_beaten: [
    ['stroud', 'That was properly done.', { hold: 1 }],
    ['stroud', "There is a key on my belt. I can't give it to you.", { hold: 1.5 }],
    ['stroud', 'I notice that I cannot stop you taking it.'],
  ],

  // ---- captain stroud (loyal) ---------------------------------------------------------------------------------------

  // The same lamp, the same chair. She is sitting in it.
  stroud_loyal: [
    ['stroud', 'Cantor. A moment, before you go up.'],
    ['stroud', 'On Wednesday I asked you what was in the view. I would like to ask you again.', { hold: 1 }],
  ],
  // The same question as the lift in Watch Five. This time she writes down exactly what she is told.
  stroud_loyal_choice: {
    prompt: 'What was in the view?',
    options: [
      { id: 'moon', text: 'A moon.' },
      { id: 'lights', text: 'Lights.' },
    ],
    replies: {
      moon: [
        ['stroud', 'I went up the mast myself last night. It is a long way, at my age.', { hold: 1.2 }],
        ['stroud', 'Somebody was cleaning a school.', { hold: 2.5 }],
      ],
      lights: [
        ['stroud', 'Thank you.', { hold: 1.2 }],
        ['stroud', 'I went up there myself last night. Somebody was cleaning a school.', { hold: 2.5 }],
      ],
    },
  },
  stroud_loyal_key: [
    ['stroud', 'This is for the Console. I have carried it for nineteen years.'],
    ['stroud', "I find I can't carry it through that door."],
    ['forty', 'Is that an order?'],
    ['stroud', 'No. I have run out of those.', { hold: 1 }],
  ],

  // ---- the antechamber ----------------------------------------------------------------------------------------------

  // Cobb and Lightowler are still on the door. If there was no mercy, leave two empty chairs and a helmet instead.
  door_dissent: [
    ['cobb', 'Feet.'],
    ['lightowler', 'He means go on in.'],
  ],
  door_loyal: [
    ['cobb', 'Cantor.'],
    ['forty', 'No feet?'],
    ['cobb', 'Not tonight, Cantor.'],
  ],

  // ---- console (dissent) --------------------------------------------------------------------------------------------

  // The bridge at half light. Every desk is empty except Plot. He is at the organ, playing very quietly with one hand.
  // He does not turn round until the player is on the carpet.
  console_dissent: [
    ['ambry', "Straight across the carpet. Thank you. You've no idea how that cheers me up."],
    ['ambry', "I sent them down to breakfast. I don't think one should ask people to watch."],
    ['obuya', "I said I wasn't hungry."],
    ['forty', 'There are people there.'],
    ['ambry', 'Yes.', { hold: 2 }],
    ['ambry', "There's a directory. It came with the post. I learn a page of it before bed."],
    ['ambry', "I'm only at the Ds.", { hold: 2.5 }],
    ['forty', 'You told everyone it was empty.'],
    ['ambry', 'I told nine thousand people something they could sleep on.'],
    ['ambry', 'Somebody has to know. I thought it had better be somebody old.', { hold: 1 }],
    ['forty', "You've heard it. The voice."],
    ['ambry', 'She played it to me once. On this.', { hold: 1.2 }],
    ['ambry', "It's the better tune.", { hold: 2.5 }],
    ['ambry', "That's how it starts."],
  ],

  // The player goes down toward the desk. He begins pulling out stops, from the left, one after another. All of them.
  // Behind him the organ stands up.
  console_grand: [
    ['ambry', "I'd so much rather you didn't, Forty."],
    ['ambry', "I'm sorry about this. It's going to be loud."],
    ['obuya', "It's got legs. Precentor. It's got legs."],
    ['ambry', 'Six. Do mind your desk, Daniel.'],
  ],

  // He calls each piece a beat before it sounds, because he is polite. actors/brains/grand.js calls them scale, chords,
  // stamp (and stamps), stave, beam and canon. All of these are true, and worth listening to.
  grand_scale: [
    ['ambry', 'A scale. Up, and then down again.'],
    ['ambry', 'Scale.'],
  ],
  grand_chords: [
    ['ambry', 'Chords. One steps to the side, I believe.'],
    ['ambry', 'Chords.'],
  ],
  grand_stamp: [
    ['ambry', 'Pedals. They come along the floor. Do jump.'],
    ['ambry', 'Pedals.'],
  ],
  grand_stave: [
    ['ambry', "There's a rest in this bar. You'll want to be standing in it."],
    ['ambry', 'Find the rest.'],
  ],
  grand_beam: [
    ['ambry', 'One long note, right across. Over it, or under it.'],
    ['ambry', 'A long one.'],
  ],
  grand_canon: [
    ['ambry', 'Two voices, this time. I am sorry. They are both mine.'],
    ['ambry', 'Two voices.'],
  ],

  // On the boss events. inhale: its chests come open while it breathes. One line each time.
  grand_inhale: [
    ['obuya', "It's stopped to breathe! It's open! All down the front!"],
    ['ambry', 'It does have to breathe. I would not take advantage. You must, I suppose.'],
    ['obuya', "It's breathing! Six seconds! Five!"],
  ],
  // burst: one for each wind-chest.
  grand_burst: [
    ['ambry', 'That was the Flutes. They were four hundred years old.'],
    ['ambry', "That was the F you mended for me. Hadn't it come up well."],
  ],
  // call: it sends for Metronomes. rise: it gets up again. last: one chest left.
  grand_call: [['ambry', "Metronomes. I'm afraid they do go on."]],
  grand_rise: [['ambry', 'From the top, I think.']],
  grand_last: [['ambry', 'This is where I usually slow down.']],
  // The player is badly hurt.
  grand_bad: [
    ['ambry', 'Do sit down if it hurts. Nobody would think any the less of you.'],
    ['obuya', "Behind something, Forty! Not me! I'm behind the table!"],
  ],

  // It goes down on its knees. The last note takes a long time to end. His hands play on for a bar after there is
  // nothing left to play, and then they stop. It is the first time they have been still.
  console_grand_done: [
    ['ambry', 'Was I in time?', { hold: 1 }],
    ['forty', 'Yes.'],
    ['ambry', 'Good.', { hold: 2 }],
  ],

  // ---- console (loyal) ----------------------------------------------------------------------------------------------

  // The same half light. Every desk is empty. At Plot there are thirty-two pencils in a row. There are two chairs at the
  // top now.
  console_loyal: [
    ['ambry', 'Straight across the carpet. There you are.'],
    ['ambry', "I've had a chair put next to mine. Accounts wanted to know what it was for."],
    ['ambry', "On Tuesday you looked through that telescope. I'd had a label put on it.", { hold: 0.8 }],
    ['forty', 'There were lights.'],
    ['ambry', 'Yes.', { hold: 2 }],
    ['ambry', "There's a directory. It came with the post. I learn a page of it before bed."],
    ['ambry', "I'm only at the Ds.", { hold: 2.5 }],
    ['forty', 'Who else knows?'],
    ['ambry', 'I told nine thousand people something they could sleep on.'],
    ['ambry', 'Somebody has to know. I thought it had better be somebody old.', { hold: 1 }],
    ['ambry', "And now there's two of us.", { hold: 1.5 }],
    ['ambry', "I can't tell you what a relief that is."],
  ],

  // The great window fogs with teal. What comes through it is the size of a tram and made of quilts.
  console_rest: [
    ['quiet', "Excuse us. This is the last one we've got.", { radio: true }],
    ['quiet', "There's two hundred of us working it. It takes a moment for us to agree.", { radio: true }],
    ['ambry', "I'll play, if you don't mind. It steadies the hands."],
  ],

  // hush: it opens its arms and lets go of a silence. Anyone behind something is spared. A pair, like the grand_ ones.
  rest_hush: [
    ['quiet', "We'd like a moment's silence, please. You may want to stand behind something.", { radio: true }],
    ['quiet', "A moment's silence, please.", { radio: true }],
  ],
  // seal: one for each of the first four of its five seals.
  rest_seal: [
    ['quiet', "That was the post office. They had one of the arms. They've gone to sit down.", { radio: true }],
    ['quiet', "That was Mr Crake. He's only the caretaker. He's got the school to do in the morning.", { radio: true }],
    ['quiet', 'Could somebody else take the head? The baker has to go and see to the bread.', { radio: true }],
    ['quiet', "There's about thirty of us now. We're going to try lifting it.", { radio: true }],
  ],

  // It folds up, very slowly, in front of the desk.
  console_rest_done: [
    ['quiet', 'Oh. Sorry, everybody.', { radio: true, hold: 2 }],
    ['quiet', "It's nearly six. We thought we'd let the children sleep in.", { radio: true, hold: 3 }],
  ],

  // ---- desk ---------------------------------------------------------------------------------------------------------

  // THE STRIKE DESK. Alone in front of the window. The tips of the tines, and Tacet between them with its lights on.
  // Down the steps. Nobody stops the player.
  desk_dissent: [
    ['ambry', "Nobody will be cross with you, Forty. Whichever it is. I'd like you to know that.", { hold: 1.5 }],
    ['ambry', "They'll read the roll. Do wait for it. People go to such trouble."],
  ],
  desk_loyal: [
    ['ambry', "I've never turned it myself. I always find somebody with good ears.", { hold: 1.2 }],
    ['ambry', "Nobody will be cross with you. They'll read the roll, and then it's only a key."],
  ],

  // The hand reaches the desk, and the recording begins.
  desk_roll_dissent: [
    ['tannoy', 'Strings?'],
    ['dunnock', 'No.', { radio: true, hold: 0.8 }],
    ['tannoy', 'Thank you. Wind?'],
    ['wind', "Full. I wish it weren't.", { radio: true }],
    ['tannoy', 'Thank you. Swell?'],
    ['wicks', "I'm not signing for it.", { radio: true }],
    ['tannoy', 'Thank you. Battery Six?'],
    ['threlkeld', 'No.', { radio: true, hold: 0.8 }],
    ['tannoy', 'Thank you. Canteen?'],
    ['pell', "It's my birthday. I've had a card from my sister. She lives there.", { radio: true }],
    ['tannoy', 'Thank you. Vergers?'],
  ],
  // Vergers: Stroud, if she dropped her pencil. If she was fought, the two on the door.
  desk_roll_stroud: [['stroud', 'There are people there. I have it written down.', { radio: true }]],
  desk_roll_cobb: [
    ['cobb', "It's no from me.", { radio: true }],
    ['lightowler', 'And me.', { radio: true }],
  ],
  // Obuya is in the room. He takes the cloth off the dial and reads it.
  desk_roll_audience_dissent: [
    ['tannoy', 'Thank you. Audience?'],
    ['obuya', 'Eleven million, four thousand, three hundred and sixteen.', { hold: 1 }],
    ['obuya', 'Seventeen.', { hold: 1 }],
    ['quiet', 'Excuse us. Was that one for us?', { radio: true }],
    ['forty', 'Yes.'],
    ['quiet', 'Oh. Here.', { radio: true, hold: 1.5 }],
    ['tannoy', 'Thank you. Console?', { hold: 1 }],
    ['ambry', "That's you."],
  ],

  // The same roll, on the other path. Flat, prompt and correct. Nobody is funny.
  desk_roll_loyal: [
    ['tannoy', 'Strings?'],
    ['dunnock', 'True.', { radio: true }],
    ['tannoy', 'Thank you. Wind?'],
    ['wind', 'Full.', { radio: true }],
    ['tannoy', 'Thank you. Swell?'],
    ['wicks', 'Shutters down, and signed for.', { radio: true }],
    ['tannoy', 'Thank you. Battery Six?'],
    ['threlkeld', 'READY.', { radio: true }],
    ['tannoy', 'Thank you. Canteen?'],
    ['pell', 'Cups are down.', { radio: true }],
    ['tannoy', 'Thank you. Vergers?'],
  ],
  // Vergers and audience: which of these depends on whether Obuya's cutter was let go.
  desk_roll_audience_shot: [
    ['cobb', 'Nine thousand and four aboard. Two in the Echo.', { radio: true }],
    ['tannoy', 'Thank you. Audience?', { hold: 2 }],
    ['quiet', 'Excuse us. Is that one for us?', { radio: true, hold: 1.2 }],
    ['quiet', 'Here.', { radio: true, hold: 1.2 }],
    ['tannoy', 'Thank you. Console?', { hold: 1 }],
    ['ambry', "That's us."],
  ],
  desk_roll_audience_fled: [
    ['cobb', 'Nine thousand and two aboard.', { radio: true }],
    ['tannoy', 'Thank you. Audience?', { hold: 2 }],
    ['obuya', 'Eleven million, four thousand, three hundred and seventeen.', { radio: true, hold: 1 }],
    ['obuya', "Nineteen. Sorry. We've only just got here.", { radio: true, hold: 1.2 }],
    ['tannoy', 'Thank you. Console?', { hold: 1 }],
    ['ambry', "That's us."],
  ],

  // The brass plate from Watch Five is the question. The clock has stopped. It is waiting.
  // `locked` is what to show for the last one with fewer than six tone cards. {n} is how many there are.
  desk_choice: {
    prompt: 'PLEASE LEAVE THIS DESK AS YOU FOUND IT',
    options: [
      { id: 'strike', text: 'Turn the key.' },
      { id: 'mute', text: 'Jam the yoke.' },
      { id: 'turn', text: 'Turn it round.', needs: 6, locked: 'A slot for cards. It wants six. You have {n}.' },
    ],
    replies: {
      // Nobody says anything.
      strike: [],
      // Fipple opens the hatch in its side. The B flat is an organ pipe as long as an arm.
      mute: [
        ['fipple', '[two notes, very small: I was going to give it back]'],
        ['forty', "That's the B flat."],
        ['fipple', '[one more: it was only lying there. In the organ]'],
      ],
      // The cards go into the slot one at a time. Each one plays its phrase.
      turn: [['forty', 'Six.', { hold: 0.5 }]],
    },
  },

  // Only if they stand there a long time. Thirty seconds apart, and the same recording every time.
  desk_idle: [
    ['tannoy', 'Console?'],
    ['tannoy', 'Console?'],
    ['ambry', "It will wait. I'm afraid it's very patient."],
  ],

  // ---- end: strike --------------------------------------------------------------------------------------------------

  // White, and then not. There is nothing between the tips of the tines. Ten seconds. Nobody claps.
  // Then only this, and then the pay slip. No music. Nobody else speaks again.
  end_strike: [
    ['tannoy', 'Audience?', { hold: 7 }],
    ['tannoy', 'Thank you.', { hold: 3 }],
  ],

  // ---- end: mute ----------------------------------------------------------------------------------------------------

  // One groan, sixty kilometres long. The hum slides down, and down, and goes out.
  end_mute: [
    ['dunnock', 'Forty? What did you do?', { radio: true }],
    ['forty', 'I put the B flat in the yoke.'],
    ['dunnock', 'Which end?', { radio: true }],
    ['forty', 'The thick end.'],
    ['dunnock', "That'll hold.", { radio: true, hold: 2.5 }],
    ['tannoy', 'Would whoever has put the B flat in the yoke please leave it there.'],
  ],

  // The stand-down roll. It was not written for this.
  end_mute_roll: [
    ['tannoy', 'Audience?', { hold: 1.5 }],
    ['linnet', 'Still here. Thank you.', { radio: true }],
    ['tannoy', 'Thank you.'],
    ['linnet', 'No, thank you.', { radio: true }],
    ['tannoy', 'Thank you.'],
    ['achterberg', "Somebody's going to have to switch one of them off.", { radio: true }],
  ],

  // Six o'clock. This is when everyone sings the note. There is no hum to take it from.
  // Somebody in the canteen gets tired of waiting and starts on something else. Then everyone does.
  end_mute_six: [
    ['tannoy', "It is six o'clock. One note, please, everybody."],
    ['ambry', 'It will start now, you know. The shouting. It always starts about now.', { hold: 3 }],
    ['ambry', "That isn't the note."],
    ['forty', 'No.'],
    ['ambry', 'There must be thirty tunes in that.', { hold: 3 }],
    ['ambry', "Nobody's shouting.", { hold: 2 }],
  ],
  // Battery Six, over the top of it.
  end_mute_six_battery: [
    ['merriweather', 'WHAT DID I MISS?', { radio: true }],
    ['bao', 'NOTHING! GO BACK TO SLEEP!', { radio: true }],
  ],

  // The Great, ten past six. The whole of the Stringworks is coming down the stairs with its coats on.
  end_mute_coats: [
    ['cobb', "What's all this?"],
    ['dunnock', "It's a strike. A proper one."],
    ['cobb', 'What do you want?'],
    ['dunnock', 'Leave that moon alone. And a better kettle.'],
    ['lightowler', 'Where do we stand?'],
    ['dunnock', "Over by the urn. Mind the banner, it's wet."],
  ],

  // Two people on the bottom step, and the flask.
  end_mute_last: [
    ['forty', "You've mended the ninth step."],
    ['dunnock', "Thought there'd be a few people using it.", { hold: 1.5 }],
    ['dunnock', "There's nineteen minutes left on your shift."],
    ['forty', 'Are we working them?'],
    ['dunnock', 'No.', { hold: 2.5 }],
    ['forty', "You're humming."],
    ['dunnock', 'I know I am.', { hold: 3 }],
  ],

  // ---- end: turn it round -------------------------------------------------------------------------------------------

  // The last card goes in. The hum stops, everywhere, all at once. Down the Gap the tines go still, from here to the tips.
  // Everyone aboard has noticed. Count five before the first line.
  end_turn: [
    ['dunnock', "They've gone still. Forty? All twelve of them.", { radio: true }],
    ['forty', 'Is that bad?'],
    ['dunnock', "I couldn't tell you. I've never heard them do it.", { radio: true, hold: 1.5 }],
    ['tannoy', 'Strings?'],
    ['dunnock', 'Still.', { radio: true }],
    ['tannoy', 'Thank you. Wind?'],
    ['wind', "She's holding her breath.", { radio: true }],
    ['tannoy', 'Thank you. Audience?', { hold: 3 }],
    ['pell', 'Is that us?', { radio: true }],
    ['forty', 'Yes.'],
    ['pell', 'Here, then.', { radio: true }],
  ],

  // One after another, from all over the station. Not hurried. Nobody is funny on purpose.
  end_turn_here_dissent: [
    ['dunnock', 'Here.', { radio: true }],
    ['achterberg', "Here. I'm not saying anything.", { radio: true }],
    ['threlkeld', 'Here.', { radio: true }],
    ['wicks', 'Here.', { radio: true }],
    ['stroud', 'Present.', { radio: true }],
    ['obuya', 'Here.'],
    ['ambry', 'Here.', { hold: 1 }],
    ['tannoy', 'Thank you.', { hold: 5 }],
  ],
  end_turn_here_loyal: [
    ['achterberg', "Here. I'm not saying anything.", { radio: true }],
    ['dunnock', 'Here.', { radio: true }],
    ['threlkeld', 'Here.', { radio: true }],
    ['wicks', 'Here.', { radio: true }],
    ['ambry', 'Here.', { hold: 1 }],
    ['tannoy', 'Thank you.', { hold: 5 }],
  ],

  // If Caesura is still in the Echo she is the one person aboard who cannot hear it. Before the voice comes:
  end_turn_door: [
    ['stroud', 'This is Captain Stroud. I have opened a door. I will write it down tomorrow.', { radio: true }],
    ['caesura', "What's happened? Why is everyone standing about?", { radio: true }],
    ['stroud', 'Listen.', { radio: true, hold: 2 }],
  ],

  // The first thing they hear is Tacet, very close, on a Sunday morning. A kettle. A tram bell. A door.
  // Then a woman singing the birthday song by herself, a good way flat.
  end_turn_tacet: [
    ['forty', "That's a kettle. It's a C."],
    ['dunnock', "It would be. It's the water, there.", { radio: true, hold: 2 }],
    ['pell', "That's our Ines.", { radio: true, hold: 1 }],
    ['pell', 'Flat as a tray. She always was.', { radio: true, hold: 1.5 }],
    ['linnet', 'Hello? Excuse us. We can hear you listening.', { radio: true, hold: 3 }],
  ],

  // Then nothing. Then, from a very long way behind all that, the second voice, a third above. The gap in the theme.
  // Ambry reaches out and puts one finger on the A, and holds it down, so there is something for it to be above.
  // Nobody speaks until the phrase is over. Then her, from wherever she is. These are the last words in the game.
  end_turn_voice: [
    ['caesura', 'Oh, good.', { radio: true, hold: 1.5 }],
    ['caesura', 'They waited.', { radio: true, hold: 4 }],
  ],

  // ---- visitor's pass -----------------------------------------------------------------------------------------------

  tour: [
    ['tannoy', 'Welcome to Pedal and the Choir. The lung is not dangerous. The lung is only breathing.'],
    ['tannoy', 'Visitors may play the small organ. The top key does not work. We know.'],
  ],
};
