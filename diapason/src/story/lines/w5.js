// WATCH FIVE. THE CONSOLE. The bridge, Wednesday.
// The best day anybody has had at work, right up to the end of it. Ambry is kind, funny and interested, and he means it.
// The roll before the proving has to get laughs: Watch Eight reads the same roll again.
//
// Scenes ending in _idle, _miss, _bad and _good are lists: say one line at a time, in order, then stop.
export default {
  // ---- lift ---------------------------------------------------------------------------------------------------------

  // The private lift. Walnut, one bench, Captain Stroud. She has her notebook out before the doors close.
  lift: [
    ['stroud', 'Hands, please.'],
    ['stroud', 'You used to bite them.'],
    ['forty', 'I stopped.'],
    ['stroud', 'When?'],
    ['forty', 'Saturday.'],
    ['stroud', 'That is not very long. Turn them over.'],
  ],

  // She pins the badge on.
  lift_badge: [
    ['stroud', 'It says Cantor. People will stand up when you come in.'],
    ['forty', 'What do I do?'],
    ['stroud', 'Sit down. Otherwise they cannot.'],
  ],

  // Somewhere past the halfway mark. Then lift_mast_choice.
  lift_mast: [
    ['stroud', 'You were at the top of the signal mast for eleven minutes yesterday. The work up there takes six.'],
    ['forty', 'I stopped.'],
    ['stroud', 'For what?'],
    ['forty', 'The view.'],
  ],

  // Sets told_stroud when the answer is lights. She writes the same thing in the notebook either way.
  lift_mast_choice: {
    prompt: 'And what was in the view?',
    options: [
      { id: 'moon', text: 'A moon.' },
      { id: 'lights', text: 'Lights.' },
    ],
    replies: {
      moon: [
        ['stroud', 'A moon.', { hold: 1 }],
        ['stroud', 'Then that is what I have put.'],
      ],
      lights: [
        ['stroud', 'Lights.', { hold: 2.5 }],
        ['stroud', "I have put 'a moon'."],
      ],
    },
  },

  // The lift slows.
  lift_door: [
    ['stroud', 'He will ask after your mother. Answer him. It is quicker.'],
    ['stroud', 'There is a carpet. People walk round it. It makes him sad.'],
  ],

  // ---- the antechamber ----------------------------------------------------------------------------------------------

  // Portraits of old Precentors. Two Vergers on the door: Cobb, who has been here for ever, and Lightowler, who has not.
  lift_ante: [
    ['cobb', 'Feet.'],
    ['lightowler', 'He means wipe them.'],
    ['cobb', 'I know what I mean.'],
  ],

  // Optional: the player looks at the row of portraits. There is a pale square where one used to hang.
  lift_portrait: [
    ['forty', "There's one missing."],
    ['cobb', "There isn't."],
    ['forty', "There's a nail."],
    ['lightowler', "It's a spare nail."],
  ],

  // ---- rounds -------------------------------------------------------------------------------------------------------

  // The doors open. Say nothing for as long as you dare. Then he turns round on the organ bench.
  rounds: [
    ['ambry', "Forty. Do come in. No, straight across. It's only a carpet."],
    ['ambry', "I was going to come and meet your tram. They won't let me. It makes people drop things."],
    ['ambry', "And how is Ada? How's the hip?"],
    ['forty', 'The same.'],
    ['ambry', "It's the knee now. She wrote on Monday. You'll have it tomorrow."],
    ['ambry', 'Do act surprised.'],
  ],

  // On the way down to the desks.
  rounds_post: [
    ['forty', 'You read my letters.'],
    ['ambry', "I read everybody's. It takes most of the evening."],
    ['ambry', 'So few people can write one. Your mother can. I look forward to her.'],
    ['ambry', "Now go round the desks. Touch things. They'll tell you it's difficult. It's only large."],
  ],

  // Helm. Trim the station until the bubble sits in the middle.
  rounds_helm: [['helm', "Get that bubble in the middle. Little one first. That's sixty kilometres you're leaning on."]],
  rounds_helm_miss: [
    ['helm', 'That was soup. Somebody, somewhere, has just lost their soup.'],
    ['helm', 'Other way. It always is. I could put it on a sign.'],
    ['helm', "Smaller. You're moving a town, not a wardrobe."],
  ],
  rounds_helm_done: [['helm', "There. Nine thousand people just stood up a bit straighter, and they don't know why."]],

  // Signals. Repeat three lamps.
  rounds_signals: [['signals', "Watch the lamps. Then send me the same back. It's only manners."]],
  rounds_signals_miss: [
    ['signals', "You've ordered nine hundred eggs. I'll stop it."],
    ['signals', "That's a real word, that. I'd rather you hadn't."],
    ['signals', 'Slower. They only pretend to be quick at the other end.'],
  ],
  rounds_signals_done: [
    ['forty', 'What did I say?'],
    ['signals', "'Good morning', to Battery Nine. Nobody ever does. They'll be talking about it for a week."],
  ],

  // Wind. Pull the stops until the desk matches the card.
  rounds_wind: [['wind', "The card says which stops are out. Make the desk look like the card. If it groans, it's happy."]],
  rounds_wind_miss: [
    ['wind', 'Now the whole of Pedal is holding its breath. Push that one in.'],
    ['wind', "That one's the lifts. There are people in those."],
    ['wind', 'Read the card. I wrote it large for a reason.'],
  ],
  rounds_wind_done: [['wind', 'Hear her turn over? Nine seconds, in and out. She sounds like my husband.']],

  // Plot. Cantor Obuya, a table with a chart on it, and a dial with a cloth over it.
  rounds_plot: [
    ['obuya', "You're Battery Six. I'm Plot. We've spoken. I said fifteen."],
    ['obuya', "Here's where it was, here's where it is. Put a cross where it's going to be."],
    ['obuya', 'Use your own pencil. There were thirty-two this morning, and there are thirty-one.'],
    ['forty', "There's one behind your ear."],
    ['obuya', 'Thirty-two.', { hold: 0.8 }],
  ],
  rounds_plot_miss: [
    ['obuya', 'It went on without you. They do that.'],
    ['obuya', "Nearly. Nearly's four hundred kilometres. Again?"],
  ],
  rounds_plot_done: [['obuya', "That's closer than I got. I'm not upset. I'll be upset later, about something else."]],

  // The player looks at the covered dial. Do not let them miss the cloth.
  rounds_cloth: [
    ['forty', "What's under the cloth?"],
    ['obuya', "It's broken. It keeps giving the wrong answer."],
    ['forty', "What's the right answer?"],
    ['obuya', 'None.', { hold: 1 }],
    ['obuya', 'He had me put a cloth on it.'],
  ],

  rounds_idle: [
    ['ambry', "Nobody will mind. If you break it I'll say it was me."],
    ['helm', "Desk's here. It hasn't moved. That's rather what I'm for."],
    ['ambry', 'Take your time. I like to watch people read a room.'],
  ],

  // ---- organ --------------------------------------------------------------------------------------------------------

  // THE ORGAN. He calls the player up to the top tier. The bridge is working quietly below.
  organ: [
    ['ambry', "Come up here a moment. I want to ask you something, and I'd like a straight answer."],
    // He plays five notes, slowly, with one finger. The fourth is sour.
    ['ambry', 'Well?', { hold: 0.8 }],
    ['forty', "Your F's flat."],
    // Somewhere below them a pencil stops. Then all of them do.
    ['ambry', 'Thank you.', { hold: 1.2 }],
    ['ambry', 'Eleven days. Fifty-two people in this room, and not one of them would tell me.'],
    ['ambry', "They were being kind. It's a dreadful thing to do to a person."],
    ['ambry', "It's the tall pipe on the end. I'll hold it down, if you would."],
  ],

  // Forty is up the ladder with the key on the pipe. He holds the note with one finger and talks. His other hand plays
  // the air. Spread these over the tuning; let the wobble slow as he goes. If the player is quick, finish it at the top.
  organ_tune: [
    ['ambry', "I was born on a place called Descant. It isn't in the book now."],
    ['ambry', 'We had two songs. You could tell whose street you were in by which one came out of the windows.'],
    ['ambry', "Ours was the better tune. I expect everybody's was.", { hold: 1.5 }],
    ['ambry', 'Up a little.'],
    ['ambry', 'I was nine. One evening they were both very loud, and then there was a good deal of shouting.'],
    ['ambry', 'And then it went quiet. I was in a cupboard. I thought everyone had had the same idea.', { hold: 2.5 }],
    ['ambry', 'Four days. Then a ship came. At six in the morning everybody on it stood up and sang one note.'],
    ['ambry', 'The cook. The man who had carried me.', { hold: 0.8 }],
    ['ambry', "And I thought, oh, I see. You can't shout while you're doing that.", { hold: 1.5 }],
    ['ambry', 'A hair more.'],
  ],

  // The wobble stops.
  organ_true: [
    ['forty', "That's true."],
    ['ambry', 'Yes.', { hold: 1 }],
    ['ambry', "It is, isn't it."],
  ],

  // He opens the station's speakers with his elbow. This is the voice from every evening in the Great.
  // Then he plays, for half a minute. Every hand on the bridge stops. The player can walk about. Nobody looks round.
  organ_play: [['ambry', "Good evening, everybody. This is Ambry. I'm a little early, but I've had my F back.", { radio: true }]],

  // ---- action -------------------------------------------------------------------------------------------------------

  // The last note is still in the pipes.
  action: [
    ['obuya', 'Precentor. Contacts. Forty.'],
    ['forty', 'Yes?'],
    ['obuya', 'Not you. Ships.'],
    ['ambry', "Oh dear. And I'd only just got it warm."],
    ['ambry', "Would you mind, Forty? You have the table. I'm no use at it. I always want to let them in."],
  ],

  // At the table, before the first wave.
  action_teach: [
    ['helm', 'Five batteries. You say who gets what. We pull the handles.'],
    ['wind', "There's one lot of wind and it's not enough. Guns, shutters, repairs, trim. You choose."],
  ],

  // Battery Six comes on the wire.
  action_six: [
    ['threlkeld', 'BATTERY SIX! IS THAT FORTY UP THERE?', { radio: true }],
    ['forty', 'Yes.'],
    ['threlkeld', "WE CAN'T HEAR YOU! WE'RE VERY PROUD!", { radio: true }],
  ],

  // The Quiet, over everything, some way into it.
  action_quiet: [['quiet', "We're so sorry to keep coming back. You will say, won't you, if you're about to stop?", { radio: true }]],

  action_wave: [
    ['obuya', "Twelve more. Underneath. I keep thinking I've finished."],
    ['obuya', 'Nine, high. And something big behind them, going slowly. I hate it when they go slowly.'],
  ],
  action_low: [
    ['wind', "That's her empty. You can't hurry a lung."],
    ['wind', "Nothing left. Somebody's going to have to go without."],
  ],
  action_hit: [
    ['helm', 'Battery Two has lost a wall. They say it was a good wall.'],
    ['helm', 'Three is open to the sky. They want to know if they get the outdoor rate.'],
    ['signals', "Eight's not answering. No, there they are. They dropped the handle."],
  ],
  action_good: [
    ['obuya', 'You made a hole in my chart. I mean that as praise.'],
    ['helm', "She's holding level. I haven't touched it. I'm just resting my hand here."],
  ],
  action_bad: [
    ['obuya', "They're through on the left. I counted them through. I wish I hadn't."],
    ['wind', 'Shutters, or guns. Not both. I am begging you to be mean to somebody.'],
  ],
  action_last: [['obuya', 'Six left. Five. Nobody say anything. Four.']],

  action_win: [
    ['obuya', "They're turning round. All of them. That's none."],
    ['ambry', 'There. And nobody shouted. Did you notice? I always notice.'],
  ],

  // The table has been lost. Offer it again, as often as it takes.
  action_again: [
    ['ambry', 'Never mind. From the top.'],
    ['ambry', 'Again, I think. A little less from the brass.'],
    ['ambry', 'Once more. Everybody breathe. That includes the Bellows.'],
  ],

  // ---- boarders -----------------------------------------------------------------------------------------------------

  // A pod comes through the side gallery.
  boarders: [
    ['quiet', "Good evening. Is this the bridge? We're so sorry about the window."],
    ['ambry', "Anyone who isn't armed, on the floor, please. Mind the glass. Mind Mrs Tansley."],
  ],

  // The Damper's silence falls across the tiers. He goes on playing, and not a note of it can be heard.
  // No lines at all until the Damper breaks. The sound comes back in the middle of a bar.
  boarders_done: [
    ['ambry', 'Was I still in time?'],
    ['forty', "I couldn't hear."],
    ['ambry', 'No. Nor could I. One learns to trust the hands.'],
  ],

  // ---- proving ------------------------------------------------------------------------------------------------------

  // Glass being swept up. He takes the player down the steps to the strike desk, alone in front of the window.
  proving: [
    ['ambry', 'You ought to have something nice after that. Come down here with me.'],
    ['ambry', "There's a proving at seven. One sixteenth. I like to let somebody turn the key."],
  ],

  // The desk. A brass plate is screwed to the front of it.
  proving_plate: [
    ['forty', 'Please leave this desk as you found it.'],
    ['ambry', "That's Accounts. They put one on everything. There's one in my bath."],
  ],

  // Straight ahead, between the tips of the tines, a pink rock turning over in the dust.
  proving_rock: [
    ['ambry', "And that's the audience. The pink one. It's about the size of a cathedral town."],
    ['forty', "What's it called?"],
    ['ambry', "It isn't called anything. Would you like to name it?"],
    ['forty', 'No.'],
    ['ambry', 'No. I never do.'],
  ],

  // THE ROLL. A recording asks. Each deck answers on the wire. Brisk, cosy, a family saying grace. Watch Eight repeats it,
  // so keep the order, and keep the tannoy's gaps exactly even.
  proving_roll: [
    ['ambry', 'They read the roll first. I rather enjoy this.'],
    ['tannoy', 'Strings?'],
    ['dunnock', 'True.', { radio: true }],
    ['tannoy', 'Thank you. Wind?'],
    ['wind', 'Full.'],
    ['tannoy', 'Thank you. Swell?'],
    ['wicks', 'Shutters down, and signed for.', { radio: true }],
    ['tannoy', 'Thank you. Battery Six?'],
    ['threlkeld', 'WHAT?', { radio: true }],
    ['tannoy', 'Thank you. Canteen?'],
    ['pell', "Cups are down. And somebody's left a hat.", { radio: true }],
    ['forty', 'Cups?'],
    ['ambry', 'They walk off the shelves. We lost two hundred once.'],
    ['tannoy', 'Thank you. Vergers?'],
    ['stroud', 'Nine thousand and four aboard. One has hiccups.', { radio: true }],
    ['tannoy', 'Thank you. Audience?'],
    ['obuya', 'One rock. In its seat.'],
    ['forty', 'Does it listen to what they say?'],
    ['ambry', "I shouldn't think so. It's a recording. But it's nice to be asked."],
    ['tannoy', 'Thank you. Console?'],
    ['ambry', "That's us."],
  ],

  // The key is in the desk. The player's hand is on it.
  proving_key: [
    ['ambry', 'Everything has a note, Forty. Find it, and it lets go.'],
    ['forty', 'Dunnock says that.'],
    ['ambry', 'Does he? It was somebody cleverer than either of us.', { hold: 0.8 }],
    ['ambry', "Gently, now. Lean on it, the way you'd try a door."],
  ],

  proving_idle: [
    ['ambry', "It won't bite. It's only a key."],
    ['ambry', "Nobody's hurrying you. The rock isn't going anywhere."],
    ['ambry', 'Would it help if I looked the other way?'],
  ],

  // The rock is gone. It was beautiful. At least eight seconds with nobody saying anything at all.
  // Then the roll again, to stand down. Obuya has a line in it. He does not say it, so Helm does.
  proving_after: [
    ['tannoy', 'Strings?'],
    ['dunnock', 'True.', { radio: true }],
    ['tannoy', 'Thank you. Canteen?'],
    ['pell', 'What in the world was that? Every cup in the place got up and walked.', { radio: true }],
    ['tannoy', 'Thank you. Audience?', { hold: 2.5 }],
    ['helm', 'Gone home.'],
    // Laughter, up and down the tiers. Then some of them clap.
    ['tannoy', 'Thank you.'],
  ],

  // Under the clapping.
  proving_clap: [
    ['ambry', "They always clap. I've never been sure that I like it."],
    ['ambry', 'How was it?'],
    ['forty', 'Quiet.'],
    ['ambry', 'Yes. People do expect a bang.', { hold: 1 }],
    ['ambry', "Go and get some supper. You've gone quite white. Ada would never forgive me."],
  ],

  // ---- count --------------------------------------------------------------------------------------------------------

  // On the way out, past Plot. Obuya walks beside the player and points at the lift, as if giving directions.
  count: [
    ['obuya', "Keep walking. I'm showing you where the lift is."],
    ['obuya', "The dial isn't broken. It counts what answers. You play to a rock, you get one back."],
    ['forty', "What's it pointed at?"],
    ['obuya', "Tacet. It's always pointed at Tacet."],
    ['forty', 'And?'],
    ['obuya', 'Eleven million and some.', { hold: 1.5 }],
    ['obuya', 'I counted twice.', { hold: 1.5 }],
  ],

  // ---- the bench ----------------------------------------------------------------------------------------------------

  // The tone card is inside the organ bench. After her voice has finished, if Ambry is on the bridge:
  bench_card: [
    ['ambry', 'Did you find what you wanted in there?'],
    ['forty', 'Old music.'],
    ['ambry', 'Yes. It would be.'],
  ],

  // ---- visitor's pass, and the bridge after this Watch --------------------------------------------------------------

  // Many people will see the bridge first with a visitor's pass. He is delighted to have them.
  tour: [
    ['ambry', "A visitor. How lovely. No, straight across, it's only a carpet."],
    ['ambry', 'Do sit in the big chair. Everybody wants to, and nobody asks.'],
  ],
  tour_organ: [['ambry', 'Play something. Anything at all. You must forgive the F.']],
  tour_desk: [['tannoy', 'Visitors may turn the key. Visitors always want to.']],
  // Back again between Watches, with the badge on.
  return: [
    ['ambry', 'Back again? I do that. One comes up for a pencil and stays till two in the morning.'],
    ['helm', "Bubble's in the middle. Look, don't lean."],
  ],

  // ---- the rest of the bridge -----------------------------------------------------------------------------------------
  // Anybody you stop and talk to: one conversation a visit, the last one again. Everybody here is very good at something.
  crew: {
    helm: [
      [['helm', "Ask me to hold still. Go on. That's the whole of the job."]],
      [['helm', 'People ask what I steer round. Nothing. If I ever had to steer round something I should have to sit down.']],
    ],
    signals: [
      [['signals', "It's mostly eggs. Forty years of code books and it's mostly eggs."]],
      [['signals', "Battery Nine says good morning back. They've got the hang of it. I may live to regret you."]],
    ],
    wind: [
      [['wind', "There's no trick to it. You just have to like her."]],
      [['wind', 'I open the window at home and I count. He says, come to bed. I say, she has not breathed out yet.']],
    ],
    obuya: [
      [['obuya', "I'm all right. I'm counting."]],
      [['obuya', 'Thirty-one again. I had thirty-two a minute ago.']],
    ],
    mate: [
      [['mate', "He does left, I do right. We had words about straight on, but that's all settled."]],
      [['mate', "I've held her nose down since breakfast. It's a knack. Don't tell him it's a knack."]],
    ],
    gunsA: [
      [['gunsA', "Five batteries. I ring them, they shout. I'm deaf in this ear and they're deaf in both."]],
      [['gunsA', 'Six wants to know if you got here all right. I said yes. They said WHAT.']],
    ],
    gunsB: [
      [['gunsB', "I'm Guns from two o'clock. I come early for the chair."]],
      [['gunsB', 'Nobody has asked me anything since Tuesday, and I knew all of it.']],
    ],
    plotter: [
      [['plotter', "Don't lean on Ottava, please. Everybody leans on Ottava."]],
      [['plotter', "He's counted those pencils four times. I've got the other one. I'm waiting for a good moment."]],
    ],
    earphones: [
      [['earphones', "It's either a battle or somebody frying something. I've put 'frying'."]],
      [['earphones', 'You can hear Laundry, if you go up a bit. They sing. They think nobody knows.']],
    ],
    under: [
      [['under', "She breathes in, I write 'in'. She breathes out, I write 'out'. There is a gap for remarks."]],
      [['under', "I put 'lovely' once, under remarks. It came back stamped."]],
    ],
    tramsA: [
      [['tramsA', 'Tram Four was always late, so they moved the timetable. Now it is early, and there are complaints.']],
      [['tramsA', "Every little light's a tram. That one has been stuck since Monday. They say it's a good view and please don't hurry."]],
    ],
    tramsB: [
      [['tramsB', "I'm the spare. In case she gets excited."]],
      [['tramsB', "It's a very good book. There's a tram in it."]],
    ],
    returnsA: [
      [['returnsA', 'Everything, three times. One for him, one for Accounts, one for the stove.']],
      [['returnsA', "I've been asked for the number of pencils on the bridge. I've had three answers and one of them cried."]],
    ],
    returnsB: [
      [['returnsB', "I check hers. She checks mine. It's a wonder we get in each morning."]],
      [['returnsB', "You're down as 'one, assorted'. I'll see what I can do."]],
    ],
    lamps: [
      [['lamps', "That's every lamp aboard. This is your bunk. You want to turn in earlier."]],
      [['lamps', "I put them all out once, for a second, for a dare. Nine thousand people said 'oh'."]],
    ],
    doors: [
      [['doors', "Somebody on Pedal Nine has propped one open with a boot. I could shut it. But I've got used to the boot."]],
      [['doors', "That's yours, that light. That's you, coming in. I thought, hello."]],
    ],
    tansley: [
      [['tansley', "Two sugars. I've seen your file, dear."]],
      [['tansley', "He has it black, with nothing. Then he looks at everyone else's biscuits."]],
    ],
    brass: [
      [['brass', 'Forty-one lines, one for each world. I do ten a day. I have never caught up with the first.']],
      [['brass', "Mind the desk. I've just done the desk. I'm not to touch the glass, I'm to think about the glass."]],
    ],
    lookout: [
      [['lookout', "Nothing. Lovely, isn't it? I write it down every ten minutes."]],
      [['lookout', "You look for something for so long that you'd be quite cross if it came."]],
    ],
    relief: [[['relief', "I'm on at four. Is it four? Don't tell me."]]],
    cobb: [[['cobb', 'Feet.']], [['cobb', 'I have been on this door for nineteen years. It has never once got past me.']]],
    lightowler: [[['lightowler', "He's in a good mood, today."]], [['lightowler', "It was a big portrait. I'm not to say of who."]]],
  },
  // What they say to each other as you go by. Once each.
  murmur: {
    helm: ['Half a hair to port. Half a hair it is.'],
    signals: ['Kettle to Choir, please. No. Kettle. As in kettle.'],
    wind: ['Two inches on the Swell, and gently.'],
    mate: ['Nose is where it was.'],
    gunsA: ['Battery Three, say again? No, dear, just the numbers.'],
    plotter: ['Mark. And mark. And that one is a biscuit.'],
    earphones: ['Somebody is whistling on nine.'],
    under: ['In. And hold. And out.'],
    tramsA: ['Four has arrived. Tell nobody.'],
    returnsA: ['Third copy of the third copy.'],
    lamps: ['Corridor twelve, lights down. Night, all.'],
    lookout: ['Twenty past. Nothing. Still nothing.'],
  },
};
