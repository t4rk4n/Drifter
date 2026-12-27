import { TUNING } from './config';
import type { TrackDefinition } from './track';

export type Theme = 'day' | 'night' | 'city';

export interface TrackEntry {
  id: string;
  number: number;
  name: string;
  /** Missing until the track has been built. */
  definition?: TrackDefinition;
  laps: number;
  /** The look of the land around the road. */
  theme: Theme;
  /** Race times for 1 to 5 stars set by hand; otherwise they are worked out from the track. */
  stars?: number[];
}

/** Track 0: a plain rectangle for learning to drift. */
export const TUTORIAL_TRACK: TrackDefinition = {
  name: 'Track 0 · Tutorial',
  halfWidth: 6,
  vertices: [
    { x: 0, y: 0, radius: 25 },
    { x: 150, y: 0, radius: 25 },
    { x: 150, y: 90, radius: 25 },
    { x: 0, y: 90, radius: 25 },
  ],
};

type Vertex = [x: number, y: number, radius: number];

/*
 * Each corner is a vertex of a closed polygon. Keep straights at least 29 m long
 * and corners at least 30 m, or the timing strips of two corners run together.
 */
function layout(name: string, vertices: Vertex[], halfWidth = 6): TrackDefinition {
  return { name, halfWidth, vertices: vertices.map(([x, y, radius]) => ({ x, y, radius })) };
}

/** The same road seen in a mirror, so that left turns become right turns. */
function mirrored(track: TrackDefinition): TrackDefinition {
  return { ...track, vertices: track.vertices.map((v) => ({ ...v, y: -v.y })) };
}

/** The radius of a street corner. */
const KERB = 9;

/** In order of difficulty. */
const BUILT: TrackDefinition[] = [
  // Four long, wide corners with straights between them.
  layout(
    'First Slide',
    [
      [0, 0, 42],
      [207, 0, 42],
      [173, 115, 42],
      [23, 115, 42],
    ],
    7,
  ),
  // Five sweeping corners, no two the same.
  layout(
    'Dog Leg',
    [
      [0, 0, 32],
      [200, 0, 38],
      [225, 95, 44],
      [130, 160, 50],
      [0, 130, 28],
    ],
    6.5,
  ),
  // Adds a turn the other way, and the first corners that follow each other closely.
  layout('The Notch', [
    [0, 0, 28],
    [180, 0, 36],
    [180, 130, 32],
    [105, 165, 24],
    [85, 88, 27],
    [0, 82, 24],
  ]),
  // A deep bay with corners close together at the far end.
  layout('Horseshoe', [
    [0, 0, 26],
    [80, 0, 45],
    [140, -55, 45],
    [230, -55, 34],
    [235, 150, 28],
    [150, 165, 24],
    [135, 75, 24],
    [60, 68, 24],
    [50, 153, 26],
    [-30, 135, 24],
  ]),
  // Sharp turns that swap direction.
  {
    ...layout('Saw Tooth', [
      [0, 0, 30],
      [250, 0, 28],
      [265, 150, 22],
      [180, 90, 28],
      [125, 155, 24],
      [70, 85, 30],
      [-20, 150, 22],
    ]),
    green: 2 / 3,
  },
  // Quick bends, one straight after another, on a narrow road.
  layout(
    'Snake Run',
    [
      [0, 0, 30],
      [80, 0, 34],
      [120, 55, 30],
      [195, 50, 32],
      [225, 120, 28],
      [165, 175, 34],
      [90, 155, 46],
      [20, 185, 26],
      [-45, 95, 30],
    ],
    5.5,
  ),
  // Tracks 7 to 12 are meant for the blue car.
  layout('Harbour', [
    [8, 12, 31],
    [195, -6, 35],
    [225, 86, 27],
    [153, 135, 32],
    [190, 230, 32],
    [40, 230, 35],
    [-43, 124, 31],
  ]),
  // Short, five laps.
  layout('Bullring', [
    [-10, 11, 31],
    [137, 0, 29],
    [161, 119, 24],
    [70, 69, 30],
    [-8, 115, 23],
  ]),
  // A longer mirror image of The Notch.
  {
    ...mirrored(
      layout('Back Notch', [
        [0, 0, 28],
        [216, 0, 36],
        [216, 156, 32],
        [126, 198, 24],
        [102, 106, 27],
        [0, 98, 24],
      ]),
    ),
  },
  // Short, five laps.
  mirrored(
  layout('Pocket Rocket', [
      [-9, 8, 27],
      [113, 22, 50],
      [168, 100, 24],
      [98, 135, 22],
      [65, 73, 22],
      [-11, 99, 22],
    ]),
  ),
  // Narrow, one corner on top of another, and less green.
  {
    ...layout(
      'Gauntlet',
      [
        [-6, -9, 28],
        [77, -28, 25],
        [121, 77, 31],
        [221, 71, 29],
        [244, -18, 26],
        [320, 10, 31],
        [321, 164, 28],
        [192, 115, 33],
        [132, 182, 30],
        [-5, 133, 26],
      ],
      5,
    ),
    green: 0.5,
  },
  {
    ...layout(
      'Dragon Back',
      [
        [1, 4, 36],
        [257, 12, 27],
        [285, 85, 22],
        [173, 113, 22],
        [249, 212, 31],
        [136, 228, 25],
        [124, 119, 26],
        [39, 110, 22],
        [70, 205, 22],
        [-11, 209, 27],
        [-51, 83, 37],
      ],
      5,
    ),
    green: 0.45,
  },
  // Tracks 13 to 18 are city streets, made for the yellow drifter.
  layout('Downtown', [
    [0, 0, KERB],
    [130, 0, KERB],
    [130, 70, KERB],
    [65, 70, KERB],
    [65, 140, KERB],
    [0, 140, KERB],
  ]),
  layout('Midtown', [
    [0, 0, KERB],
    [120, 0, KERB],
    [170, 50, KERB],
    [170, 135, KERB],
    [100, 135, KERB],
    [100, 80, KERB],
    [50, 80, KERB],
    [0, 130, KERB],
  ]),
  // Sweeping bends only: any car can do well here.
  layout('Ring Road', [
    [0, 0, 28],
    [180, 0, 28],
    [225, 80, 28],
    [150, 155, 34],
    [40, 145, 44],
    [-30, 70, 28],
  ]),
  layout('Grid Lock', [
    [0, 0, KERB],
    [80, 0, KERB],
    [80, 60, KERB],
    [145, 60, KERB],
    [145, 0, KERB],
    [220, 0, KERB],
    [220, 135, KERB],
    [140, 135, KERB],
    [140, 190, KERB],
    [60, 190, KERB],
    [60, 135, KERB],
    [0, 135, KERB],
  ]),
  // Sweeping bends only.
  layout('Boulevard', [
    [0, 0, 30],
    [230, 0, 26],
    [245, 95, 24],
    [150, 115, 44],
    [100, 185, 30],
    [-25, 165, 28],
  ]),
  layout('Crosstown', [
    [-40, 0, KERB],
    [100, 0, KERB],
    [150, 50, KERB],
    [225, 50, KERB],
    [225, 155, KERB],
    [155, 155, KERB],
    [100, 100, KERB],
    [45, 100, KERB],
    [45, 170, KERB],
    [-40, 170, KERB],
  ]),
];

