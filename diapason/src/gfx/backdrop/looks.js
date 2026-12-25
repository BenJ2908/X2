// What the outside does when the station is played, and what it does when the station listens.
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../../core/util.js';
import { dustVolume } from './noise.js';

const SHEET_VERT = /* glsl */ `
attribute float aI; uniform float uCount, uMarch, uLen, uFront, uAmp, uListen; varying vec3 vP; varying vec4 vA;
void main(){
  // sheets of dust stand across the Gap, close together at this end; the whole set creeps outward
  float i = mod(aI + uMarch, uCount), z = -(10.0 + 5.6*i + (uLen*1.3 - 10.0 - 5.6*uCount)*pow(i/uCount, 2.0));
  float s = -z, past = uFront - s, tip = smoothstep(uLen*1.02, uLen*.86, s);
  float here = smoothstep(-14.0, 6.0, past), crest = exp(-past*past/900.0);
  vA = vec4(uAmp*here*(.30 + .70*exp(-max(past, 0.0)/150.0) + 1.6*crest), crest*uAmp, uListen*smoothstep(uLen*1.1, uLen*.7, s), aI);
  vA *= vec4(vec3(smoothstep(0.0, 1.2, i)*smoothstep(uCount, uCount - 2.0, i)), 1.0);
  float wide = mix(19.6, 19.6 + (s - uLen)*.10, step(uLen, s));
  vP = vec3(position.xy*vec2(wide, 17.0), z); vA.xy *= mix(.55, 1.0, tip);
  gl_Position = max(vA.x, vA.z) < .003 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*viewMatrix*vec4(vP, 1.0);
}`;
const SHEET_FRAG = /* glsl */ `
precision highp sampler3D;
uniform sampler3D tN; uniform float uTime, uFog; uniform vec3 uSun; varying vec3 vP; varying vec4 vA;
void main(){
  vec2 p = vP.xy; float r = length(p*vec2(1.0,1.12)), d = length(vP - cameraPosition), a = atan(p.y, p.x), sd = vA.w;
  vec4 n = texture(tN, vec3(p*.035, vP.z*.021 + sd*.13 + uTime*.012)), f = texture(tN, vec3(p*.16, sd*.37 - uTime*.02));
  float edge = smoothstep(19.6, 15.0, abs(p.x))*smoothstep(17.0, 11.0, abs(p.y));
  // struck: rings of dust thrown up where the air is still, thin as smoke
  float w = r*.50 + .35*sin(a*6.0 + sd) + (n.b - .5)*2.2, ring = pow(abs(cos(w)), 14.0) + .35*pow(abs(cos(w*2.0 + .7)), 22.0);
  float puff = smoothstep(.28, .75, n.r*.62 + f.g*.45), hole = smoothstep(1.6, 6.5, r);
  float hit = (ring*(.35 + 1.1*puff) + .10*puff + vA.y*.34*(.4 + puff))*hole;
  // listening: the figures sand makes on a singing plate, grain by grain, on every fourth sheet
  vec2 q = p/vec2(19.6,17.0)*3.14159; float kind = mod(sd, 12.0), m1 = 1.0 + floor(kind/4.0), m2 = m1 + 2.0 + mod(floor(kind/4.0), 2.0)*2.0;
  float s = cos(m1*q.x)*cos(m2*q.y) + cos(m2*q.x)*cos(m1*q.y) + .55*cos(length(q)*(3.0 + m1*1.3)) + (n.b - .5)*.5, g = max(fwidth(s), .012);
  float grain = .25 + 1.3*smoothstep(.42, .70, f.g*.6 + f.r*.4), sand = (exp(-s*s/(g*g + .006)) + .30*exp(-abs(s)*5.0))*grain*step(mod(sd, 4.0), .5);
  float k = hit*vA.x*.50 + sand*vA.z*.34; k *= edge*exp(-pow(d*uFog, 1.12))*smoothstep(8.0, 26.0, d);
  vec3 c = mix(vec3(1.0,.54,.22), vec3(1.0,.82,.54), clamp(ring*.4 + vA.y, 0.0, 1.0)); c = mix(c, vec3(1.0,.90,.68), vA.z);
  gl_FragColor = vec4(c*k, 1.0);
}`;

/**
 * strike(k, amp): how far the Note has got. 0 silence · .06 felt meets brass · .08 to .7 the wave marches out between
 * the tines · .7 to 1 it is past the tips and the light bends round whatever it was meant for. Go back to 0 to be quiet.
 * listen(k): 1 is perfectly still, with the dust standing in figures.
 * jam(k): the hammers swing in and stop short. .36 they stop · .3 to .9 the dark runs out along the tines and the lights come
 * back lower behind it · 1 is how things will be from now on.
 */
