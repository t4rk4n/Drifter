import { TUNING as T } from './config';
import type { Corner } from './track';

export type Colour = 'red' | 'yellow' | 'green';

/** A timing window: green from `from` to `to`, in metres past the corner start. */
export interface Zone {
  from: number;
  to: number;
  /** Width of each yellow and red band around the green. */
  band: number;
}

export const pressZone = (): Zone => ({ from: T.pressFrom, to: T.pressTo, band: T.pressBand });

export const releaseZone = (corner: Corner): Zone => ({
  from: corner.length * T.sweetFrom,
  to: corner.length + T.sweetAfterExit,
  band: T.releaseBand,
});

/** The colour at a position, or null outside the strips. */
export function colourAt(into: number, { from, to, band }: Zone): Colour | null {
  const miss = Math.max(from - into, into - to, 0);
  if (miss === 0) return 'green';
  if (miss <= band) return 'yellow';
  return miss <= band * 2 ? 'red' : null;
}

/** The five stretches of a zone in driving order: red, yellow, green, yellow, red. */
export function stretches({ from, to, band }: Zone): { from: number; to: number; colour: Colour }[] {
  return [
    { from: from - band * 2, to: from - band, colour: 'red' },
    { from: from - band, to: from, colour: 'yellow' },
    { from, to, colour: 'green' },
    { from: to, to: to + band, colour: 'yellow' },
    { from: to + band, to: to + band * 2, colour: 'red' },
  ];
}
