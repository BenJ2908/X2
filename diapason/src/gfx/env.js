// Neutral studio reflection used before (or without) a room's own probe.
import * as THREE from 'three';
export function makeStudioEnv(renderer) {
  const s = new THREE.Scene(),
    g = new THREE.SphereGeometry(10, 24, 16);
  s.add(
    new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader:
          'varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=mix(vec3(.10,.085,.07),vec3(.34,.31,.27),smoothstep(-.4,.7,n.y)); float a=atan(n.x,n.z); c+=vec3(1.7,1.45,1.1)*smoothstep(.93,.99,sin(a*3.0))*smoothstep(-.1,.2,n.y)*smoothstep(.9,.55,n.y); c+=vec3(2.4,2.1,1.7)*smoothstep(.90,.97,n.y); gl_FragColor=vec4(c*.75,1.0); }',
      }),
    ),
  );
  const p = new THREE.PMREMGenerator(renderer),
    t = p.fromScene(s, 0.02).texture;
  p.dispose();
  g.dispose();
  return t;
}
