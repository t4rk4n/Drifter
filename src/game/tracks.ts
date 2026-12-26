import type { TrackDefinition } from './track';

export interface TrackEntry {
  id: string;
  number: number;
  name: string;
  /** Missing until the track has been built. */
  definition?: TrackDefinition;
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
];

/** Five-star race times from play testing, in seconds. */
const FIVE_STARS: Record<number, number> = {
  1: 36,
  2: 43,
  3: 38.5,
  4: 59.5,
  5: 52,
  6: 44,
};

/** Times for 1 to 5 stars: each star fewer allows a quarter of a second more. */
const steps = (fiveStars: number) => [4, 3, 2, 1, 0].map((missing) => fiveStars + missing * 0.25);

/** Raised when a track changes shape, so its old best times are forgotten. */
const SHAPE: Record<number, number> = { 4: 2 };

/** The first ten tracks have no requirements to enter. */
export const TRACKS: TrackEntry[] = Array.from({ length: 10 }, (_, i) => ({
  id: SHAPE[i + 1] ? `track${i + 1}-${SHAPE[i + 1]}` : `track${i + 1}`,
  number: i + 1,
  name: BUILT[i]?.name ?? 'Coming soon',
  definition: BUILT[i],
  stars: FIVE_STARS[i + 1] === undefined ? undefined : steps(FIVE_STARS[i + 1]),
}));

/** The first built track not yet finished; once all are finished, the last one. */
export function nextTrack(tracks: TrackEntry[], finished: (id: string) => boolean): TrackEntry {
  const built = tracks.filter((track) => track.definition);
  return built.find((track) => !finished(track.id)) ?? built[built.length - 1];
}
