/** What the game remembers between visits. */
const TUTORIAL_KEY = 'drifter.tutorialDone';
const bestKey = (id: string) => `drifter.best.${id}`;

export function loadBest(id: string): number | null {
  const value = Number(localStorage.getItem(bestKey(id)));
  return value > 0 ? value : null;
}

export function saveBest(id: string, seconds: number) {
  localStorage.setItem(bestKey(id), String(seconds));
}

export const tutorialDone = () => localStorage.getItem(TUTORIAL_KEY) === '1';

export const markTutorialDone = () => localStorage.setItem(TUTORIAL_KEY, '1');

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(2).padStart(5, '0')}`;
