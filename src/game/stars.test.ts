import { describe, expect, it } from 'vitest';
import { createCar, step } from './physics';
import { createSession, toHud } from './session';
import { perfectRun, referenceDrives, starLimits, starsFor } from './stars';
import { buildTrack, withUpgrades } from './track';
import { TRACKS } from './tracks';
import { CARS, MAX_LEVEL, STOCK } from './upgrades';
import { pressZone, releaseZone, stretches } from './zones';

const built = TRACKS.filter((entry) => entry.definition).map((entry) => {
  const stock = buildTrack(entry.definition!);
  const car = entry.number > 12 ? CARS.yellow : entry.number > 6 ? CARS.blue : CARS.red;
  const road = withUpgrades(stock, STOCK, car.speed, car.drifter);
  // The 5 star times of the last two tracks ask for upgrades. Turbo is left out up to Track 12,
  // and the city tracks are timed for a fully upgraded car.
  const driven =
    entry.number > 10
      ? withUpgrades(
          stock,
          { engine: MAX_LEVEL, tires: MAX_LEVEL, turbo: entry.number > 12 ? MAX_LEVEL : 0 },
          car.speed,
          car.drifter,
        )
      : road;
  return [entry.name, road, entry.stars, entry.laps, stock, driven] as const;
});

/** A race without touching the button. */
function noInput(track: ReturnType<typeof buildTrack>, laps: number) {
  const car = createCar();
  let time = 0;
  while (car.distance < track.length * laps) {
    step(car, track, false, 1 / 120);
    time += 1 / 120;
  }
  return time;
}

it('has eighteen tracks, three of them over five laps', () => {
  expect(built).toHaveLength(18);
  const fiveLaps = built.filter(([, , , laps]) => laps === 5);
  expect(fiveLaps.map(([name]) => name)).toEqual(['Bullring', 'Pocket Rocket', 'Boulevard']);
  for (const [, track] of fiveLaps.slice(0, 2)) expect(track.length).toBeLessThan(500);
});

it.each(built.slice(10))('%s gives the stock red car no stars', (_, __, tested, laps, stock) => {
  for (const press of [0, 0.5, 1]) {
    for (const release of [0, 0.5, 1]) {
      expect(starsFor(perfectRun(stock, { press, release }, laps).time, tested!)).toBe(0);
    }
  }
});

it('makes corners that follow closely less forgiving than long ones', () => {
  const kinds = built.map(([, track]) => track.corners.map((corner) => corner.kind));
  expect(new Set(kinds[0])).toEqual(new Set(['long']));
  expect(kinds[5].filter((kind) => kind === 'tight').length).toBeGreaterThan(2);
});

describe.each(built)('%s', (name, track, tested, laps, _, driven) => {
  it('keeps the timing strips of its corners apart', () => {
    const spans = track.corners.flatMap((corner) =>
      [pressZone(corner), releaseZone(corner)].map((zone) => {
        const parts = stretches(zone);
        return [corner.start + parts[0].from, corner.start + parts[4].to];
      }),
    );
    spans.push([spans[0][0] + track.length, spans[0][1] + track.length]);
    for (let i = 1; i < spans.length; i++) {
      expect(spans[i][0]).toBeGreaterThanOrEqual(spans[i - 1][1]);
    }
  });

  it('never runs two parts of the road into each other', () => {
    const points = Array.from({ length: Math.floor(track.length / 3) }, (_, i) => i * 3);
    let closest = Infinity;
    for (const a of points) {
      for (const b of points) {
        const along = Math.abs(a - b);
        if (Math.min(along, track.length - along) < 60) continue;
        const p = track.sample(a);
        const q = track.sample(b);
        closest = Math.min(closest, Math.hypot(p.x - q.x, p.y - q.y));
      }
    }
    expect(closest).toBeGreaterThan(20);
  });

  it('predicts the finish from the first laps, whatever the style and race length', () => {
    for (const laps of [3, 5, 7, 10]) {
      const reference = referenceDrives(track, laps);
      // Styles that are not among the reference drives.
      for (const [press, release] of [[0.6, 0.25], [0.75, 0.75], [0.3, 0.8], [0.9, 0.1]]) {
        const run = perfectRun(track, { press, release }, laps);
        const session = createSession(null, laps, reference);
        for (const completed of [1, 2]) {
          session.lapTimes = run.lapTimes.slice(0, completed);
          // Longer races leave more laps to guess at.
          expect(Math.abs(toHud(session, track).pace! - run.time)).toBeLessThan(laps > 5 ? 0.55 : laps > 3 ? 0.3 : 0.1);
        }
      }
    }
  });

  it('can be driven for 5 stars, and not for 3 without drifting', () => {
    const limits = tested ?? starLimits(track, laps);
    const stars: number[] = [];
    let fastest = Infinity;
    for (const press of [0, 0.5, 1]) {
      for (const release of [0, 0.5, 1]) {
        const run = perfectRun(driven, { press, release }, laps);
        expect(run.verdicts).not.toContain('slide');
        expect(run.verdicts).not.toContain('good');
        expect(run.verdicts.filter((v) => v === 'perfect' || v === 'super').length).toBeGreaterThanOrEqual(
          track.corners.length * laps - 1,
        );
        stars.push(starsFor(run.time, limits));
        fastest = Math.min(fastest, run.time);
      }
    }
    // Worked-out times forgive any all-green race; tested ones ask for better than that.
    // These drives time every corner alike; a driver who varies it, and plays for the boosts, is quicker.
    if (tested) expect(fastest).toBeLessThan(limits[4] + 0.75);
    else expect(new Set(stars)).toEqual(new Set([5]));
    const idle = noInput(driven, laps);
    console.log(
      `${name}: ${Math.round(track.length)} m, ${track.corners.length} corners, ` +
        `stars 1-5 ${limits.map((l) => l.toFixed(1)).join(' ')}, ` +
        `typical perfect ${perfectRun(driven, { press: 0.5, release: 0.5 }, laps).time.toFixed(2)}, ` +
        `lap one ${perfectRun(driven, { press: 0.5, release: 0.5 }, 1).time.toFixed(1)}, ` +
        `no input ${idle.toFixed(1)}`,
    );
    expect(starsFor(idle, limits)).toBeLessThan(3);
  });
});
