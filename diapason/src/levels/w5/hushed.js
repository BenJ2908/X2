// The Damper's field takes the whole of the bridge, not only the patch round it: while it stands, nobody anywhere in this room can hear
// a thing. Mouths go on moving. The music keeps time where nobody can hear it, so that when the field breaks it is simply there again.
export class HUSHED {
  constructor(S, L, damper, people) {
    this.S = S;
    this.on = false;
    this.over = false;
    this.field = { fieldOn: true, within: () => true };
    const mind = damper?.mind;
    if (!mind || damper.down) {
      this.over = true;
      return;
    }
    this.mind = mind;
    this.damper = damper;
    this.people = people;
    L.add(this);
    this.L = L;
  }
  update() {
    const { damper: d } = this;
    if (this.over) return;
    if (!this.on && d.fieldOn) {
      this.on = true;
      this.mind.fields.push(this.field);
      this.people.mouth(true);
    }
    if (d.down || d.dead || (this.on && !d.fieldOn && d.hp <= 0)) this.stop();
  }
  stop() {
    if (this.over) return;
    this.over = true;
    this.people.mouth(false);
    const F = this.mind.fields;
    const i = F.indexOf(this.field);
    if (i >= 0) F.splice(i, 1);
    this.L.remove(this);
  }
  dispose() {
    this.stop();
  }
}
