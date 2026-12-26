import { describe, expect, it } from 'vitest';
import { TUNING } from './config';
import { type CarState, createCar, metresInto, metresIntoDrift, step } from './physics';
import { buildTrack, LEVEL_1 } from './track';
import { pressZone, releaseZone, stretches } from './zones';

const track = buildTrack(LEVEL_1);
const DT = 1 / 120;
const [first] = track.corners;

const GREEN_PRESS = -1;
const greenRelease = (length: number) => length;

/** Presses `pressAt` metres into each corner and releases at `releaseAt(length)`. */
function driver(pressAt: number, releaseAt: (length: number) => number) {
  let holding = false;
  let done = -1;
  return (car: CarState) => {
    track.corners.forEach((corner, index) => {
      const into = metresInto(track, corner, car.distance);
      if (!holding && done !== index && into >= pressAt && into < pressAt + 1) holding = true;
    });
    if (holding && car.drift) {
      const corner = track.corners[car.drift.corner];
      if (metresIntoDrift(track, car) >= releaseAt(corner.length)) {
        holding = false;
        done = car.drift.corner;
      }
    }
    return holding;
  };
}

function drive(input: (car: CarState) => boolean, metres = track.length) {
  const car = createCar();
  const verdicts: string[] = [];
  let lastId = 0;
  let time = 0;
  let offroadTime = 0;
  while (car.distance < metres && time < 120) {
    step(car, track, input(car), DT);
    time += DT;
    if (car.offroad) offroadTime += DT;
    if (car.verdict && car.verdict.id !== lastId) {
      lastId = car.verdict.id;
      verdicts.push(car.verdict.kind);
    }
  }
  return { car, verdicts, time, offroadTime };
}

/** Far enough to drive through the first corner and its strips. */
const pastFirst = first.start + first.length + 30;

describe('track', () => {
  it('is a closed loop without jumps', () => {
    for (let s = 0; s < track.length; s += 0.5) {
      const a = track.sample(s);
      const b = track.sample(s + 0.5);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(0.51);
    }
  });

  it('has room for every timing strip without overlap', () => {
    const spans = track.corners.flatMap((corner) =>
      [pressZone(), releaseZone(corner)].map((zone) => {
        const parts = stretches(zone);
        return [corner.start + parts[0].from, corner.start + parts[4].to];
      }),
    );
    spans.push([spans[0][0] + track.length, spans[0][1] + track.length]);
    for (let i = 1; i < spans.length; i++) {
      expect(spans[i][0]).toBeGreaterThanOrEqual(spans[i - 1][1]);
    }
  });
});

describe('driving', () => {
  it('speeds up to top speed on its own', () => {
    const { car } = drive(() => false, 100);
    expect(car.speed).toBeGreaterThan(TUNING.maxSpeed * 0.9);
  });

  it('slows down when braking on a straight', () => {
    const car = createCar();
    car.distance = 50;
    car.speed = 30;
    step(car, track, true, 0.5);
    expect(car.drift).toBeNull();
    expect(car.speed).toBeCloseTo(30 - TUNING.brakeDecel * 0.5);
  });

  it('slides off the road when corners are taken flat out', () => {
    expect(drive(() => false).offroadTime).toBeGreaterThan(1);
  });

  it('gives a perfect boost for green press and green release on every corner', () => {
    // The last release strip reaches past the finish line, so drive a little further.
    const lap = track.length + 20;
    const clean = drive(driver(GREEN_PRESS, greenRelease), lap);
    expect(clean.verdicts).toEqual(track.corners.flatMap(() => ['drift-perfect', 'perfect']));
    expect(clean.offroadTime).toBe(0);
    expect(clean.time).toBeLessThan(drive(() => false, lap).time);
  });

  // Where to press, and how to release, to hit each colour.
  const press = { green: GREEN_PRESS, yellow: -8, red: -13 };
  const release = {
    green: greenRelease,
    yellow: (length: number) => releaseZone(first).from - first.length + length - 2,
    red: (length: number) => releaseZone(first).from - first.length + length - 6,
  };
  const announced = { green: 'drift-perfect', yellow: 'drift-good', red: 'drift-risky' };

  it.each([
    ['green', 'green', 'perfect'],
    ['green', 'yellow', 'good'],
    ['yellow', 'green', 'good'],
    ['green', 'red', 'ok'],
    ['yellow', 'yellow', 'ok'],
    ['red', 'green', 'ok'],
    ['yellow', 'red', 'slide'],
    ['red', 'yellow', 'slide'],
    ['red', 'red', 'slide'],
  ] as const)('press on %s and release on %s gives %s', (from, to, outcome) => {
    const { verdicts, car } = drive(driver(press[from], release[to]), pastFirst);
    expect(verdicts).toEqual([announced[from], outcome]);
    expect(car.drift).toBeNull();
  });

  it('only brakes when pressing before the strips', () => {
    const car = createCar();
    car.distance = first.start - 30;
    car.speed = 30;
    step(car, track, true, DT);
    expect(car.drift).toBeNull();
    expect(car.braking).toBe(true);
  });

  it('slides out when releasing too early', () => {
    const early = driver(GREEN_PRESS, (length) => length * 0.4);
    expect(drive(early, pastFirst).verdicts).toEqual(['drift-perfect', 'slide']);
  });

  it('slides out when the drift is held too long', () => {
    const late = driver(GREEN_PRESS, () => Infinity);
    expect(drive(late, pastFirst).verdicts).toEqual(['drift-perfect', 'slide']);
  });
});
