// STAND-IN level: proves the loop end to end.
import test from '../../tools/testroom.js';
export default {
  ...test,
  title: 'Clock In',
  build(b, L) {
    test.build(b, L);
    L.mark('start', 0, 0, 20, 0);
    L.mark('desk', 0.3, 0, 15.4, 0);
    L.mark('a', -3, 0, -26, Math.PI);
    L.mark('b', 3, 0, -28, Math.PI);
    L.zone('hall', [-7, 0, -34, 7, 5, -4]);
  },
  beats: [
    {
      id: 'arrive',
      at: 'start',
      async run(S) {
        await S.say('dunnock', 'You are late, Forty. The strings do not wait.');
        await S.use({ at: [1.0, 1.0, 15], label: 'Punch in', text: 'Punch in at the desk' });
        const c = await S.choose('Dunnock is waiting.', [
          { id: 'sorry', text: 'Sorry.' },
          { id: 'tram', text: 'The tram was late.' },
        ]);
        await S.say('dunnock', c === 'tram' ? 'The tram is never late.' : 'Do not be sorry. Be early.');
      },
    },
    {
      id: 'fight',
      at: 'desk',
      async run(S) {
        await S.reach('hall', { text: 'Go into the hall' });
        S.alert('red');
        S.spawn('g', [
          ['hush', 'a'],
          ['hush', 'b'],
        ]);
        await S.clear('g', { text: 'Put them down' });
        S.alert('green');
        S.end({ next: 'w1' });
      },
    },
  ],
};
