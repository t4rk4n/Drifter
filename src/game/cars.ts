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
export function buildCar(paint: number): CarModel {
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
