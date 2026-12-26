import { describe, expect, it } from 'vitest';
import { followTarget } from './camera';
import { createCar, step } from './physics';
import { buildTrack, LEVEL_1 } from './track';

const track = buildTrack(LEVEL_1);
const DT = 1 / 60;

describe('camera', () => {
  it('keeps the car in the centre area for a whole lap at full speed', () => {
    const car = createCar();
    let target = { x: track.sample(0).x, y: track.sample(0).y };
    let furthest = 0;
    while (car.distance < track.length) {
      step(car, track, false, DT);
      const here = track.sample(car.distance);
      target = followTarget(target, here, here.heading, car.speed, DT);
      furthest = Math.max(furthest, Math.hypot(here.x - target.x, here.y - target.y));
    }
    expect(furthest).toBeLessThan(16);
  });

  it('rests while the car stays close', () => {
    const target = { x: 0, y: 0 };
    expect(followTarget(target, { x: 2, y: 0 }, 0, 0, DT)).toBe(target);
  });
});
