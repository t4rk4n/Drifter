import { CAMERA } from './camera';
import type { Track } from './track';
import type { Theme } from './tracks';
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

// After dark: a harbour town with lit windows.

const WINDOW = 0xffd77a;

const block: Prop = (x, z, random) => {
  const wall = pick(random, [0x2b3350, 0x3a2f4d, 0x24404a]);
  const height = 4 + Math.floor(random() * 3) * 1.5;
  const blocks: Block[] = [
    { size: [6, height, 6], at: [x, height / 2, z], color: wall },
    { size: [6.4, 0.4, 6.4], at: [x, height + 0.2, z], color: 0x171b2b },
  ];
  // Some windows are lit, on the two sides the camera can see.
  for (let y = 1.2; y < height - 0.5; y += 1.5) {
    for (const along of [-1.8, 0, 1.8]) {
      if (random() < 0.45) {
        blocks.push({ size: [0.9, 0.8, 0.1], at: [x + along, y, z + 3.05], color: WINDOW, glow: true });
      }
      if (random() < 0.45) {
        blocks.push({ size: [0.1, 0.8, 0.9], at: [x - 3.05, y, z + along], color: WINDOW, glow: true });
      }
    }
  }
  return blocks;
};

const containers: Prop = (x, z, random) => {
  const colour = () => pick(random, [0x9c3b34, 0x2f6f8f, 0x3f7d54, 0xb0812f]);
  const blocks: Block[] = [
    { size: [6, 2.2, 2.4], at: [x, 1.1, z], color: colour() },
    { size: [6, 2.2, 2.4], at: [x, 1.1, z + 2.7], color: colour() },
  ];
  if (random() < 0.5) blocks.push({ size: [6, 2.2, 2.4], at: [x + 0.5, 3.3, z + 0.4], color: colour() });
  return blocks;
};

const pine: Prop = (x, z, random) => {
  const s = 0.8 + random() * 0.5;
  const leaf = pick(random, [0x1f4a44, 0x25564a, 0x1c3f45]);
  return [
    { size: [0.6 * s, 1.2 * s, 0.6 * s], at: [x, 0.6 * s, z], color: 0x3d2b29 },
    { size: [2.8 * s, 1.1 * s, 2.8 * s], at: [x, 1.7 * s, z], color: leaf },
    { size: [2 * s, 1.1 * s, 2 * s], at: [x, 2.8 * s, z], color: leaf },
    { size: [1.1 * s, 1.1 * s, 1.1 * s], at: [x, 3.9 * s, z], color: leaf },
  ];
};

const neonSign: Prop = (x, z, random) => {
  const neon = pick(random, [0xff3fa4, 0x35e0ff, 0x9dff57]);
  return [
    { size: [0.3, 3, 0.3], at: [x - 1.8, 1.5, z], color: 0x3b4058 },
    { size: [0.3, 3, 0.3], at: [x + 1.8, 1.5, z], color: 0x3b4058 },
    { size: [4.6, 2, 0.3], at: [x, 3.8, z], color: 0x141726 },
    { size: [3.6, 0.3, 0.1], at: [x, 4.3, z + 0.2], color: neon, glow: true },
    { size: [2.4, 0.3, 0.1], at: [x - 0.4, 3.4, z + 0.2], color: neon, glow: true },
  ];
};

/** Street lamps along the road, on alternating sides, and where their light falls. */
export function lampSpots(track: Track) {
  const centre = Array.from({ length: Math.ceil(track.length / 3) }, (_, i) => track.sample(i * 3));
  const spots: { x: number; z: number; lightX: number; lightZ: number }[] = [];
  for (let s = 12, i = 0; s < track.length - 6; s += 24, i++) {
    const p = track.sample(s);
    const side = i % 2 ? 1 : -1;
    const at = (offset: number) => ({
      x: p.x - Math.sin(p.heading) * offset * side,
      z: p.y + Math.cos(p.heading) * offset * side,
    });
    const post = at(track.halfWidth + 3.5);
    // No lamp where it would stand in another part of the road, or in its tyres.
    if (centre.some((c) => Math.hypot(c.x - post.x, c.y - post.z) < track.halfWidth + 3)) continue;
    const light = at(track.halfWidth);
    spots.push({ ...post, lightX: light.x, lightZ: light.z });
  }
  return spots;
}

function lamps(track: Track): Block[] {
  return lampSpots(track).flatMap(({ x, z, lightX, lightZ }): Block[] => [
    { size: [0.3, 4.4, 0.3], at: [x, 2.2, z], color: 0x50566e },
    {
      size: [0.8, 0.35, 0.8],
      at: [x + (lightX - x) * 0.2, 4.5, z + (lightZ - z) * 0.2],
      color: 0xfff0b8,
      glow: true,
    },
  ]);
}

// The city: tall buildings along the streets, and side streets that cross the route.

const STREET = 0x56555e;
const PAINT = 0xe8e6df;

interface Street {
  x: number;
  z: number;
  /** Along the street. */
  dx: number;
  dz: number;
  length: number;
}

