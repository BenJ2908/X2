// Procedural PBR textures, rendered once on the GPU at load.
// Each recipe is a GLSL body that fills a Surf from tile coordinates (0..1, seamless).
// Output per recipe: albedo (sRGB), normal, and AO/roughness/metalness packed in R/G/B.
import * as THREE from 'three';

const COMMON = /* glsl */ `
precision highp float;
precision highp int;
#define PI 3.14159265359
struct Surf { vec3 alb; float h; float r; float m; float ao; float a; };
uint hu(uvec2 q){ q = 1103515245U * ((q >> 1U) ^ (q.yx)); uint n = 1103515245U * (q.x ^ (q.y >> 3U)); return n; }
float hash(vec2 p){ ivec2 i = ivec2(floor(p)); return float(hu(uvec2(i + 32768)) >> 8U) / 16777215.0; }
vec2 hash2(vec2 p){ return vec2(hash(p), hash(p + vec2(57.0, 113.0))); }
vec3 hash3(vec2 p){ return vec3(hash(p), hash(p + vec2(57.0,113.0)), hash(p + vec2(241.0,17.0))); }
// value noise that repeats every 'per' cells
float vn(vec2 p, vec2 per){
  vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0);
  // from the middle of a cell: a card that multiplies by 1/per can say mod(per, per) is per, and then every tile shows its edge
  vec2 a = floor(mod(i + .5, per)), b = floor(mod(i + 1.5, per));
  return mix(mix(hash(a), hash(vec2(b.x,a.y)), f.x), mix(hash(vec2(a.x,b.y)), hash(b), f.x), f.y);
}
float fbm(vec2 uv, vec2 per, int oct){
  float s = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < 8; i++){ if (i >= oct) break; s += a * vn(uv * per, per); n += a; a *= 0.5; per *= 2.0; }
  return s / n;
}
// worley: x = nearest, y = second nearest, zw = cell id
vec4 worley(vec2 uv, vec2 per){
  vec2 p = uv * per, i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0; vec2 id = vec2(0.0);
  for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){
    vec2 g = vec2(float(x),float(y)); vec2 c = floor(mod(i+g+.5, per)); vec2 o = hash2(c) * .9 + .05;
    float d = length(g + o - f);
    if (d < d1){ d2 = d1; d1 = d; id = c; } else if (d < d2) d2 = d;
  }
  return vec4(d1, d2, id);
}
float box(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d,0.0)) + min(max(d.x,d.y),0.0); }
float line(float d, float w){ return 1.0 - smoothstep(0.0, w, abs(d)); }
// long thin scratches; returns 0..1 mask
float scratches(vec2 uv, float n, float seed){
  float s = 0.0;
  for (int i = 0; i < 3; i++){
    float fi = float(i); float a = hash(vec2(seed+fi, 3.0));
    vec2 per = vec2(floor(n*(0.6+fi*.5)), 3.0 + fi*2.0);
    vec2 q = (i==1) ? uv.yx : uv;
    q.x += (vn(q*vec2(2.0,2.0)+seed, vec2(2.0))-.5)*0.04*(1.0+a);
    vec2 c = floor(q*per); float h = hash(floor(mod(c+.5,per))+seed*13.0+fi*31.0);
    float x = fract(q.x*per.x); float y = fract(q.y*per.y);
    s = max(s, step(0.86,h) * line(x-.5, .06+.08*a) * smoothstep(0.0,.2,y)*smoothstep(1.0,.7,y));
  }
  return s;
}
`;

