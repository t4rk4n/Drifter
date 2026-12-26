import { describe, expect, it } from 'vitest';
import { TUNING } from './config';
import { type CarState, cornerNear, createCar, metresIntoDrift, step, sweetSpot } from './physics';
import { buildTrack, LEVEL_1 } from './track';

const track = buildTrack(LEVEL_1);
const DT = 1 / 120;

/** Presses Space at each corner and lets go `release` of the way through the sweet spot. */
function driver(release: number) {
  let holding = false;
  let done = -1;
  return (car: CarState) => {
    const near = cornerNear(track, car.distance);
    if (!holding && near && near.index !== done && near.into >= -2 && near.into <= 1) holding = true;
    if (holding && car.drift) {
      const sweet = sweetSpot(track.corners[car.drift.corner]);
      if (metresIntoDrift(track, car) >= sweet.from + (sweet.to - sweet.from) * release) {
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

describe('track', () => {
  it('is a closed loop without jumps', () => {
    for (let s = 0; s < track.length; s += 0.5) {
      const a = track.sample(s);
      const b = track.sample(s + 0.5);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(0.51);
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
    car.speed = 30;
    step(car, track, true, 0.5);
    expect(car.drift).toBeNull();
    expect(car.speed).toBeCloseTo(30 - TUNING.brakeDecel * 0.5);
  });

  it('slides off the road when corners are taken flat out', () => {
    expect(drive(() => false).offroadTime).toBeGreaterThan(1);
  });

  it.each([0.1, 0.5, 0.85])(
    'boosts on every corner when released %s into the sweet spot',
    (release) => {
      // The last sweet spot reaches past the finish line, so drive a little further.
      const lap = track.length + 20;
      const clean = drive(driver(release), lap);
      expect(clean.verdicts).toEqual(Array(track.corners.length).fill('boost'));
      expect(clean.offroadTime).toBe(0);
      expect(clean.time).toBeLessThan(drive(() => false, lap).time);
    },
  );

  it('gives no boost when released too early', () => {
    const car = createCar();
    car.distance = track.corners[0].start + 1;
    car.speed = 35;
    step(car, track, true, DT);
    step(car, track, false, DT);
    expect(car.verdict?.kind).toBe('early');
    expect(car.boost).toBe(0);
  });

  it('penalises holding the drift for too long', () => {
    const [first] = track.corners;
    const { verdicts } = drive((car) => car.distance > first.start, first.start + first.length + 30);
    expect(verdicts).toEqual(['late']);
  });
});
