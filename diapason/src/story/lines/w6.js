// WATCH SIX. THE ECHO. The brig, Thursday.
// Quiet, slow, and very funny in the middle. The station's hum stops at the threshold and does not come back until the
// player leaves. Nobody raises their voice down here. There is no wireless.
//
// Scenes ending in _idle, _walk, _watch, _fight and _caught are lists: say one line at a time, in order, then stop.
// Everything after the choice is _dissent (cell_open, out_) or _loyal (cell_call, stand_).
export default {
  // ---- ask ----------------------------------------------------------------------------------------------------------

  // The staff corner of the canteen, off shift. Obuya is opposite, with a bowl of soup he has not touched.
  ask: [
    ['obuya', "Don't look at me. Look at the soup."],
    ['forty', "What's in it?"],
    ['obuya', "Carrot. It's Thursday."],
    ['obuya', "There's a number on your napkin. Don't look at it. You can look at it. I've got to stop doing this."],
    ['forty', "It's a cell."],
    ['obuya', "The register says there's nobody in it. It's said that for six years."],
    ['obuya', 'The canteen sends it a bowl of soup every day. I counted the bowls. They come back empty.'],
    ['forty', "Who's in there?"],
    ['obuya', 'I think it might be whoever built this.'],
  ],

  // The napkin is turned over; before the player gets up. Where the guns are, for the whole Watch.
  ask_things: [['obuya', "Your guns went down at six, with the soup. Under the cloth. They'd only rattle."]],

  // The player gets up. He says the rest to the soup.
  ask_count: [
    ['obuya', "It's eleven million, four thousand, three hundred and twelve."],
    ['forty', 'You said and some.'],
    ['obuya', "That's the some.", { hold: 1 }],
    ['obuya', "It's gone up one since breakfast."],
    ['forty', 'Does it do that?'],
    ['obuya', "Rocks don't."],
  ],

  ask_idle: [
    ['obuya', "The hatch is behind the trolleys. I'm not pointing at it."],
    ['obuya', "I'm pointing at it."],
    ['obuya', 'People have been looking at us for two minutes and forty seconds. Forty-one.'],
  ],

  // ---- down ---------------------------------------------------------------------------------------------------------

  // The service hatch. Fipple will not go in. Oil does not help.
  down: [['fipple', '[one long note, getting smaller: I will be just here]']],

  // Down the ladder. The hum stops, all at once, for the first time in the game. Leave a long gap before this.
  down_hum: [['forty', "It's stopped."]],

  // First corridor, unseen, two Vergers walking away. This teaches foam and plate.
  down_foam: [
    ['cobb', 'Walk on the foam, would you? You sound like a cutlery drawer.'],
    ['lightowler', "It's a patrol. I'm supposed to be heard."],
    ['cobb', "There's nobody down here to hear you."],
  ],

  // ---- rings --------------------------------------------------------------------------------------------------------

  // Overheard on the patrols. Any order.
  rings_soup: [
    ['lightowler', 'Who eats the soup?'],
    ['cobb', 'What soup?'],
    ['lightowler', 'The soup that goes in the door with nobody behind it.'],
    ['cobb', 'Rats.'],
    ['lightowler', 'It comes back with the spoon washed.'],
    ['cobb', 'Clean rats.'],
  ],
  rings_exam: [
    ['lightowler', 'How long can you hold somebody without a name on the door?'],
    ['cobb', 'Eight days.'],
    ['lightowler', 'How long has that one been?'],
    ['cobb', 'What one?'],
  ],
  rings_boots: [
    ['cobb', "My boots are a nine. My feet are a nine and a half. They've had the form since spring."],
    ['lightowler', 'Which form?'],
    ['cobb', 'The one for boots. I ticked feet.'],
  ],

  // The guard room. Sergeant Pruett is asleep in a chair with the cell key on his belt and his cap on the floor.
  rings_pruett: [['pruett', '[a long snore. Nothing in the room gives it back]']],
  // The player has the key and could leave. Optional: pick up the cap and put it back on his head. Sets mercy and cap.
  rings_cap: [['pruett', 'Thanks, Mum.']],

  // Caught in the light by a guard.
  rings_caught: [
    ['verger', "You can't be down here."],
    ['forty', "I'm the soup."],
    ['verger', "You're not the soup. The soup's got a limp."],
  ],

  // Put away in a cell, in the dark: once, twice, and from then on.
  custody: [
    [
      ['verger', "There's a form for this."],
      ['verger', "There isn't. I'll make one."],
    ],
    [
      ['verger', 'How did you get out?'],
      ['forty', 'The hatch.'],
      ['verger', "It says not to. It's the one thing it says."],
    ],
    [['verger', "We've put a second blanket in, this time."]],
  ],

  // The card game, while the sergeant holds up play. Some of it is worth knowing.
  cards: [
    [0, "It's his go."],
    [1, "It's been his go since ten."],
    [0, 'We could play round him.'],
    [1, "That's cheating."],
    [0, "He's got the queen. I can see it from here."],
    [1, "So can I. I didn't like to say."],
  ],
  cards_kettle: [
    [1, 'Tea?'],
    [0, 'You put it on. It whistles. I have to get up.'],
    [1, "That's how it works."],
    [0, "It's never you that gets up."],
    [1, "That's also how it works."],
  ],
  cards_smoke: [
    [0, "Where's he off to?"],
    [1, "He's having his smoke. Every time that lamp by the grille starts buzzing."],
    [0, "It's no smoking down here."],
    [1, 'He says it helps the lamp.'],
  ],
  // Said by whoever gets up for it.
  kettle: ["That's the kettle.", 'All right. All right. I heard you.', "That's never boiled already."],
  lamps: ["Who's had the lamps off?", "It's the switch by the door again.", "They're not on a timer. I asked."],
  ears: ["The ear's gone off.", "It's never gone off before. Somebody ought to write it down.", 'Did it like it?'],
  smoke: ['Is that the time?', 'Back in a minute. If the lamp asks.'],

  // The lodger in A 8, through the round window, once a visit. The card on his door says KNOWS WHY.
  lodger: [
    [
      ['lodger', "Don't mind me. I'm in for knowing why."],
      ['forty', 'Why what?'],
      ['lodger', "That's what they said."],
    ],
    [
      ['lodger', "If it's the key you're after, the sergeant's got it. He's been asleep since they fitted the doors."],
      ['lodger', "There's a kettle next to him. It whistles. They get up for it. It's the nearest thing they've got to a band."],
    ],
    [
      ['lodger', "The door through to C squeaks. If you hold it, it doesn't."],
      ['lodger', "I've had four years to think about that door."],
    ],
    [
      ['lodger', "Do you know, it's better with company. I'd forgotten."],
      ['forty', "I'll come back."],
      ['lodger', "People do say that. It's nice of them."],
    ],
  ],

  // Records. Shelves of post sacks from floor to roof, and a rubber stamp on the desk. The label on the nearest rack:
  rings_post: [
    ['post', 'HELD POST. TACET. Reason for holding: there is nobody there to have sent it.'],
    ['forty', "It's all been stamped.", { hold: 0.5 }],
    ['forty', 'Not received. Not received. Not received.'],
  ],

  // Four envelopes the player can open. Read them in any order.
  rings_letter_ferry: [
    ['post', 'To the Diapason. Your timetable still has our ferry on it. Is it coming, do you know?'],
    ['post', 'Somebody goes down every evening to meet it, in case. We take turns.'],
  ],
  rings_letter_cups: [
    ['post', 'Dear station. When you practise, our cups walk off the shelves. Would you mind not?'],
    ['post', 'We have lost all but two of the blue ones.'],
  ],
  rings_letter_school: [
    ['post', 'Dear Tuner. I am doing a project on you. What is your job? Do you like it? Do you have a dog?'],
    ['post', 'Please write back by Friday because that is when it is due.'],
  ],
  rings_letter_unison: [
    ['post', 'To whom it may concern. This is our three hundredth letter. You may not have had the others.'],
    ['post', 'We are quite well. We stopped singing for a minute to listen to something. Have you heard it?'],
  ],

  // A register lies open by the stamp. One entry, once a year, always the same week.
  rings_register: [
    ['post', 'Released from held post: one birthday card, to the canteen. No action taken. S.'],
    ['forty', 'S.'],
  ],

  // ---- cell ---------------------------------------------------------------------------------------------------------

  // THE CELL. The deepest room on the station. A mesh floor, foam wedges, one small lamp. No sound comes back.
  // She speaks before the player can see her. Unhurried. She is having a wonderful time.
  cell: [
    ['caesura', "You're not the soup.", { hold: 0.8 }],
    ['forty', 'No.'],
    ['caesura', 'Say something else.'],
    ['forty', 'Like what?'],
    ['caesura', "That'll do. Thank you.", { hold: 1.5 }],
    ['caesura', "You're holding your breath. Do breathe. It's deafening."],
    ['caesura', "It's Thursday, isn't it? There was a carrot."],
    ['forty', 'Yes.'],
    ['caesura', "It's always Thursdays. I've never found out who does it."],
  ],

  // Until the player does.
  cell_sit: [
    ['caesura', 'Do have the chair. Nobody ever has.'],
    ['caesura', "I shan't start until you're comfortable. I've waited this long."],
  ],

  // The player comes in, or sits on the one chair. Nobody has ever sat on it.
  cell_talk: [
    ['caesura', "I've prepared some remarks. Would you mind? It's been six years."],
    ['forty', 'Go on.'],
    ['caesura', 'They used to take four days. I have them down to five minutes.'],
    ['caesura', 'There was a very good part about owls. It had to go.', { hold: 0.8 }],
    ['caesura', 'First, though. Is she flat?'],
    ['forty', 'Who?'],
    ['caesura', "The station. I can't hear her in here. That's rather the point of in here."],
    ['forty', 'Four cents.'],
    ['caesura', 'It was two.', { hold: 1.8 }],
    ['caesura', 'Does Dunnock still hum?'],
    ['forty', "He says he doesn't."],
    ['caesura', 'Oh, good.', { hold: 1 }],
    ['caesura', 'And what have they told you it is?'],
    ['forty', 'An instrument.'],
    ['caesura', 'That was my word. I thought it would make people careful. What does it play?'],
    ['forty', 'A.'],
    ['caesura', "It doesn't play anything. It's an ear.", { hold: 3 }],
    ['caesura', "We'd been singing at the sky for three hundred years. Somebody on Tacet wondered if it ever sang back."],
    ['caesura', 'Give me your A. The morning one. Go on, it is the law.'],
  ],

  // The player holds Use and Forty hums the A. There is no other sound in the world. She lets it stand for two breaths,
  // then sings a third above it, very softly. Nobody aboard has ever heard two notes at once on purpose.
  cell_third: [
    ['forty', "That's wrong."],
    ['caesura', "Isn't it. Again."],
  ],
  // The second time, let the two notes ring together for as long as the player holds on. No line until they let go.

  cell_ear: [
    ['caesura', "That's what came back. Our note, with somebody on top of it.", { hold: 1 }],
    ['caesura', 'One long note, at six, every morning. We thought it was a law.'],
    ['caesura', 'They thought it was the start of something. So they joined in.', { hold: 2 }],
    ['forty', 'And Tacet stopped singing.'],
    ['caesura', "You can't hear a thing while you're singing. So they stopped, and listened."],
    ['forty', 'What did the Unison do?'],
    ['caesura', 'There was a meeting. It was felt that the voice was out of tune.'],
    ['caesura', "If you hold a fork still, it listens. If you hit it, it doesn't. They put in a request for hammers.", { hold: 1 }],
    ['forty', 'I turned the key. Yesterday.'],
    ['caesura', 'On the moon?'],
    ['forty', 'On a rock.'],
    ['caesura', 'What did it sound like?'],
    ['forty', 'Beautiful.', { hold: 1.5 }],
    ['caesura', 'Yes. I was always afraid it would.', { hold: 1.5 }],
    ['forty', "There's eleven million people down there."],
    ['caesura', 'Is it eleven? It was ten when I came in.', { hold: 0.6 }],
    ['caesura', 'They have been busy.', { hold: 2 }],
  ],

  // She stops. For the first time she does not seem sure of the next line.
  cell_ask: [
    ['caesura', "This is where I had the persuasive part. It was very good. I've taken it out."],
    ['forty', 'Why?'],
    ['caesura', "You'd only have been persuaded."],
    ['caesura', "You've a key in your pocket, and there's a bell by the door. The bell is Captain Stroud."],
    ['caesura', "Take your time. I'm not going anywhere. That's a joke. I've told it to the soup.", { hold: 0.8 }],
    ['forty', 'What was the part about owls?'],
    ['caesura', "An owl's whole face is an ear. People think it's looking at them.", { hold: 2 }],
    ['caesura', "It didn't go anywhere. I was only fond of it."],
  ],

  // Waiting for the player to choose.
  cell_idle: [
    ['caesura', "There's no hurry. Well, there is. But not in here."],
    ['caesura', "I can hear you thinking. No, really. It's your jaw."],
    ['caesura', 'I shall look at the wall. I know it very well.'],
  ],

  // ---- choice -------------------------------------------------------------------------------------------------------

  // Sets save.data.path. The two answers are also two objects: the lock on her door, and the bell.
  choice: {
    prompt: 'The key is in your pocket. The bell is by the door.',
    options: [
      { id: 'dissent', text: 'Open the cell.' },
      { id: 'loyal', text: 'Call Captain Stroud.' },
    ],
    replies: {
      dissent: [
        ['caesura', 'Oh.', { hold: 2 }],
        ['caesura', "I hadn't prepared anything for this part."],
        ['forty', 'We should go.'],
        ['caesura', "Yes. You'll have to do the corners. I've got out of the way of them."],
      ],
      loyal: [
        ['caesura', 'Ah.', { hold: 1.5 }],
        ['caesura', "She'll be four minutes. It's the stairs. She won't run."],
        ['forty', "I'm sorry."],
        ['caesura', "Don't be. It's the best conversation I've had in six years. It was up against the soup."],
        ['caesura', 'Tell me something while we wait. What colour are the walls, out there?'],
        ['forty', 'Green, up to here. Then cream.'],
        ['caesura', 'I chose that green.', { hold: 2 }],
      ],
    },
  },

  // ---- out (dissent) ------------------------------------------------------------------------------------------------

  // Walking her out. She moves when the player moves. One at a time, well apart.
  out_walk: [
    ['caesura', "Six years I've wondered what was round this corner."],
    ['caesura', "It's another corner."],
    ['caesura', "Could you walk on the foam? It isn't for them. I can hear your knees."],
    ['caesura', "They've kept the green. I chose that green."],
    ['caesura', "Do say when you're going to stop. I'm only following the noise."],
  ],

  // The first wedge door. It is locked, and tuned.
  out_door: [
    ['forty', "It's a plate. Everything's got a note. Find it, and it lets go."],
    ['caesura', 'Answers.'],
    ['forty', 'What?'],
    ['caesura', 'Find it, and it answers. That was how I put it.', { hold: 1.2 }],
    ['caesura', 'I expect somebody tidied it.'],
  ],
  // She sings one small note, and the door opens like something waking up.

  // The way they came has been bolted. Ring B, out of sight of the guard room door. Then she sings, and the kettle starts.
  out_cards: [
    ['caesura', 'Wait. Two at cards, and one asleep. The one asleep is winning.'],
    ['forty', "It's the only way. The other door's been bolted."],
    ['caesura', "They have a kettle. It's a B flat. Would you hold my arm?"],
  ],
  // The two at cards, getting up for it.
  out_kettle: ["That's never boiled already.", "I'll come. I want to see this."],
  // When they have both gone in to look at it.
  out_now: [['caesura', "Now. Mind the sergeant, he's a light sleeper. No. No, he isn't."]],
  // After any fight in the passages: one each time.
  out_after: [
    ['caesura', 'Are they asleep? They sound asleep.'],
    ['caesura', "You've gone a little sharp. It's only nerves."],
  ],
  // Ring A, passing the round window of A 8.
  out_lodger: [
    ['lodger', 'Is that the one with nobody in it?'],
    ['caesura', "Good evening. You hum on Sundays. I've been doing the lower part."],
    ['lodger', 'I thought it sounded full.', { hold: 0.8 }],
  ],
  // Then the spoke is unbolted from the other side.
  out_bolt: [['caesura', "That's a bolt. Somebody's had a thought."]],

  // Two Vergers with lamps come out of the spoke. She sings again, and every lamp in the passage goes.
  out_lamps: [
    ['caesura', 'Two of them. One has new boots.'],
    ['caesura', "Shut your eyes a moment. I've wanted to do this for six years."],
  ],
  out_lamps_after: [
    ['verger', "Who's had the lamps?"],
    ['caesura', 'Oh dear. I chose those as well.'],
  ],

  // At the threshold the hum comes back. She stops with one hand on the wall. Wait for her.
  out_hum: [
    ['caesura', 'Wait.', { hold: 1.5 }],
    ['caesura', 'There she is.', { hold: 3.5 }],
    ['caesura', "Four cents. You did say. It isn't the same, being told.", { hold: 1 }],
  ],

  // The shutter to the lobby has been let down. The player winds it up by a wheel, and sees boots. She listens to the rest of them.
  out_shutter: [
    ['caesura', 'Fourteen boots. One pair is new.'],
    ['caesura', "And a drum. It's in A. Good for it."],
    ['caesura', "They've all stopped talking. I've never been waited for before."],
  ],

  // The lobby. Vergers, and a Timpanist with his drum up.
  out_lobby: [
    ['officer', "That's far enough. Put the prisoner down."],
    ['caesura', "I'm walking, thank you. I'm rather pleased about it."],
    ['lightowler', 'There was somebody in there?'],
    ['cobb', 'Eyes front.'],
    ['lightowler', 'There was somebody in there the whole time?'],
  ],

  // From under the reception desk, during the fight.
  out_fight: [
    ['caesura', "The big one's drums come down in a row. Stand where the last one was."],
    ['caesura', "I'm under the desk. Somebody's left a sandwich. I shan't touch it."],
    ['caesura', "Is it always this loud? I'm not complaining. I'd only like to know."],
    ['caesura', 'I have had a bite of the sandwich.'],
  ],

  // Between the two waves. The telephone on the desk, over her head.
  out_phone: [
    ['caesura', 'It was ringing. I said Reception.'],
    ['caesura', "They asked if we'd like some help. I said no. They're sending it."],
  ],
  // On the stairs, with the last of the second wave.
  out_drum: [['caesura', "That's another drum. It's in B flat. They'll never agree."]],
  // Whoever was left awake on the way comes in at the back.
  out_behind: [['caesura', 'Behind you. New boots, and in a hurry.']],

  // From under the desk, once, when it is going badly for the player. Then the lamps go.
  out_help: [['caesura', 'Would it help if I did the lamps? I shall do the lamps.']],

  // One Verger left, on his knees, hands up. Letting him go sets mercy.
  out_yield: [
    ['verger', "All right. All right. I've got a bad back."],
    ['forty', 'Go home.'],
    ['verger', "I'm on till ten."],
    ['forty', 'Go home anyway.'],
  ],

  // Back at the hatch. Fipple is where it said it would be. The smell of the canteen comes down the ladder.
  out_done: [
    ['fipple', '[three notes, rising: you were ages. who is that]'],
    ['caesura', "Hello. You've something in there that isn't yours."],
    ['fipple', '[nothing at all, very carefully]'],
    ['caesura', 'What is that smell?'],
    ['forty', 'Soup.'],
    ['caesura', "So that's what it's like from the front.", { hold: 1 }],
  ],

  // ---- stand (loyal) ------------------------------------------------------------------------------------------------

  // Someone is coming through the wall. It is not the Captain.
  stand: [
    ['caesura', "That isn't the Captain. The Captain knocks."],
    ['quiet', "Excuse us. We've come for our friend."],
    ['caesura', "Oh, you shouldn't have. You really shouldn't have. There's somebody here."],
  ],

  // She sits on her bed and watches the player fight. Polite, interested, no help to anyone.
  stand_watch: [
    ['caesura', "Behind you. I'm sorry, I'm not meant to help."],
    ['caesura', "You're very good at this. I do wish you weren't."],
    ['caesura', "They'll have had to change trams to get here, you know. Twice."],
    ['caesura', 'That one was called Martin. He said hello as he came in. You were reloading.'],
    ['caesura', "I shouldn't worry. They only fold up. Somebody will be swearing, that's all."],
  ],

  // Captain Stroud, with Cobb and Lightowler. Four minutes exactly. She knocks on the open door.
  stand_done: [
    ['stroud', 'Caesura. Is now convenient?'],
    ['caesura', "It wasn't last time, either."],
    ['lightowler', 'It was you. With the spoon.'],
    ['caesura', 'One likes to leave things nice.'],
  ],

  // They take her out. Stroud stays, with her notebook.
  stand_notes: [
    ['stroud', 'Did the prisoner say anything to you?'],
    ['forty', 'She asked if the station was flat.'],
    ['stroud', 'Is it?'],
    ['forty', 'Four cents.'],
    ['stroud', 'I had thought that was my ear.', { hold: 2.5 }],
  ],

  // The telephone on the guard room wall. It is for Forty.
  stand_ambry: [
    ['ambry', "Forty? It's Ambry. Thank you. I know that can't have been nice.", { radio: true }],
    ['ambry', 'She used to sit on the end of my bench. I kept a cushion there.', { radio: true, hold: 1 }],
    ['ambry', 'Come up tomorrow, if you like. Play me something. Anything.', { radio: true }],
  ],

  // ---- visitor's pass -----------------------------------------------------------------------------------------------

  tour: [
    ['tannoy', 'Welcome to the Echo. This is the last thing you will hear from us for some time.'],
    ['cobb', "Visitor? Walk on the foam. There's nothing to see. That's the tour."],
  ],
  // Knocking on C 11 with a visitor's pass.
  tour_knock: [
    [['caesura', "There's nobody here. They've been very clear about it."]],
    [['caesura', 'Still nobody. Thank you for asking.']],
    [['caesura', "If you're the soup, the hatch is lower down."]],
  ],
};
