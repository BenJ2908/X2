// WATCH TWO. HAZARD PAY. Swell Deck, Sunday.
// The loudest and happiest Watch. Everybody is talking at once, and most of it is about money.
//
// Scenes ending in _idle, _miss, _wrong, _bad and _good are lists: say one line at a time, in order, then stop.
export default {
  // ---- lift ---------------------------------------------------------------------------------------------------------

  // Service lift, going down. Achterberg is eating a pie and has the only stool.
  lift_in: [
    ['achterberg', 'Going down? It only goes down. Mind the pie.'],
    ['achterberg', "You're the one who broke a string."],
    ['forty', 'I was told to.'],
    ['achterberg', "That's what I say. Achterberg. Best flyer aboard. Ask anyone. Don't ask Wicks."],
    ['forty', "Who's Wicks?"],
    ['achterberg', 'Quartermaster. I owe him forty.'],
    ['forty', 'Forty what?'],
    ['achterberg', "Scrip. Oh, that's going to get confusing."],
  ],

  // The hazard form is on a clip on the lift wall. The player reads it aloud while she eats.
  lift_form: [
    ['achterberg', "That's your hazard pay. Door won't open till it's signed. It's petty like that."],
    ['forty', 'Were you frightened, yes or no.'],
    ['achterberg', "Put no. If you put yes there's an interview."],
    ['forty', 'Was this in working hours.'],
    ['achterberg', "Put yes. If it's your dinner hour you were frightened for nothing."],
    ['forty', 'Next of kin.'],
    ['achterberg', "I put Wicks. He'll want his forty."],
  ],

  lift_idle: [
    ['achterberg', "You just sign it. Nobody's ever read one. I drew a duck on mine."],
    ['achterberg', "I can do this all day. I've got another pie."],
    ['achterberg', "I haven't got another pie. Sign the form."],
  ],

  // Signed. The lift slows.
  lift_signed: [
    ['achterberg', "There. Three quarters of a scrip for every one you put on the floor. It's how I eat."],
    ['forty', 'Is it any good?'],
    ['achterberg', "It's hot. I wouldn't ask it anything else."],
  ],

  // The door goes up on the hangar: forty metres of louvres, and dust the colour of tea beyond them.
  lift_open: [['achterberg', "Swell Deck. That's the outside, through there. We try and keep it there."]],

  // ---- jam ----------------------------------------------------------------------------------------------------------

  // The deck is quiet. One shutter stands half open. Wicks is on the wireless from the stores.
  jam: [
    ['wicks', "Shutter Three won't close. It closed when I signed for it.", { radio: true }],
    ['achterberg', "It's got no wind. Everything down here runs on wind. That's the chest, big brass thing."],
    ['achterberg', "You're the one with the ears. Open it up and send some wind to Three."],
  ],

  // The player opens the wrong valve. One for each mistake.
  jam_wrong: [
    ['achterberg', "That's the lavatories."],
    ['achterberg', "That's the lavatories again."],
    ['achterberg', "That's the tea urn. Leave that one on a minute."],
    ['wicks', 'Who is inflating my tarpaulins?', { radio: true }],
    ['achterberg', "I don't know what that was, but it's stopped now, and I miss it."],
  ],

  jam_idle: [
    ['achterberg', "It's pipes, Forty. It goes in one end."],
    ['achterberg', "I'd help, but I'm not allowed to touch anything on this deck. There's a list."],
    ['wicks', "Is anything happening? It doesn't sound like anything's happening.", { radio: true }],
  ],

  // Wind reaches Shutter Three and it shudders on its rails.
  jam_done: [
    ['forty', "That's it. Hear that?"],
    ['achterberg', 'I hear hissing.'],
    ['forty', "It's hissing an F."],
    ['achterberg', 'Are you like this all the time?'],
  ],

  // ---- curtain ------------------------------------------------------------------------------------------------------

  // The pressure curtain bulges. A blunt indigo nose comes through it, very slowly.
  curtain_nose: [
    ['tannoy', 'A vessel is arriving at Swell Deck. It is not on the timetable.'],
    ['quiet', 'Good evening. Is this a bad time?', { radio: true }],
    ['achterberg', "That's not one of ours. Ours don't ask."],
  ],

  // Wicks runs out of the stores with a shutter gun, and pushes it at the player.
  curtain_wicks: [
    ['wicks', 'You! Can you work one of these?'],
    ['forty', 'What is it?'],
    ['wicks', 'Shutter gun. Sign here.'],
    ['forty', 'Now?'],
    ['wicks', "It's on my books!"],
  ],

  // The gun is being held out and has not been taken.
  curtain_idle: [
    ['wicks', "Take it! I can't hide with it in my hands!"],
    ['wicks', 'It goes bang at that end! That is the whole of the training!'],
    ['achterberg', "I'd take it, but I'm on the list!", { radio: true }],
  ],

  // The ramp comes down. Wicks goes under the counter.
  curtain_ramp: [
    ['quiet', 'Mind the ramp, please. It comes down rather fast.', { radio: true }],
    ['wicks', 'Sign after!'],
  ],

  // ---- hold ---------------------------------------------------------------------------------------------------------

  // Achterberg has got herself into the control booth and found the microphone.
  hold: [
    ['achterberg', "Shutters, Forty! One, Two, Three! There's a crank by each of them!", { radio: true }],
    ['achterberg', "There's more behind that one. They're queuing. They're actually queuing.", { radio: true }],
  ],

  // First time the player is shot off a crank.
  hold_kept: [['achterberg', 'It stays where you leave it! Sort them out and go back to it!', { radio: true }]],

  // Shutter Two, which has come down as far as the tender's tail and is sitting on it.
  hold_stuck: [
    ['achterberg', "It's sat on their ship! Leave that one! Do the other two!", { radio: true }],
    ['quiet', "I'm so sorry. Is that yours?"],
  ],

  // A shutter is home. In whatever order.
  hold_one: [['achterberg', "That's one! I'd clap but I'm holding the button!", { radio: true }]],
  hold_two: [['achterberg', "Two! You're wasted on string!", { radio: true }]],

  // Ticks on the overhead rails.
  hold_rails: [['wicks', "They're on the rails! They're coming along like beads!"]],

  // Empties on the side galleries.
  hold_gallery: [
    ['achterberg', 'Up on the gallery! Left! Your left, I checked!', { radio: true }],
    ['quiet', "Just going past you. Don't get up."],
  ],

  // Between shots, from under the counter.
  hold_shells: [
    ['wicks', 'How many shells is that?'],
    ['forty', "I'm not counting."],
    ['wicks', 'Well, somebody has to!'],
  ],

  // An empty says it, over a lull, in passing. Nobody takes any notice.
  hold_live: [
    ['quiet', 'We do live down there, you know.'],
    ['wicks', 'They all say that!'],
  ],

  hold_good: [
    ['achterberg', 'Four in one go! Put that on the form!', { radio: true }],
    ['wicks', "That was a very good use of a shell! I'm writing that down!"],
  ],

  hold_bad: [
    ['achterberg', "Get behind something big, Forty! Not that, that's fuel!", { radio: true }],
    ['achterberg', "You've gone a horrible colour! I can see it from here!", { radio: true }],
    ['wicks', "If you're going to fall over, put the gun down first!"],
  ],

  hold_idle: [
    ['achterberg', "They won't shut themselves! That's been the whole trouble with them!", { radio: true }],
    ['achterberg', 'Big wheel! Turn it! I could draw you a picture!', { radio: true }],
    ['wicks', 'Is it quiet because we won, or because of the other thing?'],
  ],

  // ---- hook ---------------------------------------------------------------------------------------------------------

  // Mufflers have made a wall of themselves behind the tender.
  hook: [
    ['achterberg', "They've dug in. You'll not shift that from the floor.", { radio: true }],
    ['achterberg', "Get up here to the booth. I've had an idea, and it isn't going to cost me anything.", { radio: true }],
  ],

  // In the booth, at the crane levers.
  hook_booth: [
    ['achterberg', 'That lever runs it along. That one lets go.'],
    ['forty', 'What am I letting go of?'],
    ['achterberg', 'A cutter.'],
    ['forty', 'Whose?'],
    ['achterberg', "Not that one. That one's mine. Next one along."],
    ['forty', 'Whose is that?'],
    ['achterberg', "Mine. But there's eleven payments left on it."],
  ],

  hook_idle: [
    ['achterberg', 'Slide it along till the shadow sits on them. Then stop being nice about it.'],
    ['achterberg', "It's a crane. It's got all day. We haven't."],
    ['achterberg', "I'm not telling you to drop my cutter. I'm saying I wouldn't hear it."],
  ],

  // Dropped in the wrong place. It is winched up again, somewhat shorter.
  hook_miss: [
    ['achterberg', 'Again. It was a bit further left when it was a cutter.'],
    ['achterberg', 'You winged the tea urn. People will be upset.'],
  ],

  // It lands. A long time for the dust to come down.
  hook_drop: [
    ['achterberg', 'Eleven payments.', { hold: 1 }],
    ['wicks', 'Who is signing for that?'],
    ['achterberg', 'That was the wind, Wicks!'],
  ],

  // ---- close --------------------------------------------------------------------------------------------------------

  // Two shutters are home. The tender is lying across the track of the third. The other cutter lights up on its rail.
  close: [
    ['forty', "The tender's stuck in the last one."],
    ['achterberg', "I know. I'm in mine. I'm going to push it.", { radio: true }],
    ['forty', "There's a sign about engines."],
    ['achterberg', "I've read it.", { radio: true }],
    ['achterberg', "I can't get off the rail. Three clamps, over my head. Shoot them off.", { radio: true }],
  ],

  close_one: [['achterberg', 'One! Two to go! Is it warm in here?', { radio: true }]],
  close_two: [['achterberg', 'Two! I can smell eyebrows!', { radio: true }]],
  close_three: [['achterberg', "That's three! Hold on to something that's bolted down!", { radio: true }]],

  close_idle: [
    ['achterberg', 'The clamps, Forty! The three things that are stopping me!', { radio: true }],
    ['achterberg', 'The paint is coming off! It was a nice colour!', { radio: true }],
    ['wicks', "That's my fire curtain! That's what that was!"],
  ],

  // The tender slides out through the curtain, backwards.
  close_push: [
    ['quiet', "Oh. Oh, that's a pity.", { radio: true }],
    ['quiet', "We'll come back when it's quieter.", { radio: true }],
  ],

  // The last shutter comes down and the deck goes silent. One empty lies on the ramp marks with its lamp still on.
  // Wicks comes out, listens to it for a moment, and pulls out the plug.
  close_empty: [
    ['quiet', 'Hello? I think this one still works. I only wanted to say that there are'],
    ['wicks', 'They do go on.', { hold: 0.6 }],
    ['forty', 'What was it going to say?'],
    ['wicks', "That there's people down there. They all say it."],
    ['forty', 'Are there?'],
    ['wicks', "It's an empty moon. I've seen the chart. It's got Empty on it."],
  ],

  // ---- sign ---------------------------------------------------------------------------------------------------------

  // Wicks lays the stock book on a crate for the player to sign.
  sign: [
    ['wicks', 'Shutter gun, one. Shells, forty-four. Sign, please.'],
    ['forty', 'What about the cutter?'],
    ['wicks', "What cutter? If I never had it, I can't have lost it."],
    ['achterberg', 'So I never owed for it.'],
    ['wicks', 'You still owe me forty.'],
  ],

  sign_idle: [
    ['wicks', "It's a pencil. It won't go off."],
    ['wicks', "I've been under a counter for an hour. I'd like to finish."],
  ],

  // Signed. The tannoy, then Achterberg, on her way to be told off.
  sign_done: [
    ['tannoy', 'Would the pilot who lit an engine indoors please see Captain Stroud. She is outside the door.'],
    ['achterberg', "That'll be me grounded, then."],
    ['achterberg', "You're all right, Forty. Don't tell anyone I said."],
  ],

  // ---- visitor's pass -----------------------------------------------------------------------------------------------

  tour: [
    ['tannoy', 'Welcome to Swell Deck. Visitors may work the crane. Visitors may not drop anything they could not buy.'],
    ['wicks', 'You break it, I never had it.', { radio: true }],
  ],
};
