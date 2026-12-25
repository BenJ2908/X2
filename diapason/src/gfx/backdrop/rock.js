// The audience for a proving: one pink rock about the size of a cathedral town, in its seat beyond the tips of the tines.
// It is cut into its pieces before anybody plays to it, the way a mason marks out a stone; crumble(k) only lets them go.
// What is left is a claw setting with nothing in it, and Tacet, which was behind the rock all along.
import * as THREE from 'three';
import { TAU, clamp, lerp, makeRng, smooth } from '../../core/util.js';
import { AIR, cityMaterial } from './citymat.js';
import { Geo, K } from './geo.js';
import { LAMP, Lamps } from './lights.js';
import { dustVolume } from './noise.js';

// ---- cutting ----------------------------------------------------------------------------------------------------------
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Slice a convex solid, a list of flat faces { p: ring of points, n, skin }, and keep the side where n.p < w. */
function slice(faces, n, w, skin) {
  const out = [];
  const edge = [];
  for (const f of faces) {
    const q = [];
    for (let i = 0; i < f.p.length; i++) {
      const a = f.p[i];
      const b = f.p[(i + 1) % f.p.length];
      const da = dot(n, a) - w;
      const db = dot(n, b) - w;
      if (da <= 0) q.push(a);
      if (da < 0 !== db < 0) {
        const c = add(a, add(b, a, -1), da / (da - db));
        q.push(c);
        edge.push(c);
      }
    }
    if (q.length > 2) out.push({ ...f, p: q });
  }
  if (edge.length < 3) return edge.length ? out : faces;
  const m = edge.reduce((s, e) => add(s, e, 1 / edge.length), [0, 0, 0]);
  const u = unit(add(edge[0], m, -1));
  const v = cross(n, u);
  const turn = (e) => Math.atan2(dot(v, add(e, m, -1)), dot(u, add(e, m, -1)));
  const ring = edge.map((e) => [turn(e), e]).sort((a, b) => a[0] - b[0]);
  const p = ring.filter((e, i) => !i || e[0] - ring[i - 1][0] > 1e-4).map((e) => e[1]);
  if (p.length > 2) out.push({ p, n, skin });
  return out;
}
function cube(r) {
  const out = [];
  for (let a = 0; a < 3; a++) {
    for (const s of [-1, 1]) {
      const n = [0, 0, 0];
      n[a] = s;
      const u = [0, 0, 0];
      u[(a + 1) % 3] = 1;
      const v = cross(n, u);
      out.push({ n, skin: 0, p: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => add(add(add([0, 0, 0], n, r), u, x * r), v, y * r)) });
    }
  }
  return out;
}

/** Directions spread evenly over a ball. */
const spread = (n, i, k = 0.5) => {
  const y = 1 - (2 * (i + k)) / n;
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  return [r * Math.cos(i * 2.39996), y, r * Math.sin(i * 2.39996)];
};
const BITES = [
  [0.62, 0.3, 0.72, 0.62],
  [-0.8, -0.2, 0.5, 0.5],
  [0.1, 0.94, -0.3, 0.46],
  [-0.25, -0.75, -0.6, 0.58],
  [0.9, -0.35, -0.35, 0.4],
  [-0.5, 0.6, 0.62, 0.34],
].map((b) => [unit(b), b[3]]);
/** How far out the skin is in some direction: a loaf with bites out of it. */
function reach(d) {
  const loaf = 1 / Math.hypot(d[0] / 1.06, d[1] / 0.86, d[2] / 0.97);
  let r = loaf * (1 + 0.075 * Math.sin(d[0] * 3.1 + 1) * Math.cos(d[1] * 2.7 + d[2]) + 0.045 * Math.sin(d[2] * 5.3 + d[0] * 2.1));
  for (const [c, wide] of BITES) {
    const a = Math.acos(clamp(dot(d, c), -1, 1)) / wide;
    r += a < 1 ? -0.17 * wide * (1 - a * a) : 0.05 * wide * Math.exp(-(((a - 1) / 0.22) ** 2));
  }
  return r;
}
function skinPlane(d) {
  const e = 0.05;
  const u = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const v = cross(d, u);
  const at = (q) => add([0, 0, 0], q, reach(q));
  const p = at(d);
  const n = unit(cross(add(at(unit(add(d, u, e))), p, -1), add(at(unit(add(d, v, e))), p, -1)));
  if (dot(n, d) < 0) n.forEach((x, i) => (n[i] = -x));
  return [n, dot(n, p)];
}

