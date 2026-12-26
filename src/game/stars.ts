import { TUNING } from './config';
import { createCar, metresInto, metresIntoDrift, step, type Verdict } from './physics';
import type { Track } from './track';
import { pressZone, releaseZone } from './zones';

const DT = 1 / 120;

/** Where inside the green to press and let go, from 0 (its start) to 1 (its end). */
export interface Timing {
  press: number;
  release: number;
}

/** Drives a whole race with every corner taken green to green, as the game would. */
export function perfectRun(track: Track, timing: Timing, laps: number = TUNING.laps) {
  const car = createCar();
  const verdicts: Verdict[] = [];
  // Stay clear of the very edges of the green.
  const inside = (from: number, to: number, share: number) => from + 0.5 + (to - from - 1) * share;
  const pressAt = track.corners.map((corner) => {
    const zone = pressZone(corner);
    return inside(zone.from, zone.to, timing.press);
  });

  let held = false;
  let time = 0;
  let seen = 0;
  const lapEnds: number[] = [];
  while (car.distance < track.length * laps && time < 600) {
    if (car.drift) {
      const zone = releaseZone(track.corners[car.drift.corner]);
      if (metresIntoDrift(track, car) >= inside(zone.from, zone.to, timing.release)) held = false;
    } else if (!held) {
      held = track.corners.some((corner, i) => {
        const into = metresInto(track, corner, car.distance);
        return into >= pressAt[i] && into < pressAt[i] + 1;
      });
    }
    step(car, track, held, DT);
    time += DT;
    if (car.distance >= track.length * (lapEnds.length + 1)) lapEnds.push(time);
    if (car.verdict && car.verdict.id !== seen) {
      seen = car.verdict.id;
      verdicts.push(car.verdict.kind);
    }
  }
  return { time, verdicts, lapTimes: lapEnds.map((end, i) => end - (lapEnds[i - 1] ?? 0)) };
}

/**
 * Lap times of all-green drives in different styles, from slow to fast, to judge the pace
 * against. The first lap, from a standstill, varies far more with style than later ones.
 */
export function referenceDrives(track: Track, laps: number = TUNING.laps): number[][] {
  const shares = [0, 0.5, 1];
  return shares.flatMap((press) =>
    shares.map((release) => perfectRun(track, { press, release }, laps).lapTimes),
  );
}

/** How much slower than a perfect race each rating allows, from 1 star to 5. */
const ALLOWANCE = [1.3, 1.18, 1.1, 1.045, 1];

/** The time limit for 1, 2, 3, 4 and 5 stars, for tracks without times of their own. */
export function starLimits(track: Track, laps: number = TUNING.laps): number[] {
  // The slowest of the perfect runs, so that any all-green race earns 5 stars.
  const perfect = Math.max(
    ...[0, 1].flatMap((press) => [0, 1].map((release) => perfectRun(track, { press, release }, laps).time)),
  );
  return ALLOWANCE.map((factor) => perfect * factor);
}

export function starsFor(time: number | null, limits: number[]): number {
  if (time === null) return 0;
  // Compare what the clock shows, so a time that reads the same as a limit makes it.
  const hundredths = (seconds: number) => Math.round(seconds * 100);
  return limits.filter((limit) => hundredths(time) <= hundredths(limit)).length;
}
