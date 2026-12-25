// THE GREAT. The concourse, between Watches.
//
// WHEN IT IS. The player works a Watch, sleeps, and wakes here the next morning, before the next one. So 'yesterday' is the
// last Watch and 'today' is the next. ambry_<n> is the evening before: play it over the dark, or through the bunk wall,
// then wake_<n>, then everybody else. After Watch Seven it is Saturday, and the strike is on Sunday at six.
//
// Keys are <who>_<n>, where n is how many Watches are finished: pell_3 is what Pell says after Watch Three.
// _0 is for the visitor's pass. From 6 onward some people have a _dissent and a _loyal version. If there is no variant,
// both paths hear the same thing.
// <who>_again is a list: one line each time the player comes back to somebody they have already heard tonight.
// <who>_if_... are extra lines for things the player did. Say them first, once, then the scene for the night.
//
// After Watch Six on the dissent path the player is hiding. Everyone keeps their voice down and looks somewhere else.
export default {
  // ---- waking up ----------------------------------------------------------------------------------------------------

  // The tannoy as the player gets out of the bunk. The B flat has been in Fipple's hatch the whole time.
  wake_1: [
    ['tannoy', 'Good morning. The strike is in seven days. It is soup.'],
    ['tannoy', 'Would whoever has borrowed the B flat please return it.'],
  ],
  wake_2: [
    ['tannoy', 'Good morning. The strike is in six days. Everyone sang very nicely, except you know who you are.'],
    ['tannoy', 'The B flat is still missing. No questions will be asked.'],
  ],
  wake_3: [
    ['tannoy', 'Good morning. The strike is in five days. If your lamps are out, please report it to somebody with a lamp.'],
    ['tannoy', 'The B flat is still missing. Some questions will be asked.'],
  ],
  wake_4: [
    ['tannoy', 'Good morning. The strike is in four days. The promenade window is closed for cleaning until Sunday.'],
    ['tannoy', 'The B flat is as long as your arm and is no use to anybody. Please give it back.'],
  ],
  wake_5: [
    ['tannoy', 'Good morning. The strike is in three days. If you have lost a cup, so has everyone.'],
    ['tannoy', 'We can hear that the B flat is missing.'],
  ],
  wake_6_dissent: [
    ['tannoy', 'Good morning. The strike is in two days. If you see Forty, please ask them to sit down and wait.'],
    ['tannoy', 'The B flat is still missing. So is a prisoner.'],
  ],
  wake_6_loyal: [
    ['tannoy', 'Good morning. The strike is in two days. Please stand up when Cantor Forty comes in.'],
    ['tannoy', 'The B flat is still missing. Nothing else is.'],
  ],
  wake_7: [
    ['tannoy', 'Good morning. The strike is tomorrow, at six. There will be a rehearsal of standing still.'],
    ['tannoy', 'The strike will go ahead without the B flat.'],
  ],

  // ---- letters ------------------------------------------------------------------------------------------------------

  // In the pigeonhole by the bunk. From Sesqui, where the choir is bad. One a day.
  letter_1: [
    ['mum', 'Hello, love. We hope you got there. Your hook is still up. I have put the tea towels on it for now.'],
    ['mum', 'We came eleventh in the district. There were eleven.'],
    ['mum', 'We are to have a new teacher. She has a ruler. The hip is the same.'],
  ],
  letter_2: [
    ['mum', 'Hello, love. Is it warm? You did not say if it was warm.'],
    ['mum', 'We were flat again, so we have been given a new organ. It is a gift.'],
    ['mum', 'It is bigger than the chapel. They are going to take the roof off.'],
  ],
  letter_3: [
    ['mum', 'Hello, love. The organ is in. You can hear it down the pit. I can hear it in my good teeth.'],
    ['mum', 'Your cousin asked what it is you do. I said music.'],
  ],
  letter_4: [
    ['mum', 'Hello, love. Some men have come to help with the singing. They have red coats and are ever so polite.'],
    ['mum', 'They stand at the back. Everyone has come on wonderfully.'],
  ],
  letter_5: [
    ['mum', 'Hello, love. It is not the hip now, it is the knee.'],
    ['mum', 'I had a lovely letter from your Mr Ambry, asking after it. I had only told you.'],
  ],
  letter_6: [
    ['mum', 'Hello, love. We have been asked to write and say that we are well. We are well.'],
    ['mum', 'We sing at six, and at seven, and when they come round.'],
    ['mum', 'I have taken the tea towels off your hook.'],
  ],
  letter_7: [
    ['mum', 'Hello, love. We came first. There was nobody else in it.'],
    ['mum', 'We are told you have done very well, and we should all look up on Sunday at six.'],
    ['mum', 'Which part of the sky should we look at?'],
  ],

  // ---- Precentor Ambry ----------------------------------------------------------------------------------------------

  // Every evening, on every speaker aboard. People stop walking. Then he plays.
  ambry_1: [
    ['ambry', "Good evening, everybody. This is Ambry.", { radio: true }],
    ['ambry', "I'm told we lost a string today, and nobody else. This is a short piece for a long string.", { radio: true }],
  ],
  ambry_2: [
    ['ambry', 'Good evening, everybody. This is Ambry.', { radio: true }],
    ['ambry', "Swell Deck dropped a cutter this afternoon. I'm told it was insured.", { radio: true, hold: 1.2 }],
    ['ambry', "I'm told it was not insured. Here is something cheerful.", { radio: true }],
  ],
  ambry_3: [
    ['ambry', 'Good evening, everybody. This is Ambry. If your lamps are lit tonight, do wave.', { radio: true }],
    ['ambry', 'I can see every one of you from up here.', { radio: true }],
  ],
  ambry_4: [
    ['ambry', "Good evening, everybody. This is Ambry. It's very bright outside this week. One sees all sorts of things.", { radio: true }],
    ['ambry', 'If you saw something that upset you, do have an early night.', { radio: true }],
  ],
  ambry_5: [
    ['ambry', "It's only me again. I'm so sorry about your cups. I lost one too.", { radio: true, hold: 0.8 }],
    ['ambry', 'It was only a cup.', { radio: true }],
  ],
  ambry_6_dissent: [
    ['ambry', 'Good evening, everybody. This is Ambry. An old friend of mine has gone out without her coat.', { radio: true }],
    ['ambry', "She's with somebody you all know. Do be kind to them both. It's been a long week.", { radio: true }],
  ],
  // A telephone on the wall rings as the player creeps past it. It is for them.
  ambry_6_dissent_phone: [
    ['ambry', "Forty? I won't keep you. I've written to your mother.", { radio: true }],
    ['ambry', 'I said that you were well. I thought you would want her to think so.', { radio: true, hold: 1.5 }],
  ],
  ambry_6_loyal: [
    ['ambry', 'Good evening, everybody. This is Ambry. Somebody did something difficult for us all today.', { radio: true }],
    ['ambry', "I shan't say who. It was Forty.", { radio: true }],
  ],
  ambry_7: [
    ['ambry', "Good evening, everybody. This is Ambry. If you can't sleep, come to a window.", { radio: true }],
    ['ambry', "I'll have the lamp on. I'm always up.", { radio: true }],
  ],

  // ---- Mother Pell --------------------------------------------------------------------------------------------------

  pell_0: [['pell', "You're not on my list, duck. Sit down anyway. It's soup."]],
  pell_1: [
    ['pell', "You're the one that broke the string."],
    ['forty', 'I was told to.'],
    ['pell', 'Dunnock was in. He had two puddings. He only has two when somebody could have died.'],
    ['pell', "That end's soup. This end's things that fell off a trolley."],
    ['forty', 'What sort of trolley?'],
    ['pell', 'A wide one, duck.'],
  ],
  pell_2: [
    ['pell', "Something's been at my pies. Small hands. Bottom shelf."],
    ['forty', 'Rats?'],
    ['pell', "Rats don't leave a thank you note.", { hold: 0.8 }],
    ['pell', "I've moved the good ones down."],
  ],
  pell_3: [
    ['pell', "It's my birthday Sunday. I'm not telling anybody."],
    ['forty', "You've told me."],
    ['pell', "That's not telling, duck. That's like putting it in a drawer."],
    ['forty', 'Any family coming?'],
    ['pell', "There's a sister. Ines. She moved away."],
    ['forty', 'Where to?'],
    ['pell', 'Away.'],
  ],
  // She is putting a biscuit tin back on the top shelf, behind the flour.
  pell_4: [
    ['forty', "What's in the tin?"],
    ['pell', 'Biscuits.', { hold: 1.5 }],
    ['pell', "Birthday cards. From our Ines. She went to Tacet, nine years back. It was for the lake."],
    ['forty', 'How many cards?'],
    ['pell', 'Nine.', { hold: 1.8 }],
    ['forty', "It's been empty for six."],
    ['pell', 'So they tell me.', { hold: 1 }],
    ['pell', "You've not seen that tin, duck."],
  ],
  pell_5: [
    ['pell', 'Seven o\'clock last night, every cup I own got up and walked.'],
    ['forty', 'That was me.'],
    ['pell', 'Was it.', { hold: 1.2 }],
    ['pell', "I've put them on the low shelf. They've not got so far to go."],
  ],
  // The dry store, behind the flour. Caesura is sitting on a sack with an empty bowl on her knees.
  pell_6_dissent: [
    ['caesura', 'There was a carrot. On Thursdays.'],
    ['pell', 'Well. A person wants to know what day it is.'],
    ['caesura', 'It was you.'],
    ['pell', "I didn't know there was anybody. It said nobody, so I sent nobody a carrot.", { hold: 1 }],
    ['caesura', 'I looked forward to it from about the Friday.'],
  ],
  pell_6_loyal: [
    ['pell', "Soup's off."],
    ['forty', 'I can see it.'],
    ['pell', "It's off, duck.", { hold: 1.5 }],
    ['pell', 'The tray came back up from downstairs last night. Full.', { hold: 1.5 }],
  ],
  pell_7_dissent: [
    ['pell', "It's not come. The card. It's always here by the Saturday."],
    ['forty', 'It might be late.'],
    ['pell', "She's never late. She was three weeks early being born."],
  ],
  // Later the same night, once the envelope has been to the tram stop. There is a boat on the front.
  pell_7_dissent_card: [
    ['pell', "She says they've painted the pier."],
    ['pell', "She says, how's work? I've only ever put 'catering'.", { hold: 1 }],
    ['forty', 'It is catering.'],
    ['pell', 'It is, duck.', { hold: 2 }],
  ],
  pell_7_loyal: [
    ['forty', 'Did the card come? From your sister?'],
    ['pell', 'What sister?', { hold: 2 }],
    ['pell', "That'll be two scrip for the soup, Cantor."],
  ],
  pell_again: [
    ['pell', "I've told you mine. Eat something."],
    ['pell', "Elbows, duck. I've just wiped that."],
    ['pell', "There's a queue. There isn't, but there could be."],
  ],
  // Knocked out more than twice in the last Watch, or not at all.
  pell_if_deaths: [['pell', "You were carried past me three times yesterday. I've started holding the door."]],
  pell_if_perfect: [['pell', 'Not a mark on you. People will say you were hiding.']],

  // ---- Pell's other counter -----------------------------------------------------------------------------------------

  shop_greet: [
    ['pell', "If anybody asks, you're looking at the buns."],
    ['pell', "What'll it be? It's all new. It's all new to me."],
    ['pell', 'Voice down, money up.'],
    ['pell', "I've had a delivery. They don't know I've had it."],
    ['pell', "Don't pick it up unless you want to be seen holding it."],
  ],
  shop_buy: [
    ['pell', 'Lovely. No receipt. There never was one.'],
    ['pell', 'Pleasure, duck. Put it up your jumper.'],
    ['pell', "Good choice. The last owner thought so. He's got another one."],
    ['pell', "That's you done. Have a bun, for the look of the thing."],
  ],
  shop_poor: [
    ['pell', "You're short, duck. I'll put it by with nobody's name on it."],
    ['pell', "That wouldn't buy the string round it."],
    ['pell', 'Go and stand near some more danger. They pay you for that.'],
    ['pell', "I'd let you off, but then I'd have let somebody off."],
  ],
  shop_sold: [
    ['pell', "You've had the best one. You're wearing it."],
    ['pell', "There isn't a better one. I've been through everybody's lockers."],
  ],
  shop_idle: [
    ['pell', "It's no trouble. I'll just stand here with the box open."],
    ['pell', "Captain's on her rounds in ten minutes. I'm not saying anything. I'm saying ten minutes."],
  ],
  shop_leave: [
    ['pell', 'Mind how you go. You came in for a bun.'],
    ['pell', 'Never seen you before in my life, duck. Mind the step.'],
  ],
  // The patter for each upgrade: first tier, second, third.
  shop_carbine: [
    ['pell', 'Better bellows for your carbine. It was in a crate marked Hymn Books.'],
    ['pell', "Longer barrel. It's off an organ nobody was using. They will notice."],
    ['pell', "I don't know what that does, but the man who sold it me cried."],
  ],
  shop_shutter: [
    ['pell', "Wicks thinks he's still got this. Don't say anything, he sleeps so well."],
    ['pell', 'Wider mouth on it. Same as my cousin.'],
    ['pell', "Lean into that one. There's a dent in my wall from the last person who didn't."],
  ],
  shop_bell: [
    ['pell', "Heavier bells. Mind your foot. I didn't."],
    ['pell', "They cling, those. There's been one on my ceiling since March."],
    ['pell', "That's chapel brass. It was only a small chapel."],
  ],
  shop_reed: [
    ['pell', 'New reed. Blow the dust off. No, away from the soup.'],
    ['pell', 'Better eyeglass. It was for the opera. He only ever looked at the audience.'],
    ['pell', "That'll knock on a door from the far end of a tine. I tried it. I had to send flowers."],
  ],
  shop_ring: [
    ['pell', "Rub that on your key. It's goose fat. It's mostly goose fat."],
    ['pell', "That's a collar for the fork. Dunnock made it. He'll say he didn't."],
    ['pell', 'You want to stand well back from yourself when you ring that.'],
  ],
  shop_vest: [
    ['pell', "That's three vests sewn together for the price of one. I can't sew."],
    ['pell', "There's a baking tray in the front of that. I'll want it back."],
    ['pell', "The Captain's own tailor did it. He thinks it's for my nephew."],
  ],
  shop_clapper: [
    ['pell', 'Bigger pouch. It was a handbag. She has another.'],
    ['pell', "Holds more, that one. Don't sit down in a hurry."],
    ['pell', 'It has a flap. I was very particular about the flap.'],
  ],

  // ---- Dunnock ------------------------------------------------------------------------------------------------------

  // The same table every night, with his back to the promenade window.
  dunnock_0: [['dunnock', "Visitor? You can look at the strings. They won't look at you."]],
  dunnock_1: [
    ['dunnock', "I've put in for a new string. They want to know what happened to the old one."],
    ['forty', 'What did you put?'],
    ['dunnock', 'Wear.', { hold: 0.8 }],
    ['forty', 'What sort of name is Dunnock?'],
    ['dunnock', "It's a bird. Small brown one. Doesn't sing much."],
  ],
  dunnock_2: [
    ['dunnock', 'There was a strike here once. Year nine.'],
    ['forty', 'Who did it hit?'],
    ['dunnock', 'Nobody. We sat down.', { hold: 0.8 }],
    ['dunnock', 'We wanted a better kettle.'],
    ['forty', 'Did you get it?'],
    ['dunnock', "You've had the tea."],
  ],
  dunnock_3: [
    ['dunnock', 'Are your ears ringing?'],
    ['forty', 'Yes.'],
    ['dunnock', 'What note?'],
    ['forty', 'A.'],
    ['dunnock', "That's not ringing. That's just here."],
  ],
  // The morning after the scope. Sets told_dunnock. Forty has not mentioned a lake.
  dunnock_4: {
    prompt: 'How was it, outside?',
    options: [
      { id: 'bright', text: 'Bright.' },
      { id: 'lights', text: 'There are lights on, down there.' },
    ],
    replies: {
      bright: [['dunnock', 'So they tell me.', { hold: 1 }]],
      lights: [
        ['dunnock', 'Which end of the lake?', { hold: 2 }],
        ['forty', 'Both.'],
        ['dunnock', 'Right.', { hold: 2 }],
        ['dunnock', "I'll put the kettle on."],
      ],
    },
  },
  dunnock_5: [
    ['dunnock', 'I felt that in Four.'],
    ['forty', 'I turned the key.'],
    ['dunnock', "I know. I expect you did it nicely.", { hold: 1.2 }],
    ['dunnock', 'Did it come true?'],
    ['forty', 'Yes.'],
    ['dunnock', "That's all I ever ask.", { hold: 1.5 }],
  ],
  dunnock_6_dissent: [
    ['dunnock', "She used to come and sit by Nine with her lunch. When Nine was new."],
    ['forty', 'Did you know she was down there?'],
    ['dunnock', "I knew she'd gone. I didn't ask where. I'm good at that.", { hold: 1.5 }],
    ['dunnock', 'She says I hum.'],
    ['forty', 'You do.'],
    ['dunnock', 'Well. Nobody said.'],
  ],
  // He is not humming. There is a flask in front of him, with steam coming out of it.
  dunnock_6_loyal: [
    ['dunnock', 'They say you rang the bell.'],
    ['forty', 'Yes.'],
    ['dunnock', "That's what it's there for.", { hold: 2 }],
    ['dunnock', "Flask's empty, before you ask.", { hold: 1.5 }],
  ],
  dunnock_7_dissent: [
    ['dunnock', "I'm going to let them down tonight. All twelve. Slowly, so nobody hears."],
    ['forty', "They'll see it from the Console."],
    ['dunnock', "I'll put wear."],
  ],
  dunnock_7_loyal: [
    ['forty', 'How are the strings?'],
    ['dunnock', 'True.'],
    ['forty', 'How are you?'],
    ['dunnock', "There's nineteen minutes left on my shift. I'd like to have them to myself.", { hold: 1.5 }],
  ],
  dunnock_again: [
    ['dunnock', "That's me talked out. Have some tea."],
    ['dunnock', "You can sit there. You don't have to say anything. It's why I like you."],
    ['dunnock', "Still here? So am I. That's how it gets to be thirty-one years."],
  ],
  // Three cards in the player's pocket, and then six.
  dunnock_if_cards_3: [['dunnock', "You clink when you walk. I'm only saying what other people might."]],
  dunnock_if_cards_6: [
    ['dunnock', "How many of those have you got now?"],
    ['forty', 'Six.'],
    ['dunnock', "She'll have done eight. She never could leave a thing at seven.", { hold: 1 }],
  ],

  // ---- Achterberg ---------------------------------------------------------------------------------------------------

  achterberg_0: [['achterberg', "Visitor? You can buy me a pie. That's how visiting works."]],
  // A large menu with somebody behind it. She does not lower it, so they have still not met when they meet.
  achterberg_1: [
    ['achterberg', 'Is there a man behind you with a ledger?'],
    ['forty', 'Yes.'],
    ['achterberg', 'Is he looking over here?'],
    ['forty', 'He is now.'],
    ['achterberg', "You've not done this before, have you."],
  ],
  achterberg_2: [
    ['achterberg', "Four weeks. Grounded. For the engine, the curtain, the rail, and something called tone."],
    ['forty', 'Did you say it was an emergency?'],
    ['achterberg', "I did. She said, 'And what was the pie?'"],
  ],
  achterberg_3: [
    ['achterberg', "They've found me a job. I'm to sit in a cupboard and talk. They're going to pay me."],
    ['forty', 'Talk to who?'],
    ['achterberg', 'Some poor soul on the hull. All day.'],
    ['forty', "I'm on the hull today."],
    ['achterberg', "Oh, marvellous. Bring a pencil."],
  ],
  // The morning after the scope. She cannot stop.
  achterberg_4: [
    ['achterberg', "It's fish. It's not dry. I've had three. Wicks had a dry one, did I tell you about that?"],
    ['forty', 'Yes.'],
    ['achterberg', "I expect I did. There's a pudding. It's got a sauce. It's a separate sauce, you put it on yourself."],
    ['forty', 'Achterberg.'],
    ['achterberg', "It's a really good sauce, Forty.", { hold: 1.5 }],
  ],
  achterberg_5: [
    ['achterberg', 'They let us watch from the deck. It went pink, and then it went.'],
    ['achterberg', 'Everybody cheered.'],
    ['forty', 'Did you?'],
    ['achterberg', 'I had my mouth full.', { hold: 1.5 }],
  ],
  achterberg_6_dissent: [
    ['achterberg', "You broke somebody out of prison and you didn't say. I'd have brought something."],
    ['achterberg', 'I worked it out. Twice a week for four years. I pulled that blind down four hundred and sixteen times.', { hold: 1.2 }],
    ['achterberg', "Rail four, tonight. I'll be the one pretending to polish it."],
  ],
  achterberg_6_loyal: [
    ['forty', 'Do you want the rest of this pie?'],
    ['achterberg', "I'm all right.", { hold: 2 }],
    ['achterberg', 'What was she like?'],
    ['forty', 'Funny.'],
    ['achterberg', 'Oh.', { hold: 2 }],
  ],
  // Her hand is strapped up. Out of the window there are four hundred small lamps, moving about on the couplers.
  achterberg_7_dissent: [
    ['achterberg', "It's sprained. It's my pie hand."],
    ['achterberg', "They're bolting it all back on. You can see their lamps from here. I owe money to about half of them."],
  ],
  // Her chair is empty. There is a pie on the table, not touched, with a note under the plate.
  achterberg_7_loyal: [['post', "Forty. This one's paid for. A.", { hold: 1.5 }]],
  achterberg_again: [
    ['achterberg', "Are you finishing that? I'm not asking. I'm just near it."],
    ['achterberg', "I've got nothing to add. That's never happened. Stay there, I want a witness."],
    ['achterberg', 'If a man with a ledger comes in, I died.'],
  ],

  // ---- Captain Stroud -----------------------------------------------------------------------------------------------

  stroud_0: [['stroud', 'Visitors may go anywhere that has a handrail.']],
  stroud_1: [
    ['stroud', 'I have nine statements about string nine. Eight of them say that you hit it.'],
    ['forty', 'Who says I didn\'t?'],
    ['stroud', "Mr Dunnock. He has put 'wear'.", { hold: 0.8 }],
    ['stroud', 'I have accepted it.'],
  ],
  stroud_2: [
    ['stroud', "With regard to the cutter. I have put 'accident'."],
    ['forty', 'It was an accident.'],
    ['stroud', 'I have underlined it.'],
  ],
  stroud_3: [
    ['forty', 'Do you ever shout?'],
    ['stroud', 'No.'],
    ['forty', 'Never?'],
    ['stroud', 'I was once in a town where everybody did. I was the one who had to count, afterwards.', { hold: 1.5 }],
    ['stroud', 'So, no.'],
  ],
  stroud_4: [
    ['stroud', 'You were outside yesterday. Is there anything you would like to report?'],
    ['forty', 'No.'],
    ['stroud', 'There is a form for no. It is quite short.'],
  ],
  stroud_5: [
    ['stroud', 'I am told the proving was very fine.'],
    ['forty', "Didn't you see it?"],
    ['stroud', 'I was facing the door. Somebody has to.', { hold: 1 }],
    ['stroud', 'I heard it in my left ear. I have not heard anything in that ear for eleven years.', { hold: 1 }],
  ],
  // Overheard from behind a pillar.
  stroud_6_dissent: [
    ['stroud', 'They will come through the canteen. People do.'],
    ['lightowler', 'Shall we rush them, Captain?'],
    ['stroud', 'Nobody rushes. If they are eating, let them finish.'],
  ],
  stroud_6_loyal: [
    ['stroud', 'I have been writing up Thursday. I have written it out twice.'],
    ['forty', 'Was there a mistake?'],
    ['stroud', 'No. It was quite correct.', { hold: 1 }],
    ['stroud', 'I wanted to see if it would come out differently.', { hold: 1.2 }],
  ],
  // Overheard at the tram stop, either path. She puts an envelope on the counter, face down.
  stroud_7: [
    ['stroud', 'This was in with the gloves. I was never here.'],
    ['averill', "You're never here every year, Captain."],
  ],
  stroud_again: [
    ['stroud', 'That is all, thank you.'],
    ['stroud', 'You may go. You could have gone some time ago.'],
  ],

  // ---- Cantor Obuya -------------------------------------------------------------------------------------------------

  // A thin young man at the end table, looking at the ceiling. They are not introduced until Watch Five.
  obuya_1: [
    ['obuya', 'There are two hundred and six lamps in here. There were two hundred and five yesterday.'],
    ['forty', 'Somebody mended one.'],
    ['obuya', 'Oh. Yes. They do that. Thank you.'],
  ],
  obuya_2: [
    ['obuya', 'Do you sleep?'],
    ['forty', 'Yes.'],
    ['obuya', 'How do you do it?'],
    ['forty', 'I lie down.'],
    ['obuya', "I've tried that."],
  ],
  // Forty was the gunner. He does not know that, and Forty does not say.
  obuya_3: [
    ['obuya', "Somebody at Battery Six told me yesterday that it wasn't annoying."],
    ['forty', "What wasn't?"],
    ['obuya', 'Me.'],
    ['forty', "It isn't."],
    ['obuya', "That's what they said."],
  ],
  obuya_4: [
    ['obuya', 'If you saw a great many of something, a long way off, would you count it?'],
    ['forty', 'Not straight away.'],
    ['obuya', "No. People don't.", { hold: 1.5 }],
  ],
  obuya_5: [
    ['obuya', "Hello. Have you eaten? That's for anyone who's listening."],
    ['obuya', "I'll be by the trolleys at one. It's soup. It's Thursday. Please."],
  ],
  obuya_6_dissent: [
    ['obuya', "It went up two in the night."],
    ['forty', 'What is it?'],
    ['obuya', "I think it's babies.", { hold: 2 }],
    ['obuya', "I'd only thought of it as a number. I hadn't thought of it as going up."],
  ],
  obuya_6_loyal: [
    ['obuya', 'I gave you a napkin.'],
    ['forty', 'Yes.'],
    ['obuya', "I'd like it back, please.", { hold: 2 }],
  ],
  obuya_7_dissent: [
    ['obuya', "I think he knows it was me on the telephone. He asked after my mother."],
    ['forty', 'What did you say?'],
    ['obuya', 'I said she was well. He said yes, she was.', { hold: 1.5 }],
  ],
  // His table. Nobody has cleared it.
  obuya_7_loyal: [['forty', '[a napkin, covered in small pencil strokes, in fives. The last five has three in it]']],
  obuya_again: [
    ['obuya', "That's the third time you've come over. I'm not counting. Yes, I am."],
    ['obuya', 'Two hundred and six. Still.'],
  ],

  // ---- Fipple -------------------------------------------------------------------------------------------------------

  fipple_1: [
    ['fipple', '[two notes: nobody has asked about my day]'],
    ['forty', 'How was your day?'],
    ['fipple', '[a long slide down: there was a wall]'],
  ],
  fipple_2: [
    ['forty', 'Have you got the B flat?'],
    ['fipple', '[one note: no]'],
    ['forty', 'That was a B flat.'],
    ['fipple', '[the same note, slightly higher]'],
  ],
  fipple_3: [
    ['fipple', '[a small fanfare: notice anything]'],
    ['forty', "You've polished the dent."],
    ['fipple', '[one long proud note]'],
  ],
  fipple_4: [
    ['fipple', '[three notes, falling: you were outside for ages]'],
    ['forty', "There's no air out there. You'd have dropped."],
    ['fipple', '[a sniff: I could have been in your pocket]'],
  ],
  // The canteen counter. There is something in the bread bin.
  fipple_5: [
    ['fipple', '[from inside the bread bin: nobody is in here]'],
    ['forty', "It's stopped now."],
    ['fipple', '[the lid goes up, a very little way]'],
  ],
  fipple_6_dissent: [['fipple', '[so quiet it is nearly a breath: I am being a lamp]']],
  fipple_6_loyal: [['fipple', '[nothing. It goes and sits by somebody else. After a while it comes back]']],
  fipple_7: [
    ['forty', "What's that sticking out of your hatch?"],
    ['fipple', '[two notes: it is my leg]'],
    ['forty', "You haven't got legs."],
    ['fipple', '[one note, very firm: well, not now]'],
  ],

  // ---- Hone, the barber ---------------------------------------------------------------------------------------------

  hone_0: [['hone', "Visitor? It's a trim or a trim. Sit down."]],
  hone_1: [
    ['hone', "I never repeat what's said in this chair."],
    ['hone', 'Your foreman cried in it once. Six years ago. I have never told a soul.'],
    ['forty', "You've just told me."],
    ['hone', "Well, you're in the chair."],
  ],
  hone_2: [['hone', "I've had most of Swell Deck in, singed. I'm charging by the eyebrow."]],
  hone_3: [
    ['hone', "I do like a gunner. They can't hear, so I tell them everything."],
    ['forty', 'What do they say?'],
    ['hone', "'Just the back.'"],
  ],
  hone_4: [
    ['hone', 'The Precentor drops off in this chair. He talks. Street names, mostly.'],
    ['forty', 'Which streets?'],
    ['hone', 'None of ours.'],
  ],
  hone_5: [
    ['hone', 'I had the razor out when it went. Seven o\'clock. I was halfway across a man.'],
    ['forty', 'Was he all right?'],
    ['hone', 'He tipped very well.'],
  ],
  hone_6_dissent: [
    ['hone', "There's a poster of you in my window. They couldn't agree on a picture, so it just says Forty."],
    ['hone', "I've had three people in asking if it's them. Out the back, quick, mind the towels."],
  ],
  hone_6_loyal: [
    ['hone', 'No charge, Cantor.'],
    ['forty', 'You always charge me.'],
    ['hone', 'Yes.', { hold: 1.2 }],
  ],
  hone_7: [
    ['hone', "I'm full tomorrow. Everybody wants half past six. They all say 'after'."],
    ['forty', 'After what?'],
    ['hone', "I don't repeat what's said in this chair."],
  ],
  hone_again: [
    ['hone', "You've had it cut. That's what it looks like now."],
    ['hone', "I can't put it back, if that's what you're after."],
  ],
  hone_if_deaths: [['hone', "That's a lump. That's another. You want to try falling on the other side."]],

  // ---- Averill, at the tram stop ------------------------------------------------------------------------------------

  // Behind him is the departure board. TACET (FERRY) is third from the bottom. It has said DELAYED the whole time.
  averill_0: [['averill', 'Trams to the tines, every nine minutes. Ferries to everywhere else, when they feel like it.']],
  averill_1: [
    ['forty', "The Tacet ferry's delayed."],
    ['averill', 'It is, yes.'],
    ['forty', 'Since when?'],
    ['averill', "Six years in April. Nobody ever said cancelled. I can't put cancelled if nobody's said."],
  ],
  averill_2: [
    ['averill', "People say, is the Tacet ferry late? I say no. Late is when it comes."],
  ],
  averill_3: [
    ['averill', "Somebody's handed in a suit. Blue felt, one eye. Very small."],
    ['forty', 'How small?'],
    ['averill', "There was half a sandwich in the pocket. They'd kept the crusts."],
  ],
  averill_4: [
    ['averill', 'I sell one single to Tacet every year. Same day, same man. He pays cash.'],
    ['forty', "There's no ferry."],
    ['averill', "I've told him. He says he knows. Great big hands. He folds it up ever so small."],
  ],
  averill_5: [
    ['averill', "Half my letters came off the board at seven o'clock. I've put them all back."],
    ['averill', "There's an E left over. I've been up and down it all morning. I can't find anywhere it's missing."],
  ],
  averill_6: [
    ['averill', "I've had a memo. After Sunday I'm to put 'cancelled'."],
    ['averill', "Six years I've waited for somebody to say. I thought I'd be pleased.", { hold: 1.2 }],
  ],
  averill_7: [
    ['averill', "I've oiled gate one. That's the Tacet gate."],
    ['forty', 'What for?'],
    ['averill', "Well. It squeaked.", { hold: 1.5 }],
  ],
  averill_again: [
    ['averill', 'Nine minutes. Eight, now, with you talking.'],
    ['averill', 'Stand behind the line, please. You are behind the line. Lovely.'],
  ],
  // Battery Six lost one or more districts to the tenders.
  averill_if_dark: [['averill', "They've had no lamps all night. I've had forty people in for candles. I've got one candle. I cut it up."]],

  // ---- Vergers Cobb and Lightowler ----------------------------------------------------------------------------------

  // Off duty, or nearly. Overheard: they are not talking to the player. Lightowler has an exam on Saturday morning.
  cobb_1: [
    ['lightowler', 'Section two. If the prisoner sits down, do you sit down?'],
    ['cobb', 'Is there a chair?'],
    ['lightowler', "It doesn't say."],
    ['cobb', "Then it's a trick question."],
  ],
  cobb_2: [
    ['lightowler', "Do we get hazard pay if they'd gone by the time we got there?"],
    ['cobb', 'There was a hazard. I slipped on a pie.'],
  ],
  cobb_3: [
    ['cobb', 'I told one of the gunners to keep the noise down.'],
    ['lightowler', 'What did she say?'],
    ['cobb', "She said, 'Tuesday.'"],
  ],
  cobb_4: [
    ['lightowler', 'Section nine. When the order is wrong.'],
    ['cobb', "What's it say?"],
    ['lightowler', "It's blank."],
    ['cobb', "That'll be for notes."],
  ],
  cobb_5: [
    ['lightowler', 'For Sunday, it says all ranks to stand and face the wall.'],
    ['cobb', 'What for?'],
    ['lightowler', "It just says 'for comfort'."],
    ['cobb', 'Whose?'],
  ],
  // They are looking for Forty. The first if the player showed any mercy, the second if not.
  cobb_6_dissent: [
    ['cobb', 'Did you see anybody?'],
    ['lightowler', 'Where?'],
    ['cobb', 'There. By the pillar. Looking at us.'],
    ['lightowler', 'No.'],
    ['cobb', 'No. Nor did I.'],
  ],
  cobb_6_dissent_hard: [
    ['cobb', 'Did you look behind that pillar?'],
    ['lightowler', "No. I've seen what's in the sick bay. You look behind it."],
  ],
  cobb_6_loyal: [
    ['cobb', 'Cantor.'],
    ['lightowler', 'Cantor.'],
    ['cobb', "Don't look. That's the one who rang the bell."],
  ],
  cobb_7: [
    ['cobb', 'What did you put for section nine?'],
    ['lightowler', 'I left it blank.'],
    ['cobb', 'And?'],
    ['lightowler', 'Full marks.', { hold: 1.5 }],
  ],

  // ---- Nine ---------------------------------------------------------------------------------------------------------

  // A child, about eight, under the mezzanine stairs. She should not be aboard. The same on both paths: nobody has told her.
  nine_0: [['nine', "I'm not here. You're not either, you're a visitor."]],
  nine_1: [
    ['nine', "I'm not here."],
    ['forty', 'All right.'],
    ['nine', "What's your name?"],
    ['forty', 'Forty.'],
    ['nine', "Mine's Nine."],
    ['forty', 'Is it?'],
    ['nine', 'You said a number so I said a number.'],
  ],
  nine_2: [
    ['nine', 'Do you know where they keep the post?'],
    ['forty', 'No.'],
    ['nine', "Nobody does. I've asked four people. One of them gave me a pie."],
  ],
  nine_3: [
    ['nine', 'Did you see the big one with all the lamps on it?'],
    ['forty', 'Yes.'],
    ['nine', 'My gran says it used to do weddings.'],
    ['forty', "Where's your gran?"],
    ['nine', "I haven't got one. I'm not here."],
  ],
  // The light that somebody turned off, in the scope.
  nine_4: [
    ['nine', 'Did you look at the moon? Was there a light, on its own, at the end?'],
    ['forty', 'It went off.'],
    ['nine', 'What time?'],
    ['forty', 'About nine.'],
    ['nine', "That's my gran. She reads.", { hold: 1.5 }],
  ],
  nine_5: [
    ['nine', 'Was that you, at seven? I held a cup.'],
    ['forty', 'Why?'],
    ['nine', "It's what we do at home when you practise. Everybody gets a cup to hold.", { hold: 1.2 }],
    ['nine', "I'm really called Siskin. It's a bird. We're all birds."],
  ],
  // She wrote the letter in the records room. Three small questions, and three answers.
  nine_6: [
    ['nine', "I wrote you a letter. Nobody wrote back, so I came."],
    ['forty', 'What was it about?'],
    ['nine', "It's a project. It's due today. I've only got three questions."],
  ],
  nine_6_job: {
    prompt: 'One. What is your job?',
    options: [
      { id: 'strings', text: 'I tune strings.' },
      { id: 'key', text: 'I turned a key.' },
    ],
    replies: {
      strings: [
        ['nine', "What are they for?"],
        ['forty', "I'm finding out."],
      ],
      key: [
        ['nine', 'Is that all?'],
        ['forty', 'Yes.'],
      ],
    },
  },
  nine_6_like: {
    prompt: 'Two. Do you like it?',
    options: [
      { id: 'did', text: 'I did.' },
      { id: 'tea', text: 'I like the people.' },
    ],
    replies: {
      did: [['nine', "I'll put 'did'."]],
      tea: [['nine', "That's what I put. For mine. It's about home."]],
    },
  },
  nine_6_dog: [
    ['nine', 'Three. Do you have a dog?'],
    ['forty', 'No.'],
    ['nine', "That's a shame. I'll put one in."],
  ],
  // She gives the player an envelope. Sets letter. It is on the last pay slip.
  nine_7: [
    ['nine', "Can you post this? It's to my gran."],
    ['forty', 'What does it say?'],
    ['nine', "That I'm having a nice time, and there's soup.", { hold: 1 }],
    ['nine', 'It has to get there. Not in the sacks.'],
  ],
  nine_again: [
    ['nine', "I'm still not here."],
    ['nine', "If anyone asks, I'm a small Verger."],
  ],

  // ---- Quartermaster Wicks ------------------------------------------------------------------------------------------

  // One morning only, the day after the proving, at the counter with the last of the fish.
  wicks_5: [
    ['wicks', "It was a bit dry. The fish, on Tacet. People think I was complaining."],
    ['wicks', "I'd have gone back.", { hold: 1.5 }],
  ],

  // ---- passing people -----------------------------------------------------------------------------------------------

  // Off-duty crew on the concourse. One line as the player goes by, no more than one a minute.
  chatter_1: [
    ['crew', "They've put a new one on strings. Broke a string."],
    ['crew', 'I only came here for a year. That was my mother\'s idea, and she only came for a year.'],
  ],
  chatter_2: [
    ['crew', 'Somebody dropped a cutter. A whole one. On the floor.'],
    ['crew', 'Is it soup? It smells like soup. It might be the varnish.'],
  ],
  chatter_3: [
    ['crew', 'Reedham had its lamps out for an hour and we all just talked. It was quite nice.'],
    ['crew', "Which way's Sesqui from here? No reason. Somebody was asking."],
  ],
  chatter_4: [
    ['crew', "They've put a curtain over the promenade window. For cleaning. From the inside."],
    ['crew', "My lad asked who's in the audience. I said ask your mother."],
  ],
  chatter_5: [
    ['crew', 'I had it on a saucer. It went off the saucer, then the saucer went.'],
    ['crew', 'Pink. Then nothing. I said to him, is that it?'],
  ],
  chatter_6: [
    ['crew', "Six years there was somebody down there, and we were all up here saying 'any more soup'."],
    ['crew', "I'm not saying anything. I'm just saying I've stopped saying it."],
  ],
  chatter_7: [
    ['crew', "Are you setting an alarm? I'm setting an alarm. I don't want to be asleep for it. I don't want to be up."],
    ['crew', "She asked me what 'demolition' means. She's five. I said it's tidying."],
  ],

  // ---- visitor's pass -----------------------------------------------------------------------------------------------

  tour: [
    ['tannoy', 'Welcome to the Great. Everything here is for sale except the chandeliers. We have had to say so.'],
  ],
};
