// EIGHT BELLS, the desk. The clock has stopped. Nobody is in the way. The roll is read, and then there are three things that can be done with
// two hands, and none of them is a menu.
import { strikeShow } from '../../modes/strike.js';
import { ending } from './ends.js';
import { T, loyal, on } from './say.js';

const TEXT = 'Put your hand on the desk';

/** What is said when the roll is read, for the week this player has had. */
function roll(S) {
  if (loyal(S)) return [...T.desk_roll_loyal, ...(S.flag('fled') ? T.desk_roll_audience_fled : T.desk_roll_audience_shot)];
  return [...T.desk_roll_dissent, ...(S.flag('mercy') ? T.desk_roll_stroud : T.desk_roll_cobb), ...T.desk_roll_audience_dissent];
}

export const desk = [
  {
    id: 'desk',
    at: 'b.landing',
    async run(S, L) {
      const { G } = S;
      const P = G.player;
      L.clock.stop();
      S.music('silence');
      L.house.to(0.5, 4);
      L.glass.move(0); // there is nothing to be shielded from now
      L.strikeDesk.put('ready');
      G.weapons.holster?.(true);
      S.talk(on(S, 'desk'));
      await S.reach('b.strike', { text: TEXT, r: 2.4 });
      S.done();
      S.music('strike');
      // the same space between its lines, all the way through: it does not listen
      await S.talk(roll(S));
      const cards = G.save.data.tones.length;
      const c = T.desk_choice;
      const idle = T.desk_idle;
      let k = 0;
      let quiet = S.time + 30;
      const over = { yes: false };
      S.until(() => {
        if (over.yes) return true;
        if (S.time > quiet && !G.talk.now) {
          S.bark(...idle[Math.min(k++, idle.length - 1)]);
          quiet = S.time + 30;
        }
        return false;
      });
      const said = {};
      const once = (id) => {
        quiet = S.time + 30;
        if (said[id]) return;
        said[id] = true;
        S.talk(c.replies[id]);
      };
      const how = await S.mode('strike', {
        final: true,
        cards,
        jam: 'pipe',
        text: { few: c.options[2].locked },
        on: {
          touch: (name) => {
            quiet = S.time + 30;
            if (name === 'jam') once('mute');
          },
          card: (i) => i >= 5 && once('turn'),
          few: () => (quiet = S.time + 30),
        },
      });
      over.yes = true;
      const show = strikeShow(G, L, how);
      P.active = false;
      await ending(S, L, how, show);
      const rank = how === 'strike' ? { rank: 6 } : {};
      return S.end({ ending: how, next: 'title', beat: 'desk', ...rank });
    },
  },
];
