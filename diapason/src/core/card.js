// What can this graphics card do? Cores say nothing about it: an iPhone owns up to four, and a thin laptop with eight threads
// may draw slower than a phone. So before anything else is made the card gets a piece of wall to draw, and how long it takes
// decides the finish, and the sharpness of the first picture. From there core/pace.js follows the machine.
//
//   tryCard(gl, anyway)              thousands of wall pixels in a millisecond, after a tenth of a second; 0: it will not say
//   suit(card, screen, tiers, able)  -> { name, start, ms }: the finish that suits it, and the sharpness to begin with
const SIDE = 256; // of the picture it draws for us, in pixels
const LONG = 12; // milliseconds a run has to take before it is believed: some clocks only count whole ones
const LIMIT = 115; // milliseconds: nothing is begun that would end after this, for somebody is waiting for the page

const FLAT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p*.5 + .5; gl_Position = vec4(p, 0.0, 1.0); }`;
// As much work as a wall of the game: ten reads, some of them where another one says, and the light of eight lamps on worn metal.
const WALL = `#version 300 es
precision highp float; uniform sampler2D t; in vec2 v; out vec4 o;
void main(){
  vec4 a = texture(t, v), b = texture(t, v*1.7 + .13), c = texture(t, v*2.3 + .31), d = texture(t, v.yx*1.3 + .57), e = texture(t, v*.61 + .71);
  vec3 n = normalize(vec3(b.xy + c.xy - 1.0, 1.4)), eye = normalize(vec3(v - .5, 1.0)), back = reflect(-eye, n), sum = vec3(0.0);
  vec4 f = texture(t, n.xy*.5 + v), g = texture(t, back.xy*.4 + .5), h = texture(t, back.yx*.2 + e.xy*.1), i = texture(t, v*3.1 + a.w*.01), j = texture(t, v*.23);
  vec3 base = mix(a.rgb, e.rgb, d.w*.5)*(.6 + .4*i.x) + .04; float r = clamp(b.z*c.w + i.y*.2, .06, 1.0), q = r*r*r*r, nv = abs(dot(n, eye)) + 1e-4;
  for (int k = 0; k < 8; k++){
    float at = float(k)*.9 + f.x; vec3 to = vec3(cos(at), sin(at)*.8, 1.1) - eye*d.y; float far = dot(to, to); vec3 l = to*inversesqrt(far), m = normalize(l + eye);
    float nl = clamp(dot(n, l), 0.0, 1.0), nm = clamp(dot(n, m), 0.0, 1.0), lm = clamp(dot(l, m), 0.0, 1.0), w = nm*nm*(q - 1.0) + 1.0;
    float see = .5/(nl*sqrt(nv*nv*(1.0 - q) + q) + nv*sqrt(nl*nl*(1.0 - q) + q) + 1e-4), spot = q/(3.1416*w*w);
    sum += (base*.3183 + (base + (1.0 - base)*exp2((-5.55473*lm - 6.98316)*lm))*spot*see)*nl*(h.rgb + .3)*exp(-far*.1)/(1.0 + far);
  }
  sum += mix(g.rgb, h.rgb, r)*base*(.5 + .5*j.x); o = vec4(sum*.004 + .004, 1.0);
}`;

export function tryCard(gl, anyway = false) {
  // where the processor draws there is nothing to find out, and making the shader alone would take too long
  const who = gl.getExtension('WEBGL_debug_renderer_info');
  const name = `${gl.getParameter(gl.RENDERER)} ${who ? gl.getParameter(who.UNMASKED_RENDERER_WEBGL) : ''}`;
  if (!anyway && /swiftshader|llvmpipe|softpipe|basic render/i.test(name)) return 4;
  const t0 = performance.now();
  const spent = () => performance.now() - t0;
  let late = false;
  const bin = []; // how to be rid of it all again
  const keep = (what, away) => (bin.push(() => gl[away](what)), what);
  const sheet = (data) => {
    const x = keep(gl.createTexture(), 'deleteTexture');
    gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SIDE, SIDE, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, data ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
    if (data) gl.generateMipmap(gl.TEXTURE_2D);
    return x;
  };
  try {
    const q = keep(gl.createProgram(), 'deleteProgram');
    for (const [kind, text] of [[gl.VERTEX_SHADER, FLAT], [gl.FRAGMENT_SHADER, WALL]]) {
      const s = keep(gl.createShader(kind), 'deleteShader');
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(q, s);
    }
    gl.bindAttribLocation(q, 0, 'p');
    const ask = gl.getExtension('KHR_parallel_shader_compile'); // has to be there before the linking, or it does not count
    gl.linkProgram(q);
    if (ask) {
      gl.flush();
      // some drivers think about a shader for a long time: then there is no trial, and nobody waits for the rest of it either
      while (!gl.getProgramParameter(q, ask.COMPLETION_STATUS_KHR)) if ((late = spent() > 0.75 * LIMIT)) return 0;
    }
    if (!gl.getProgramParameter(q, gl.LINK_STATUS) || spent() > LIMIT) return 0;
    const paper = sheet(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, keep(gl.createFramebuffer(), 'deleteFramebuffer'));
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, paper, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return 0;
    const grit = new Uint32Array(SIDE * SIDE);
    for (let i = 0, r = 1; i < grit.length; i++) grit[i] = r = (Math.imul(r, 1664525) + 1013904223) ^ (r >>> 13);
    sheet(new Uint8Array(grit.buffer));
    gl.bindVertexArray(keep(gl.createVertexArray(), 'deleteVertexArray'));
    gl.bindBuffer(gl.ARRAY_BUFFER, keep(gl.createBuffer(), 'deleteBuffer'));
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(q);
    gl.viewport(0, 0, SIDE, SIDE);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND); // every coat shows through the next, or the cards of phones would only draw the last
    gl.blendFunc(gl.ONE, gl.ONE);
    const dot = new Uint8Array(4);
    /** So many coats on the whole sheet. Asking for one pixel is the only way to wait for the card that every browser takes seriously. */
    const run = (coats) => {
      const t = performance.now();
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, coats);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
      return performance.now() - t;
    };
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, 8, 8);
    run(1); // the shader is only finished when it is first used: that is not to count
    gl.disable(gl.SCISSOR_TEST);
    if (spent() > LIMIT) return 0;
    let n = 1;
    let ms = run(n);
    for (let more; ms < LONG && n < 8192 && spent() + ms * (more = ms < LONG / 4 ? 4 : 2) < LIMIT; ) ms = run((n *= more));
    // a card is half asleep when a page opens, and there may be others at work on it: the best of a few
    let best = ms;
    let sum = ms;
    let k = 1;
    for (; k < 7 && spent() + ms < 0.7 * LIMIT; k++) {
      ms = run(n);
      best = Math.min(best, ms);
      sum += ms;
    }
    if (gl.isContextLost() || !dot[3]) return 0;
    return (SIDE * SIDE * n) / 1000 / Math.max(best, sum / k / 2); // a clock that hardly moves is not to be trusted with the best
  } catch (e) {
    console.warn('The graphics card could not be tried:', e);
    return 0;
  } finally {
    const empty = () => bin.reverse().forEach((f) => f());
    if (late) setTimeout(empty, 9000);
    else empty();
  }
}

// THE RECKONING, short enough to be put right with one real measurement (on localhost the console says what was found).
// A wall in Watch 1 takes 10 reads and about 1500 sums a pixel, and the trial draws just that. A whole picture costs WORK walls for
// every pixel it has, with everything that lies behind other things, the city outside and the bloom: timed against the trial on a
// machine that draws both without a card, the average of twelve views in Watch 1. The worst of them cost half as much again. Then
//   milliseconds = WORK x thousands of pixels / card
// and an average view may take ALLOW of them. A finish is only chosen if that leaves it LEAST of the sharpness it asks for.
// What the trial should find, going by published speeds: UHD 620 110, Iris Xe 480, GTX 1050 530, M1 1000, M2 1400, RTX 3060 3000;
// A12 210, A13 270, A14 340, A15 450, A17 600; Adreno 610 50, 650 230, 740 470; Mali G78 220. In doubt the plainer finish is
// taken: the pace makes up for it.
const WORK = { low: 3.8, medium: 4, high: 5.8 };
const ALLOW = { desk: 12, hand: 10 }; // phones get hot, and slow
const LEAST = { desk: { high: 1, medium: 0.7 }, hand: { high: 1, medium: 0.85 } };

/**
 * screen: { area: in CSS pixels, own: its pixels to one of those, touch, mem: gigabytes, cap: more than so many pixels are never
 * drawn }. tiers: from core/engine.js. able: nothing grander than this one.
 */
export function suit(card, { area, own = 1, touch = false, mem = 8, cap = 2.6e6 }, tiers, able = '') {
  const where = touch ? 'hand' : 'desk';
  const all = ['high', 'medium', 'low'];
  // the grandest wants two thirds of a gigabyte for itself: a phone would close the page
  let i = touch && mem < 4 ? 2 : touch || mem < 4 ? 1 : 0;
  if (able) i = Math.max(i, all.indexOf(able));
  for (; ; i++) {
    const { dpr, most = 1 } = tiers[all[i]];
    const room = Math.min(own, Math.sqrt(cap / area));
    const asked = Math.min(room, dpr);
    const ms = (WORK[all[i]] * area * asked * asked) / 1000 / card;
    const sharp = Math.sqrt(ALLOW[where] / ms);
    if (sharp < LEAST[where][all[i]]) continue; // there is no least for the plainest
    const start = Math.min(Math.floor(sharp * 20) / 20, able ? 1 : most, room / asked);
    return { name: all[i], ms, start: Math.max(0.5, Math.round(start * 100) / 100) };
  }
}
