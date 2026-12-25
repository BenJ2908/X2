// EIGHT BELLS, the desk. The clock has stopped. Nobody is in the way. The roll is read, and then there are three things that can be done with
// two hands, and none of them is a menu.
import { strikeShow } from '../../modes/strike.js';
import { ending } from './ends.js';
import { T, loyal, on } from './say.js';

const TEXT = 'Put your hand on the desk';
const PI = Math.PI;
const WINDOW = { x: 0, y: 3, z: -40 };

/** What is said when the roll is read, for the week this player has had. */
function roll(S) {
  if (loyal(S)) return [...T.desk_roll_loyal, ...(S.flag('fled') ? T.desk_roll_audience_fled : T.desk_roll_audience_shot)];
  return [...T.desk_roll_dissent, ...(S.flag('mercy') ? T.desk_roll_stroud : T.desk_roll_cobb), ...T.desk_roll_audience_dissent];
}

/** Those who hid come back to their desks, and whoever was at the door comes in. Nobody says anything. */
export function gather(S, L) {
  L.hands = [['helm', 'port', 0], ['signals', 'port', 1.6], ['wind', 'starboard', 0]].map(([who, side, back]) => {
    const m = L.marks.get(`b.wing.${side}`);
    const n = S.npc(who, { x: m.x, y: m.y, z: m.z + back, yaw: PI }, { do: 'idle', glance: false });
    n.goToMark(`b.crew.${who}`, { do: 'idle' }).then(() => n.face?.(WINDOW));
    return n;
  });
  L.obuya?.goToMark('b.crew.plot', { do: 'idle' }).then(() => L.obuya.face?.(WINDOW));
  L.cobb?.goToMark({ x: -0.8, y: 2.7, z: 9.9, yaw: 0 }, { do: 'idle' });
  L.lightowler?.goToMark({ x: 0.8, y: 2.7, z: 10.1, yaw: 0 }, { do: 'idle' });
}

/** What is about to be looked at for a minute and a half has nobody lying in it. They have been helped to a chair. */
function clearAway(L) {
  for (const a of [...L.actors]) if (a.down && !a.settled) a.remove();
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
      L.strikeDesk.put('ready');
      G.weapons.holster?.(true);
      gather(S, L);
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
      clearAway(L);
      await ending(S, L, how, show);
      G.cineCam = null;
      const rank = how === 'strike' ? { rank: 6 } : {};
      return S.end({ ending: how, next: 'title', beat: 'desk', ...rank });
    },
  },
];
