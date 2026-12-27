import { TUNING as T } from './config';
import type { Corner } from './track';

export type Colour = 'red' | 'yellow' | 'green' | 'dark';

/** A timing window: green from `from` to `to`, in metres past the corner start. */
export interface Zone {
  from: number;
  to: number;
  /** Width of the yellow band on each side of the green, and of the red beyond it. */
  yellow: number;
  red: number;
  /** Width of the dark green in the middle of the green; none without turbo upgrades. */
  dark?: number;
}

/** Shortens the green from both ends and gives the road it leaves to the yellow. */
function narrowed({ from, to, yellow, red }: Zone, share: number): Zone {
  const cut = ((to - from) * (1 - share)) / 2;
  return { from: from + cut, to: to - cut, yellow: yellow + cut, red };
}

/** The least red the tires can leave. */
const MIN_RED = 0.5;

/**
 * Engine points move road from the green to the yellow and red. Tire points move red to
 * the green and, more of it, to the yellow; once the red is used up, their green comes out
 * of the yellow the engine added. The strips as a whole keep their length.
 */
function upgraded({ from, to, yellow, red }: Zone, { engine, tires }: Corner['upgrades']): Zone {
  const width = to - from;
  // Upgrades cannot make green out of nothing.
  if (width === 0) return { from, to, yellow, red };
  // Metres at each end of the green.
  const cut = (width * T.upgrade.engineGreen * engine) / 2;
  const toRed = cut * T.upgrade.engineRed;
  const toYellow = cut - toRed;
  const green = (width * T.upgrade.tiresGreen * tires) / 2;
  const amber = (width * T.upgrade.tiresYellow * tires) / 2;
  // The share of what the tires ask for that there is red to give.
  const share = tires ? Math.min(1, Math.max(0, red + toRed - MIN_RED) / (green + amber)) : 0;
  const fromYellow = Math.min(green * (1 - share), toYellow);
  const grow = green * share + fromYellow;
  return {
    from: from + cut - grow,
    to: to - cut + grow,
    yellow: yellow + toYellow + amber * share - fromYellow,
    red: red + toRed - (green + amber) * share,
  };
}

function withDark(zone: Zone, { turbo }: Corner['upgrades']): Zone {
  return turbo ? { ...zone, dark: (zone.to - zone.from) * T.upgrade.turboDark * turbo } : zone;
}

const tuned = (zone: Zone, { green, upgrades }: Corner) =>
  withDark(upgraded(narrowed(zone, green), upgrades), upgrades);

export function pressZone(corner: Corner): Zone {
  if (corner.kind !== 'sharp') return tuned(T.strips[corner.kind].press, corner);
  if (corner.drifter) return tuned(T.sharp.drifter.press, corner);
  const { at, yellow, red } = T.sharp.other.press;
  return { from: at, to: at, yellow, red };
}

export function releaseZone(corner: Corner): Zone {
  if (corner.kind === 'sharp') {
    if (corner.drifter) {
      const { sweetFrom, length, yellow, red } = T.sharp.drifter.release;
      const from = corner.length * sweetFrom;
      return tuned({ from, to: from + length, yellow, red }, corner);
    }
    const { at, yellow, red } = T.sharp.other.release;
    const spot = corner.length + at;
    return { from: spot, to: spot, yellow, red };
  }
  const { sweetFrom, afterExit, yellow, red } = T.strips[corner.kind].release;
  const zone = { from: corner.length * sweetFrom, to: corner.length + afterExit, yellow, red };
  return tuned(zone, corner);
}

/** The colour at a position, or null outside the strips. */
export function colourAt(into: number, { from, to, yellow, red, dark }: Zone): Colour | null {
  const miss = Math.max(from - into, into - to, 0);
  // A green of no width cannot be hit.
  if (miss === 0 && to > from) return dark && Math.abs(into - (from + to) / 2) <= dark / 2 ? 'dark' : 'green';
  if (miss <= yellow) return 'yellow';
  return miss <= yellow + red ? 'red' : null;
}

/**
 * The five stretches of a zone in driving order: red, yellow, green, yellow, red. A dark
 * green one, lying on top of the green, comes last.
 */
export function stretches(zone: Zone): { from: number; to: number; colour: Colour }[] {
  const { from, to, yellow, red, dark } = zone;
  const parts: { from: number; to: number; colour: Colour }[] = [
    { from: from - yellow - red, to: from - yellow, colour: 'red' },
    { from: from - yellow, to: from, colour: 'yellow' },
    { from, to, colour: 'green' },
    { from: to, to: to + yellow, colour: 'yellow' },
    { from: to + yellow, to: to + yellow + red, colour: 'red' },
  ];
  if (dark) {
    const middle = (from + to) / 2;
    parts.push({ from: middle - dark / 2, to: middle + dark / 2, colour: 'dark' });
  }
  return parts;
}
