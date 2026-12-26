import { loadBest } from './progress';
import { starLimits, starsFor } from './stars';
import { buildTrack } from './track';
import { type TrackEntry, TRACKS } from './tracks';
import { affordable, MAX_POINTS, type Upgrades, UPGRADES } from './upgrades';

const UPGRADES_KEY = 'drifter.car.red';

/** Working out star times means simulating races, so keep the answers. */
const limitCache = new Map<string, number[]>();

export function earned(track: TrackEntry, best: number | null): number {
  if (best === null || !track.definition) return 0;
  let limits = track.stars ?? limitCache.get(track.id);
  if (!limits) limitCache.set(track.id, (limits = starLimits(buildTrack(track.definition))));
  return starsFor(best, limits);
}

/** Every star collected is a point to spend on upgrades. */
export const totalStars = () =>
  TRACKS.reduce((sum, track) => sum + earned(track, loadBest(track.id)), 0);

/** The upgrades locked in on the car. */
export function loadUpgrades(): Upgrades {
  let saved: unknown = null;
  try {
    saved = JSON.parse(localStorage.getItem(UPGRADES_KEY) ?? 'null');
  } catch {
    // Something else wrote the entry; start from the stock car.
  }
  return affordable(typeof saved === 'object' && saved ? saved : {}, MAX_POINTS);
}

/** Locks upgrades in: a level never goes down again. */
export function saveUpgrades(upgrades: Upgrades) {
  const locked = loadUpgrades();
  const next = Object.fromEntries(
    UPGRADES.map((kind) => [kind, Math.max(locked[kind], upgrades[kind])]),
  );
  localStorage.setItem(UPGRADES_KEY, JSON.stringify(next));
}

/** Only for trying out builds during development. */
export const resetUpgrades = () => localStorage.removeItem(UPGRADES_KEY);
