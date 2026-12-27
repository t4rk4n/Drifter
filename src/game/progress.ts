/** What the game remembers between visits. */
const TUTORIAL_KEY = 'drifter.tutorialDone';
// Raise the number when tracks change shape, so old times are not compared with new limits.
const bestKey = (id: string) => `drifter.best.v2.${id}`;

export function loadBest(id: string): number | null {
  const value = Number(localStorage.getItem(bestKey(id)));
  return value > 0 ? value : null;
}

export function saveBest(id: string, seconds: number) {
  localStorage.setItem(bestKey(id), String(seconds));
}

export const tutorialDone = () => localStorage.getItem(TUTORIAL_KEY) === '1';

export const markTutorialDone = () => localStorage.setItem(TUTORIAL_KEY, '1');

const DEV_KEY = 'drifter.devMode';

/** Shows the timing bar and hands out every star, for trying things out. */
export const devMode = () => localStorage.getItem(DEV_KEY) === '1';

export const setDevMode = (on: boolean) => localStorage.setItem(DEV_KEY, on ? '1' : '0');

/** Forgets times, stars, upgrades, cars and the tutorial. Dev mode stays as it is. */
export function resetProgress() {
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!);
  for (const key of keys) {
    if (key.startsWith('drifter.') && key !== DEV_KEY) localStorage.removeItem(key);
  }
}

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(2).padStart(5, '0')}`;
