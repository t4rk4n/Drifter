import { TUNING as T } from './config';
import { type Corner, type Track, wrap } from './track';
import { type Colour, colourAt, pressZone, releaseZone } from './zones';

export type Verdict =
  | 'drift-super'
  | 'drift-perfect'
  | 'drift-good'
  | 'drift-risky'
  | 'super'
  | 'perfect'
  | 'good'
  | 'ok'
  | 'no-boost'
  | 'slide';

/** Points for the colour hit; the press and the release are added together. */
const POINTS: Record<Colour, number> = { dark: 2, green: 2, yellow: 1, red: 0 };
const PRESS_VERDICT = {
  dark: 'drift-super',
  green: 'drift-perfect',
  yellow: 'drift-good',
  red: 'drift-risky',
} as const;

export interface CarState {
  /** Distance driven since the start line, not wrapped. */
  distance: number;
  /** Sideways position: 0 is the road centre, positive is towards the heading normal. */
  offset: number;
  speed: number;
  /** How far the nose points away from the direction of travel, in radians. */
  slip: number;
  /** The corner being drifted, or null when gripping. */
  drift: { corner: number; press: Colour } | null;
  /** The corner a saved drift came from, and the seconds since it ended. */
  exit: { corner: number; time: number } | null;
  /** Set while the car is sliding out of control. */
  spin: { time: number; dir: 1 | -1; fromSlip: number } | null;
  boost: number;
  offroad: boolean;
  braking: boolean;
  /** Whether the button was down on the previous step. */
  wasHeld: boolean;
  /** After a slide out, the button must be released before it works again. */
  latched: boolean;
  /** Latest feedback for the player; `id` changes every time a new one is given. */
  verdict: { kind: Verdict; id: number } | null;
}

export function createCar(): CarState {
  return {
    distance: 0,
    offset: 0,
    speed: 0,
    slip: 0,
    drift: null,
    exit: null,
    spin: null,
    boost: 0,
    offroad: false,
    braking: false,
    wasHeld: false,
    latched: false,
    verdict: null,
  };
}

/** Signed distance from a corner's start, taking the shorter way round the lap. */
export function metresInto(track: Track, corner: Corner, distance: number): number {
  const into = wrap(distance - corner.start, track.length);
  return into > track.length / 2 ? into - track.length : into;
}

export function metresIntoDrift(track: Track, car: CarState): number {
  return car.drift ? metresInto(track, track.corners[car.drift.corner], car.distance) : 0;
}

const approach = (value: number, target: number, rate: number, dt: number) =>
  target + (value - target) * Math.exp(-rate * dt);

function say(car: CarState, kind: Verdict) {
  car.verdict = { kind, id: (car.verdict?.id ?? 0) + 1 };
}

function slideOut(car: CarState, dir: 1 | -1) {
  say(car, 'slide');
  car.drift = null;
  car.exit = null;
  car.spin = { time: T.spinTime, dir, fromSlip: car.slip };
  car.speed *= T.spinSpeedKept;
  car.boost = 0;
  car.latched = true;
}

/** Ends a drift that did not slide. */
function endDrift(car: CarState) {
  car.exit = { corner: car.drift!.corner, time: 0 };
  car.drift = null;
}

function boost(car: CarState, track: Track, kind: 'super' | 'perfect' | 'good' | 'ok') {
  say(car, kind);
  endDrift(car);
  const time = { super: T.superBoostTime, perfect: T.boostTime, good: T.goodTime, ok: T.okTime };
  car.boost = time[kind];
  const base = kind === 'good' || kind === 'ok' ? T.smallKick : T.boostKick;
  const kick = base + T.turboKick * track.upgrades.turbo;
  car.speed = Math.min(car.speed + kick, T.boostSpeed * engineFactor(track));
}

const engineFactor = (track: Track) =>
  track.carSpeed * (1 + T.upgrade.engineSpeed * track.upgrades.engine);

/** A press on the strips before a corner starts a drift; its colour counts at the release. */
function pressOnStrips(car: CarState, track: Track) {
  for (let index = 0; index < track.corners.length; index++) {
    const colour = colourAt(metresInto(track, track.corners[index], car.distance), pressZone(track.corners[index]));
    if (!colour) continue;
    car.drift = { corner: index, press: colour };
    car.exit = null;
    say(car, PRESS_VERDICT[colour]);
    return;
  }
}

