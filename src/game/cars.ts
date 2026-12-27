import * as THREE from 'three';
import { type Block, buildBlocks } from './voxel';

const GLASS = 0x1d2b45;
const TYRE = 0x17181c;
const HUB = 0xd9dde3;
const TRIM = 0x2a2d34;
const WHITE = 0xf6f4ee;

export interface CarModel {
  car: THREE.Group;
  brakeLights: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>[];
  flame: THREE.Mesh;
}

function lamp(color: number, x: number, z: number) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.22, 0.34),
    new THREE.MeshBasicMaterial({ color }),
  );
  mesh.position.set(x, 0.7, z);
  return mesh;
}

/** A toy-sized block car pointing along +x. Give opponents another paint colour. */
export function buildCar(paint: number, body: 'plain' | 'sporty' | 'drift' = 'plain'): CarModel {
  const blocks: Block[] = [
    // Body, bonnet stripe and bumpers
    { size: [3, 0.55, 1.6], at: [0, 0.65, 0], color: paint },
    { size: [1, 0.06, 0.4], at: [0.95, 0.95, 0], color: WHITE },
    { size: [0.2, 0.3, 1.7], at: [1.55, 0.5, 0], color: TRIM },
    { size: [0.2, 0.3, 1.7], at: [-1.55, 0.5, 0], color: TRIM },
    // Cabin and white roof
    { size: [1.45, 0.5, 1.45], at: [-0.3, 1.17, 0], color: GLASS },
    { size: [1.15, 0.18, 1.5], at: [-0.42, 1.51, 0], color: WHITE },
    // Spoiler
    { size: [0.3, 0.12, 1.75], at: [-1.45, 1.22, 0], color: paint },
    { size: [0.15, 0.3, 0.12], at: [-1.42, 1.02, 0.55], color: TRIM },
    { size: [0.15, 0.3, 0.12], at: [-1.42, 1.02, -0.55], color: TRIM },
  ];
  if (body === 'drift') {
    blocks.push(
      // Wide arches over the wheels
      { size: [0.9, 0.2, 0.3], at: [0.95, 0.9, 0.95], color: TRIM },
      { size: [0.9, 0.2, 0.3], at: [0.95, 0.9, -0.95], color: TRIM },
      { size: [0.9, 0.2, 0.3], at: [-0.95, 0.9, 0.95], color: TRIM },
      { size: [0.9, 0.2, 0.3], at: [-0.95, 0.9, -0.95], color: TRIM },
      // A black stripe down the middle and a big wing on tall stays
      { size: [1.15, 0.04, 0.5], at: [-0.42, 1.62, 0], color: TRIM },
      { size: [0.6, 0.1, 2.3], at: [-1.65, 1.85, 0], color: paint },
      { size: [0.12, 0.8, 0.1], at: [-1.6, 1.4, 0.7], color: TRIM },
      { size: [0.12, 0.8, 0.1], at: [-1.6, 1.4, -0.7], color: TRIM },
      { size: [0.45, 0.1, 2], at: [1.72, 0.32, 0], color: TRIM },
    );
  }
  if (body === 'sporty') {
    blocks.push(
      // Twin stripes over the roof and boot
      { size: [1.15, 0.04, 0.22], at: [-0.42, 1.62, 0.32], color: paint },
      { size: [1.15, 0.04, 0.22], at: [-0.42, 1.62, -0.32], color: paint },
      // A taller, wider wing with end plates
      { size: [0.5, 0.1, 2.1], at: [-1.6, 1.62, 0], color: TRIM },
      { size: [0.55, 0.32, 0.08], at: [-1.6, 1.55, 1.07], color: WHITE },
      { size: [0.55, 0.32, 0.08], at: [-1.6, 1.55, -1.07], color: WHITE },
      { size: [0.12, 0.6, 0.1], at: [-1.55, 1.25, 0.6], color: TRIM },
      { size: [0.12, 0.6, 0.1], at: [-1.55, 1.25, -0.6], color: TRIM },
      // Front splitter, side skirts, air scoop and exhausts
      { size: [0.45, 0.1, 1.95], at: [1.72, 0.32, 0], color: TRIM },
      { size: [1.15, 0.16, 0.14], at: [0, 0.38, 0.87], color: WHITE },
      { size: [1.15, 0.16, 0.14], at: [0, 0.38, -0.87], color: WHITE },
      { size: [0.45, 0.16, 0.5], at: [0.95, 1.04, 0], color: TRIM },
      { size: [0.25, 0.14, 0.18], at: [-1.75, 0.45, 0.4], color: HUB },
      { size: [0.25, 0.14, 0.18], at: [-1.75, 0.45, -0.4], color: HUB },
    );
  }
  for (const x of [-0.95, 0.95]) {
    for (const z of [-0.85, 0.85]) {
      blocks.push({ size: [0.75, 0.7, 0.35], at: [x, 0.36, z], color: TYRE });
      blocks.push({ size: [0.3, 0.28, 0.06], at: [x, 0.36, z + Math.sign(z) * 0.19], color: HUB });
    }
  }

  const car = buildBlocks(blocks);
  car.add(lamp(0xfff3b0, 1.51, -0.5), lamp(0xfff3b0, 1.51, 0.5));
  const brakeLights = [lamp(0x7a1414, -1.51, -0.5), lamp(0x7a1414, -1.51, 0.5)];
  car.add(...brakeLights);
  const flame = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.25, 0.7),
    new THREE.MeshBasicMaterial({ color: 0x49c8ff }),
  );
  flame.position.set(-2.2, 0.55, 0);
  car.add(flame);
  return { car, brakeLights, flame };
}
