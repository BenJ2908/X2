// THE SIMULATOR. A grey padded room that rebuilds itself.
// The voice is the same bright recording as everywhere else, reading a script somebody in Training was proud of.
//
// Every scene here except in, start and out is a list: say the next line each time.
export default {
  // The player comes in.
  in: [
    ['tannoy', 'Welcome to the Simulator. Nothing in here is real except the walls, the floor and the bruises.'],
    ['tannoy', 'The padding is there for your comfort. It is also the enemy.'],
  ],
  // They step on the plate.
  start: [['tannoy', 'Please pretend to be surprised.']],

  // It is an examination. One question a wave, read out while the room is moving; how to answer it is in the question.
  ask: {
    corridor: ['tannoy', 'Question one. Here are three men and a corridor. Where do you stand?'],
    look: ['tannoy', 'Somebody at the back is taking a long look at you. Which one is it?'],
    ankles: ['tannoy', 'These are small. Where are your ankles?'],
    shield: ['tannoy', 'He has a shield. His friends have all day. Who do you see to first?'],
    silence: ['tannoy', 'The large one has turned the sound off. What else is in here?'],
    whistle: ['tannoy', 'These have a plan and a whistle. Who has got the whistle?'],
    middle: ['tannoy', 'These two do not get on. What are you doing in the middle?'],
    floor: ['tannoy', 'Something is about to land on the floor. Where were you going to stand?'],
    backs: ['tannoy', 'Two shields. Which of them has his back to you?'],
    count: ['tannoy', 'It fires on the beat. Can you count to four?'],
    // from eleven on, in any order
    laundry: ['tannoy', 'This is everybody from the laundry. How many is that?'],
    carpet: ['tannoy', 'Something is moving under the carpet. When did we have a carpet?'],
    cooks: ['tannoy', 'Too many cooks. One of them has a drum. Which?'],
    unheard: ['tannoy', 'Two of the large ones. What did you not hear?'],
    gallery: ['tannoy', 'There is somebody in the gallery. Is there somebody in the other gallery?'],
    clocks: ['tannoy', 'Two clocks that do not agree. What time is it?'],
    behind: ['tannoy', 'We have used all six cupboards. How many are behind you?'],
    argument: ['tannoy', 'This is an argument from upstairs. Whose side are you on?'],
    // fifteen and twenty, for people who have not met them yet, and for people who have
    note: ['tannoy', 'The very large gentleman has sent a note. Here is everybody else.'],
    rest: ['tannoy', 'This one is not ours. It came with the building.'],
    grand: ['tannoy', 'Please mind the ceiling. It is coming with him.'],
  },
  // Somebody has fired at the window of the booth.
  booth: [
    ['tannoy', 'Please do not fire at the recording. It is only reading this out.'],
    ['tannoy', 'That is the window. There is nobody behind it. There never was.'],
    ['tannoy', 'The gentleman who recorded this has retired. He asked us not to say where.'],
    ['tannoy', 'We have another copy.'],
  ],
  // The second half of a wave.
  wave: [
    ['tannoy', 'Here they come. They are from a cupboard.'],
    ['tannoy', 'These next ones have been told you are easy.'],
    ['tannoy', 'More are coming. We have a great deal of padding.'],
    ['tannoy', "This was Mr Pocock's favourite one. Mr Pocock no longer visits."],
    ['tannoy', 'If you are enjoying this, there is a form.'],
    ['tannoy', 'These have come up from the laundry. Please be quick.'],
  ],

  // The room rearranges itself.
  rebuild: [
    ['tannoy', 'The room is about to become another room. Please stand on something that is staying.'],
    ['tannoy', 'We have moved the walls. We think it looks bigger.'],
    ['tannoy', "This one is based on somebody's kitchen."],
  ],

  // Every third wave a hatch opens, and it is Pell with a trolley.
  shop: [
    ['pell', "I'm not simulated, duck. What do you want?"],
    ['pell', "You've got thirty seconds. They stop when I've got the trolley out. I had a word."],
    ['pell', 'It opens on its own, this hatch. I was only going past with a tray.'],
    ['pell', 'Same as upstairs, only I had to carry it.'],
  ],

  // Medals: five waves, ten, twenty.
  medal_5: [['tannoy', 'Five. You have been awarded a small medal. It is on a ribbon. The ribbon must be returned.']],
  medal_10: [['tannoy', 'Ten. You have been awarded a medium medal. It is the small medal, held closer.']],
  medal_20: [['tannoy', 'Twenty. Nobody has done twenty. There is no recording for twenty. This is the one for fire.']],

  good: [
    ['tannoy', 'Very good. That one had a family. It did not. It is felt.'],
    ['tannoy', 'You are above average. The average is Binns.'],
    ['tannoy', 'Well done. The laundry would like a word.'],
    ['tannoy', 'That was correct. Please do not tell the others.'],
    ['tannoy', 'Good. We had written down that you would go left.'],
    ['tannoy', 'Nobody has put it quite like that before.'],
  ],
  bad: [
    ['tannoy', 'Please try to be hit less.'],
    ['tannoy', 'You are leaning on something we have only just had cleaned.'],
    ['tannoy', 'If you lie down, it stops. We are not suggesting it.'],
    ['tannoy', 'You may turn the page over. It is the same on the other side.'],
    ['tannoy', 'That was an answer. It was not an answer to this.'],
  ],
  idle: [
    ['tannoy', 'You may start whenever you like. The room has nowhere to be.'],
    ['tannoy', 'Are you waiting for a real one? There will be a real one.'],
  ],

  // Knocked out.
  out: [['tannoy', 'That is the end of the simulation. Please lie where you are. Somebody will come round with a mop.']],
  // On the way out, on the score.
  best: [['tannoy', 'That is your best score. It has been written on the wall. Somebody will be asked to clean it off.']],
};
