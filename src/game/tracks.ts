import { LEVEL_1, type TrackDefinition } from './track';

export interface TrackEntry {
  id: string;
  number: number;
  name: string;
  /** Missing until the track has been built. */
  definition?: TrackDefinition;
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

/** The first ten tracks have no requirements to enter. */
export const TRACKS: TrackEntry[] = [
  { id: 'level1', number: 1, name: 'First Slide', definition: LEVEL_1 },
  ...Array.from({ length: 9 }, (_, i) => ({
    id: `level${i + 2}`,
    number: i + 2,
    name: 'Coming soon',
  })),
];

/** The first built track not yet finished; once all are finished, the last one. */
export function nextTrack(tracks: TrackEntry[], finished: (id: string) => boolean): TrackEntry {
  const built = tracks.filter((track) => track.definition);
  return built.find((track) => !finished(track.id)) ?? built[built.length - 1];
}
