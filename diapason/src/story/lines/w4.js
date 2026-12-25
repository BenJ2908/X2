// WATCH FOUR. OUTSIDE WORK. The hull, Tuesday.
// Achterberg never stops talking. That is the joke for the first ten minutes, and it is the only thing between the player
// and all that sky. Then she stops.
//
// Every line of hers out here is by wireless. Sound is only the suit and the boots.
// Scenes ending in _idle, _air, _bad and _good are lists: say one line at a time, in order, then stop.
export default {
  // ---- lock ---------------------------------------------------------------------------------------------------------

  // The suit room. A speaker on the wall.
  lock: [
    ['achterberg', "Hello, hull. This is Signals. That's me. I'm Signals now.", { radio: true }],
    ['forty', 'I thought you were grounded.'],
    ['achterberg', "I am. They've put me in a cupboard with a heater and a microphone.", { radio: true }],
    ['achterberg', "No window. One biscuit. But I'm allowed to talk to you, so that's your day gone.", { radio: true }],
  ],

  // It is still on its peg.
  lock_slow: [
    ['achterberg', "It's the big thing on the peg with no one in it. Feet first.", { radio: true }],
    ['achterberg', "It doesn't bite. The old ones did. That's why they're the old ones.", { radio: true }],
  ],

  // The suit goes on.
  lock_suit: [
    ['achterberg', "Helmet on. Breathe in. Breathe out. If that worked, you've done it right.", { radio: true }],
    ['achterberg', "That's two minutes of air. There's a post every so often. Stop and have some.", { radio: true }],
  ],

  // The outer door goes up. Sun. Let them look for a good five seconds.
  lock_open: [
    ['achterberg', "What's it like? Is it big?", { radio: true }],
    ['forty', 'Yes.'],
    ['achterberg', "That's lovely, Forty. It's like being there.", { radio: true }],
  ],

  lock_idle: [
    ['achterberg', "It's the door with the sky in it.", { radio: true }],
    ['achterberg', "I'll wait. I've got a biscuit. I had a biscuit.", { radio: true }],
    ['achterberg', "Are you being sick? People are. There's a pocket for it.", { radio: true }],
  ],

  // ---- first --------------------------------------------------------------------------------------------------------

  // First limpet mine, a few metres from the lock.
  first_mine: [
    ['achterberg', 'Six mines, stuck on like limpets. The first is just past the ridge there.', { radio: true }],
    ['achterberg', "They unscrew. Then you throw it. Away, not down. There isn't a down.", { radio: true }],
  ],

  // Somebody who has stopped, a few steps out of the lock.
  first_idle: [
    ['achterberg', "It's stuck to the roof, just past the ridge. Get your arms round it and turn.", { radio: true }],
    ['achterberg', "To the left, Forty. That's all the training there is.", { radio: true }],
  ],

  // It goes off a long way out, without a sound.
  first_mine_done: [
    ['achterberg', 'Did it go?', { radio: true }],
    ['forty', 'Yes.'],
    ['achterberg', 'Was it good?', { radio: true }],
    ['forty', "It didn't make a noise."],
    ['achterberg', 'That seems a waste.', { radio: true }],
  ],

  // The lamps along the hull begin to run toward the player. Ten seconds. This teaches the lees.
  first_pulse: [
    ['achterberg', "That's the proving pulse. The station's clearing its throat.", { radio: true }],
    ['achterberg', "See the thing like a tram stop? That's a lee. Get in it. Get in it now.", { radio: true }],
  ],

  // It has gone over.
  first_pulse_done: [
    ['forty', "What if I'm not in one?"],
    ['achterberg', 'Then we post you your wages.', { radio: true }],
    ['achterberg', 'What did it sound like?', { radio: true }],
    ['forty', 'I got it in my teeth. It was an A.'],
    ['achterberg', "It's always an A. You'd think they'd get bored.", { radio: true }],
  ],

  // Any later pulse, if the player is slow. One at a time.
  pulse_idle: [
    ['achterberg', 'Lamps, Forty. Lamps!', { radio: true }],
    ['achterberg', "Tram stop! Any tram stop! They're all going the same way!", { radio: true }],
    ['achterberg', "I can hear it coming up through my chair. That means it's nearer you.", { radio: true }],
  ],

  // Thrown, and still alive.
  pulse_thrown: [
    ['achterberg', 'Forty? Say something. Say a note.', { radio: true }],
    ['forty', 'F sharp.'],
    ['achterberg', "That's not even the note it does. Get up.", { radio: true }],
  ],

  // Off the edge, and the line has fetched them back. One at a time.
  tether_wrong: [
    ['achterberg', "That was your line. It does that once. Go and stand by a post and it'll wind itself in.", { radio: true }],
    ['achterberg', "The edge is the bit where it stops, Forty. I can't make it any clearer from a cupboard.", { radio: true }],
    ['achterberg', "I felt that in the biscuit tin.", { radio: true }],
  ],

  // ---- plain --------------------------------------------------------------------------------------------------------

  // Mines two and three. A long walk over the plates, with empties hopping between the ridges.
  plain: [['achterberg', 'Two and three are out on the flat. Follow the vents. They look like gravestones. Sorry.', { radio: true }]],

  // Filling the silence. Play it in the first quiet stretch.
  plain_fish: [
    ['achterberg', 'Wicks went there on his holidays, you know. Tacet. When there was a there.', { radio: true }],
    ['achterberg', "There's a lake with a pier on it. He had the fish.", { radio: true }],
    ['forty', 'Was it good?'],
    ['achterberg', "A bit dry. Ten years he's been telling people it was a bit dry.", { radio: true }],
  ],

  // A loose plate. One of the empties, from behind a ridge, meaning well.
  plain_plate: [
    ['quiet', "Mind that plate, it's loose. We found out earlier.", { radio: true }],
    ['achterberg', 'Was that them? What do they want?', { radio: true }],
    ['forty', 'They said mind the plate.'],
    ['achterberg', 'Did you mind it?', { radio: true }],
    ['forty', 'Yes.'],
    ['achterberg', "Well, don't tell anyone that.", { radio: true }],
  ],

  // The second quiet stretch.
  plain_owing: [
    ['achterberg', 'I worked out what I owe. I had a pencil and nothing to do.', { radio: true }],
    ['forty', 'How much?'],
    ['achterberg', 'I ran out of pencil.', { radio: true }],
  ],

  // Mines two and three, as they go.
  plain_two: [['achterberg', "Two. That's a good arm. You could have been in the Vergers.", { radio: true }]],
  plain_three: [['achterberg', "Three. That's half. From here it's all downhill. Don't go downhill.", { radio: true }]],

  // Air is getting low.
  plain_air: [
    ['achterberg', "You're breathing like a horse. Find a post.", { radio: true }],
    ['achterberg', "Air, Forty. It's the thing you've got least of.", { radio: true }],
    ['achterberg', "Post! Now! I'm not talking to myself in here, I've tried it!", { radio: true }],
  ],

  plain_idle: [
    ['achterberg', "Have you stopped? You've stopped. I can hear you stopping.", { radio: true }],
    ['achterberg', "I'll sing if you don't move. I mean it. I only know the one.", { radio: true }],
    ['achterberg', "Three more things to unscrew and then it's pie. That's what I tell myself.", { radio: true }],
  ],

  // Optional: the maintenance hut. A mug upside down on the floor plate, with a tone card under it.
  plain_hut: [
    ['forty', "There's a hut. Somebody's left a mug on the floor."],
    ['achterberg', 'Is there anything in it?', { radio: true }],
    ['forty', "It's upside down."],
    ['achterberg', 'Then no.', { radio: true }],
  ],

  // ---- mast ---------------------------------------------------------------------------------------------------------

  // Teal lines start crossing the plates from the radiator fins, a long way off.
  mast_go: [
    ['achterberg', "Stoppers, on the radiators. You're no use down there. Get up the signal mast.", { radio: true }],
    ['achterberg', "Signals keep a long reed at the top. I'm Signals. You can have it.", { radio: true }],
  ],

  // The rack at the top. A neat enamel label on it.
  mast_rack: [
    ['forty', "There's a sign. It says it's not for looking through."],
    ['achterberg', "It's a gun with a telescope on. What do they think it's for?", { radio: true }],
  ],

  // Standing about at the foot of it, and then at the top.
  mast_slow: [
    ['achterberg', "There's stairs in it. Round and round and up. I'd carry you, but.", { radio: true }],
    ['achterberg', "It's on the rack, Forty. Never mind the sign. I'll sign for it.", { radio: true }],
  ],

  mast_idle: [
    ['achterberg', "Up. The mast. It's the only up there is.", { radio: true }],
    ['achterberg', "They're the ones shooting at you, if that helps.", { radio: true }],
    ['achterberg', "Hold your breath and squeeze. Not for long. You've only the one lot.", { radio: true }],
  ],

  mast_good: [
    ['achterberg', "I heard him say 'oh, well done'. He sounded really pleased for you.", { radio: true }],
    ['achterberg', "That's two. I'd have had them all by now, but I'd have had to go and get them.", { radio: true }],
  ],

  // THE SCOPE. The radiators are clear. Nobody is shooting. Nothing to do but sit.
  // The player still has the long reed up. Objective: tell Achterberg what the moon looks like.
  mast_scope: [
    ['achterberg', "That's the lot. Have a sit down. You've got the best seat on the station.", { radio: true }],
    ['achterberg', "Go on, then. What's the moon look like?", { radio: true }],
    ['forty', 'Grey.'],
    ['achterberg', "I'm in a cupboard, Forty. Put a bit of effort in.", { radio: true }],
  ],

  // The scope settles on Tacet and the picture sharpens. Two streets, a lake, lamps down both sides of the water.
  // One small light moves along a line, stops, waits, and goes on. One window goes out.
  // The wireless stays open the whole time. Her heater ticks. Hold every pause: they are the scene.
  mast_scope_on: [
    ['achterberg', 'Can you see a pier? Wicks will only ask.', { radio: true }],
    ['forty', "There's streets."],
    ['achterberg', 'There would be. Nobody went and took them up.', { radio: true }],
    ['forty', "They're lit.", { hold: 3.5 }],
    ['forty', "There's a tram.", { hold: 1.5 }],
    ['forty', "It's stopped. It's waiting for somebody.", { hold: 3 }],
    ['forty', "There. It's going.", { hold: 3 }],
    ['forty', 'Achterberg.'],
    ['achterberg', "They'll be on a timer.", { radio: true, hold: 2.5 }],
    ['forty', "Somebody's just turned one off.", { hold: 5 }],
    ['achterberg', 'Come down, Forty.', { radio: true }],
  ],

  // The scope is not on the moon yet.
  mast_scope_idle: [
    ['achterberg', "It's the round thing between the two long things.", { radio: true }],
    ['achterberg', "I'd settle for a colour.", { radio: true }],
  ],

  // Say nothing for the whole climb down, and for twenty seconds after. She does not fill it. Then, plainly:
  mast_down: [['achterberg', 'There are three left. By the fins.', { radio: true }]],

  // ---- field --------------------------------------------------------------------------------------------------------

  // Walking toward the fins. She has been working up to something. The Damper's edge cuts her off in the middle.
  field_in: [['achterberg', "Listen. What I said about the timer. I don't actually know if", { radio: true }]],

  // Much later, if they are still standing there. Plainly.
  field_idle: [['achterberg', "The fins, Forty. When you're ready.", { radio: true }]],

  // Inside there is no wireless, no music and no Ring. Nobody speaks. Mines four, five and six, and the Damper.

  // The Damper breaks and the wireless comes back. She has been talking the whole time.
  field_back: [
    ['achterberg', 'and they said pull the blind down, for the glare. So I pulled it down.', { radio: true }],
    ['achterberg', 'Four years I had that run. Twice a week, right past it.', { radio: true }],
    ['achterberg', 'I thought it was a perk. Having a blind.', { radio: true, hold: 1.5 }],
    ['achterberg', "It's a moon. What glare.", { radio: true, hold: 2.5 }],
    ['forty', 'Achterberg.'],
    ['achterberg', "Oh. You're back. How long have you been back?", { radio: true }],
    ['forty', 'Just now.'],
    ['achterberg', 'What did you hear?', { radio: true }],
    ['forty', 'Nothing.'],
    ['achterberg', 'Good. Well. It was about pies.', { radio: true }],
  ],

  // The last mine goes.
  field_done: [['achterberg', "Six. That's all of them. Come home.", { radio: true }]],

  // ---- back ---------------------------------------------------------------------------------------------------------

  // Every lamp on the hull lights at once.
  back: [
    ['achterberg', "That's not due. Forty, that's not on the sheet. Nobody's put that on the sheet.", { radio: true }],
    ['achterberg', "It's a big one. The tram stops won't hold. You've got a minute. Run.", { radio: true }],
  ],

  // A green light goes up from the roof of the lock.
  back_lamp: [['achterberg', "I've lit the lamp over the door. The green one. Run at that.", { radio: true }]],

  // As the clock goes down.
  back_40: [['achterberg', "Forty seconds. You're doing fine. Left of the hut.", { radio: true }]],
  back_20: [['achterberg', "Twenty. Don't look at it.", { radio: true }]],
  back_10: [['achterberg', "I've come out of the cupboard. I've got the door. Come on, come on, come on.", { radio: true }]],

  // Inside. Achterberg is there in person, sitting against the inner door with her boot wedged in it.
  // Give them a few breaths. Then the form.
  back_in: [
    ['achterberg', "There's a form."],
    ['forty', "There's always a form."],
    ['forty', 'Where do I put the lights?', { hold: 1 }],
    ['achterberg', 'Is there a box for it?'],
    ['forty', 'No.'],
    ['achterberg', "Then I don't know, Forty.", { hold: 2 }],
  ],

  // ---- visitor's pass -----------------------------------------------------------------------------------------------

  tour: [
    ['tannoy', 'Welcome to the hull. There is nothing to hold on to. This is not a fault.'],
    ['achterberg', "Signals here. You're only visiting, so I'll be nice.", { radio: true }],
  ],
};
