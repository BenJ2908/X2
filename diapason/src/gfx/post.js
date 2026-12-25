// HDR pipeline: scene -> bloom -> grade -> screen.
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.0,1.0); }';
const mat = (fs, uniforms, o = {}) =>
  new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, ...o });

export class Post {
  constructor(renderer, tier) {
    this.r = renderer;
    this.tier = tier;
    this.enabled = tier.bloom > 0;
    // Not every phone can draw into half floats, or into several samples of them. Ask once: a plainer picture beats a black one.
    this.type = THREE.HalfFloatType;
    this.msaa = tier.msaa;
    if (this.msaa && !this._can()) this.msaa = 0;
    if (!this.msaa && !this._can()) this.type = THREE.UnsignedByteType;
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.tri = new THREE.Mesh(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)),
    );
    this.tri.frustumCulled = false;
    this.scene.add(this.tri);
    this.down = mat(
      `uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 vUv;
      vec3 s(vec2 o){ vec3 c = texture2D(t, vUv+o*px).rgb; return any(isnan(c)) ? vec3(0.0) : clamp(c, 0.0, 24.0); } // or one broken pixel grows into a blinking square
      float w(vec3 c){ return 1.0/(1.0+max(c.r,max(c.g,c.b))*first); }
      void main(){ vec3 a=s(vec2(-1.,-1.)), b=s(vec2(1.,-1.)), c=s(vec2(-1.,1.)), d=s(vec2(1.,1.)), e=s(vec2(0.)); float wa=w(a),wb=w(b),wc=w(c),wd=w(d),we=w(e)*2.0; vec3 k=(a*wa+b*wb+c*wc+d*wd+e*we)/(wa+wb+wc+wd+we);
        if(first>.5){ float l=max(k.r,max(k.g,k.b)); k*=smoothstep(.7,2.2,l); } gl_FragColor=vec4(k,1.0); }`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } },
    );
    this.up = mat(
      `uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vUv; void main(){ vec3 c=texture2D(t,vUv).rgb*4.0; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1., i==0||i==2?-1.:1.); c+=texture2D(t,vUv+o*px).rgb; c+=texture2D(t,vUv+vec2(o.x,0.0)*px*1.4*step(.5,mod(float(i),2.0))+vec2(0.0,o.y)*px*1.4*(1.0-step(.5,mod(float(i),2.0)))).rgb*2.0; } gl_FragColor=vec4(c/16.0*k,1.0); }`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } },
      { blending: THREE.AdditiveBlending, transparent: true },
    );
    this.u = {
      t: { value: null },
      b: { value: null },
      px: { value: new THREE.Vector2() },
      time: { value: 0 },
      expo: { value: 1 },
      gam: { value: 1 }, // the player's own brightness setting, after everything else
      bloom: { value: 0.55 },
      vig: { value: 0.32 },
      sat: { value: 1.04 },
      con: { value: 1.0 },
      lift: { value: new THREE.Color(0, 0, 0) },
      gain: { value: new THREE.Color(1, 1, 1) },
      hurt: { value: 0 },
      fade: { value: 0 },
      fadeC: { value: new THREE.Color(0, 0, 0) },
      ca: { value: 0 },
      grain: { value: 0.028 },
      ring: { value: new THREE.Vector4(0.5, 0.5, 0, 0) },
      asp: { value: 1 },
      fx: { value: this.msaa ? 0 : 1 }, // the picture smooths its own edges
      flash: { value: 0 },
    };
    this.comp = mat(
      `uniform sampler2D t,b; uniform vec2 px; uniform float time,expo,gam,bloom,vig,sat,con,hurt,fade,ca,grain,asp,fx,flash; uniform vec3 lift,gain,fadeC; uniform vec4 ring; varying vec2 vUv;
      vec3 agx(vec3 x){ vec3 a=x*x, c=a*a; return 15.5*c*a-40.14*c*x+31.96*c-6.868*a*x+.4298*a+.1191*x-.00232; }
      vec3 tone(vec3 c){ const mat3 I=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104); const mat3 O=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
        c=I*max(c,vec3(1e-6)); c=clamp(log2(c),-12.47393,4.026069); c=(c+12.47393)/16.5; c=agx(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,0.0),vec3(1.16*con)); c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.12*sat); c=O*c; return clamp(c,0.0,1.0); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+time*7.13)*43758.5453); }
      float L(vec3 c){ c=c/(1.0+c); return dot(c,vec3(.299,.587,.114)); }
      vec3 S(vec2 u){ return texture2D(t,u).rgb; }
      vec3 aa(vec2 u){ vec3 m=S(u); float lm=L(m), a=L(S(u+vec2(-px.x,-px.y))), b_=L(S(u+vec2(px.x,-px.y))), c=L(S(u+vec2(-px.x,px.y))), d=L(S(u+px)); float mn=min(lm,min(min(a,b_),min(c,d))), mx=max(lm,max(max(a,b_),max(c,d))); if(mx-mn<.05) return m; vec2 dir=vec2(-((a+b_)-(c+d)),(a+c)-(b_+d)); float r=max((a+b_+c+d)*.03,.0078); dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+r),-6.0,6.0)*px; vec3 A=.5*(S(u+dir*(1./3.-.5))+S(u+dir*(2./3.-.5))), B=A*.5+.25*(S(u-dir*.5)+S(u+dir*.5)); float lb=L(B); return (lb<mn||lb>mx)?A:B; }
      void main(){ vec2 u=vUv; if(ring.w>0.0){ vec2 d=(u-ring.xy)*vec2(asp,1.0); float r=length(d); float q=(r-ring.z)/.09; float e=exp(-q*q)*ring.w; u-=normalize(d+1e-5)*vec2(1.0/asp,1.0)*e*.045; }
        vec2 cc=u-.5; float ab=ca+hurt*.004; vec3 c; if(ab>.0002) c=vec3(S(u+cc*ab).r,S(u).g,S(u-cc*ab).b); else c=fx>.5?aa(u):S(u);
        c+=texture2D(b,u).rgb*bloom; c*=expo; float v=1.0-vig*smoothstep(.25,1.05,length(cc*vec2(1.0,.92))*1.35); c*=v; c=c*gain+lift*.05;
        c=mix(c,vec3(.55,.03,.01)*(.25+dot(c,vec3(.33))),hurt*smoothstep(.22,.75,length(cc)));
        c+=flash*vec3(1.0,.93,.8); c=pow(tone(c),vec3(gam)); c+=(h(gl_FragCoord.xy)-.5)*grain*(1.0-.6*dot(c,vec3(.33))); c=mix(c,fadeC,fade); gl_FragColor=vec4(c,1.0); }`,
      this.u,
    );
    this.rts = [];
  }
  /** Can this machine draw into a target like that at all? */
  _can() {
    const t = new THREE.WebGLRenderTarget(4, 4, { type: this.type, samples: this.msaa });
    this.r.setRenderTarget(t);
    const gl = this.r.getContext();
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    this.r.setRenderTarget(null);
    t.dispose();
    return ok;
  }
  /** Several samples a pixel are more than this machine has time for: smooth the edges the cheap way from now on. */
  plain() {
    if (!this.msaa) return;
    this.msaa = 0;
    this.u.fx.value = 1;
    this.w = 0; // the next setSize makes new targets
  }
  setSize(w, h) {
    if (this.w === w && this.h === h) return;
    this.w = w;
    this.h = h;
    this.hdr?.dispose();
    this.rts.forEach((t) => t.dispose());
    this.rts = [];
    const o = {
      type: this.type,
      colorSpace: this.type === THREE.HalfFloatType ? THREE.NoColorSpace : THREE.SRGBColorSpace, // eight bits must be spent on the dark end
      format: THREE.RGBAFormat,
      depthBuffer: false,
      magFilter: THREE.LinearFilter,
      minFilter: THREE.LinearFilter,
    };
    this.hdr = new THREE.WebGLRenderTarget(w, h, {
      ...o,
      depthBuffer: true,
      samples: this.msaa,
      resolveDepthBuffer: false,
      stencilBuffer: false,
    });
    let a = w,
      b = h;
    for (let i = 0; i < Math.max(1, this.tier.bloom); i++) {
      a = Math.max(2, a >> 1);
      b = Math.max(2, b >> 1);
      this.rts.push(new THREE.WebGLRenderTarget(a, b, o));
    }
    this.u.px.value.set(1 / w, 1 / h);
    this.u.asp.value = w / h;
  }
  /** Start on the shaders at once, side by side, so that they are ready for the first picture. */
  prepare() {
    for (const [m, target] of [[this.down, this.hdr], [this.up, this.hdr], [this.comp, null]]) {
      this.tri.material = m;
      this.r.setRenderTarget(target);
      this.r.compile(this.scene, this.cam);
    }
    this.r.setRenderTarget(null);
  }
  pass(m, target, clear) {
    this.tri.material = m;
    this.r.setRenderTarget(target);
    if (clear) this.r.clear(true, false, false);
    this.r.render(this.scene, this.cam);
  }
  /** Draw this.hdr to the canvas (or to `target`). */
  finish(target = null) {
    const n = this.rts.length;
    let src = this.hdr.texture,
      w = this.w,
      h = this.h;
    for (let i = 0; i < n; i++) {
      this.down.uniforms.t.value = src;
      this.down.uniforms.px.value.set(1 / w, 1 / h);
      this.down.uniforms.first.value = i ? 0 : 1;
      this.pass(this.down, this.rts[i]);
      src = this.rts[i].texture;
      w = this.rts[i].width;
      h = this.rts[i].height;
    }
    for (let i = n - 1; i > 0; i--) {
      const s = this.rts[i];
      this.up.uniforms.t.value = s.texture;
      this.up.uniforms.px.value.set(1 / s.width, 1 / s.height);
      this.up.uniforms.k.value = 0.9;
      this.pass(this.up, this.rts[i - 1]);
    }
    this.u.t.value = this.hdr.texture;
    this.u.b.value = this.rts[0].texture;
    this.pass(this.comp, target);
  }
  dispose() {
    this.hdr?.dispose();
    this.rts.forEach((t) => t.dispose());
  }
}
