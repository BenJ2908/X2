// What people have to say this morning. The words are in story/lines/hub.js; this decides who gets to say them, and when.
import T from '../../story/lines/hub.js';
import { pick, teller } from '../../story/say.js';
import { still } from './moving.js';
import { breadLid } from './tables.js';
import { lookThinner } from './thin.js';

const E = Math.PI / 2;
/** Behind the counter, a step along from the till, where you can see her. */
export const PELL = { x: -8.65, y: 0, z: -45.75, yaw: -E };

/** What has been heard this morning, so that coming back from a side job does not start everybody off again. */
export function heard(G, n, path, visitor) {
  const f = visitor ? {} : G.save.data.flags; // somebody on a pass is not you
  const at = `${n}${path || ''}`;
  if (f.heard?.at !== at) f.heard = { at, who: [] };
  return {
    has: (k) => f.heard.who.includes(k),
    add: (k) => f.heard.who.includes(k) || f.heard.who.push(k),
  };
}

/** A list of lines, or a question. */
export const perform = (S, q) => (Array.isArray(q) ? S.talk(q) : q ? S.ask(q) : null);

/**
 * Somebody with something to say: whatever they have noticed about you, then the scene for the morning, then a word each time
 * you come back. ifs: [[key, test]]. then: runs after the morning's scene (once) and after() each time, in place of the word;
 * later: what pressing them is called from then on.
 */
function speaker(S, L, npc, who, o = {}) {
  const { n, path } = L.tonight;
  const scene = o.scene || pick(T, who, n, path);
  const again = T[`${who}_again`] && teller(S, T[`${who}_again`], 0, true);
  const talk = async () => {
    if (scene && !L.heard.has(who)) {
      L.heard.add(who);
      for (const [k, test] of o.ifs || []) if (test) await perform(S, T[k]);
      await perform(S, scene);
      await o.then?.(npc);
    } else if (!o.after) again?.();
    await o.after?.(npc);
    if (o.later) npc.setTalk(talk, { reach: o.reach || 2.8, label: o.later });
  };
  npc.setTalk(talk, { reach: o.reach || 2.8, label: (L.heard.has(who) && o.later) || o.label });
  return npc;
}

/** Two people who are not talking to you. They start when you come near, and only once. */
export function overheard(S, L, key, people, lines, o = {}) {
  if (!lines || L.heard.has(key)) return;
  const P = S.G.player;
  const near = () =>
    people.some((q) => Math.hypot(q.pos.x - P.pos.x, q.pos.z - P.pos.z) < (o.near || 6.5)) && Math.abs(P.pos.y - people[0].pos.y) < 2.5;
  (async () => {
    await S.until(() => !S.G.talk.now && !S.G.talk.choice && near());
    L.heard.add(key);
    people.forEach((q, i) => q.face(people[(i + 1) % people.length]));
    await S.talk(lines);
    await o.then?.();
  })();
}