/** Side streets: straight on where the route turns off, and across the long straights. */
function sideStreets(track: Track): Street[] {
  const streets: Street[] = [];
  const ahead = (s: number, length: number) => {
    const p = track.sample(s);
    const dx = Math.cos(p.heading);
    const dz = Math.sin(p.heading);
    streets.push({ x: p.x, z: p.y, dx, dz, length });
  };
  const across = (s: number) => {
    const p = track.sample(s);
    const dx = -Math.sin(p.heading);
    const dz = Math.cos(p.heading);
    streets.push({ x: p.x - dx * 35, z: p.y - dz * 35, dx, dz, length: 70 });
  };
  track.corners.forEach((corner, i) => {
    if (corner.kind !== 'sharp') return;
    ahead(corner.start, 40);
    const before = track.corners[(i + track.corners.length - 1) % track.corners.length];
    const end = before.start + before.length;
    const straight = (corner.start - end + track.length) % track.length;
    if (straight > 55) across(end + straight / 2);
  });
  return streets;
}

/** How far a point is from the middle line of a street. */
function fromStreet({ x, z, dx, dz, length }: Street, px: number, pz: number) {
  const along = Math.max(0, Math.min(length, (px - x) * dx + (pz - z) * dz));
  return Math.hypot(px - x - dx * along, pz - z - dz * along);
}

function streetBlocks(track: Track, streets: Street[]): Block[] {
  const width = track.halfWidth * 2;
  return streets.flatMap(({ x, z, dx, dz, length }): Block[] => {
    const blocks: Block[] = [];
    // Laid in short squares, which also lets a street run at an angle.
    for (let s = 0; s <= length; s += 1) {
      for (let o = -width / 2 + 0.5; o < width / 2; o += 1) {
        const dash = Math.abs(o) < 0.6 && s % 6 < 3;
        blocks.push({
          size: [1.45, 0.02, 1.45],
          at: [x + dx * s - dz * o, dash ? 0.02 : 0.01, z + dz * s + dx * o],
          color: dash ? PAINT : STREET,
        });
      }
    }
    return blocks;
  });
}

function cityBuildings(track: Track, streets: Street[], random: () => number): Block[] {
  const centre = Array.from({ length: Math.ceil(track.length / 2) }, (_, i) => track.sample(i * 2));
  const yaw = (CAMERA.yaw * Math.PI) / 180;
  // Along the ground, from the camera into the picture.
  const away = { x: Math.sin(yaw), z: -Math.cos(yaw) };
  const climb = Math.tan((CAMERA.pitch * Math.PI) / 180);

  const xs = centre.map((p) => p.x);
  const zs = centre.map((p) => p.y);
  const blocks: Block[] = [];
  const size = 9;
  for (let x = Math.min(...xs) - 60; x < Math.max(...xs) + 60; x += 12) {
    for (let z = Math.min(...zs) - 60; z < Math.max(...zs) + 60; z += 12) {
      const clear = track.halfWidth + 9;
      if (centre.some((p) => Math.hypot(p.x - x, p.y - z) < clear)) continue;
      if (streets.some((street) => fromStreet(street, x, z) < track.halfWidth + 6)) continue;
      // No taller than lets the road behind be seen.
      let height = 7 + Math.floor(random() * 5) * 3;
      for (const p of centre) {
        const along = (p.x - x) * away.x + (p.y - z) * away.z;
        const aside = Math.abs((p.x - x) * away.z - (p.y - z) * away.x);
        if (along > 0 && aside < size + track.halfWidth) {
          height = Math.min(height, (along - track.halfWidth - 6) * climb);
        }
      }
      height = Math.max(1.5, height);
      const wall = pick(random, [0xb9654a, 0xd8cfbd, 0x7d8ea6, 0x9aa89b, 0xc9a15f, 0x6d6f7a]);
      blocks.push(
        { size: [size, height, size], at: [x, height / 2, z], color: wall },
        { size: [size + 0.4, 0.4, size + 0.4], at: [x, height + 0.2, z], color: 0x4a4b55 },
        { size: [3, 0.9, 2], at: [x - 1.5, height + 0.8, z - 1], color: 0x8b8e96 },
      );
      for (let y = 2; y < height - 1; y += 2.6) {
        blocks.push(
          { size: [size - 1.6, 1.1, 0.1], at: [x, y, z + size / 2], color: 0x2d4263 },
          { size: [0.1, 1.1, size - 1.6], at: [x - size / 2, y, z], color: 0x2d4263 },
        );
      }
    }
  }
  return blocks;
}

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

export function buildScenery(track: Track, theme: Theme = 'day') {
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
  if (theme === 'city') {
    const streets = sideStreets(track);
    blocks.push(...streetBlocks(track, streets), ...cityBuildings(track, streets, random));
  } else if (theme === 'night') {
    blocks.push(...lamps(track));
    scatter(block, 90, 14);
    scatter(containers, 70, 11);
    scatter(neonSign, 40, 9);
    scatter(pine, 160, 10);
    scatter(rock, 50, 9);
  } else {
    scatter(house, 14, 13);
    scatter(tree, 260, 10);
    scatter(rock, 80, 9);
    scatter(tuft, 700, 4);
  }
  return buildBlocks(blocks);
}
