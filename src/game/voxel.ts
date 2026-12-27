import * as THREE from 'three';

/** One block: size, centre position and colour. */
export interface Block {
  size: [number, number, number];
  at: [number, number, number];
  color: number;
  /** Shines by itself, whatever the light, and casts no shadow. */
  glow?: boolean;
}

const cube = new THREE.BoxGeometry(1, 1, 1);

/** Turns blocks into one instanced mesh per colour, so thousands stay cheap to draw. */
export function buildBlocks(blocks: Block[]): THREE.Group {
  const byLook = new Map<string, Block[]>();
  for (const block of blocks) {
    const look = `${block.color}-${block.glow ?? false}`;
    const list = byLook.get(look);
    if (list) list.push(block);
    else byLook.set(look, [block]);
  }

  const group = new THREE.Group();
  const helper = new THREE.Object3D();
  for (const list of byLook.values()) {
    const { color, glow } = list[0];
    const material = glow
      ? new THREE.MeshBasicMaterial({ color })
      : new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.InstancedMesh(cube, material, list.length);
    list.forEach((block, i) => {
      helper.position.set(...block.at);
      helper.scale.set(...block.size);
      helper.updateMatrix();
      mesh.setMatrixAt(i, helper.matrix);
    });
    mesh.castShadow = !glow;
    mesh.receiveShadow = !glow;
    // The instances spread far beyond the unit cube the culling test would use.
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}