export function makeLooks(G, bd) {
  const { u, station, scene } = bd;
  const sheets = station && dustSheets(G, u);
  if (sheets) scene.add(sheets.mesh);
  let ghosts = null;
  let [ring, still, note, amp, phase, stuck, put] = [0, 0, 0, 1, 0, 0, 0]; // put: where somebody last left the hammers
  const warp = u.uWarp.value;

  /** Two exposures of the same tines, one at each end of the swing, sharing the pixels between them. */
  function exposures() {
    if (ghosts || !station) return;
    ghosts = station.expose();
    ghosts.forEach((g) => (g.visible = false));
  }
  function apply() {
    const on = note > 0.001;
    const hit = 0.06;
    // felt meets brass, bounces, hangs back
    const swing = note < hit ? smooth(clamp(note / hit)) ** 2 : 1 - 0.72 * smooth(clamp((note - hit) / 0.1));
    const late = Math.max(0, stuck - 0.36);
    const halt = 0.6 * smooth(clamp(stuck / 0.36)) ** 2 + 0.05 * Math.sin(late * 95) * Math.exp(-late * 15);
    if (station) station.setHammer(on ? swing * lerp(0.35, 1, amp) : stuck ? halt : put);
    ring = on ? smooth(clamp((note - hit) / 0.03)) * (1 - 0.65 * clamp((note - 0.7) / 0.3)) * amp : 0;
    if (on) exposures();
    if (ghosts) {
      const show = ring > 0.01;
      station.solid.forEach((m) => (m.visible = !show || !!m.userData.stiff)); // three draws anything whose visible is not exactly false
      ghosts.forEach((g, i) => {
        g.visible = show;
        g.userData.swing.value = (i ? -1 : 1) * ring * 7;
      });
    }
    u.uSwing.value = ring * 7;
    u.uBlur.value = ring > 0.01 ? 1 : 0;
    if (sheets) {
      const s = sheets.u;
      s.uFront.value = lerp(-20, u.uLen.value * 1.35, clamp((note - hit) / 0.66));
      s.uAmp.value = ring;
      s.uListen.value = still * (1 - ring);
      sheets.mesh.visible = ring > 0.003 || still > 0.003;
    }
    // past the tips the Note is only visible in what it does to the light
    const out = clamp((note - 0.5) / 0.5);
    const calm = G.settings?.reduce ? 0.35 : 1;
    warp.set(ring * 0.0105 * smooth(clamp((note - 0.1) / 0.2)) * calm, lerp(0.34, 0.035, smooth(out)), phase, lerp(0.3, 0.075, out));
    const dark = clamp((stuck - 0.3) / 0.6);
    u.uGain.value = lerp(1, 0.62, still) * lerp(1, 0.5, smooth(dark)) + ring * 0.25;
    // the city's lights jump as the front goes by
    if (dark && !on) u.uRun.value.set(-lerp(-40, u.uLen.value * 1.2, dark), 55,
      -0.6 * smooth(clamp(dark * 6)) * (1 - smooth(clamp((dark - 0.85) / 0.15))));
    else u.uRun.value.set(-lerp(-20, u.uLen.value * 1.35, clamp((note - hit) / 0.66)), 26, ring);
  }
  return {
    strike(k, a = 1) {
      note = clamp(k);
      amp = a;
      apply();
    },
    listen(k) {
      still = clamp(k);
      apply();
    },
    jam(k) {
      stuck = clamp(k);
      apply();
    },
    /** Takes effect at once, and is where they go back to when the Note is over. */
    hammer(k) {
      put = k;
      station?.setHammer(k);
    },
    exposures,
    /** How much of the ordinary drift goes on: it dies away as the station holds its breath. */
    get pace() {
      return 1 - 0.94 * still;
    },
    update(dt) {
      if (!ring && !still) return;
      phase = (phase + dt * 11) % (Math.PI * 2);
      warp.z = phase;
      if (sheets) sheets.u.uMarch.value = (sheets.u.uMarch.value + dt * 1.35 * ring) % sheets.u.uCount.value;
    },
    dispose() {
      ghosts?.forEach((g) => g.material.dispose());
      sheets?.mesh.geometry.dispose();
      sheets?.mesh.material.dispose();
    },
  };
}

function dustSheets(G, cu) {
  const n = G.engine.tier.detail ? 34 : 22;
  const g = new THREE.InstancedBufferGeometry();
  const p = new THREE.PlaneGeometry(2, 2);
  g.setAttribute('position', p.attributes.position);
  g.setIndex(p.index);
  g.setAttribute('aI', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1));
  g.instanceCount = n;
  const u = {
    tN: { value: dustVolume() },
    uTime: cu.uTime,
    uFog: cu.uFog,
    uSun: cu.uSun,
    uLen: cu.uLen,
    uCount: { value: n },
    uMarch: { value: 0 },
    uFront: { value: 0 },
    uAmp: { value: 0 },
    uListen: { value: 0 },
  };
  const m = new THREE.ShaderMaterial({ name: 'dust sheets', uniforms: u, vertexShader: SHEET_VERT, fragmentShader: SHEET_FRAG, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'dust sheets';
  mesh.frustumCulled = false;
  mesh.renderOrder = 15;
  mesh.visible = false;
  return { mesh, u };
}
