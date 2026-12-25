// The three endings. Each of them has one thing in it, and the time to look at it.
import { T, loyal } from './say.js';

/** Run the picture from one share of itself to another in so many seconds. */
function pass(S, show, from, to, sec) {
  const t0 = S.time;
  return S.until(() => {
    const t = Math.min(1, (S.time - t0) / sec);
    show.set(from + (to - from) * t);
    return t >= 1;
  });
}

export async function ending(S, L, how, show) {
  if (how === 'strike') await note(S, L, show);
  else if (how === 'mute') await jammed(S, L, show);
  else await turned(S, L, show);
}

/** THE NOTE. White, and then not. There is nothing between the tips of the tines. */
async function note(S, L, show) {
  S.music('silence');
  await pass(S, show, 0, 1, show.sec);
  await S.wait(10);
  S.music('end_strike');
  await S.talk(T.end_strike);
  await S.wait(4);
  await S.fade(1, 3);
}

/** THE MUTE. One groan, sixty kilometres long, and then nine thousand people who do not know what to sing. */
async function jammed(S, L, show) {
  await pass(S, show, 0, 1, show.sec);
  await S.wait(1.5);
  await S.talk(T.end_mute);
  await S.talk(T.end_mute_roll);
  await S.wait(2);
  S.music('end_mute');
  await S.talk(T.end_mute_six);
  await S.talk(T.end_mute_six_battery);
  await S.fade(1, 1.6);
  await S.talk(T.end_mute_coats);
  await S.talk(T.end_mute_last);
  await S.wait(3);
}

/** TURN IT ROUND. The tines go still. Then, a long way off, somebody answers. */
async function turned(S, L, show) {
  const at = 16 / show.sec;
  S.music('silence');
  await pass(S, show, 0, at, 16);
  await S.wait(5);
  await S.talk(T.end_turn);
  await S.talk(loyal(S) ? T.end_turn_here_loyal : T.end_turn_here_dissent);
  if (loyal(S) && !S.flag('fled')) await S.talk(T.end_turn_door);
  await S.talk(T.end_turn_tacet);
  S.music('end_listen');
  await S.wait(33);
  await pass(S, show, at, 1, 26);
  await S.wait(20);
  await S.talk(T.end_turn_voice);
  await S.fade(1, 4);
}
