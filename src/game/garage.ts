import { devMode, loadBest } from './progress';
import { starLimits, starsFor } from './stars';
import { buildTrack } from './track';
import { type TrackEntry, TRACKS } from './tracks';
import {
  affordable,
  CAR_IDS,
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
  yellow?: 'bought' | 'gift';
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

export const ownedCars = (): CarId[] => {
  const saved = garage();
  return CAR_IDS.filter((car) => car === 'red' || saved[car]);
};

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
    const price = car !== 'red' && garage()[car] === 'gift' ? 0 : CARS[car].price;
    return sum + price + pointsSpent(carUpgrades(car));
  }, 0);
  return Math.max(0, totalStars() - spent);
}

/** The car that has to be maxed out before this one is for sale. */
export const carBefore = (car: 'blue' | 'yellow'): CarId => CAR_IDS[CAR_IDS.indexOf(car) - 1];

export const forSale = (car: 'blue' | 'yellow') =>
  pointsSpent(carUpgrades(carBefore(car))) === MAX_POINTS;

export function buyCar(car: 'blue' | 'yellow') {
  if (garage()[car] || !forSale(car) || freePoints() < CARS[car].price) return;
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
  for (const car of CAR_IDS) localStorage.removeItem(upgradesKey(car));
}

/** Only for trying things out during development. */
export const giveCar = (car: 'blue' | 'yellow') =>
  store({ ...garage(), [car]: 'gift', driving: car });
