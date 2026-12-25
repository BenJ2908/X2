// NOTICES FOR THE LOADING CARD, from the admin office. Every one of them is true: if the game changes, change these.
// { text, for: [levels] }. Without `for` it can come up anywhere. {tokens} are drawn as the key, pad button or touch button:
// see ui/keys.js. One thought each, and the useful half comes first.
//
// `after` keeps a notice back until that many Watches are finished, so nothing is given away.
export default [
  // ---- anywhere -----------------------------------------------------------------------------------------------------
  { text: 'Your vest mends itself if you stay out of trouble for a few seconds. The rest of you does not.' },
  { text: 'Their aim gets better the longer you stand still in front of them. We would not stand still in front of them.' },
  { text: 'If you stay behind the same thing for long enough, somebody throws something over it.' },
  { text: 'They come closer when they hear you reload. Try to be somewhere else for it.' },
  { text: 'Crouched, you make hardly any noise. Running can be heard from twice as far off as walking.' },
  { text: 'You can run for about nine seconds. Then you can walk, like everybody else.' },
  { text: 'If a brass plate says RING ME, stand in front of it and press {ring}. It means it.' },
  { text: 'A teal line is a Stopper making up its mind. When the line goes bright and stops moving, you should start.' },
  { text: "Three good Rings will break a Muffler's quilt. So will a pocketful of clappers. Asking has not worked." },
  { text: 'A Timpanist walks its drums towards you. The safest place to stand is where the last one landed.' },
  { text: 'A Damper takes the sound out of a room. It has one eye, and it does not like being shot in it.' },
  { text: 'Vergers fire together, on the beat. Between beats is a good time to be somewhere else.' },
  { text: 'Ticks go for your feet. Shoot them early. They are not pets.' },
  { text: '{melee} hits things with the pitch key. You have been told not to do this. It works very well.' },
  { text: '{map} repeats what you were asked to do. There is no charge.' },
  { text: 'If you are carried out you start again from the last checkpoint, and it goes on your slip.' },
  { text: 'It is a long way down from most things here. Long falls hurt. Very long falls are a form.' },
  { text: '{lamp} is your shoulder lamp. It shows you them, and it shows them you.' },
  { text: 'It is harder to see somebody in a dark corner. This works in both directions.' },
  { text: 'If the shift is too hard, ask for the Day shift under Settings. Nobody will be told.' },
  { text: 'Scrip is no good in a pocket. Mother Pell has a second counter. We do not know about it.' },
  { text: 'There is one brass punched card on every deck. They chime when you are close. We are not aware of them.' },
  { text: 'Six punched cards are worth a good deal more than five.', after: 3 },
  { text: 'You may go back to any deck you have already worked. It will not have been tidied.' },
  { text: 'The ninth step on the Stringworks stairs has been reported. It was reported thirty-one years ago.' },

  // ---- the Watches --------------------------------------------------------------------------------------------------
  { text: 'When a string is nearly true it wobbles slowly. When it is true it stops. Then you stop.', for: ['w1'] },
  { text: 'If the wobble gets faster you are going the wrong way. This is true of most things.', for: ['w1'] },
  { text: 'Until somebody gives you a gun you have a key. {ring} makes empties stagger, and then you can walk past them.', for: ['w1'] },

  { text: 'Shutter cranks keep their place when you let go. Clear the deck, then come back to it.', for: ['w2'] },
  { text: 'The shutter gun is for people who are near you. If they are not near you, wait.', for: ['w2'] },
  { text: 'The crane lets go of whatever it is holding, and that falls straight down. Line up the shadow.', for: ['w2'] },

  { text: 'Aim in front of a raider. By the time the shot gets there, so has the raider.', for: ['w3'] },
  { text: 'If the barrels go pink, stop. If they go white, you did not stop.', for: ['w3'] },
  { text: 'Each tender that gets a grip puts out a district. Shoot the near one first.', for: ['w3'] },

  { text: 'There is about two minutes of air in a suit. Every post fills it again.', for: ['w4'] },
  { text: 'When the lamps along the hull run towards you, you have ten seconds to be in a lee.', for: ['w4'] },
  { text: 'You fall slowly out there. One jump goes a long way. So does one mistake.', for: ['w4'] },
  { text: 'Where there is no sound, there is a Damper. Walk towards the quietest part.', for: ['w4'] },

  { text: 'There is never enough wind for guns, shutters, repairs and trim at once. Choose. Then change your mind.', for: ['w5'] },
  { text: 'None of the desks on the bridge can be broken by a member of staff. Several have tried.', for: ['w5'] },
  { text: 'The bridge has a carpet. You may walk on it.', for: ['w5'] },

  { text: 'Foam is silent. Plate is not. Look at the floor before you look at anything else.', for: ['w6'] },
  { text: '{ring} in the Echo shows you where everybody is. It does the same for them.', for: ['w6'] },
  { text: 'If you are seen in the Echo they will try to arrest you. You may decline.', for: ['w6'] },
  { text: 'From behind, one tap with the key puts a guard to sleep. Somebody may find him, so think about where.', for: ['w6'] },

  { text: 'Keep the hum even in both ears and you are in the middle of the Gap.', for: ['w7'] },
  { text: 'The hammers keep time. Watch them meet once before you try to be between them.', for: ['w7'] },
  { text: "The tines are sixty kilometres long and have never got out of anybody's way.", for: ['w7'] },

  { text: 'The lung breathes in for four seconds and out for five. Move with it, and hold on against it.', for: ['w8'] },
  { text: 'When the pipes in the Choir warm up, stand in a niche. They were put there for people.', for: ['w8'] },
  { text: 'An organ has to breathe. Its doors open when it does.', for: ['w8'] },

  { text: 'Every third wave in the Simulator there is a trolley. The trolley is real.', for: ['sim'] },
  { text: 'The Simulator remembers your best score. It does not remember you.', for: ['sim'] },

  { text: 'People in the Great have something new to say after every Watch. Some of them only say it once.', for: ['hub'] },
  { text: 'Your post is by your bunk. It has been read, but you may read it as well.', for: ['hub'] },
  { text: 'The duty board pays for side jobs. It pays more for doing them well.', for: ['hub'] },
];

/** For people with a visitor's pass. */
export const VISITORS = [
  { text: 'Every deck is open to you, and nobody will shoot. Please do not take it personally if they look sorry.' },
  { text: 'Pull it, turn it, ring it or sit in it. If it should not be touched there will be a notice. You may touch the notice.' },
  { text: 'The bridge is on your pass. Walk straight across the carpet. He likes it.', for: ['w5'] },
  { text: 'Visitors to the hull do not use up air. You are not on the books.', for: ['w4'] },
  { text: 'Visitors to the Echo often say they can hear something. That is your own blood. It is normal.', for: ['w6'] },
  { text: 'Visitors may fly the cutter. It has already been written off.', for: ['w7'] },
];
