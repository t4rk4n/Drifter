import { TUNING as T } from './config';
import type { Corner } from './track';

export type Colour = 'red' | 'yellow' | 'green';

/** A timing window: green from `from` to `to`, in metres past the corner start. */
export interface Zone {
  from: number;
  to: number;
  /** Width of the yellow band on each side of the green, and of the red beyond it. */
  yellow: number;
  red: number;
}

export const pressZone = (corner: Corner): Zone => T.strips[corner.kind].press;

export function releaseZone(corner: Corner): Zone {
  const { sweetFrom, afterExit, yellow, red } = T.strips[corner.kind].release;
  return { from: corner.length * sweetFrom, to: corner.length + afterExit, yellow, red };
}

/** The colour at a position, or null outside the strips. */
export function colourAt(into: number, { from, to, yellow, red }: Zone): Colour | null {
  const miss = Math.max(from - into, into - to, 0);
  if (miss === 0) return 'green';
  if (miss <= yellow) return 'yellow';
  return miss <= yellow + red ? 'red' : null;
}

/** The five stretches of a zone in driving order: red, yellow, green, yellow, red. */
export function stretches(zone: Zone): { from: number; to: number; colour: Colour }[] {
  const { from, to, yellow, red } = zone;
  return [
    { from: from - yellow - red, to: from - yellow, colour: 'red' },
    { from: from - yellow, to: from, colour: 'yellow' },
    { from, to, colour: 'green' },
    { from: to, to: to + yellow, colour: 'yellow' },
    { from: to + yellow, to: to + yellow + red, colour: 'red' },
  ];
}
