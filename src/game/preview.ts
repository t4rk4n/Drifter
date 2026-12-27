import * as THREE from 'three';
import { buildCar } from './cars';
import { type CarId, CARS } from './upgrades';

const WIDTH = 640;
const HEIGHT = 340;

const cache = new Map<CarId, string>();

/** A picture of a car seen from its front corner, as a data URL. */
export function carPreview(id: CarId): string {
  const known = cache.get(id);
  if (known) return known;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(WIDTH, HEIGHT, false);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x8a7350, 1.7));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.7);
  sun.position.set(3, 8, 5);
  scene.add(sun);

  const { car, flame } = buildCar(CARS[id].paint, CARS[id].body);
  flame.visible = false;
  scene.add(car);

  const halfWidth = 2.5;
  const halfHeight = (halfWidth * HEIGHT) / WIDTH;
  const camera = new THREE.OrthographicCamera(
    -halfWidth,
    halfWidth,
    halfHeight,
    -halfHeight,
    0.1,
    50,
  );
  camera.position.set(6, 4.5, 7);
  camera.lookAt(0, 0.75, 0);
  renderer.render(scene, camera);
  // Read the picture before the browser clears the canvas.
  const url = renderer.domElement.toDataURL();

  renderer.dispose();
  renderer.forceContextLoss();
  cache.set(id, url);
  return url;
}
