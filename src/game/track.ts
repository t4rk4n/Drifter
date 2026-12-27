import { TUNING } from './config';
import { STOCK, type Upgrades } from './upgrades';

export interface Point {
  x: number;
  y: number;
}

/** A track is a closed polygon; every vertex is rounded off into a corner. */
export interface TrackVertex extends Point {
  radius: number;
}

export interface TrackDefinition {
  name: string;
  halfWidth: number;
  /** Share of the usual green strips, the rest turning yellow. 1 if left out. */
  green?: number;
  /** How far the start and finish line is moved along the first straight. 0 if left out. */
  startAt?: number;
  vertices: TrackVertex[];
}

/**
 * How forgiving a corner is. A 'long' one has wide green strips; a 'tight' one
 * follows hard on the corner before and has a short green and a long red. A 'sharp' one
 * is a street corner, made for the drift car.
 */
export type CornerKind = 'long' | 'normal' | 'tight' | 'sharp';

const LONG_FROM = 50;
const TIGHT_STRAIGHT = 38;

export interface Corner {
  /** The car's upgrades, which change the size of the strips. */
  upgrades: Upgrades;
  kind: CornerKind;
  /** Whether the car is a drift car, which matters on sharp corners. */
  drifter: boolean;
  /** See TrackDefinition. */
  green: number;
  start: number;
  length: number;
  radius: number;
  /** +1 when the heading increases through the corner, -1 when it decreases. */
  dir: 1 | -1;
}

interface Segment {
  start: number;
  length: number;
  from: Point;
  heading: number;
  arc?: { center: Point; radius: number; dir: 1 | -1 };
}

export interface TrackSample extends Point {
  heading: number;
}

export interface Track {
  name: string;
  halfWidth: number;
  length: number;
  corners: Corner[];
  /** The upgrades of the car this road is set up for. */
  upgrades: Upgrades;
  /** That car's speed before upgrades; see CarSpec. */
  carSpeed: number;
  sample(s: number): TrackSample;
}

export function wrap(s: number, length: number): number {
  return ((s % length) + length) % length;
}

/** The same road as driven by an upgraded car. */
export function withUpgrades(
  track: Track,
  upgrades: Upgrades,
  carSpeed = 1,
  drifter = false,
): Track {
  const corners = track.corners.map((corner) => ({ ...corner, upgrades, drifter }));
  return { ...track, upgrades, carSpeed, corners };
}

export function buildTrack({ name, halfWidth, vertices, green = 1, startAt = 0 }: TrackDefinition): Track {
  const n = vertices.length;

  const fillets = vertices.map((p, i) => {
    const prev = vertices[(i + n - 1) % n];
    const next = vertices[(i + 1) % n];
    const inHeading = Math.atan2(p.y - prev.y, p.x - prev.x);
    const outHeading = Math.atan2(next.y - p.y, next.x - p.x);
    const turn = Math.atan2(Math.sin(outHeading - inHeading), Math.cos(outHeading - inHeading));
    const tangent = p.radius * Math.tan(Math.abs(turn) / 2);
    return {
      inHeading,
      outHeading,
      turn,
      radius: p.radius,
      start: { x: p.x - Math.cos(inHeading) * tangent, y: p.y - Math.sin(inHeading) * tangent },
      end: { x: p.x + Math.cos(outHeading) * tangent, y: p.y + Math.sin(outHeading) * tangent },
    };
  });

  const segments: Segment[] = [];
  const corners: Corner[] = [];
  let s = 0;

  // The lap starts on the straight that leaves vertex 0.
  for (let i = 0; i < n; i++) {
    const a = fillets[i];
    const b = fillets[(i + 1) % n];

    const straight = Math.hypot(b.start.x - a.end.x, b.start.y - a.end.y);
    segments.push({ start: s, length: straight, from: a.end, heading: a.outHeading });
    s += straight;

    const dir = b.turn > 0 ? 1 : -1;
    const length = b.radius * Math.abs(b.turn);
    const center = {
      x: b.start.x - Math.sin(b.inHeading) * b.radius * dir,
      y: b.start.y + Math.cos(b.inHeading) * b.radius * dir,
    };
    const kind =
      b.radius <= TUNING.sharpRadius
        ? 'sharp'
        : length >= LONG_FROM
          ? 'long'
          : straight < TIGHT_STRAIGHT
            ? 'tight'
            : 'normal';
    corners.push({ upgrades: STOCK, drifter: false, kind, green, start: s, length, radius: b.radius, dir });
    segments.push({
      start: s,
      length,
      from: b.start,
      heading: b.inHeading,
      arc: { center, radius: b.radius, dir },
    });
    s += length;
  }

  const total = s;

  function sample(at: number): TrackSample {
    const d = wrap(at, total);
    let seg = segments[0];
    for (const candidate of segments) if (candidate.start <= d) seg = candidate;
    const along = d - seg.start;
    if (!seg.arc) {
      return {
        x: seg.from.x + Math.cos(seg.heading) * along,
        y: seg.from.y + Math.sin(seg.heading) * along,
        heading: seg.heading,
      };
    }
    const { center, radius, dir } = seg.arc;
    const heading = seg.heading + (along / radius) * dir;
    return {
      x: center.x + Math.sin(heading) * radius * dir,
      y: center.y - Math.cos(heading) * radius * dir,
      heading,
    };
  }

  return {
    name,
    halfWidth,
    length: total,
    // Distances are counted from the line, wherever it has been moved to.
    corners: corners.map((corner) => ({ ...corner, start: corner.start - startAt })),
    upgrades: STOCK,
    carSpeed: 1,
    sample: (at) => sample(at + startAt),
  };
}

export const LEVEL_1: TrackDefinition = {
  name: 'Level 1 · First Slide',
  halfWidth: 6,
  vertices: [
    { x: 0, y: 0, radius: 22 },
    { x: 160, y: 0, radius: 30 },
    { x: 160, y: 140, radius: 28 },
    { x: 80, y: 140, radius: 22 },
    { x: 80, y: 72, radius: 18 },
    { x: 0, y: 72, radius: 22 },
  ],
};
