import { beforeEach, expect, it, vi } from 'vitest';
import { buyCar, drivingCar, ownedCars, saveUpgrades } from './garage';
import { setDevMode } from './progress';
import { buildTrack, withUpgrades } from './track';
import { TRACKS } from './tracks';
import { STOCK } from './upgrades';
import { pressZone, releaseZone } from './zones';

beforeEach(() => {
  const saved = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  });
});

const road = buildTrack(TRACKS[12].definition!);

it('gives only the drift car green on sharp corners, released inside the corner', () => {
  for (const drifter of [false, true]) {
    for (const corner of withUpgrades(road, STOCK, 1, drifter).corners) {
      expect(corner.kind).toBe('sharp');
      for (const zone of [pressZone(corner), releaseZone(corner)]) {
        expect(zone.to > zone.from).toBe(drifter);
      }
      if (drifter) expect(releaseZone(corner).to).toBeLessThan(corner.length);
    }
  }
});

it('sells the yellow drifter only once the blue bolt is maxed out', () => {
  const max = { engine: 5, tires: 5, turbo: 5 };
  setDevMode(true);
  saveUpgrades('red', max);
  buyCar('blue');
  buyCar('yellow');
  expect(ownedCars()).toEqual(['red', 'blue']);
  saveUpgrades('blue', max);
  buyCar('yellow');
  expect(ownedCars()).toEqual(['red', 'blue', 'yellow']);
  expect(drivingCar()).toBe('yellow');
});