/** Everybody with a name. */
export function company(S, L) {
  const { n, path, hidden } = L.tonight;
  const { F } = L;
  const G = S.G;
  const d = G.save.data;
  L.heard = heard(G, n, path, L.tonight.visitor);
  const C = {};
  const put = (who, at, o) => {
    C[who] = S.npc(who, at, { alert: 'stay', ...o });
    lookThinner(C[who].body);
    return C[who];
  };
  const falls = d.slips[`w${n}`]?.deaths;
  const cards = d.tones.length;

  // ---- Pell, always
  put('pell', PELL, { do: 'work', low: false, height: 1.05 });
  if (hidden && n === 6) downstairs(S, L, C);
  else
    speaker(S, L, C.pell, 'pell', {
      ifs: [
        ['pell_if_deaths', falls > 2],
        ['pell_if_perfect', falls === 0 && n > 0],
      ],
      after: () => postcard(S, L),
      later: 'See what fell off the trolley',
    });

  // ---- Dunnock, the same table every night, his back to the window
  const seat = (name, i) => F.tables[name].seats[i];
  put('dunnock', seat('dunnock', 1), { do: 'sit', held: n === 6 && path === 'loyal' ? undefined : 'flask', seat: 0.47 });
  speaker(S, L, C.dunnock, 'dunnock', {
    ifs: [
      ['dunnock_if_cards_6', cards >= 6],
      ['dunnock_if_cards_3', cards >= 3 && cards < 6],
    ],
  });

  // ---- Achterberg
  if (!(n === 7 && path === 'loyal')) {
    const out = n === 7;
    put('achterberg', out ? { x: 0.9, y: 0, z: -93.2, yaw: 0 } : seat('post', 0), out
      ? { do: 'watch' } : { do: 'sit', seat: 0.47, held: n === 1 ? 'book' : 'pie' }); // prettier-ignore
    speaker(S, L, C.achterberg, 'achterberg');
  }
  // ---- Obuya, at the end table, counting the lamps
  if (n > 0 && !(n === 7 && path === 'loyal')) {
    put('obuya', seat('obuya', 1), { do: 'sit', seat: 0.47, glance: false });
    C.obuya.watchFor({ x: -2, y: 12, z: -30 });
    speaker(S, L, C.obuya, 'obuya');
  }

  // ---- the barber, outside, where he can hear
  put('hone', { x: -6.75, y: 0, z: -24.4, yaw: -E }, { do: 'sweep', radius: 0.8 });
  speaker(S, L, C.hone, 'hone', { ifs: [['hone_if_deaths', falls > 2]] });

  // ---- Averill, behind the grille
  put('averill', 'g.tickets.in', { do: 'type', height: 1.0 });
  speaker(S, L, C.averill, 'averill', { ifs: [['averill_if_dark', n === 3 && d.flags.dark]], reach: 3 });

  stroud(S, L, C, put);
  vergers(S, L, C, put);
  nine(S, L, C, put);

  if (n === 5) {
    put('wicks', { x: -7.14, y: 0, z: -44.07, yaw: E }, { do: 'sit', seat: 0.72, held: 'pie' });
    speaker(S, L, C.wicks, 'wicks');
  }
  if (n > 0) fipple(S, L, C);
  return C;
}

/** On the last morning there is a card to read out first, once the Captain has been to the ticket window for it. Then the trolley. */
async function postcard(S, L) {
  if (L.tonight.hidden && L.heard.has('card') && !L.heard.has('card read')) {
    L.heard.add('card read');
    await S.talk(T.pell_7_dissent_card);
  }
  await L.shop();
}

/** The Captain goes round. From the sixth morning she has stopped going round. */
function stroud(S, L, C, put) {
  const { n, path } = L.tonight;
  if (n === 7) {
    put('stroud', { x: 6.5, y: 0, z: -57.5, yaw: -E }, { do: 'idle', held: 'notebook' });
    overheard(S, L, 'stroud', [C.stroud, C.averill], T.stroud_7, {
      near: 8,
      then: () => {
        L.heard.add('card');
        C.stroud.set('watch', {
          route: [
            { x: 2.2, y: 0, z: -58 },
            { x: 1.2, y: 0, z: -12 },
          ],
        });
      },
    });
    return;
  }
  if (path === 'dissent') {
    put('stroud', { x: 1.6, y: 0, z: -45.2, yaw: 2.6 }, { do: 'idle', held: 'notebook', glance: false });
    return;
  }
  const at = n === 6 ? { x: 1.4, y: 0, z: -45.4, yaw: Math.PI } : { x: 2.1, y: 0, z: -31, yaw: Math.PI };
  put('stroud', at, {
    do: 'watch',
    held: 'notebook',
    route: n === 6 ? undefined : [at, { x: 1.9, y: 0, z: -56 }, { x: -2.2, y: 0, z: -30 }],
    pause: [16, 26],
  });
  speaker(S, L, C.stroud, 'stroud');
}

/** Cobb and Lightowler, off duty or nearly. */
function vergers(S, L, C, put) {
  const { n, path } = L.tonight;
  const at = n === 7 ? [2.3, -28.2] : path === 'dissent' ? [2.2, -16.5] : [-1.9, -17.2];
  put('cobb', { x: at[0], y: 0, z: at[1], yaw: -E }, { do: 'idle', glance: path !== 'dissent' });
  put('lightowler', { x: at[0] + 1.15, y: 0, z: at[1] - 0.15, yaw: E }, { do: 'idle', held: n < 6 ? 'book' : undefined, glance: path !== 'dissent' });
  if (path === 'dissent' && n === 6) {
    // the Captain's orders first, then what they make of them
    C.lightowler.warp({ x: 0.7, y: 0, z: -46.2, yaw: -0.9 });
    overheard(S, L, 'stroud', [C.stroud, C.lightowler], T.stroud_6_dissent, {
      near: 9,
      then: () => {
        const b = C.cobb.pos;
        C.lightowler.goToMark({ x: b.x + 1.1, y: 0, z: b.z, yaw: E });
      },
    });
    const kind = L.G.save.data.flags.mercy ? T.cobb_6_dissent : T.cobb_6_dissent_hard;
    const back = () => Math.hypot(C.cobb.pos.x - C.lightowler.pos.x, C.cobb.pos.z - C.lightowler.pos.z) < 3;
    (async () => {
      await S.until(back);
      overheard(S, L, 'cobb', [C.cobb, C.lightowler], kind, { near: 8 });
    })();
    return;
  }
  overheard(S, L, 'cobb', [C.lightowler, C.cobb], pick(T, 'cobb', n, path));
}

