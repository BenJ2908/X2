// STAND-IN. Everything outside the windows. makeBackdrop(G, L, { view }) -> { scene, camera, scale, origin, visible, update(dt) }
import * as THREE from 'three';
export function makeBackdrop() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0.5, 0.36, 0.27);
  return { scene, camera: new THREE.PerspectiveCamera(74, 1, 0.1, 5000), scale: 0.01, origin: new THREE.Vector3(), visible: true, update() {} };
}
