import { describe, expect, it } from 'vitest';
import { createCar, step } from './physics';
import { perfectRun } from './stars';
import { buildTrack, withUpgrades } from './track';
import { TRACKS } from './tracks';
import { affordable, STOCK, type Upgrades } from './upgrades';
import { colourAt, pressZone, releaseZone, type Zone } from './zones';

const built = TRACKS.filter((entry) => entry.definition).map(
  (entry) => [entry.name, buildTrack(entry.definition!)] as const,
);
const track = built[0][1];
const car = (levels: Partial<Upgrades>) => withUpgrades(track, { ...STOCK, ...levels });
const green = (zone: Zone) => zone.to - zone.from;
const zonesOf = (levels: Partial<Upgrades>) => {
  const corner = car(levels).corners[0];
  return [pressZone(corner), releaseZone(corner)];
};

describe('strips', () => {
  const stock = zonesOf({});

  it('gives an engine point less green and more yellow and red', () => {
    zonesOf({ engine: 1 }).forEach((zone, i) => {
      expect(green(zone)).toBeLessThan(green(stock[i]));
      expect(zone.yellow).toBeGreaterThan(stock[i].yellow);
      expect(zone.red).toBeGreaterThan(stock[i].red);
    });
  });

  it('gives a tire point less red, a little more green and more yellow', () => {
    zonesOf({ tires: 1 }).forEach((zone, i) => {
      expect(green(zone)).toBeGreaterThan(green(stock[i]));
      expect(zone.yellow - stock[i].yellow).toBeGreaterThan((green(zone) - green(stock[i])) / 2);
      expect(zone.red).toBeLessThan(stock[i].red);
    });
  });

  it('turns most of the green yellow with a maxed engine and no tires', () => {
    zonesOf({ engine: 5 }).forEach((zone, i) => {
      expect(green(zone)).toBeLessThan(green(stock[i]) / 2);
      expect(zone.yellow - stock[i].yellow).toBeGreaterThan(zone.red - stock[i].red);
    });
  });

  it.each([1, 5])('gives back only part of the green an engine takes, at level %i', (level) => {
    const engineOnly = zonesOf({ engine: level });
    zonesOf({ engine: level, tires: level }).forEach((zone, i) => {
      expect(green(zone)).toBeGreaterThan(green(engineOnly[i]));
      expect(green(zone)).toBeLessThan(green(stock[i]));
      expect(zone.yellow).toBeGreaterThan(stock[i].yellow);
      expect(zone.red).toBeLessThan(engineOnly[i].red);
    });
  });

  it.each(built)('never reaches further along %s than the stock strips', (_, road) => {
    for (let engine = 0; engine <= 5; engine++) {
      for (let tires = 0; tires <= 5; tires++) {
        const tuned = withUpgrades(road, { engine, tires, turbo: 0 });
        tuned.corners.forEach((corner, i) => {
          for (const zoneOf of [pressZone, releaseZone]) {
            const a = zoneOf(corner);
            const b = zoneOf(road.corners[i]);
            expect(a.from - a.yellow - a.red).toBeCloseTo(b.from - b.yellow - b.red);
            expect(a.to + a.yellow + a.red).toBeCloseTo(b.to + b.yellow + b.red);
            expect(a.red).toBeGreaterThan(0);
            // Sharp corners have no green for this car, upgraded or not.
            if (green(b) === 0) expect(green(a)).toBe(0);
            else expect(green(a)).toBeGreaterThan(1);
          }
        });
      }
    }
  });
});

describe('speed', () => {
  const time = (levels: Partial<Upgrades>) =>
    perfectRun(car(levels), { press: 0.5, release: 0.5 }).time;

  it.each(['engine'] as const)('gets quicker with every %s point', (kind) => {
    for (let level = 1; level <= 5; level++) {
      expect(time({ [kind]: level })).toBeLessThan(time({ [kind]: level - 1 }));
    }
  });
});

describe('turbo', () => {
  it('turns 2% of the green dark per point, in the middle', () => {
    zonesOf({}).forEach((zone) => expect(zone.dark).toBeUndefined());
    zonesOf({ turbo: 3 }).forEach((zone) => {
      expect(zone.dark).toBeCloseTo(green(zone) * 0.06);
      expect(colourAt((zone.from + zone.to) / 2, zone)).toBe('dark');
      expect(colourAt(zone.from + 0.1, zone)).toBe('green');
    });
  });

  const tuned = car({ turbo: 5 });
  const corner = tuned.corners[0];
  const zone = releaseZone(corner);
  const spot = {
    dark: (zone.from + zone.to) / 2,
    green: zone.from + 0.2,
    yellow: zone.to + 0.5,
  };

  it.each([
    ['dark', 'dark', 'super', 1.6],
    ['dark', 'green', 'perfect', 1.3],
    ['dark', 'yellow', 'perfect', 1.3],
    ['yellow', 'dark', 'perfect', 1.3],
    ['green', 'green', 'perfect', 1.3],
    ['green', 'yellow', 'good', 1],
    ['yellow', 'yellow', 'ok', 0.7],
  ] as const)('after a %s press and a %s release gives: %s', (press, release, kind, lasts) => {
    const driven = createCar();
    driven.distance = corner.start + spot[release];
    driven.speed = 30;
    driven.drift = { corner: 0, press };
    step(driven, tuned, false, 1 / 120);
    expect(driven.verdict?.kind).toBe(kind);
    expect(driven.boost).toBeCloseTo(lasts - 1 / 120);
  });
});

describe('points', () => {
  it('limits upgrades to the stars collected and to 5 each', () => {
    expect(affordable({ engine: 9, tires: 4, turbo: 2 }, 8)).toEqual({
      engine: 5,
      tires: 3,
      turbo: 0,
    });
    expect(affordable({ engine: -1, tires: 'x' }, 8)).toEqual(STOCK);
  });
});
