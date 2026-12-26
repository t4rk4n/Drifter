import * as THREE from 'three';

/** One block: size, centre position and colour. */
export interface Block {
  size: [number, number, number];
  at: [number, number, number];
  color: number;
}

const cube = new THREE.BoxGeometry(1, 1, 1);

/** Turns blocks into one instanced mesh per colour, so thousands stay cheap to draw. */
export function buildBlocks(blocks: Block[]): THREE.Group {
  const byColor = new Map<number, Block[]>();
  for (const block of blocks) {
    const list = byColor.get(block.color);
    if (list) list.push(block);
    else byColor.set(block.color, [block]);
  }

  const group = new THREE.Group();
  const helper = new THREE.Object3D();
  for (const [color, list] of byColor) {
    const mesh = new THREE.InstancedMesh(
      cube,
      new THREE.MeshLambertMaterial({ color }),
      list.length,
    );
    list.forEach((block, i) => {
      helper.position.set(...block.at);
      helper.scale.set(...block.size);
      helper.updateMatrix();
      mesh.setMatrixAt(i, helper.matrix);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // The instances spread far beyond the unit cube the culling test would use.
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}
