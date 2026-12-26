import { useEffect } from 'react';

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const ARROWS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

/** Keys held by a player who is still driving must not pick anything right away. */
const GUARD_MS = 1000;

/** The space between two ranges; 0 if they overlap. */
const gap = (a1: number, a2: number, b1: number, b2: number) => Math.max(b1 - a2, a1 - b2, 0);

/** The index of the box to move to from `from`, or -1 if there is none that way. */
export function neighbour(from: Box, boxes: Box[], direction: Direction): number {
  const vertical = direction === 'up' || direction === 'down';
  let best = -1;
  let bestScore = Infinity;
  boxes.forEach((box, i) => {
    const ahead = {
      up: from.top - box.bottom,
      down: box.top - from.bottom,
      left: from.left - box.right,
      right: box.left - from.right,
    }[direction];
    // Only what lies wholly beyond this box counts.
    if (ahead < -1) return;
    const aside = vertical
      ? gap(from.left, from.right, box.left, box.right)
      : gap(from.top, from.bottom, box.top, box.bottom);
    const offCentre = vertical
      ? Math.abs(box.left + box.right - from.left - from.right)
      : Math.abs(box.top + box.bottom - from.top - from.bottom);
    const score = ahead + aside * 3 + offCentre * 0.01;
    if (score < bestScore) {
      best = i;
      bestScore = score;
    }
  });
  return best;
}

const distance = (a: Box, b: Box) =>
  Math.hypot(a.left + a.right - b.left - b.right, a.top + a.bottom - b.top - b.bottom);

/** Arrows move between the buttons of the menu on screen; Enter and Space press one. */
export function useMenuKeys() {
  useEffect(() => {
    // Where the selection was, for when its button gets disabled or goes away.
    let last: Box | null = null;

    const keyDown = (event: KeyboardEvent) => {
      const direction = ARROWS[event.code];
      const select = ['Enter', 'NumpadEnter', 'Space'].includes(event.code);
      if (!direction && !select) return;
      const menu = [...document.querySelectorAll<HTMLElement>('.menu')].pop();
      if (!menu) return;
      event.preventDefault();

      const buttons = [...menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
      if (buttons.length === 0) return;
      const current = buttons.find((button) => button === document.activeElement);
      const show = (button: HTMLButtonElement) => {
        button.focus();
        last = button.getBoundingClientRect();
      };

      if (!current) {
        // Nothing is selected: select something first, without pressing it.
        const from = last;
        show(
          from
            ? buttons.reduce((a, b) =>
                distance(from, b.getBoundingClientRect()) <
                distance(from, a.getBoundingClientRect())
                  ? b
                  : a,
              )
            : buttons[0],
        );
        return;
      }
      last = current.getBoundingClientRect();
      if (direction) {
        const next = neighbour(
          last,
          buttons.map((button) => button.getBoundingClientRect()),
          direction,
        );
        if (next >= 0) show(buttons[next]);
        return;
      }
      const since = Number(menu.dataset.since ?? 0);
      if (!event.repeat && (!since || performance.now() - since > GUARD_MS)) current.click();
    };
    // Buttons also react to Space when it is let go; keyDown has dealt with it.
    const keyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') event.preventDefault();
    };

    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
    };
  }, []);
}

export const isBack = (event: KeyboardEvent) =>
  !event.repeat && (event.code === 'Escape' || event.code === 'Backspace');

export function useBack(onBack: () => void) {
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      if (!isBack(event)) return;
      event.preventDefault();
      onBack();
    };
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, [onBack]);
}
