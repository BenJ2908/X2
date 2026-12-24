// Tone cards: the eight brass punched cards Caesura hid in the week she was arrested. One per Watch.
import * as THREE from 'three';
import { Toy } from './toys.js';
import { WATCHES } from '../levels/index.js';

const TOTAL = WATCHES.length;
// Punched rows, one string per row: the opening of the answer, as an organ would read it.
const HOLES = ['x..xx.x.', '.x..x.xx', 'xx.x...x', '.xx..x.x'];

class ToneCard extends Toy {
  constructor(L, o) {
    super(L, o);
    this.part('card stand', (b) => {
      b.box('walnut', { at: [0, 0, 0.02], size: [0.2, 0.022, 0.12], bevel: 0.006 });
      b.box('brass', { at: [0, 0.022, 0.052], size: [0.15, 0.012, 0.012], bevel: 0.003 });
      for (const x of [-0.05, 0.05]) b.tube('brass', { r: 0.004, radial: 6, path: [[x, 0.02, -0.02], [x, 0.1, -0.034], [x, 0.16, -0.022]] }); // prettier-ignore
    });
    this.leaf = new THREE.Group();
    this.leaf.position.set(0, 0.03, 0.036);
    this.leaf.rotation.x = -0.32;
    this.root.add(this.leaf);
    this.part(
      'card leaf',
      (b) => {
        const w = 0.19;
        const h = 0.125;
        const c = 0.018;
        const edge = [[-w / 2, 0], [w / 2, 0], [w / 2, h - c], [w / 2 - c, h], [-w / 2, h]]; // prettier-ignore
        b.extrude('brass', { shape: edge, d: 0.003, bevel: 0.001, gloss: 0.7 });
        HOLES.forEach((row, j) =>
          [...row].forEach((v, i) => {
            if (v === 'x') b.box('rubber', { at: [-0.07 + i * 0.02, 0.022 + j * 0.022, 0.0027], size: [0.009, 0.013, 0.0008], tint: 'ink', bevel: 0 }); // prettier-ignore
          }),
        );
      },
      this.leaf,
    );
    this.t = Math.random() * 2;
  }
  animate(dt) {
    // a slow glint, and a chime you follow by ear
    this.t += dt;
    const beat = this.t % 2.6;
    this.u.uFlash.value.set(1, 0.86, 0.52, Math.max(0, 1 - Math.abs(beat - 0.3) / 0.3) * 0.5);
    if (beat < dt && this.G.player && this.front.distanceTo(this.G.player.pos) < 7.5) this.sound('card_chime', { vol: 0.5, range: 8 });
  }
}

/**
 * Put this Watch's card somewhere. at: [x,y,z] of the surface it stands on; ry turns it to face you.
 * Already found (or a visitor's tour): only the empty stand is there. o: { ry, level, onFound() }
 */
export function placeCard(S, L, at, o = {}) {
  const G = L.G;
  const id = o.level || L.id;
  const card = new ToneCard(L, { at, ry: o.ry || 0 });
  const tones = G.save?.data.tones;
  if (!tones || tones.includes(id) || G.touring) {
    if (tones) card.leaf.visible = false;
    card.animate = null;
    return card;
  }
  card.prompt(
    {
      label: 'Take the tone card',
      reach: 2.3,
      cone: 0.72,
      once: true,
      async fn() {
        card.leaf.visible = false;
        card.animate = null;
        card.u.uFlash.value.w = 0;
        tones.push(id);
        G.save.write();
        G.audio.play?.('tone_card');
        G.music.card?.(WATCHES.indexOf(id));
        G.hud.toast(`Tone card ${tones.length} of ${TOTAL}`, { icon: 'card', sec: 5 });
        o.onFound?.();
        const tone = (await import('../story/tones.js')).default.find((t) => t.level === id);
        if (!S.dead && tone) S.talk(tone.log.map(([who, text, x]) => [who, text, { radio: true, ...x }]));
      },
    },
    [0, 0.08, 0.05],
  );
  return card;
}