/** Five-star race times from play testing, in seconds. */
const FIVE_STARS: Record<number, number> = {
  1: 36,
  2: 43,
  3: 38.5,
  4: 59.5,
  5: 52,
  6: 44,
  7: 51,
  8: 47,
  9: 45,
  10: 46.5,
  11: 63.5,
  12: 68,
  // Provisional. No sharp corners, so the blue bolt can get three stars here.
  15: 37.75,
  17: 76,
};

/** Times for 1 to 5 stars: each star fewer allows a quarter of a second more. */
const steps = (fiveStars: number) => [4, 3, 2, 1, 0].map((missing) => fiveStars + missing * 0.25);

/** Raised when a track changes shape, so its old best times are forgotten. */
/** All five limits, 1 star first, for tracks where the steps are not even. */
const CITY_STARS: Record<number, number[]> = {
  // Provisional until play tested. The maxed blue bolt can scrape one star on these; more
  // take the yellow drifter.
  13: [32.75, 31.6, 31.4, 31.2, 31],
  14: [37.75, 36.6, 36.3, 36, 35.75],
  16: [53.75, 52.5, 52, 51.5, 51],
  18: [55, 53.75, 53, 52.25, 51.75],
};

const SHAPE: Record<number, number> = { 1: 2, 2: 2, 3: 2, 4: 3, 5: 2, 6: 2, 7: 2, 8: 2, 9: 3, 10: 2, 11: 2, 12: 2 };

/** Tracks that are not the usual number of laps. */
const LAPS: Record<number, number> = { 8: 5, 10: 5, 17: 5 };

/**
 * Metres the start and finish line is moved down the first straight, about halfway, so that
 * a lap does not end right out of its last corner.
 */
const START_AT: Record<number, number> = {
  1: 50,
  2: 69,
  3: 58,
  4: 21,
  5: 99,
  6: 22,
  7: 60,
  8: 46,
  9: 76,
  10: 35,
  11: 21,
  12: 100,
  13: 56,
  14: 54,
  15: 72,
  16: 31,
  17: 91,
  18: 64,
};

/** None of the tracks has requirements to enter. */
export const TRACKS: TrackEntry[] = Array.from({ length: BUILT.length }, (_, i) => ({
  id: SHAPE[i + 1] ? `track${i + 1}-${SHAPE[i + 1]}` : `track${i + 1}`,
  number: i + 1,
  name: BUILT[i].name,
  laps: LAPS[i + 1] ?? TUNING.laps,
  theme: i < 6 ? 'day' : i < 12 ? 'night' : 'city',
  definition: { ...BUILT[i], startAt: START_AT[i + 1] },
  stars:
    CITY_STARS[i + 1] ?? (FIVE_STARS[i + 1] === undefined ? undefined : steps(FIVE_STARS[i + 1])),
}));

/** The first built track not yet finished; once all are finished, the last one. */
export function nextTrack(tracks: TrackEntry[], finished: (id: string) => boolean): TrackEntry {
  const built = tracks.filter((track) => track.definition);
  return built.find((track) => !finished(track.id)) ?? built[built.length - 1];
}
