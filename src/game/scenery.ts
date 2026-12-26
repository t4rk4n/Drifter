import type { Track } from './track';
import { type Block, buildBlocks } from './voxel';

type Prop = (x: number, z: number, random: () => number) => Block[];

const pick = (random: () => number, colors: number[]) => colors[Math.floor(random() * colors.length)];

const tree: Prop = (x, z, random) => {
  const leaf = pick(random, [0x4f9d4a, 0x3f8a45, 0x74ad45]);
  const s = 0.8 + random() * 0.5;
  return [
    { size: [0.7 * s, 1.6 * s, 0.7 * s], at: [x, 0.8 * s, z], color: 0x7b5234 },
    { size: [3.2 * s, 1.8 * s, 3.2 * s], at: [x, 2.4 * s, z], color: leaf },
    { size: [2 * s, 1.2 * s, 2 * s], at: [x, 3.9 * s, z], color: leaf },
  ];
};

const rock: Prop = (x, z, random) => {
  const s = 0.7 + random();
  return [
    { size: [2 * s, 1 * s, 1.6 * s], at: [x, 0.5 * s, z], color: 0x9a938a },
    { size: [1 * s, 0.8 * s, 1 * s], at: [x + 0.5 * s, 1.2 * s, z], color: 0xaaa399 },
  ];
};

const house: Prop = (x, z, random) => {
  const wall = pick(random, [0xf1e6cf, 0xe9b64b, 0x6fa8d6]);
  return [
    { size: [6, 3, 5], at: [x, 1.5, z], color: wall },
    { size: [6.6, 0.8, 5.6], at: [x, 3.4, z], color: 0xb8432f },
    { size: [6.6, 0.7, 3.4], at: [x, 4.15, z], color: 0xa33a29 },
    { size: [1.1, 1.8, 0.2], at: [x - 1.4, 0.9, z + 2.55], color: 0x5a3a26 },
    { size: [1.6, 1.1, 0.2], at: [x + 1.3, 1.8, z + 2.55], color: 0x2d4263 },
  ];
};

const tuft: Prop = (x, z) => [{ size: [0.9, 0.35, 0.9], at: [x, 0.17, z], color: 0x9bab52 }];

/** Stacked tyres along the outside of each corner. */
function tyreStacks(track: Track): Block[] {
  const blocks: Block[] = [];
  for (const corner of track.corners) {
    for (let s = corner.start + 2; s < corner.start + corner.length; s += 3) {
      const p = track.sample(s);
      const offset = -corner.dir * (track.halfWidth + 6);
      const x = p.x - Math.sin(p.heading) * offset;
      const z = p.y + Math.cos(p.heading) * offset;
      const top = Math.floor(s / 3) % 2 ? 0xd8322a : 0xf2f2f2;
      blocks.push(
        { size: [1.3, 0.55, 1.3], at: [x, 0.28, z], color: 0x202126 },
        { size: [1.3, 0.55, 1.3], at: [x, 0.86, z], color: top },
      );
    }
  }
  return blocks;
}

export function buildScenery(track: Track) {
  const centre = Array.from({ length: Math.ceil(track.length / 3) }, (_, i) => track.sample(i * 3));

  // Fixed pseudo-random positions so the level looks the same every time.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Scatter over the whole track and a generous border around it.
  const xs = centre.map((p) => p.x);
  const zs = centre.map((p) => p.y);
  const left = Math.min(...xs) - 70;
  const top = Math.min(...zs) - 70;
  const width = Math.max(...xs) + 70 - left;
  const depth = Math.max(...zs) + 70 - top;

  const blocks = tyreStacks(track);
  const scatter = (prop: Prop, count: number, clearance: number) => {
    for (let placed = 0, tries = 0; placed < count && tries < count * 30; tries++) {
      const x = left + random() * width;
      const z = top + random() * depth;
      const margin = track.halfWidth + clearance;
      if (centre.some((p) => Math.hypot(p.x - x, p.y - z) < margin)) continue;
      blocks.push(...prop(x, z, random));
      placed++;
    }
  };
  scatter(house, 14, 13);
  scatter(tree, 260, 10);
  scatter(rock, 80, 9);
  scatter(tuft, 700, 4);
  return buildBlocks(blocks);
}
