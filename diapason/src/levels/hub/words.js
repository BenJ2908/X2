// Small print for the hub: things pinned up in the bunk. Everything anybody says is in story/lines/hub.js.

/** What is on the cork board over the suitcase: the first pay slip, and then whatever else has been worth a pin. */
export function PINNED(n, path) {
  const out = [];
  const pin = (x, y, w, h, text, o = {}) => out.push({ x, y, w, h, text, px: 260, ...o });
  if (n >= 1) pin(0.3, 0.3, 0.4, 0.54, 'PAY SLIP|First Watch. One string, broken. Four cents, deducted. Soup, included.', { bg: '#f3e4c0' });
  else pin(0.3, 0.3, 0.4, 0.54, 'WELCOME|Your bunk is your own. The other half of it is not.');
  if (n >= 2) pin(0.78, 0.5, 0.4, 0.34, 'OUR TRAM', { style: 'drawing' });
  if (n >= 3) pin(0.8, 0.12, 0.34, 0.3, 'EARS|Lent: one pair. Please return with ears.', { bg: '#e2e6d4' });
  if (n >= 4) pin(1.2, 0.34, 0.32, 0.46, 'THE HULL|I went outside. It was dark and there was a lot of it.', { bg: '#f0dcc4' });
  if (n >= 5) pin(1.58, 0.5, 0.36, 0.36, 'THE A FROM UPSTAIRS', { style: 'music' });
  if (n >= 6)
    pin(1.56, 0.1, 0.34, 0.32, path === 'loyal' ? 'CANTOR|Forty. With thanks.' : 'SIT DOWN AND WAIT|Forty. Have you seen Forty?', { bg: '#efe6d2' });
  return out;
}

/** What is on the shelf over the bed: what it says when you go to it, and what you think. */
export const KEEPSAKES = {
  tin: ['A pie tin', 'Washed. She will want it back, and she will not say so.'],
  badge: ['A badge', 'Battery Six. They made you one. It says SIX, and then, smaller, AND ONE.'],
  glove: ['A glove', 'Left. Handed in, and then handed to you.'],
  card: ['A card from upstairs', 'You did have clean feet. Nobody checked.'],
  napkin: ['What you brought back', 'You have not decided where to put it. It has been on the shelf since.'],
  ring: ['A brass ring', 'Off a cutter. It hums if you hold the other end of the Ring to it.'],
};

/** Vergers who think they know you, on the road where they are looking for you. */
export const SPOTTED = [
  'Excuse me.',
  'Hold on. Is that a forty?',
  'You there. Could you be somebody else, please.',
  'Sorry. Have we got you written down?',
];
/** Who gets you out of it: where you come up again (x, z, which way you face), and what happened. */
export const FRIENDS = [
  [-6.9, -25.4, -1.2, 'Hone had a towel over your face before anybody could be sure. You are clean shaven.'],
  [-6.2, -36.2, -1.4, 'Somebody put a tray of buns in front of you and walked you behind it. They have gone back to being busy.'],
  [5.9, -45.6, 1.9, 'The stores had a very tall parcel go past just then. You were behind it.'],
];

/** Pell's cat, each time you stroke it. */
export const CAT = ['It is down in the accounts as a tea cosy.', 'One ear goes round, and comes back.', 'That is as much as it does before noon.'];
