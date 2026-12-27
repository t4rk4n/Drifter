import { devMode, loadBest } from './progress';
import { starLimits, starsFor } from './stars';
import { buildTrack } from './track';
import { type TrackEntry, TRACKS } from './tracks';
import {
  affordable,
  type CarId,
  CARS,
  MAX_POINTS,
  pointsSpent,
  type Upgrades,
  UPGRADES,
} from './upgrades';

const MAX_STARS = 5;
const GARAGE_KEY = 'drifter.garage';
const upgradesKey = (car: CarId) => `drifter.car.${car}`;

/** Working out star times means simulating races, so keep the answers. */
const limitCache = new Map<string, number[]>();

export function earned(track: TrackEntry, best: number | null): number {
  if (best === null || !track.definition) return 0;
  let limits = track.stars ?? limitCache.get(track.id);
  if (!limits) limitCache.set(track.id, (limits = starLimits(buildTrack(track.definition), track.laps)));
  return starsFor(best, limits);
}

/** Every star collected is a point to spend on upgrades and cars. */
export const totalStars = () =>
  devMode()
    ? TRACKS.length * MAX_STARS
    : TRACKS.reduce((sum, track) => sum + earned(track, loadBest(track.id)), 0);

interface Saved {
  /** 'gift' is the development shortcut, which costs nothing. */
  blue?: 'bought' | 'gift';
  driving?: CarId;
}

function read(key: string): object {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (typeof saved === 'object' && saved) return saved;
  } catch {
    // Something else wrote the entry; start afresh.
  }
  return {};
}

const garage = (): Saved => read(GARAGE_KEY);
const store = (saved: Saved) => localStorage.setItem(GARAGE_KEY, JSON.stringify(saved));

export const ownedCars = (): CarId[] => (garage().blue ? ['red', 'blue'] : ['red']);

export function drivingCar(): CarId {
  const { driving } = garage();
  return driving && ownedCars().includes(driving) ? driving : 'red';
}

export const drive = (car: CarId) => store({ ...garage(), driving: car });

/** The upgrades bought for a car and locked in. */
export const carUpgrades = (car: CarId) => affordable(read(upgradesKey(car)), MAX_POINTS);

/** Stars not yet spent on cars or upgrades. */
export function freePoints(): number {
  const spent = ownedCars().reduce((sum, car) => {
    const price = car === 'blue' && garage().blue === 'gift' ? 0 : CARS[car].price;
    return sum + price + pointsSpent(carUpgrades(car));
  }, 0);
  return Math.max(0, totalStars() - spent);
}

/** A new car is for sale once the first one is maxed out. */
export const firstCarMaxed = () => pointsSpent(carUpgrades('red')) === MAX_POINTS;

export function buyCar(car: 'blue') {
  if (garage()[car] || !firstCarMaxed() || freePoints() < CARS[car].price) return;
  store({ ...garage(), [car]: 'bought', driving: car });
}

/** Locks upgrades in: a level never goes down again. */
export function saveUpgrades(car: CarId, upgrades: Upgrades) {
  const locked = carUpgrades(car);
  const next = Object.fromEntries(
    UPGRADES.map((kind) => [kind, Math.max(locked[kind], upgrades[kind])]),
  );
  localStorage.setItem(upgradesKey(car), JSON.stringify(next));
}

/** Only for trying things out during development. */
export function resetGarage() {
  localStorage.removeItem(GARAGE_KEY);
  localStorage.removeItem(upgradesKey('red'));
  localStorage.removeItem(upgradesKey('blue'));
}

/** Only for trying things out during development. */
export const giveBlueCar = () => store({ ...garage(), blue: 'gift', driving: 'blue' });
