// Neutral studio reflection used before (or without) a room's own probe. size: of one face. Give it the size of the rooms' own
// (tier.env): a material that meets reflections of two sizes needs a program for each.
import * as THREE from 'three';

const makers = new WeakMap();
/** Whoever turns a photograph of a room into soft reflections. There is one, and it stays: a new one has its programs made again. */
export function softener(renderer) {
  if (!makers.has(renderer)) makers.set(renderer, new THREE.PMREMGenerator(renderer));
  return makers.get(renderer);
}
export function makeStudioEnv(renderer, size = 256) {
  const s = new THREE.Scene(),
    g = new THREE.SphereGeometry(10, 24, 16);
  s.add(
    new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthTest: false,
        vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader:
          'varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=mix(vec3(.10,.085,.07),vec3(.34,.31,.27),smoothstep(-.4,.7,n.y)); float a=atan(n.x,n.z); c+=vec3(1.7,1.45,1.1)*smoothstep(.93,.99,sin(a*3.0))*smoothstep(-.1,.2,n.y)*smoothstep(.9,.55,n.y); c+=vec3(2.4,2.1,1.7)*smoothstep(.90,.97,n.y); gl_FragColor=vec4(c*.75,1.0); }',
      }),
    ),
  );
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false, depthBuffer: false });
  new THREE.CubeCamera(0.1, 100, rt).update(renderer, s);
  const t = softener(renderer).fromCubemap(rt.texture).texture;
  rt.dispose();
  g.dispose();
  return t;
}