// tile: metres covered by one repeat. relief: height in metres represented by h = 0..1.
export const RECIPES = {
  // Painted enamel: neutral, takes any tint. The station's everyday skin.
  enamel: {
    tile: 2.4,
    relief: 0.0022,
    body: `
    float big = fbm(uv, vec2(3.0), 5), fine = fbm(uv, vec2(64.0), 3), peel = fbm(uv, vec2(90.0), 2);
    float drip = fbm(uv*vec2(1.0,1.0), vec2(26.0,2.0), 4);
    float chip = smoothstep(.80,.83, fbm(uv+.31, vec2(17.0), 5)) * smoothstep(.60,.70,fbm(uv, vec2(4.0),3));
    float sc = scratches(uv, 40.0, 2.0);
    float grime = smoothstep(.35,.85, drip*.65+big*.45);
    s.alb = vec3(.86) * mix(1.03, .86, grime) * mix(.97,1.03,fine);
    s.alb = mix(s.alb, vec3(.36,.33,.29), chip*.8);
    s.alb = mix(s.alb, s.alb*.72, sc*.6);
    s.h = .5 + peel*.12 + big*.08 - chip*.5 - sc*.12;
    s.r = mix(.27, .5, grime) + fine*.07 + sc*.18 + chip*.3; s.m = chip*.55; s.ao = 1.0 - chip*.25;`,
  },

  // Riveted enamel sheets, for big flats that carry no modelled detail.
  panel: {
    tile: 2.4,
    relief: 0.01,
    body: `
    vec2 g = uv*2.0; vec2 c = floor(g), f = (fract(g)-.5)*1.2; float d = box(f, vec2(.6-.0045)); float edge = smoothstep(-.0045,.0015,d);
    float id = hash(c+7.0); vec2 q = vec2(abs(f.x)-.545, abs(mod(f.y+.15,.3)-.15)); float rivet = 1.0 - smoothstep(.0075,.012,length(q));
    vec2 q2 = vec2(abs(mod(f.x+.15,.3)-.15), abs(f.y)-.545); rivet = max(rivet, 1.0 - smoothstep(.0075,.012,length(q2)));
    float big = fbm(uv, vec2(3.0), 5), fine = fbm(uv, vec2(64.0), 3), drip = fbm(uv, vec2(40.0,2.0), 5), soot = fbm(uv+.2, vec2(7.0,5.0), 5), sc = scratches(uv, 44.0, 3.0);
    float seam = smoothstep(.05,.0,-d); float grime = clamp(smoothstep(.42,.86,drip*.55+big*.45)*.8 + seam*smoothstep(.3,.7,soot)*.6, 0.0, 1.0);
    s.alb = vec3(.85) * mix(.965,1.02,id) * mix(1.02,.78,grime) * mix(.97,1.02,fine);
    float bleed = smoothstep(.016,.0,abs(q.x))*smoothstep(.0,-.07,mod(f.y+.15,.3)-.15)*step(-.09,mod(f.y+.15,.3)-.15)*step(.55,hash(c*3.0+floor((f.y+.15)/.3)));
    s.alb = mix(s.alb, vec3(.40,.22,.11), bleed*.28); s.alb *= mix(1.0,.42,edge);
    float wear = smoothstep(.56,.74, fine*.45+big*.55) * smoothstep(.016,.0,abs(d+.004)); s.alb = mix(s.alb, vec3(.42,.40,.37), wear*.7); s.alb = mix(s.alb, s.alb*.8, sc*.5);
    s.h = .6 + (id-.5)*.06 - edge*.5 + rivet*.34 + fine*.04 + big*.05 - sc*.05; s.r = mix(.26,.52,grime)+fine*.07+edge*.2+sc*.12; s.m = wear*.6; s.ao = 1.0 - edge*.5 - seam*.08;`,
  },

  // Brushed dark steel.
  steel: {
    tile: 1.6,
    relief: 0.0012,
    body: `
    float br = fbm(uv, vec2(3.0,220.0), 3), br2 = fbm(uv, vec2(9.0,90.0), 3), big = fbm(uv, vec2(3.0), 5);
    float sm = smoothstep(.45,.8,big); float sc = scratches(uv, 30.0, 5.0);
    s.alb = vec3(.50,.50,.49) * mix(.82,1.12,br) * mix(1.0,.78,sm);
    s.alb += sc*.18; s.h = .5 + br*.35 + br2*.2 - sc*.2; s.r = .34 + br2*.14 + sm*.20 - sc*.08; s.m = .95; s.ao = 1.0;`,
  },

  // Brass with tarnish gathered in soft clouds.
  brass: {
    tile: 1.2,
    relief: 0.001,
    body: `
    float big = fbm(uv, vec2(3.0), 6), fine = fbm(uv, vec2(48.0), 4), br = fbm(uv, vec2(4.0,150.0), 3);
    float tar = smoothstep(.5,.82, big*.75+fine*.25); float sc = scratches(uv, 36.0, 9.0);
    s.alb = mix(vec3(.80,.56,.235), vec3(.36,.235,.10), tar*.85) * mix(.92,1.08,br);
    s.alb = mix(s.alb, vec3(.93,.74,.42), sc*.5);
    s.h = .5 + br*.2 + fine*.12 - sc*.15; s.r = mix(.20,.52,tar) + br*.08; s.m = 1.0 - tar*.15; s.ao = 1.0;`,
  },

  // Hammered, heavily painted cast iron.
  iron: {
    tile: 1.6,
    relief: 0.004,
    body: `
    vec4 w = worley(uv, vec2(26.0)); float big = fbm(uv, vec2(3.0), 5), fine = fbm(uv, vec2(50.0), 4);
    float rust = smoothstep(.60,.80, fbm(uv+.17, vec2(5.0), 6)); float drip = fbm(uv, vec2(30.0,2.0), 4);
    s.alb = vec3(.62) * mix(.85,1.08,fine) * mix(1.0,.74,smoothstep(.45,.85,drip));
    s.alb = mix(s.alb, vec3(.30,.135,.055)*mix(.6,1.4,fine), rust*.8);
    s.h = .5 + smoothstep(.0,.8,w.x)*.28 + big*.2 - rust*fine*.35; s.r = .46 + fine*.16 + rust*.35; s.m = .25*(1.0-rust); s.ao = mix(.86,1.0,w.x);`,
  },

  // Studded rubber deck.
  rubber: {
    tile: 1.2,
    relief: 0.004,
    body: `
    vec2 g = uv*12.0; vec2 c = floor(g), f = fract(g)-.5; float d = length(f);
    float stud = 1.0 - smoothstep(.26,.34,d); float big = fbm(uv, vec2(3.0), 6), fine = fbm(uv, vec2(70.0), 3);
    float wear = smoothstep(.42,.74,big); float dust = fbm(uv+.4, vec2(6.0), 5);
    s.alb = mix(vec3(.105,.115,.108), vec3(.165,.17,.155), stud*wear) * mix(.85,1.15,fine);
    s.alb = mix(s.alb, vec3(.27,.25,.21), (1.0-stud)*smoothstep(.5,.85,dust)*.45);
    s.h = .2 + stud*.65 + fine*.08; s.r = mix(.80,.46,stud*wear) + fine*.08; s.m = 0.0; s.ao = mix(.72,1.0,smoothstep(.55,.3,d));`,
  },

  // Polished terrazzo with brass divider strips on the tile edge.
  terrazzo: {
    tile: 3.0,
    relief: 0.0008,
    body: `
    vec4 a = worley(uv, vec2(96.0)), b = worley(uv+.37, vec2(180.0)); float big = fbm(uv, vec2(2.0), 6), fine = fbm(uv, vec2(80.0),3);
    vec3 h1 = hash3(a.zw), h2 = hash3(b.zw+91.0);
    vec3 base = vec3(.60,.565,.49)*mix(.9,1.05,big);
    vec3 chipA = mix(mix(vec3(.74,.71,.64), vec3(.27,.31,.28), step(.52,h1.x)), vec3(.46,.27,.20), step(.86,h1.x));
    float ca = smoothstep(.34+.2*h1.y,.30+.2*h1.y,a.x), cb = smoothstep(.30,.26,b.x)*step(.4,h2.x);
    s.alb = mix(base, mix(vec3(.78,.74,.66),vec3(.30,.29,.26),h2.y), cb*.7); s.alb = mix(s.alb, chipA*mix(.8,1.1,h1.z), ca);
    vec2 e = min(uv, 1.0-uv); float strip = 1.0 - smoothstep(.0022,.0030, min(e.x,e.y));
    float scuff = smoothstep(.5,.85,fbm(uv+.6, vec2(5.0),6));
    s.alb = mix(s.alb, vec3(.76,.55,.25), strip);
    s.h = .5 + strip*.2; s.r = mix(.085,.30,scuff*.8) + fine*.03; s.m = strip; s.ao = 1.0;`,
  },

  // Glazed ceramic tile, running bond.
  tile: {
    tile: 1.2,
    relief: 0.004,
    body: `
    vec2 g = uv*vec2(6.0,12.0); g.x += mod(floor(g.y),2.0)*.5; vec2 c = floor(g); c.x = floor(mod(c.x+.5,6.0)); vec2 f = fract(g)-.5;
    vec2 sz = vec2(.2,.1); float d = box(f*sz, sz*.5 - vec2(.0045)) - .002; float grout = smoothstep(-.0015,.0012,d);
    float id = hash(c+3.0); float big = fbm(uv, vec2(3.0),5), fine = fbm(uv, vec2(60.0),3), glz = fbm(uv, vec2(22.0),3);
    float crack = step(.93,id)*smoothstep(.05,.0,abs(vn(uv*vec2(40.0),vec2(40.0))-.5));
    s.alb = vec3(.84)*mix(.88,1.05,id)*mix(1.0,.92,glz); s.alb = mix(s.alb, vec3(.27,.25,.22)*mix(.7,1.2,fine), grout);
    s.alb *= mix(1.0,.78,smoothstep(.5,.85,big)); s.alb = mix(s.alb, vec3(.2), crack*.6);
    float pillow = smoothstep(-.03,.0,d);
    s.h = .82 - pillow*.22 - grout*.55 + glz*.05 + (id-.5)*.06; s.r = mix(.12+glz*.1, .9, grout) + smoothstep(.5,.85,big)*.18; s.m = 0.0; s.ao = 1.0 - grout*.45;`,
  },

  // Raised-lozenge steel deck.
  tread: {
    tile: 1.0,
    relief: 0.004,
    body: `
    vec2 g = uv*8.0; vec2 c = floor(g); vec2 f = fract(g)-.5; float o = mod(c.x+c.y,2.0);
    f = o < .5 ? vec2(f.x+f.y, f.y-f.x)*.7071 : vec2(f.x-f.y, f.y+f.x)*.7071;
    float d = length(f*vec2(1.0,3.4)); float loz = 1.0 - smoothstep(.34,.44,d);
    float big = fbm(uv, vec2(3.0),6), fine = fbm(uv, vec2(60.0),4); float wear = smoothstep(.4,.7,big);
    s.alb = mix(vec3(.24,.235,.22), vec3(.50,.49,.46), loz*wear) * mix(.85,1.12,fine);
    float rust = smoothstep(.64,.82,fbm(uv+.5,vec2(6.0),6)); s.alb = mix(s.alb, vec3(.27,.13,.06), rust*.6*(1.0-loz*.6));
    s.h = .25 + loz*.6 + fine*.07; s.r = mix(.62,.36,loz*wear) + rust*.25; s.m = mix(.7,.95,loz*wear)*(1.0-rust*.7); s.ao = mix(.8,1.0,loz);`,
  },

  // Open bar grating (alpha tested).
  grate: {
    tile: 0.8,
    relief: 0.02,
    alpha: true,
    body: `
    vec2 g = uv*vec2(16.0,4.0); vec2 f = abs(fract(g)-.5); float bar = smoothstep(.30,.34,f.x), rod = smoothstep(.445,.46,f.y);
    float fine = fbm(uv, vec2(60.0),3), big = fbm(uv, vec2(3.0),5); float k = max(bar, rod);
    s.alb = vec3(.34,.335,.32)*mix(.8,1.15,fine)*mix(1.0,.7,big); s.h = .3+bar*.6; s.r = .45+fine*.2; s.m = .85; s.ao = 1.0; s.a = k;`,
  },

  // Lacquered walnut with a long wavy grain.
  walnut: {
    tile: 1.8,
    relief: 0.001,
    body: `
    float wob = fbm(uv, vec2(2.0,5.0), 4); float x = uv.y*7.0 + wob*2.2; float ring = .5+.5*sin(x*PI*2.0);
    float grain = fbm(uv, vec2(5.0,150.0),4), pore = smoothstep(.62,.78, fbm(uv, vec2(24.0,260.0),2)); float big = fbm(uv, vec2(2.0),5);
    float per = .5+.5*sin((uv.y*7.0 + fbm(uv,vec2(2.0,5.0),4)*2.2)*PI*2.0*3.0);
    s.alb = mix(vec3(.105,.045,.020), vec3(.31,.155,.068), ring*.55+grain*.45) * mix(.85,1.1,per*.4+big*.6);
    s.alb = mix(s.alb, vec3(.04,.017,.008), pore*.6);
    s.h = .5 + grain*.1 - pore*.2; s.r = .19 + grain*.08 + pore*.12 + smoothstep(.5,.8,big)*.08; s.m = 0.0; s.ao = 1.0;`,
  },

  // Creased hide.
  leather: {
    tile: 0.8,
    relief: 0.003,
    body: `
    vec4 w = worley(uv, vec2(44.0)); vec4 w2 = worley(uv+.2, vec2(12.0)); float big = fbm(uv, vec2(3.0),5), fine=fbm(uv,vec2(80.0),2);
    float cr = 1.0 - smoothstep(.0,.16,w.y-w.x); float cr2 = 1.0 - smoothstep(.0,.05,w2.y-w2.x);
    s.alb = vec3(.62)*mix(.72,1.12,big)*mix(1.0,.70,cr*.7)*mix(1.0,.75,cr2); s.h = .6 - cr*.22 - cr2*.25 + fine*.05; s.r = .40 + cr*.2 + fine*.08 - big*.08; s.m = 0.0; s.ao = 1.0-cr*.25;`,
  },

  // Tight woven cloth for uniforms, banners and felt.
  cloth: {
    tile: 0.5,
    relief: 0.0016,
    body: `
    vec2 g = uv*72.0; vec2 c = floor(g), f = fract(g); float o = mod(c.x+c.y,2.0);
    float t = o<.5 ? sin(f.x*PI) * (.6+.4*sin(f.y*PI)) : sin(f.y*PI) * (.6+.4*sin(f.x*PI));
    float big = fbm(uv, vec2(3.0),5), fz = fbm(uv, vec2(120.0),2);
    s.alb = vec3(.74)*mix(.74,1.06,t)*mix(.86,1.08,big)*mix(.9,1.1,fz); s.h = .3+t*.6; s.r = .92; s.m = 0.0; s.ao = mix(.75,1.0,t);`,
  },

  // Ribbed steel sheet, painted, rust runs from the troughs.
  corrugated: {
    tile: 1.2,
    relief: 0.03,
    body: `
    float x = uv.x*8.0; float w = .5+.5*cos(x*PI*2.0); w = smoothstep(.08,.92,w); float big=fbm(uv,vec2(3.0),6), fine=fbm(uv,vec2(56.0),4), drip=fbm(uv,vec2(32.0,2.0),5);
    float rust = smoothstep(.55,.82, drip*.55+big*.45 - w*.06);
    s.alb = vec3(.74)*mix(.8,1.06,w)*mix(.9,1.08,fine); s.alb = mix(s.alb, vec3(.33,.14,.055)*mix(.6,1.3,fine), rust*.55);
    s.h = w; s.r = .46+fine*.1+rust*.3; s.m = .1; s.ao = mix(.6,1.0,w);`,
  },

  // Woven carpet with a small repeating staff-and-dot motif.
  carpet: {
    tile: 1.6,
    relief: 0.004,
    body: `
    vec2 g = uv*vec2(4.0,4.0); vec2 f = fract(g)-.5; float ring = line(length(f)-.27,.020), bar = line(f.y,.018)*step(abs(f.x),.40), dot_ = 1.0-smoothstep(.055,.07,length(f));
    vec2 g2 = fract(g+.5)-.5; float dia = line(abs(g2.x)+abs(g2.y)-.10,.018);
    float weave = .5+.5*sin(uv.x*PI*2.0*160.0)*sin(uv.y*PI*2.0*160.0); float big=fbm(uv,vec2(3.0),5), fz=fbm(uv,vec2(128.0),2);
    float mot = clamp(ring+bar+dot_+dia,0.0,1.0);
    s.alb = mix(vec3(.235,.030,.028), vec3(.60,.42,.17), mot*.85)*mix(.72,1.1,weave)*mix(.82,1.08,big)*mix(.85,1.15,fz);
    s.h = .4+weave*.35+mot*.18; s.r = .95; s.m = 0.0; s.ao = mix(.8,1.0,weave);`,
  },

  // The same carpet, woven for the bridge: midnight, and the motif a little paler.
  carpet_blue: {
    tile: 1.6,
    relief: 0.004,
    body: `
    vec2 g = uv*vec2(4.0,4.0); vec2 f = fract(g)-.5; float ring = line(length(f)-.27,.020), bar = line(f.y,.018)*step(abs(f.x),.40), dot_ = 1.0-smoothstep(.055,.07,length(f));
    vec2 g2 = fract(g+.5)-.5; float dia = line(abs(g2.x)+abs(g2.y)-.10,.018);
    float weave = .5+.5*sin(uv.x*PI*2.0*160.0)*sin(uv.y*PI*2.0*160.0); float big=fbm(uv,vec2(3.0),5), fz=fbm(uv,vec2(128.0),2);
    float mot = clamp(ring+bar+dot_+dia,0.0,1.0);
    s.alb = mix(vec3(.036,.090,.270), vec3(.62,.47,.24), mot*.85)*mix(.72,1.1,weave)*mix(.82,1.08,big)*mix(.85,1.15,fz);
    s.h = .4+weave*.35+mot*.18; s.r = .95; s.m = 0.0; s.ao = mix(.8,1.0,weave);`,
  },

  // Open-cell acoustic foam.
  foam: {
    tile: 0.6,
    relief: 0.01,
    body: `
    vec4 w = worley(uv, vec2(40.0)), w2 = worley(uv+.4, vec2(90.0)); float big=fbm(uv,vec2(3.0),4);
    float p = smoothstep(.05,.45,w.x)*.6 + smoothstep(.05,.45,w2.x)*.4; s.alb = vec3(.50)*mix(.55,1.1,p)*mix(.85,1.1,big);
    s.h = 1.0-p; s.r = .98; s.m = 0.0; s.ao = mix(1.0,.6,p*.6);`,
  },

  // Outer hull plating: nested rectangles at three scales, streaked.
  hull: {
    tile: 12.0,
    relief: 0.12,
    body: `
    float h = 0.0, e = 0.0, tone = 0.0; vec2 p = uv;
    for (int i=0;i<3;i++){ float n = i==0?4.0:(i==1?12.0:32.0); vec2 g = p*vec2(n, n*(i==1?1.5:1.0)); float row = floor(g.y); g.x += hash(vec2(mod(row,n*1.5),float(i)*9.0))*float(int(n)); vec2 c = floor(g); c.x = floor(mod(c.x+.5,n)); vec2 f = fract(g)-.5;
      float id = hash(c+float(i)*41.0); float keep = i==0?1.0:step(.52,hash(c+float(i)*71.0)); float d = max(abs(f.x),abs(f.y)); float gap = smoothstep(.5-.010*n/4.0-.004,.5,d);
      float amp = i==0?.32:(i==1?.24:.14); h += keep*(id-.35)*amp; e = max(e, gap*(i==0?1.0:keep*.7)); tone += keep*(id-.5)*(i==0?.22:.16); }
    float drip = fbm(uv, vec2(60.0,3.0),5), big = fbm(uv,vec2(3.0),6), fine = fbm(uv,vec2(90.0),3);
    s.alb = vec3(.50,.485,.45)*(1.0+tone)*mix(1.08,.72,smoothstep(.4,.85,drip*.6+big*.4))*mix(.92,1.06,fine); s.alb *= mix(1.0,.35,e);
    s.h = .5 + h - e*.35 + fine*.02; s.r = .56+drip*.22; s.m = .35; s.ao = 1.0-e*.55;`,
  },

  // Plain cast deck plate with faint swirl polish, for ceilings and undersides.
  plate: {
    tile: 3.2,
    relief: 0.01,
    body: `
    vec2 g = uv*2.0; vec2 f = fract(g)-.5; vec2 c = floor(g); float d = max(abs(f.x),abs(f.y)); float gap = smoothstep(.492,.499,d);
    vec2 q = abs(abs(f)-.455); float bolt = 1.0-smoothstep(.008,.012,length(q)); float id = hash(c+5.0);
    float big=fbm(uv,vec2(3.0),6), fine=fbm(uv,vec2(64.0),4), drip=fbm(uv,vec2(7.0),5);
    s.alb = vec3(.70)*mix(.92,1.05,id)*mix(1.05,.74,smoothstep(.4,.85,drip*.5+big*.5))*mix(.94,1.05,fine)*mix(1.0,.3,gap);
    s.h = .6 - gap*.6 + bolt*.3 + fine*.04; s.r = .50+fine*.12+big*.1; s.m = .15; s.ao = 1.0-gap*.6;`,
  },

  // Front of house: herringbone walnut blocks, waxed. Turn the UVs 45 degrees for chevrons.
  parquet: {
    tile: 2.4,
    relief: 0.0014,
    body: `
    vec2 g = uv*32.0, c = floor(g); float k = mod(c.x-c.y, 8.0); bool hz = k < 4.0; vec2 o = hz ? vec2(c.x-k, c.y) : vec2(c.x, c.y-(7.0-k));
    vec2 f = hz ? vec2((g.x-o.x)*.25, g.y-o.y) : vec2((g.y-o.y)*.25, g.x-o.x); vec2 id = mod(o, 32.0); float h1 = hash(id+3.0), h2 = hash(id+57.0), h3 = hash(id+131.0);
    float e = min(min(f.x,1.0-f.x)*4.0, min(f.y,1.0-f.y)); float gap = 1.0-smoothstep(.015,.055,e); vec2 q = vec2(f.x*2.0+h1*60.0, f.y+h2*60.0);
    float w = vn(vec2(q.x, q.y*1.5), vec2(997.0)); float ring = .5+.5*sin((q.y*1.6+w*1.7)*PI*3.0); float gr = vn(vec2(q.x*2.0,q.y*13.0),vec2(997.0))*.6+vn(vec2(q.x*5.0,q.y*41.0),vec2(997.0))*.4;
    float big = fbm(uv, vec2(3.0),5), scuff = smoothstep(.52,.85,fbm(uv+.3, vec2(5.0),6));
    s.alb = mix(vec3(.080,.034,.015), vec3(.300,.150,.066), clamp(ring*.30+gr*.42+(h3-.5)*.55+.10,0.0,1.0))*mix(.9,1.08,big); s.alb = mix(s.alb, vec3(.020,.009,.005), gap*.85);
    s.h = .6+(h1-.5)*.10-gap*.45+gr*.04; s.r = .13+gr*.06+scuff*.16+gap*.3; s.m = 0.0; s.ao = 1.0-gap*.35;`,
  },

  // Front of house: figured veneer with a standing, bookmatched flame. For panels and desk fronts.
  burl: {
    tile: 1.3,
    relief: 0.0006,
    body: `
    vec2 p = vec2(abs(fract(uv.x)-.5)*2.0, uv.y); float wa = fbm(p, vec2(2.0,3.0),4), wb = fbm(p+.37, vec2(5.0,4.0),4);
    float d = p.x*2.6 + wa*2.6 + wb*.9 + .35*sin(uv.y*PI*2.0); float ring = .5+.5*sin(d*PI*2.0); ring = mix(ring, ring*ring, .5); float eye = smoothstep(.30,.10, worley(p, vec2(5.0,6.0)).x)*smoothstep(.45,.75,wb);
    float gr = fbm(p, vec2(150.0,7.0),3), pore = smoothstep(.64,.80, fbm(p, vec2(230.0,20.0),2)); float curl = .5+.5*sin((uv.y*26.0+wa*9.0)*PI*2.0/2.0);
    s.alb = mix(vec3(.120,.046,.018), vec3(.430,.215,.088), ring*.52+gr*.34+curl*.14); s.alb = mix(s.alb, vec3(.075,.026,.010), eye*.7+pore*.45);
    s.h = .5+gr*.06-pore*.12; s.r = .13+gr*.05+pore*.10+fbm(uv,vec2(3.0),4)*.06; s.m = 0.0; s.ao = 1.0;`,
  },

  // Front of house: brass that somebody polishes every morning. Same tile as brass, so one can stand in for the other.
  gilt: {
    tile: 1.2,
    relief: 0.0003,
    body: `
    float big = fbm(uv, vec2(3.0), 5), fine = fbm(uv, vec2(60.0), 3); float smear = smoothstep(.50,.80, fbm(uv+.21, vec2(6.0,9.0), 5)); float sc = scratches(uv, 22.0, 9.0);
    s.alb = mix(vec3(.93,.690,.330), vec3(.84,.585,.250), big); s.alb = mix(s.alb, vec3(.66,.43,.18), smear*.22); s.alb = mix(s.alb, vec3(1.0,.84,.54), sc*.3);
    s.h = .5 + fine*.08 - sc*.1; s.r = .15 + smear*.10 + fine*.04; s.m = 1.0; s.ao = 1.0;`,
  },

  // Front of house: deep-buttoned hide.
  tufted: {
    tile: 0.64,
    relief: 0.04,
    body: `
    vec2 g = uv*4.0, p = vec2(g.x+g.y, g.x-g.y)*.5, f = fract(p)-.5; float ph = max(0.0,(1.0-4.0*f.x*f.x)*(1.0-4.0*f.y*f.y)); float puff = pow(ph,.42);
    float bd = length(fract(p+.5)-.5); float but = 1.0-smoothstep(.085,.105,bd); vec4 w = worley(uv, vec2(34.0)); float cr = 1.0-smoothstep(.0,.16,w.y-w.x);
    float big = fbm(uv, vec2(3.0),5), pull = (1.0-smoothstep(.0,.30,abs(f.x*f.y)*4.0))*(1.0-puff);
    s.alb = vec3(.62)*mix(.42,1.08,puff)*mix(.86,1.08,big)*mix(1.0,.84,cr); s.alb = mix(s.alb, vec3(.46), but*.8);
    s.h = mix(.12+puff*.80-cr*.025-pull*.05, .34+.16*sqrt(max(0.0,1.0-bd*bd*90.0)), but); s.r = .34+cr*.14+(1.0-puff)*.22; s.m = 0.0; s.ao = mix(.42,1.0,smoothstep(.0,.45,ph));`,
  },

  // Front of house: marbled linoleum squares, two tones of whatever tint it is given, worn where people walk.
  lino: {
    tile: 1.6,
    relief: 0.0009,
    body: `
    vec2 g = uv*4.0, c = floor(g), f = fract(g); float o = mod(c.x+c.y,2.0), id = hash(c+11.0); vec2 wq = vec2(fbm(uv,vec2(4.0),4), fbm(uv+.43,vec2(4.0),4))-.5;
    float sw = fbm(uv+wq*.35+id*.0, vec2(7.0),6), vein = 1.0-smoothstep(.0,.06,abs(sw-.5)); float fine = fbm(uv, vec2(70.0),3), big = fbm(uv+.2, vec2(3.0),6);
    float e = min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)); float seam = 1.0-smoothstep(.004,.012,e); float wear = smoothstep(.45,.80,big);
    s.alb = mix(vec3(.80,.775,.70), vec3(.285,.275,.255), o)*mix(.90,1.10,sw)*mix(.96,1.04,fine)*mix(.95,1.03,id); s.alb = mix(s.alb, mix(vec3(.62),vec3(.42),1.0-o), vein*.22);
    s.alb = mix(s.alb, s.alb*.80+.02, wear*.6); s.alb *= mix(1.0,.35,seam); s.h = .5-seam*.4+sw*.05; s.r = .24+wear*.26+fine*.06; s.m = 0.0; s.ao = 1.0-seam*.3;`,
  },
};

