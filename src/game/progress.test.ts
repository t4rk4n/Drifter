import { beforeEach, expect, it, vi } from 'vitest';
import { totalStars } from './garage';
import { devMode, loadBest, resetProgress, saveBest, setDevMode } from './progress';

beforeEach(() => {
  const saved = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    get length() {
      return saved.size;
    },
    key: (i: number) => [...saved.keys()][i] ?? null,
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  });
});

it('hands out every star only in dev mode', () => {
  expect(totalStars()).toBe(0);
  setDevMode(true);
  expect(totalStars()).toBe(60);
  setDevMode(false);
  expect(totalStars()).toBe(0);
});

it('erases all progress but keeps dev mode', () => {
  setDevMode(true);
  saveBest('a', 30);
  saveBest('b', 40);
  localStorage.setItem('drifter.garage', '{}');
  localStorage.setItem('other', 'kept');
  resetProgress();
  expect([loadBest('a'), loadBest('b')]).toEqual([null, null]);
  expect(localStorage.getItem('drifter.garage')).toBeNull();
  expect(localStorage.getItem('other')).toBe('kept');
  expect(devMode()).toBe(true);
});