/** Nine, who is not here, on the bench behind the stairs. */
function nine(S, L, C, put) {
  const { n } = L.tonight;
  put('nine', { x: -9.55, y: 0, z: -9.3, yaw: -E }, { do: 'sit', seat: 0.45, scale: 0.72 });
  speaker(S, L, C.nine, 'nine', {
    then: async () => {
      if (n === 6) {
        await S.ask(T.nine_6_job);
        await S.ask(T.nine_6_like);
        await S.talk(T.nine_6_dog);
      }
      if (n === 7) {
        S.flag('letter', true);
        S.sound('paper');
        S.toast?.("An envelope, to somebody's gran");
      }
    },
  });
}

/** The kettle comes with you, except on the fifth morning, when nobody is in the bread bin. */
function fipple(S, L, C) {
  const { n, path } = L.tonight;
  const bin = L.F.bin;
  const lid = bin && { x: bin.x, y: 0, z: bin.z, yaw: -E };
  const inBin = n === 5 && !L.heard.has('fipple');
  C.fipple = S.npc('fipple', inBin ? lid : { x: 11.6, y: 0, z: -34.6, yaw: 2 }, inBin
    ? { do: 'idle', hover: 1.18, pat: false, alert: 'stay' } : { follow: { near: 1.6, far: 6 }, alert: 'stay' }); // prettier-ignore
  const hid = inBin && inside(L, C.fipple);
  if (path === 'loyal') C.fipple.emote('sad', 6);
  speaker(S, L, C.fipple, 'fipple', {
    label: inBin ? 'Look in the bread bin' : undefined,
    then: () => {
      if (inBin) {
        hid.out();
        C.fipple.emote('delight', 2);
        C.fipple.follow(true);
      }
    },
  });
}

/** A kettle in a bread bin: nothing to be seen of it until the lid goes up. */
function inside(L, fipple) {
  const lid = still(L, L.F.bin, breadLid);
  const { root: body } = fipple.body;
  const thing = L.add({
    shut: true,
    up: 0,
    update(dt) {
      if (this.shut) body.visible = false;
      this.up = Math.min(1, this.up + (this.shut ? 0 : dt * 2.4));
      lid.rotation.z = 1.9 * this.up;
    },
  });
  return {
    out() {
      thing.shut = false;
      body.visible = true;
      L.G.audio.play('cup', { at: L.F.bin });
    },
  };
}

/** The sixth morning, and you are wanted. Behind the flour there is somebody with an empty bowl. */
function downstairs(S, L, C) {
  const { F } = L;
  const P = S.G.player;
  C.caesura = S.npc('caesura', F.dry.seat, { do: 'sit', seat: 0.45, alert: 'stay', glance: true });
  const counter = () => {
    C.pell.setTalk(
      async () => {
        await L.shop();
      },
      { reach: 2.8, label: 'See what fell off the trolley' },
    );
  };
  counter();
  if (L.heard.has('pell')) return;
  // she cannot be in two places, but nobody has ever seen her try
  (async () => {
    await S.until(() => P.pos.z < -66 && P.pos.x < -4);
    C.pell.warp({ x: -11.75, y: 0, z: -72.0, yaw: 0.9 });
    C.pell.set('idle', { at: { x: -11.75, y: 0, z: -72.0, yaw: 0.9 } });
    C.pell.setTalk(null);
    await S.until(() => (P.pos.x < -10.2 && P.pos.z < -70.5 && P.pos.z > -74 && !S.G.talk.now) || P.pos.z > -56);
    if (P.pos.x < -10.2) {
      L.heard.add('pell');
      await S.talk(T.pell_6_dissent);
    }
    await S.until(() => P.pos.z > -58);
    C.pell.warp(PELL);
    C.pell.set('work', { at: PELL, height: 1.05 });
    counter();
  })();
}