const VERT = `out vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

function passMaterial(frag, uniforms = {}, out = 'out vec4 o;') {
  return new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: `precision highp float; in vec3 position; ${VERT}`,
    fragmentShader: `${COMMON}\nin vec2 vUv;\n${out}\n${frag}`,
    uniforms,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
  });
}

// One heavy program paints everything about a surface at once, on to a scratch sheet; three small ones, the same for every
// surface, carry it over to the textures that stay. Compiling is what takes the time here (some drivers need a second for
// each recipe), so there is only one program to a recipe, and prepare() has many of them compiled side by side.
const SHEET = 'layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2;';
const paint = (rec) =>
  passMaterial(
    `Surf surf(vec2 uv){ Surf s; s.alb=vec3(.5); s.h=.5; s.r=.5; s.m=0.0; s.ao=1.0; s.a=1.0; ${rec.body} return s; }
    void main(){ Surf s = surf(vUv); o0 = vec4(clamp(s.alb,0.0,1.0), s.a); o1 = vec4(clamp(s.ao,0.0,1.0), clamp(s.r,.04,1.0), clamp(s.m,0.0,1.0), 1.0); o2 = vec4(s.h, 0.0, 0.0, 1.0); }`,
    {},
    SHEET,
  );
const COPY = 'uniform sampler2D t; void main(){ o = texelFetch(t, ivec2(gl_FragCoord.xy), 0); }';
// on small tiers gloss and shade come at half the size: a third of the weight, and only a nose against the wall could tell
const HALF = /* glsl */ `uniform sampler2D t; void main(){ ivec2 p = ivec2(gl_FragCoord.xy)*2;
  o = (texelFetch(t,p,0) + texelFetch(t,p+ivec2(1,0),0) + texelFetch(t,p+ivec2(0,1),0) + texelFetch(t,p+1,0))*.25; }`;
const KEEP = ['cloth', 'strand', 'walnut']; // things that move, and the hands-on work, ask for these at any time
const NORMAL = /* glsl */ `uniform sampler2D t; uniform float k; void main(){ vec2 e = vec2(1.0/float(textureSize(t,0).x), 0.0);
  float l=texture(t,vUv-e.xy).r, r=texture(t,vUv+e.xy).r, d=texture(t,vUv-e.yx).r, u=texture(t,vUv+e.yx).r;
  vec3 n = normalize(vec3((l-r)*.5*k, (d-u)*.5*k, 1.0)); o = vec4(n*.5+.5, texture(t,vUv).r); }`;

export class TexGen {
  constructor(renderer, { size = 1024, aniso = 4 } = {}) {
    this.renderer = renderer;
    this.size = size;
    this.aniso = Math.min(aniso, renderer.capabilities.getMaxAnisotropy());
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.tri = new THREE.Mesh(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)),
    );
    this.tri.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(this.tri);
    this.cache = new Map();
    this.paints = new Map(); // recipe name -> its program, compiled but not used yet
    this.sheet = null;
    this.copy = passMaterial(COPY, { t: { value: null } });
    this.half = size < 1024 ? passMaterial(HALF, { t: { value: null } }) : null;
    this.normal = passMaterial(NORMAL, { t: { value: null }, k: { value: 1 } });
  }

  run(material, target) {
    const r = this.renderer,
      prev = r.getRenderTarget(),
      ac = r.autoClear;
    this.tri.material = material;
    r.autoClear = false;
    r.setRenderTarget(target);
    r.render(this.scene, this.cam);
    r.setRenderTarget(prev);
    r.autoClear = ac;
  }

  target(size, srgb = false) {
    return new THREE.WebGLRenderTarget(size, size, {
      depthBuffer: false,
      type: THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      magFilter: THREE.LinearFilter,
      minFilter: THREE.LinearMipmapLinearFilter,
      generateMipmaps: true,
      anisotropy: this.aniso,
      colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace,
    });
  }
  /** The scratch sheet: colour, occlusion/roughness/metal, height. */
  _sheet(size) {
    if (this.sheet?.width === size) return this.sheet;
    this.sheet?.dispose();
    const s = new THREE.WebGLRenderTarget(size, size, {
      count: 3,
      depthBuffer: false,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      magFilter: THREE.NearestFilter,
      minFilter: THREE.NearestFilter,
      generateMipmaps: false,
    });
    s.textures[0].colorSpace = THREE.SRGBColorSpace;
    // heights deserve more than eight bits, but not every phone can draw anything finer, and then the whole sheet would stay black
    const x = this.renderer.extensions;
    if (x.has('EXT_color_buffer_float') || x.has('EXT_color_buffer_half_float')) s.textures[2].type = THREE.HalfFloatType;
    return (this.sheet = s);
  }

  /** Have the programs for these recipes compiled side by side, off the page's own thread where the browser can do that. */
  async prepare(names, patience = 20000) {
    const s = new THREE.Scene();
    for (const n of names) {
      if (this.cache.has(n) || this.paints.has(n) || !RECIPES[n]) continue;
      const m = paint(RECIPES[n]);
      this.paints.set(n, m);
      s.add(new THREE.Mesh(this.tri.geometry, m));
    }
    if (!s.children.length) return;
    const all = this.renderer.compileAsync(s, this.cam).catch(() => {}); // what does not compile will say so when it is used
    await Promise.race([all, new Promise((ok) => setTimeout(ok, patience))]);
  }
  /** Before `names` are painted: what is not among them makes room, the longest unused first, until there are `most` in all. */
  makeRoom(names, most = Infinity) {
    const want = new Set([...KEEP, ...names]);
    let n = this.cache.size;
    for (const k of names) if (!this.cache.has(k)) n++;
    for (const [k, t] of this.cache) {
      if (n <= most) return;
      if (want.has(k)) continue;
      t.free();
      this.cache.delete(k);
      n--;
    }
  }
  /** Nothing more to paint for now: give the scratch sheet back. */
  tidy() {
    this.sheet?.dispose();
    this.sheet = null;
  }

  /** Returns { map, normalMap, ormMap, tile } for a recipe, building it on first use. */
  get(name) {
    const had = this.cache.get(name);
    if (had) {
      this.cache.delete(name); // to the end of the line, for makeRoom()
      this.cache.set(name, had);
      return had;
    }
    const rec = RECIPES[name];
    if (!rec) throw new Error(`No texture recipe called "${name}"`);
    const size = rec.res ? this.size * rec.res : this.size;
    const sheet = this._sheet(size);
    const alb = this.target(size, true),
      nor = this.target(size),
      orm = this.target(this.half ? size / 2 : size);
    const p = this.paints.get(name) || paint(rec);
    this.run(p, sheet);
    p.dispose();
    this.paints.delete(name);
    const carry = (m, from, to) => {
      m.uniforms.t.value = sheet.textures[from];
      this.run(m, to);
      m.uniforms.t.value = null;
    };
    carry(this.copy, 0, alb);
    carry(this.half || this.copy, 1, orm);
    this.normal.uniforms.k.value = (rec.relief * size) / rec.tile;
    carry(this.normal, 2, nor);
    const out = { map: alb.texture, normalMap: nor.texture, ormMap: orm.texture, tile: rec.tile, alpha: !!rec.alpha };
    out.free = () => [alb, nor, orm].forEach((t) => t.dispose());
    this.cache.set(name, out);
    return out;
  }
}