/** Everything in units of the rock's own radius, at rest and closed up. */
function cutRock(rng) {
  const sites = [];
  const shell = (n, rad, rough) => {
    for (let i = 0; i < n; i++) {
      const d = unit(add(spread(n, i), [rng() - 0.5, rng() - 0.5, rng() - 0.5], rough));
      sites.push({ d, p: add([0, 0, 0], d, rad * reach(d)), w: (rng() - 0.45) * 0.055, skin: rad > 0.6 });
    }
  };
  shell(74, 0.82, 0.24);
  shell(24, 0.46, 0.5);
  sites.push({ d: [0, 1, 0], p: [0, 0, 0], w: 0, skin: false });
  const pos = [];
  const nor = [];
  const mid = [];
  const tag = [];
  sites.forEach((s, i) => {
    let f = cube(1.4);
    const near = sites
      .filter((o) => o !== s)
      .map((o) => [Math.hypot(...add(o.p, s.p, -1)), o])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 26);
    for (const [gap, o] of near) {
      const n = unit(add(o.p, s.p, -1));
      f = slice(f, n, (dot(n, s.p) + dot(n, o.p)) / 2 + (s.w - o.w) / (2 * gap), 0);
    }
    if (s.skin) {
      const u = unit(cross(s.d, Math.abs(s.d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
      const v = cross(s.d, u);
      const turn = rng() * TAU;
      for (let k = 0; k < 8; k++) {
        const a = turn + (k * TAU) / 7;
        const d = k === 7 ? s.d : unit(add(add(s.d, u, 0.21 * Math.cos(a)), v, 0.21 * Math.sin(a)));
        f = slice(f, ...skinPlane(d), 1);
      }
    }
    const c = [0, 0, 0];
    let count = 0;
    for (const q of f) for (const p of q.p) (c[0] += p[0]), (c[1] += p[1]), (c[2] += p[2]), count++;
    if (!count) return;
    c.forEach((x, k) => (c[k] = x / count));
    const seed = (i * 0.618034 + 0.13) % 1;
    for (const q of f) {
      for (let k = 1; k + 1 < q.p.length; k++) {
        for (const p of [q.p[0], q.p[k], q.p[k + 1]]) {
          pos.push(...p);
          nor.push(...q.n);
          mid.push(...c);
          tag.push(seed, q.skin);
        }
      }
    }
  });
  const g = new THREE.BufferGeometry();
  const set = (name, list, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  set('position', pos, 3);
  set('normal', nor, 3);
  set('aC', mid, 3);
  set('aS', tag, 2);
  return { g, pieces: sites.length };
}

// ---- drawing ----------------------------------------------------------------------------------------------------------
/** The figure the Note draws, on the rock and then in what is left of it. The line of the Gap is its axis. */
const FIGURE = /* glsl */ `
float figure(vec3 d){ float az = atan(d.y, d.x), c = clamp(d.z, -1.0, 1.0), s2 = 1.0 - c*c; return cos(az*6.0)*s2*s2 + .95*cos(acos(c)*9.0); }`;
const ROCK_VERT = /* glsl */ `
attribute vec3 aC; attribute vec2 aS;
uniform float uK, uTime, uCalm; uniform mat3 uIn; varying vec3 vP, vN, vO, vA;
mat3 about(vec3 a, float t){ float s = sin(t), c = cos(t), k = 1.0 - c;
  return mat3(a.x*a.x*k + c, a.x*a.y*k + a.z*s, a.x*a.z*k - a.y*s, a.x*a.y*k - a.z*s, a.y*a.y*k + c, a.y*a.z*k + a.x*s, a.x*a.z*k + a.y*s,
    a.y*a.z*k - a.x*s, a.z*a.z*k + c); }
void main(){
  float s = aS.x, shake = smoothstep(.02, .22, uK)*(1.0 - smoothstep(.50, .66, uK));
  // it opens the way an orange does, all at once and not far, and only then do the pieces go their own ways
  float opened = smoothstep(.24, .46, uK), away = pow(max(uK - .42, 0.0)/.58, 1.5), last = .44 + .30*fract(s*7.31);
  float gone = smoothstep(last, last + .24, uK);
  vec3 ax = normalize(vec3(fract(s*17.0), fract(s*31.0), fract(s*53.0)) - .5);
  mat3 m = about(ax, opened*.10*(fract(s*91.0) - .5) + away*(1.0 + 3.2*fract(s*71.0)));
  vec3 q = m*(position - aC)*(1.0 - gone)*(1.0 - .015*opened);
  vec3 c = aC*(1.0 + .085*opened*(.6 + .8*fract(s*23.0)) + away*(.5 + .9*fract(s*37.0)));
  c += uIn*vec3(0.0, 0.0, 1.0)*sin(uTime*(39.0 + 17.0*s) + s*40.0)*.010*shake*uCalm;
  // the tines hold it between them: up, down and along are open, but nothing gets as far as the walls
  vec3 across = uIn*vec3(1.0, 0.0, 0.0); float side = dot(c, across), over = max(abs(side) - .70, 0.0);
  c -= across*sign(side)*(over - .26*(1.0 - exp(-over/.26)))*opened;
  vO = position; vA = vec3(aS.y, s, gone);
  vec4 p = modelMatrix*vec4(c + q, 1.0); vP = p.xyz; vN = normalize(mat3(modelMatrix)*(m*normal));
  gl_Position = gone > .995 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*viewMatrix*p;
}`;
const ROCK_FRAG = /* glsl */ `
precision highp float; precision highp sampler3D;
uniform sampler3D tN; uniform vec3 uSun, uSunC; uniform vec4 uBite[PITS]; uniform float uK, uBump; uniform mat3 uOut; varying vec3 vP, vN, vO, vA;
${AIR}
${FIGURE}
void main(){
  vec3 ray = vP - cameraPosition, N = normalize(vN); float dist = length(ray); ray /= dist;
  vec4 n1 = texture(tN, vO*.42 + .2), n2 = texture(tN, vO*1.55 + .6), n3 = texture(tN, vO*5.1);
  // pocks, in the shape of the ground and in its colour
  float px = length(fwidth(vO)), f2 = smoothstep(.030, .006, px), f3 = smoothstep(.007, .002, px), skin = vA.x; n2 = mix(vec4(.5), n2, f2);
    n3 = mix(vec4(.45), n3, f3);
  float h = n2.a*.07 - smoothstep(.40, .86, n2.g)*.055 + n3.r*.026 - smoothstep(.42, .8, n3.g)*.020;
  // old wounds, some of them big enough to see from a desk forty kilometres away
  vec3 way = normalize(vO);
  for (int i = 0; i < PITS; i++){ float w = uBite[i].w, q = length(way - uBite[i].xyz)/w + (n1.r - .5)*.10;
    h += skin*(q < 1.0 ? -.21*w*(1.0 - q*q*q*q) : .085*w*exp(-(q - 1.0)*(q - 1.0)*22.0)); }
  h *= mix(.35, 1.0, skin);
  vec3 dx = dFdx(vP), dy = dFdy(vP), a = cross(dy, N), b = cross(N, dx); float det = dot(dx, a);
  vec3 g = sign(det)*(dFdx(h)*a + dFdy(h)*b); N = normalize(abs(det)*N - g*uBump);
  vec3 pink = mix(vec3(.47,.165,.165), vec3(.82,.44,.43), smoothstep(.34, .66, n1.a*.6 + n2.b*.4));
    pink = mix(pink, vec3(.27,.085,.095), smoothstep(.42, .85, n2.g)*.65);
  pink = mix(pink, vec3(.93,.70,.66), smoothstep(.62, .80, n1.r*.6 + n3.b*.4)*.5);
  vec3 fresh = mix(vec3(.90,.60,.48), vec3(.98,.82,.69), n2.b)*(.80 + .35*n3.r), alb = mix(fresh, pink, skin);
  // sand creeps to the still places while the rest of it hums
  float f = figure(uOut*normalize(vO)), sand = exp(-f*f*(26.0 + 40.0*smoothstep(.05, .30, uK)))*smoothstep(.02, .22, uK)*skin*(.5 + .8*n3.g);
  alb = mix(alb, vec3(1.0,.86,.72), clamp(sand, 0.0, 1.0)*.9); alb = mix(alb, vec3(1.0,.74,.60), vA.z*.7);
  float nl = max(dot(N, uSun), 0.0); vec3 amb = skyAt(N, 6.0)*.62 + skyAt(-ray, 6.0)*.26 + vec3(.05,.036,.05);
  vec3 c = alb*(uSunC*nl*.92 + amb) + uSunC*pow(1.0 - clamp(dot(-ray, N), 0.0, 1.0), 3.0)*pow(max(dot(ray, uSun), 0.0), 3.0)*alb*.22;
  gl_FragColor = vec4(throughDust(c, ray, dist*.32), 1.0);
}`;
const CLOUD_VERT = /* glsl */ `
uniform float uR, uWide; varying vec3 vP;
void main(){
  vec3 c = modelMatrix[3].xyz, x = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x),
    y = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y);
  vP = c + (x*position.x + y*position.y)*uR*uWide; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.0);
}`;
const CLOUD_FRAG = /* glsl */ `
precision highp float; precision highp sampler3D;
uniform sampler3D tN; uniform vec3 uSun, uSunC, uC; uniform float uR, uWide, uTime, uOutTo, uSheath, uShell, uFill, uLift; varying vec3 vP;
${AIR}
${FIGURE}
// the dust stands between the tips, and thins out before the walls would cut it off with a straight edge
float between(vec3 p){ vec3 w = uC + p*uR - cameraPosition; return smoothstep(1.0, .66, abs(w.x)/max(-w.z, 1.0)/DOOR); }
float dust(vec3 p){
  float open = between(p); if (open <= 0.0) return 0.0;
  float s = length(p) + 1e-4, f = figure(p/s), still = exp(-f*f*3.2);
  vec4 n = texture(tN, p*.23 + vec3(0.0, uTime*.0035, 0.0)), m = texture(tN, p*.85 - vec3(uTime*.006, 0.0, 0.0));
  float q = s/uOutTo + (n.b - .5)*.15 + (m.a - .5)*.035, k = 0.0;
  float up = (s - 1.02 - uLift*.35)/(.05 + .22*uLift); k += uSheath*exp(-up*up)*(.06 + 1.5*still);
  k += uShell*pow(max(.5 + .5*cos(6.28318*(q*3.0 - .02)), 0.0), 7.0)*smoothstep(1.16, 1.02, q)*smoothstep(.10, .30, q)*(.06 + 1.35*still*still);
  k += uFill*smoothstep(1.05, .35, q);
  return k*open*(.04 + 1.6*smoothstep(.30, .74, n.r*.62 + m.g*.46));
}
void main(){
  vec3 ro = (cameraPosition - uC)/uR, rd = normalize(vP - cameraPosition);
  float b = dot(ro, rd), h = b*b - dot(ro, ro) + uWide*uWide*.98; if (h <= 0.0) discard;
  h = sqrt(h); float t0 = max(-b - h, 0.0), dt = (-b + h - t0)/float(STEPS), far = -b*uR;
  float t = t0 + dt*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))), T = 1.0, mu = max(dot(rd, uSun), 0.0);
  vec3 c = vec3(0.0), lit = vec3(1.0,.56,.42)*uSunC*(.13 + .66*mu*mu*mu), dim = vec3(.42,.150,.115)*.62 + skyAt(-rd, 6.0)*.24;
  for (int i = 0; i < STEPS; i++){
    vec3 p = ro + rd*t; float d = dust(p); t += dt;
    if (d > .004){
      float sun = exp(-dust(p + uSun*.18)*1.9 - dust(p + uSun*.5)*1.6), a = 1.0 - exp(-d*dt*1.7);
      c += T*a*mix(dim, lit, sun); T *= 1.0 - a; if (T < .02) break;
    }
  }
  float a = 1.0 - T; if (a < .003) discard;
  gl_FragColor = vec4(mix(c, skyAt(rd, uFogLod)*a, 1.0 - exp(-pow(far*uFog*.42, 1.12))), a);
}`;

/** A claw setting, like a jeweller's. The rock never touches it. */
function seat(u, r, rng) {
  const g = new Geo();
  const lamps = new Lamps();
  const own = { ...u, uSwing: { value: 0 }, uBlur: { value: 0 } }; // the tines bend, this does not
  const at = (a, k, z = 0) => [Math.cos(a) * k * r, Math.sin(a) * k * r, z * r];
  const R = 1.235;
  const ring = (rad, thick, kind, z) => {
    g.paint(kind, 7, rng());
    const n = 56;
    for (let i = 0; i < n; i++) g.rod(at((i / n) * TAU, rad, z), at(((i + 1) / n) * TAU, rad, z), thick * r, { seg: 5, caps: false });
  };
  ring(R, 0.012, K.trim, 0.04);
  ring(R, 0.012, K.trim, -0.04);
  ring(R + 0.034, 0.008, K.brass, 0);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU;
    g.paint(K.trim, 7, rng());
    g.rod(at(a, R, -0.04), at(a, R, 0.04), 0.005 * r, { seg: 4, caps: false });
    lamps.add(at(a, R, 0.056), i % 6 ? LAMP.CREAM : LAMP.AMBER, i % 6 ? 0.8 : 2.2, i % 6 ? 0.09 : 0.14);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4 + 0.125) * TAU;
    g.paint(K.brass, 7, rng());
    g.rod(at(a, R + 0.07), at(a, 1.17), 0.032 * r, { seg: 8 });
    g.rod(at(a, 1.17), at(a, 1.125), 0.02 * r, { seg: 8 });
    g.paint(K.dark, 7, rng());
    g.box(at(a, R + 0.08), [0.1 * r, 0.1 * r, 0.1 * r]);
    lamps.add(at(a, R + 0.16), LAMP.RED, 3.2, 0.2);
  }
  const frame = new THREE.Mesh(g.build(), cityMaterial(own));
  frame.name = 'seat';
  const group = new THREE.Group();
  group.add(frame, lamps.build(own));
  return group;
}

/**
 * o: { at: [x, y, z] in hundreds of metres, r: radius, u: the backdrop's uniforms, seat: false for a rock on its own, steps }
 * Returns { group, r, pieces, crumble(k), turn, update(dt), dispose() }.
 * crumble(k): 0 a rock. .05 to .3 it hums, and sand runs to the still places. .24 to .46 it comes apart along every seam at
 * once. .44 to .98 the pieces turn over, wear away, and the dust stands in shells. 1 it is dust, which takes a while to go.
 */
export function makeRock(G, o = {}) {
  const u = o.u;
  const r = o.r ?? 15;
  const rng = makeRng(o.seed || 'audience');
  const { g, pieces } = cutRock(rng);
  const group = new THREE.Group();
  group.name = 'proving target';
  group.position.fromArray(o.at || [0, 0.6, -400]);
  const shared = { tSky: u.tSky, uMood: u.uMood, uFogLod: u.uFogLod, uFog: u.uFog, uToSky: u.uToSky, uSun: u.uSun, uSunC: u.uSunC, uTime: u.uTime,
    tN: { value: dustVolume() } };
  const pits = BITES.map(([d, w]) => new THREE.Vector4(...d, w * 0.92));
  for (let i = 0; i < 16; i++) pits.push(new THREE.Vector4(...unit(add(spread(16, i), [rng() - 0.5, rng() - 0.5, rng() - 0.5], 0.7)),
    0.07 + 0.17 * rng() ** 2));
  const ru = { ...shared, uK: { value: 0 }, uCalm: { value: G.settings?.reduce ? 0.3 : 1 }, uBump: { value: r * 0.8 },
    uBite: { value: pits }, uIn: { value: new THREE.Matrix3() },
    uOut: { value: new THREE.Matrix3() } };
  const rock = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'rock', defines: { PITS: pits.length }, uniforms: ru, vertexShader: ROCK_VERT,
    fragmentShader: ROCK_FRAG }));
  rock.name = 'rock';
  rock.scale.setScalar(r);
  rock.quaternion.setFromEuler(new THREE.Euler(0.35, 0.7, 0.2));
  const cu = { ...shared, uC: { value: group.position }, uR: { value: r }, uWide: { value: 1.3 } };
  for (const n of ['uOutTo', 'uSheath', 'uShell', 'uFill', 'uLift']) cu[n] = { value: 0 };
  const cloud = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      name: 'rock dust',
      uniforms: cu,
      // DOOR: the opening between the tips, half as wide as this many times its distance from the bridge
      defines: { STEPS: o.steps ?? (G.engine.tier.detail ? 34 : 20), DOOR: 0.0462 },
      vertexShader: CLOUD_VERT,
      fragmentShader: CLOUD_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
  );
  cloud.name = 'rock dust';
  cloud.renderOrder = 14;
  cloud.visible = false;
  rock.frustumCulled = cloud.frustumCulled = false;
  group.add(rock, cloud);
  if (o.seat !== false) group.add(seat(u, r, rng));

  const axis = new THREE.Vector3(0.22, 0.95, 0.2).normalize();
  const spin = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  let k = 0;
  let after = 0;
  /** Which way the Gap runs, as the rock sees it. */
  function line() {
    m.makeRotationFromQuaternion(rock.quaternion);
    ru.uOut.value.setFromMatrix4(m);
    ru.uIn.value.copy(ru.uOut.value).transpose();
  }
  const ramp = (a, b) => smooth(clamp((k - a) / (b - a)));
  function apply() {
    const left = Math.exp(-after / 7);
    ru.uK.value = k;
    rock.visible = k < 0.985;
    cu.uOutTo.value = lerp(1.02, 2.5, ramp(0.44, 1.1)) + after * 0.035;
    cu.uLift.value = ramp(0.06, 0.6);
    cu.uSheath.value = 1.5 * ramp(0.05, 0.3) * (1 - ramp(0.45, 0.75));
    cu.uShell.value = 2.1 * ramp(0.42, 0.72) * lerp(1, 0.2, ramp(0.76, 1)) * left;
    cu.uFill.value = 1.15 * ramp(0.4, 0.6) * (1 - ramp(0.6, 0.94));
    cu.uWide.value = Math.max(1.5, cu.uOutTo.value * 1.24);
    cloud.visible = k > 0.05 && left > 0.03;
  }
  line();
  apply();
  return {
    group,
    rock,
    r,
    pieces,
    turn: 0.012, // radians a second
    crumble(v) {
      k = clamp(v);
      if (k < 1) after = 0;
      apply();
    },
    update(dt) {
      if (k < 0.3) {
        rock.quaternion.premultiply(spin.setFromAxisAngle(axis, this.turn * dt * (1 - ramp(0, 0.3))));
        line();
      }
      if (k === 1 && cloud.visible) {
        after += dt;
        apply();
      }
    },
    dispose() {
      group.traverse((q) => {
        q.geometry?.dispose();
        q.material?.dispose?.();
      });
    },
  };
}
