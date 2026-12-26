import { describe, expect, it } from 'vitest';
import { type Box, neighbour } from './menuKeys';

const box = (left: number, top: number, width: number, height = 40): Box => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});

describe('moving between buttons', () => {
  // Three tiles in a row, another row below, then pager buttons and a wide Back.
  const boxes = [
    box(0, 0, 100),
    box(110, 0, 100),
    box(220, 0, 100),
    box(0, 50, 100),
    box(110, 50, 100),
    box(220, 50, 100),
    box(0, 100, 60),
    box(260, 100, 60),
    box(0, 150, 320),
  ];

  it('goes to the button next to it', () => {
    expect(neighbour(boxes[0], boxes, 'right')).toBe(1);
    expect(neighbour(boxes[1], boxes, 'left')).toBe(0);
    expect(neighbour(boxes[1], boxes, 'down')).toBe(4);
    expect(neighbour(boxes[4], boxes, 'up')).toBe(1);
  });

  it('crosses from the grid to the buttons below and back', () => {
    expect(neighbour(boxes[5], boxes, 'down')).toBe(7);
    expect(neighbour(boxes[6], boxes, 'down')).toBe(8);
    expect(neighbour(boxes[7], boxes, 'up')).toBe(5);
    expect(neighbour(boxes[8], boxes, 'up')).toBeGreaterThanOrEqual(6);
  });

  it('stays put at the edge', () => {
    expect(neighbour(boxes[0], boxes, 'up')).toBe(-1);
    expect(neighbour(boxes[0], boxes, 'left')).toBe(-1);
    expect(neighbour(boxes[8], boxes, 'down')).toBe(-1);
  });
});