function judgeDrift(car: CarState, track: Track, held: boolean) {
  if (!car.drift) return;
  const corner = track.corners[car.drift.corner];
  const zone = releaseZone(corner);
  const into = metresIntoDrift(track, car);

  if (held) {
    // Holding on into the red, past the last yellow, slides.
    if (into > zone.to + zone.yellow) slideOut(car, corner.dir);
    return;
  }
  // Letting go off the strips altogether always slides.
  const colour = colourAt(into, zone);
  const points = colour ? POINTS[car.drift.press] + POINTS[colour] : 0;
  // Dark green makes up for a yellow at the other end, and two of them are better still.
  const darks = [car.drift.press, colour].filter((hit) => hit === 'dark').length;
  if (colour && darks === 2) boost(car, track, 'super');
  else if (points === 4 || (points === 3 && darks === 1)) boost(car, track, 'perfect');
  else if (points === 3) boost(car, track, 'good');
  else if (colour === 'yellow' && car.drift.press === 'yellow') boost(car, track, 'ok');
  else if (points === 2) {
    // One green and one red: the drift is saved, but that is all.
    say(car, 'no-boost');
    endDrift(car);
  } else slideOut(car, corner.dir);
}

/** Advances the car by `dt` seconds. `held` is whether Space is down. */
export function step(car: CarState, track: Track, held: boolean, dt: number): void {
  if (!held) car.latched = false;
  const button = held && !car.latched;
  const pressed = button && !car.wasHeld;
  car.wasHeld = held;

  if (car.spin) {
    car.spin.time -= dt;
    if (car.spin.time <= 0) {
      car.spin = null;
      car.slip = 0;
    }
  }

  const free = !car.drift && !car.spin && !car.offroad;
  if (pressed && free && car.speed >= T.driftMinSpeed) pressOnStrips(car, track);
  judgeDrift(car, track, button);

  if (car.exit) car.exit.time += dt;
  car.boost = Math.max(0, car.boost - dt);
  car.braking = button && !car.drift && !car.spin;

  // Speed
  const engine = engineFactor(track);
  const topSpeed = (car.boost > 0 ? T.boostSpeed : T.maxSpeed) * engine;
  if (car.offroad && car.speed > T.offroadSpeed) {
    car.speed = Math.max(T.offroadSpeed, car.speed - T.offroadDecel * dt);
  } else if (car.spin) {
    car.speed = Math.max(0, car.speed - T.spinDecel * dt);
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
    car.speed = Math.min(topSpeed, car.speed + T.accel * engine * Math.max(headroom, 0.1) * dt);
  }

  // Sideways movement
  const inCorner = track.corners.find((corner) => {
    const into = metresInto(track, corner, car.distance);
    return into >= 0 && into <= corner.length;
  });
  const excess = inCorner ? car.speed - Math.sqrt(T.grip * inCorner.radius) : 0;
  if (car.spin) {
    car.offset -= car.spin.dir * T.spinPush * dt;
  } else if (car.drift) {
    const corner = track.corners[car.drift.corner];
    car.offset = approach(car.offset, corner.dir * track.halfWidth * 0.35, 3, dt);
  } else if (inCorner && excess > 0 && inCorner !== (car.exit && track.corners[car.exit.corner])) {
    car.offset -= inCorner.dir * excess * T.slide * dt;
  } else {
    // Out of a drift the car eases over, so it does not jerk towards the middle.
    const settled = car.exit ? Math.min(1, car.exit.time / T.exitSettle) : 1;
    car.offset = approach(car.offset, 0, 1.6 * settled * settled, dt);
  }
  const wall = track.halfWidth + 5;
  car.offset = Math.max(-wall, Math.min(wall, car.offset));
  car.offroad = Math.abs(car.offset) > track.halfWidth;

  if (car.spin) {
    // One full turn over the length of the slide.
    const done = 1 - car.spin.time / T.spinTime;
    car.slip = car.spin.fromSlip + (car.spin.dir * 2 * Math.PI - car.spin.fromSlip) * done;
  } else {
    const drifted = car.drift && track.corners[car.drift.corner];
    const sideways = drifted && drifted.kind === 'sharp' && drifted.drifter;
    const slipTarget = drifted ? drifted.dir * (sideways ? T.sharpDriftAngle : T.driftAngle) : 0;
    // The nose straightens more gently than it swings out.
    car.slip = approach(car.slip, slipTarget, car.drift ? 7 : car.exit ? 5 : 10, dt);
  }

  car.distance += car.speed * dt;
}
