// A phone that runs out of memory shuts the page without a word, opens it again, and shuts it again. So while a place is being
// built with one of the richer finishes, and for a little while after, the save holds a note of it. Whoever leaves in the ordinary
// way takes the note along. If it is still there when the page opens, the last visit ended in the middle of something.
//
//   fell(save)     at the start, before the finish is chosen: was there a note? Then something plainer, if the choice is ours
//   new Brink(G)   writes the note and strikes it out again. frame(ms): once a picture
const PLAINER = { high: 'medium', medium: 'low' };
const SAFE = 15e3; // milliseconds in a place before it counts as survived

export function fell(save) {
  const s = save.settings;
  if (!s.brink) return false;
  const next = PLAINER[s.brink];
  s.brink = '';
  if (next && s.quality === 'auto') {
    s.able = next;
    if (s.climb === 'earned') s.climb = '';
  }
  save.write();
  return true;
}

export class Brink {
  constructor(G) {
    const { engine } = G;
    this.G = G;
    this.on = false;
    this.left = 0;
    // a computer has memory to spare, and by hand means by hand
    if (!engine.auto || !engine.hand || !PLAINER[engine.tier.name]) return;
    this.note(true); // the title is a place as well
    G.events.on('state', ({ now }) => now === 'loading' && this.note(true));
    addEventListener('pagehide', () => this.note(false));
    // out of sight, pages are shut as a matter of course
    document.addEventListener('visibilitychange', () => document.hidden && this.note(false));
    engine.canvas.addEventListener('webglcontextlost', () => {
      if (document.hidden) return;
      this.note(true);
      fell(G.save);
      this.on = false;
    });
  }
  note(on) {
    this.left = SAFE;
    if (this.on === on) return;
    this.on = on;
    this.G.settings.brink = on ? this.G.engine.tier.name : '';
    this.G.save.write();
  }
  frame(ms) {
    if (!this.on || this.G.state === 'loading' || this.G.opening) return;
    if ((this.left -= Math.min(ms, 100)) < 0) this.note(false);
  }
}
