// The clapper: hold to cook it, let go to throw. It bounces twice, ringing each time, and then it goes.
// Beginners are shown where it will land.
import * as THREE from 'three';
import { clamp } from '../../core/util.js';

const V = () => new THREE.Vector3();
const DOTS = 46;
const _a = V();
const _b = V();
const _d = V();

/** Dotted line through the air and a ring where it comes down. One draw call, only ever moved. */
class Arc {
  constructor() {
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array((DOTS + 1) * 3);
    this.k = new Float32Array(DOTS + 1);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('k', new THREE.BufferAttribute(this.k, 1));
    this.u = { uT: { value: 0 }, uH: { value: 500 } };
    this.points = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute float k; varying float vK; uniform float uH;
          void main() {
            vK = k;
            vec4 p = modelViewMatrix * vec4( position, 1.0 );
            gl_Position = projectionMatrix * p;
            float r = k > 1.5 ? .5 : .045;
            gl_PointSize = clamp( r * uH * projectionMatrix[1][1] / max( .2, -p.z ), 2.0, k > 1.5 ? 120.0 : 16.0 );
          }`,
        fragmentShader: /* glsl */ `
          varying float vK; uniform float uT;
          void main() {
            vec2 p = gl_PointCoord * 2.0 - 1.0;
            float r = length( p );
            float a = vK > 1.5
              ? smoothstep( .16, .06, abs( r - .72 ) ) + smoothstep( .16, .06, abs( r - fract( uT * 1.4 ) * .72 ) ) * .6
              : smoothstep( 1.0, .5, r ) * ( .35 + .65 * step( .5, fract( vK * 11.5 - uT * 2.2 ) ) );
            if ( a < .01 ) discard;
            gl_FragColor = vec4( vec3( 1.0, .6, .24 ) * a * 1.5, 1.0 );
          }`,
      }),
    );
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.points.renderOrder = 6;
  }
  /** Follow the flight until it meets something. */
  trace(phys, from, vel, gravity) {
    const dt = 0.035;
    _a.copy(from);
    _b.copy(vel);
    let n = 0;
    let hit = null;
    for (; n < DOTS && !hit; n++) {
      _b.y -= gravity * dt;
      const len = _b.length() * dt;
      _d.copy(_b).normalize();
      hit = phys.ray(_a.x, _a.y, _a.z, _d.x, _d.y, _d.z, len, 1);
      _a.addScaledVector(_d, hit ? hit.t : len);
      this._put(n, _a, n / DOTS);
    }
    for (let i = n; i < DOTS; i++) this._put(i, _a, 0);
    this._put(DOTS, _a, 2);
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.k.needsUpdate = true;
  }
  _put(i, p, k) {
    this.pos[i * 3] = p.x;
    this.pos[i * 3 + 1] = p.y + (k > 1 ? 0.06 : 0);
    this.pos[i * 3 + 2] = p.z;
    this.k[i] = k;
  }
}

export class Clappers {
  constructor(W) {
    this.W = W;
    this.arc = new Arc();
    this.reset();
  }
  /** The line belongs to the place you are standing in. */
  enter(L) {
    L.scene.add(this.arc.points);
  }
  reset() {
    this.held = false; // one is in the hand
    this.fuse = 0; // seconds left once the ring is off
    this.lit = false;
    this.arc.points.visible = false;
  }
  /** Bring one up. */
  start() {
    const { W } = this;
    this.held = true;
    this.lit = W.vm.pulled = W.vm.loosed = false;
    this.fuse = W.def('clapper').fuse;
    W.act('cook', (cue) => {
      if (cue !== 'pull') return;
      this.lit = W.vm.pulled = true;
      W.G.audio?.play?.('click', { rate: 1.3 });
      W.G.events.emit('clapper', { what: 'lit' });
    });
  }
  /** Put it away again without throwing. */
  drop() {
    if (this.held && this.lit) this._go(0.25); // it is lit: it has to go somewhere
    this.held = this.lit = false;
    this.arc.points.visible = false;
  }
  update(dt) {
    const { W } = this;
    const { G } = W;
    if (!this.held) return;
    if (this.lit) this.fuse -= dt;
    const easy = G.save.data.difficulty === 0;
    this.arc.points.visible = easy && this.lit;
    if (this.arc.points.visible) {
      this.arc.u.uT.value = G.time % 100;
      this.arc.u.uH.value = G.engine.canvas.height / 2;
      const s = this._aim();
      this.arc.trace(G.level.phys, s.from, s.vel, W.def('clapper').gravity);
    }
    if (this.lit && (!G.input.down('grenade') || this.fuse < 0.4)) this.toss();
  }
  toss() {
    const { W } = this;
    this.held = false;
    this.arc.points.visible = false;
    W.vm.loosed = false;
    W.G.audio?.play?.('clapper_throw');
    W.act('toss', (cue) => {
      if (cue !== 'loose') return;
      W.vm.loosed = true;
      this._go(1);
    });
  }
  _aim(power = 1) {
    const { W } = this;
    const { G } = W;
    const P = G.player;
    const def = W.def('clapper');
    // out of the left hand, a little up from where you are looking
    const s = Math.sin(P.yaw);
    const c = Math.cos(P.yaw);
    const from = V().set(P.eye.x - c * 0.14 - s * 0.25, P.eye.y + 0.02, P.eye.z + s * 0.14 - c * 0.25);
    const p = clamp(P.pitch + 0.17 * Math.cos(P.pitch), -1.5, 1.5);
    const v = def.speed * power;
    const vel = V().set(-Math.sin(P.yaw) * Math.cos(p) * v, Math.sin(p) * v, -Math.cos(P.yaw) * Math.cos(p) * v);
    vel.addScaledVector(P.vel, 0.6);
    return { from, vel, dir: vel.clone().normalize(), speed: vel.length() };
  }
  /** Let it fly. */
  _go(power) {
    const { W } = this;
    const { G } = W;
    const P = G.player;
    const def = W.def('clapper');
    W.grenades = Math.max(0, W.grenades - 1);
    const s = this._aim(power);
    this.lit = false;
    G.combat.fire({
      from: s.from,
      dir: s.dir,
      speed: s.speed,
      gravity: def.gravity,
      r: 0.07,
      life: Math.max(0.5, this.fuse),
      bounce: def.bounce,
      restitution: 0.42,
      kind: 'clapper',
      team: 'player',
      by: P,
      dmg: 20,
      push: 2,
      blast: { r: def.radius, dmg: def.dmg, push: def.push, self: 0.45, kind: 'clapper' },
      onBounce: (hit, shot) => this._bounce(hit, shot),
      onEnd: (shot) => this._burst(shot, def),
    });
    G.events.emit('clapper', { what: 'thrown' });
  }
  _bounce(hit, s) {
    const { G } = this.W;
    G.audio?.at?.('clapper_ring', s.pos, { rate: s.bounce ? 1 : 1.12, range: 40 });
    G.fx?.ring?.(s.pos, { r: 0.7, life: 0.3, normal: { x: hit.nx, y: hit.ny, z: hit.nz } });
    G.level?.mind?.noise?.(s.pos, 13, G.player, 'thud');
    // the second one is the last anybody hears of it
    if (!s.bounce) s.life = Math.min(s.life, s.age + 0.5);
  }
  _burst(s, def) {
    const { W } = this;
    const { G } = W;
    W.boom(s.pos, def.radius);
    if (!def.small) return;
    for (let i = 0; i < def.small; i++) {
      const a = (i / def.small) * Math.PI * 2 + s.pos.x;
      const dir = V().set(Math.cos(a), 1.5, Math.sin(a)).normalize();
      const from = s.pos.clone();
      from.y += 0.2;
      W.after(0.06 * i, () =>
        G.combat.fire({
          from,
          dir,
          speed: 6.5,
          gravity: 14,
          r: 0.05,
          life: 0.9 + i * 0.12,
          bounce: 1,
          restitution: 0.4,
          kind: 'clapper',
          look: { size: 0.6 },
          team: 'player',
          by: G.player,
          blast: { r: 2.8, dmg: 45, push: 5, self: 0.3, kind: 'clapper' },
          onBounce: (hit, shot) => G.audio?.at?.('clapper_ring', shot.pos, { rate: 1.5, vol: 0.5, range: 30 }),
        }),
      );
    }
  }
}
