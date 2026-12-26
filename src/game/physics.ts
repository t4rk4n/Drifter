import { TUNING as T } from './config';
import { type Corner, type Track, wrap } from './track';

export type Verdict = 'boost' | 'early' | 'late' | 'short';

export interface CarState {
  /** Distance driven since the start line, not wrapped. */
  distance: number;
  /** Sideways position: 0 is the road centre, positive is towards the heading normal. */
  offset: number;
  speed: number;
  /** How far the nose points away from the direction of travel, in radians. */
  slip: number;
  /** The corner being drifted, or null when gripping. */
  drift: { corner: number; driven: number } | null;
  boost: number;
  offroad: boolean;
  braking: boolean;
  /** After over-holding a drift, the button must be released before it works again. */
  latched: boolean;
  /** Result of the latest drift; `id` changes every time a new one is given. */
  verdict: { kind: Verdict; id: number } | null;
}

export function createCar(): CarState {
  return {
    distance: 0,
    offset: 0,
    speed: 0,
    slip: 0,
    drift: null,
    boost: 0,
    offroad: false,
    braking: false,
    latched: false,
    verdict: null,
  };
}

export interface CornerPosition {
  index: number;
  corner: Corner;
  /** Metres past the corner start; negative while approaching. */
  into: number;
}

/** Signed distance from a corner's start, taking the shorter way round the lap. */
function metresInto(track: Track, corner: Corner, distance: number): number {
  const into = wrap(distance - corner.start, track.length);
  return into > track.length / 2 ? into - track.length : into;
}

/** The corner the car is in or about to enter. */
export function cornerNear(track: Track, distance: number): CornerPosition | null {
  for (let index = 0; index < track.corners.length; index++) {
    const corner = track.corners[index];
    const into = metresInto(track, corner, distance);
    if (into >= -T.driftEntryMargin && into <= corner.length) return { index, corner, into };
  }
  return null;
}

/** Sweet spot of a corner, in metres past its start. */
export function sweetSpot(corner: Corner): { from: number; to: number } {
  return { from: corner.length * T.sweetFrom, to: corner.length + T.sweetAfterExit };
}

export function metresIntoDrift(track: Track, car: CarState): number {
  return car.drift ? metresInto(track, track.corners[car.drift.corner], car.distance) : 0;
}

const approach = (value: number, target: number, rate: number, dt: number) =>
  target + (value - target) * Math.exp(-rate * dt);

function judge(car: CarState, kind: Verdict) {
  car.verdict = { kind, id: (car.verdict?.id ?? 0) + 1 };
  car.drift = null;
  if (kind === 'boost') {
    car.boost = T.boostTime;
    car.speed = Math.min(car.speed + T.boostKick, T.boostSpeed);
  }
  if (kind === 'late') {
    car.speed *= 0.6;
    car.latched = true;
  }
}

/** Advances the car by `dt` seconds. `held` is whether Space is down. */
export function step(car: CarState, track: Track, held: boolean, dt: number): void {
  if (!held) car.latched = false;
  const button = held && !car.latched;
  const near = cornerNear(track, car.distance);

  // Late in a corner the road is straightening out, so the button brakes instead.
  const canDrift = near !== null && near.into <= near.corner.length * T.driftLatestStart;
  if (near && button && !car.drift && canDrift && !car.offroad && car.speed >= T.driftMinSpeed) {
    car.drift = { corner: near.index, driven: 0 };
  }

  if (car.drift) {
    const corner = track.corners[car.drift.corner];
    const into = metresIntoDrift(track, car);
    const sweet = sweetSpot(corner);
    if (!button) {
      if (into < sweet.from) judge(car, 'early');
      else if (car.drift.driven < corner.length * T.minDriftShare) judge(car, 'short');
      else judge(car, 'boost');
    } else if (into > sweet.to) {
      judge(car, 'late');
    }
  }

  car.boost = Math.max(0, car.boost - dt);
  car.braking = button && !car.drift;

  // Speed
  const topSpeed = car.boost > 0 ? T.boostSpeed : T.maxSpeed;
  if (car.offroad && car.speed > T.offroadSpeed) {
    car.speed = Math.max(T.offroadSpeed, car.speed - T.offroadDecel * dt);
  } else if (car.braking) {
    car.speed = Math.max(0, car.speed - T.brakeDecel * dt);
  } else if (car.drift) {
    if (car.speed > T.driftFloorSpeed) {
      car.speed = Math.max(T.driftFloorSpeed, car.speed - T.driftDecel * dt);
    }
  } else if (car.speed > topSpeed) {
    car.speed = approach(car.speed, topSpeed, 1.5, dt);
  } else {
    const headroom = 1 - (car.speed / topSpeed) ** 3;
    car.speed = Math.min(topSpeed, car.speed + T.accel * Math.max(headroom, 0.1) * dt);
  }

  // Sideways movement
  const inCorner = near && near.into >= 0 ? near.corner : null;
  const excess = inCorner ? car.speed - Math.sqrt(T.grip * inCorner.radius) : 0;
  if (car.drift) {
    car.drift.driven += car.speed * dt;
    const corner = track.corners[car.drift.corner];
    car.offset = approach(car.offset, corner.dir * track.halfWidth * 0.35, 3, dt);
  } else if (inCorner && excess > 0) {
    car.offset -= inCorner.dir * excess * T.slide * dt;
  } else {
    car.offset = approach(car.offset, 0, 1.6, dt);
  }
  const wall = track.halfWidth + 5;
  car.offset = Math.max(-wall, Math.min(wall, car.offset));
  car.offroad = Math.abs(car.offset) > track.halfWidth;

  const slipTarget = car.drift ? track.corners[car.drift.corner].dir * T.driftAngle : 0;
  car.slip = approach(car.slip, slipTarget, car.drift ? 7 : 10, dt);

  car.distance += car.speed * dt;
}
