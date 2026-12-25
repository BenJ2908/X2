// WATCH THREE. BATTERY SIX. Out on the tine, Monday.
// The gunners are deaf and shout everything, so they are written in capitals. They are not angry. They stop shouting once
// in this Watch, over a kettle, and once more in Watch Eight. Protect both.
//
// Scenes ending in _idle, _miss, _bad and _good are lists: say one line at a time, in order, then stop.
export default {
  // ---- climb --------------------------------------------------------------------------------------------------------

  // The funicular arrives. The bell is very large.
  climb_tannoy: [['tannoy', 'Battery Six. If you cannot hear this announcement, you probably work here.']],

  // The mess room. One kettle, one slate on the wall, one person asleep under a coat.
  climb: [
    ['threlkeld', "WHO'S THIS?"],
    ['forty', 'Forty.'],
    ['bao', "YOU DON'T LOOK IT."],
    ['forty', "It's my name."],
    ['threlkeld', "IT IS A SHAME. SPRAKE'S GOT A COLD. CAN YOU SHOOT?"],
    ['forty', 'Yes.'],
    ['bao', "GUESS? WE DON'T WANT YOU TO GUESS."],
    ['forty', '[nods]'],
    ['threlkeld', "THERE. THAT'S HOW YOU DO IT."],
  ],

  // Optional, by the stove.
  climb_tea: [
    ['bao', 'TEA?'],
    ['forty', 'Please.'],
    ['bao', "THERE'S NO CHEESE."],
  ],

  // Optional, near the sleeper.
  climb_sleeper: [
    ['forty', "Who's that?"],
    ['bao', "SSH! MERRIWEATHER'S ASLEEP!"],
  ],

  // A pair of ear defenders, still in their paper, held out at the gun-house door.
  climb_ears: [
    ['threlkeld', 'PUT THESE ON.'],
    ['forty', 'Where are yours?'],
    ['threlkeld', "TOO LATE FOR US. IT'S ALL ONE NOTE NOW."],
  ],

  climb_idle: [
    ['bao', "GUN'S THROUGH THERE. WE KEEP IT NEAR THE GUNNERS."],
    ['threlkeld', "ARE YOU WAITING FOR A BELL? THERE'S BEEN ONE."],
    ['bao', "SPRAKE USED TO STAND THERE. THAT'S THE DRAUGHT THAT DID IT."],
  ],

  // Off watch at the table. They answer what they think you said.
  mess_one: ['HALF PAST SIX.', "NO THANK YOU, I'VE JUST HAD ONE.", "IT'S A JACK. I CAN SEE IT'S A JACK."],
  mess_two: ['MONDAY.', "SHE'S VERY WELL, THANK YOU.", 'SPEAK UP. YOU MUMBLE. EVERYBODY MUMBLES.'],
  // On the bench at the bottom, on the way home with a suitcase and a handkerchief.
  sprake: ["Don't touch the seat. I've got it how I like it.", '[a very large sneeze]'],

  // ---- seat ---------------------------------------------------------------------------------------------------------

  // The player gets into the gunner's seat under the glass.
  seat: [
    ['threlkeld', "IT GOES ROUND AND IT GOES UP. DON'T GET FOND OF IT, IT'S SPRAKE'S."],
    ['bao', "THOSE ARE DROGUES. PRETEND THEY'RE CROSS."],
  ],

  // One for each drogue that comes down.
  seat_hit: [
    ['bao', 'THAT WAS A GOOD DROGUE.'],
    ['threlkeld', 'TWO. SPRAKE USUALLY STOPS FOR HIS DINNER ABOUT NOW.'],
    ['bao', 'THREE. WE HAVE RUN OUT OF DROGUES. NOBODY EXPECTED THAT.'],
  ],

  seat_miss: [
    ['threlkeld', "YOU'RE SHOOTING WHERE IT WAS."],
    ['bao', "IT DOESN'T LIVE THERE ANY MORE."],
    ['threlkeld', 'SHOOT IN FRONT OF IT. LET IT WALK INTO IT.'],
  ],

  // While the gun swings past the tips of the tines. Tacet hangs between them, with its dark side to us.
  seat_moon: [
    ['forty', "What's that, in the middle?"],
    ['threlkeld', "THAT'S TACET. THAT'S THE AUDIENCE."],
    ['forty', "It's dark."],
    ['bao', 'WELL, IT WOULD BE. NOBODY HOME.'],
  ],

  // ---- moths --------------------------------------------------------------------------------------------------------

  // The first voice from Plot: young, quick, exact, sorry.
  moths_call: [
    ['obuya', 'Battery Six, this is Plot. Fourteen, high left. No. Fifteen. Sorry.', { radio: true }],
    ['threlkeld', 'WHAT DID PLOT SAY?'],
    ['forty', 'Fifteen.'],
    ['threlkeld', 'FIFTY? RIGHT.'],
  ],

  // The flock comes in, all over the place.
  moths_lead: [
    ['bao', "MOTHS! SHOOT WHERE THEY'RE GOING!"],
    ['forty', 'Where are they going?'],
    ['bao', "THEY'RE MOTHS! THEY DON'T KNOW!"],
  ],

  // The barrels start to glow.
  moths_heat: [['threlkeld', 'REST THE BARRELS! WHEN THEY GO PINK, COUNT THREE!']],

  // Between flocks.
  moths_count: [
    ['obuya', "Nine left. Eight. I can stop doing this if it's annoying.", { radio: true }],
    ['forty', "It isn't."],
    ['obuya', 'Oh. Seven.', { radio: true }],
  ],

  moths_good: [
    ['bao', "SPRAKE'S GOING TO BE SICK! WELL. SICKER!"],
    ['threlkeld', "DON'T SMILE, YOU'LL FOG THE GLASS!"],
    ['obuya', 'That was three with one. I did not have a column for that.', { radio: true }],
  ],

  moths_bad: [
    ['threlkeld', "THAT'S OUR PAINT THEY'RE HITTING!"],
    ['bao', "THERE'S A HOLE IN MY HAT AND I WASN'T WEARING IT!"],
    ['obuya', "They're behind you now. I'm so sorry. They're behind you.", { radio: true }],
  ],

  moths_idle: [
    ['threlkeld', "YOU PULL THE HANDLES! IT ISN'T A STATUE!"],
    ['bao', "THEY WON'T COME ANY CLOSER JUST BECAUSE YOU'RE SHY!"],
  ],

  // The sky is empty.
  moths_done: [['obuya', "And that's none. I like none. None's my favourite.", { radio: true }]],

  // ---- jam ----------------------------------------------------------------------------------------------------------

  // The guns click. The shell hoist has stopped.
  jam: [
    ['bao', "HOIST'S STOPPED."],
    ['threlkeld', "THERE'S SOMETHING IN IT."],
    ['bao', "IT ISN'T MERRIWEATHER. I LOOKED."],
    ['threlkeld', 'YOU GO. MY KNEES ARE OLDER THAN YOU ARE.'],
  ],

  // At the green locker, where the bell-caster is.
  jam_caster: [
    ['threlkeld', 'GREEN LOCKER. BIG BRASS THING.'],
    ['forty', 'What does it do?'],
    ['threlkeld', 'IT GOES OFF.'],
  ],

  // In the hoist room, once the Ticks are down.
  jam_lever: [['bao', 'NOW THE LEVER! IF IT COMES OFF IN YOUR HAND, PUT IT BACK AND PULL IT AGAIN!']],

  jam_idle: [
    ['bao', 'IS IT A TICK? HAS IT GOT A LOT OF LEGS? THAT MIGHT ONLY BE THE CHAIN!'],
    ['threlkeld', "WE'VE GOT NOTHING TO SHOOT WITH! I'VE STARTED WAVING AT THEM!"],
    ['bao', "SHALL I WAKE MERRIWEATHER? NO. IT'S NOT THAT BAD YET."],
  ],

  // The chain rattles and the shells come up.
  jam_done: [['bao', "THERE SHE GOES! LOVELY RATTLE, THAT. SO I'M TOLD!"]],

  // ---- tenders ------------------------------------------------------------------------------------------------------

  // Three blunt ships turn away from the guns and toward the streets.
  tenders: [
    ['obuya', "Three tenders. They aren't coming for you. They're going for the streets.", { radio: true }],
    ['obuya', 'If one gets a grip it drinks the wind, and the lamps go out.', { radio: true }],
    ['threlkeld', "MY SISTER'S ON CANDLEWICK!"],
  ],

  // A tender gets close. One for each.
  tenders_near: [
    ['obuya', "One's nearly at Candlewick. Low, on your right.", { radio: true }],
    ['bao', "THAT'S TALLOW STREET! THAT'S MY PUB!"],
    ['obuya', 'Reedham. Straight down. You can just see the washing.', { radio: true }],
  ],

  // A tender has latched and a district goes dark, from one end to the other. Use the one that fits.
  tenders_dark_1: [
    ['obuya', "That's Candlewick gone. Four hundred and six front doors.", { radio: true }],
    ['threlkeld', "SHE'LL BE LOOKING FOR THE CANDLES. SHE WON'T FIND THEM. I'VE GOT THEM."],
  ],
  tenders_dark_2: [
    ['obuya', 'Tallow Street. Two hundred and eighty, and a pub.', { radio: true }],
    ['bao', "THEY'LL BE DRINKING IT IN THE DARK. THEY'LL BE DRINKING THE WRONG ONES."],
  ],
  tenders_dark_3: [['obuya', "Reedham's out. That's five hundred and twelve. There's a school.", { radio: true }]],

  // Every tender stopped, every street still lit.
  tenders_lit: [
    ['obuya', "All the lamps are still on. I've counted. Every one.", { radio: true }],
    ['bao', 'WHAT DID PLOT SAY?'],
    ['forty', '[a thumb]'],
    ['bao', 'NONE OF THEM?'],
  ],

  // ---- rest ---------------------------------------------------------------------------------------------------------

  // The dust opens and the Long Rest comes out of it, slowly, with every lamp lit. Sound begins to sink.
  rest: [
    ['quiet', 'Good evening. This is the Long Rest. We have come to ask you to stop.', { radio: true }],
    ['forty', 'Stop what?'],
    ['quiet', 'Any of it, really.', { radio: true, hold: 1 }],
  ],

  // Total silence. Nothing can be heard, so nothing can be said. Nobody but Forty has noticed.
  rest_silence: [
    ['bao', '[he is still shouting. Not a sound comes out. He has no idea]'],
    ['threlkeld', '[on the slate: SIX LIDS. THEY OPEN WHEN IT BREATHES. HIT THEM THEN]'],
    ['bao', "[on the slate, underneath: ISN'T IT PEACEFUL]"],
  ],

  // On the slate, one for each damper that breaks.
  rest_hit: [
    ['threlkeld', '[on the slate: ONE]'],
    ['threlkeld', '[on the slate: TWO. SHOOT THE FELT BALLS AS WELL. THEY LOOK SLOW]'],
    ['bao', '[on the slate: THEY ARE SLOW]'],
    ['threlkeld', '[on the slate: FOUR]'],
    ['bao', '[on the slate: SPRAKE HAS NEVER HAD FIVE]'],
  ],

  rest_miss: [
    ['threlkeld', '[on the slate: WAIT FOR THE LID]'],
    ['bao', '[on the slate: WAIT]'],
    ['bao', '[on the slate: NOT YOU, I WAS TALKING TO THE KETTLE]'],
  ],

  // The sixth goes. Sound comes back all at once, like coming up out of water.
  rest_done: [
    ['quiet', 'Ah. We had hoped somebody might be listening.', { radio: true }],
    ['quiet', "Thank you for your time. We'll see ourselves out.", { radio: true }],
  ],

  // ---- kettle -------------------------------------------------------------------------------------------------------

  // The gun ticks as it cools. Behind them, in the mess, a kettle begins to whistle. Only Forty turns round.
  // Threlkeld is not shouting. It is the first time we have heard her voice.
  kettle: [
    ['forty', "Kettle's boiled."],
    ['bao', 'IS IT?'],
    ['threlkeld', 'You can hear that?'],
    ['forty', "It's an E. Bit sharp. It wobbles at the end."],
    ['threlkeld', "Nine years we've had that kettle.", { hold: 1.5 }],
    ['threlkeld', "I'd always thought it'd be lower.", { hold: 2 }],
    ['bao', 'WHAT DID YOU SAY?'],
    ['threlkeld', 'I SAID GET THE CUPS OUT.'],
  ],

  // Whoever takes the cup from the table.
  kettle_sugar: [
    ['bao', 'SUGAR?'],
    ['forty', 'One, please.'],
    ['bao', 'YOU DID. WE ALL SAW IT.'],
  ],

  // Past the sleeper, on the way out.
  kettle_sleeper: [
    ['forty', 'Merriweather slept through all that.'],
    ['bao', "DON'T TELL HIM. HE'LL SAY WE SHOULD HAVE WOKEN HIM."],
  ],

  // At the door.
  kettle_out: [
    ['threlkeld', "YOU'RE GOOD AT THIS."],
    ['forty', 'Thanks.'],
    ['threlkeld', 'WHAT?'],
    ['forty', 'THANKS.'],
  ],

  // ---- again --------------------------------------------------------------------------------------------------------

  // Battery Six as a side job from the duty board: a score, no story.
  again: [
    ['threlkeld', "BACK AGAIN? SPRAKE'S STILL GOT A COLD."],
    ['bao', "IT'S THE SAME COLD. HE'S LOOKING AFTER IT."],
  ],
  again_best: [
    ['bao', "THAT'S THE MOST ANYBODY'S EVER HAD. I'VE WRITTEN IT ON THE WALL."],
    ['threlkeld', 'HE SPELT IT WRONG.'],
  ],

  // ---- visitor's pass -----------------------------------------------------------------------------------------------

  tour: [
    ['tannoy', 'Welcome to Battery Six. Visitors are asked to speak up.'],
    ['threlkeld', 'SIT DOWN! HAVE A GO! THE SKY WAS EMPTY ANYWAY!'],
  ],
};
