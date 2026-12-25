// BEING CAUGHT, for any level where somebody would sooner have a word with you than shoot you.
//
//   L.custody = new Custody(S, L, { to: 'holding', lines: T.caught, dark: (n) => door.set(0), held: async (n) => {…} });   // in setup()
//
// Vergers put out with { arrest: true } tell you to stand still before they do anything else. From then on it is up to you:
//   run, hide, or hit somebody      they ring the bell and come after you, as they always do
//   stand still for two seconds     you are taken: it goes dark, something is said, and you come to yourself at `to`
//   be knocked out by a Verger      the same, unless rescue is false. No restart: nothing is lost but time
// While it is dark every Verger on the deck forgets about you and goes back to what he was doing, and the bell stops. You keep what you had.
//
// o: to       a mark, or { x, y, z, yaw }: where you come to yourself
//    lines    [[who, text, o], …] said in the dark; or a list of such lists, one for each time, of which the last one repeats
//    dark     (n) => {}         while nobody can see: shut a door, move a chair. n counts the times, from 1
//    held     async (n) => {}   after the light is back: how you get out again. custody.on stays true until it is over
//    rescue   true
//    tip      shown the first time a gun is on you ('Stand still and go quietly. Or run.'); false for none
//    sound    heard as the light goes ('door')
// await custody.take(who)       by hand: this person (a guard, an npc, or nobody at all) has got hold of you. Over when `held` is
// custody.off = true            for a while: being arrested ends in a fight, being knocked out is being knocked out
// custody.on, custody.count     is it happening; how often it has
// Events: custody { actor, n } as the light goes, custody-over { n } when you are your own again.
//
// The Script's own goal is put away meanwhile and comes back afterwards, so a beat that is waiting for something need not know.

const STILL = 1.5; // metres you may shuffle and still count as standing still

export class Custody {
  constructor(S, L, o = {}) {
    this.S = S;
    this.L = L;
    this.G = L.G;
    this.o = o;
    this.on = this.off = this.told = false;
    this.count = 0;
    if (o.rescue !== false) this.G.player.rescue = (hit) => this._saved(hit);
    L.add(this);
  }
  /** The beat may get further while you are being looked after, and then it wants something else: that is what comes back. */
  update() {
    const { beat, goal } = this.S;
    if (this.on && beat !== this.beat) this.goal = goal === this.seen ? null : goal;
    this.beat = beat;
    this.seen = goal;
  }
  dispose() {
    this.G.player.rescue = null;
    if (this.L.custody === this) this.L.custody = null;
  }
  get ready() {
    return !this.on && !this.off && !this.S.dead;
  }
  /** Somebody has a gun on you and has said so. Returns a test: are you being good? null if nobody would know what to do with you. */
  watch() {
    if (!this.ready) return null;
    const { G, o } = this;
    const P = G.player;
    const { x, z } = P.pos;
    const shots = G.save.data.stats?.shots;
    if (!this.told && o.tip !== false) G.hud.hint(o.tip || 'Stand still and go quietly. Or run.', 4);
    this.told = true;
    return () => this.ready && !P.dead && Math.hypot(P.pos.x - x, P.pos.z - z) < STILL && G.save.data.stats?.shots === shots;
  }
  /** Knocked out by somebody who means well, on the whole. */
  _saved(hit) {
    if (this.on && this.G.player.frozen && !this.S.dead) {
      this.G.player.hp = 1; // the rest of the volley, while it goes dark: somebody has hold of you already
      return true;
    }
    if (!this.ready || (hit.team || hit.by?.team) !== 'verger') return false;
    this.G.player.hp = 1;
    void this.take(hit.by);
    return true;
  }
  async take(who = null) {
    if (!this.ready) return;
    const { S, L, G, o } = this;
    const P = G.player;
    const n = ++this.count;
    this.on = true;
    P.frozen = true;
    P.vel.set(0, 0, 0);
    G.weapons.holster(true);
    G.events.emit('custody', { actor: who, n });
    await S.fade(1, 0.5);
    S.sound(o.sound || 'door');
    G.talk.reset();
    L.mind?.standDown();
    L.setAlert('green');
    const m = typeof o.to === 'string' ? L.marks.get(o.to) : o.to;
    if (m) P.spawn(m);
    G.snapCamera?.();
    o.dark?.(n);
    await S.talk(this._lines(n));
    await S.fade(0, 0.9);
    P.frozen = false;
    G.weapons.holster(false);
    this.goal = S.goal; // not before now: only the feet were held while it went dark, and the hand may have finished what it was at
    await o.held?.(n);
    const { goal } = this;
    if (goal) S.objective(goal.text, goal.at, { ...goal, sound: false });
    else S.done();
    this.on = false;
    G.events.emit('custody-over', { n });
  }
  _lines(n) {
    const l = this.o.lines || [];
    return Array.isArray(l[0]?.[0]) ? l[Math.min(n, l.length) - 1] : l;
  }
}
