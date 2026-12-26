import type { Point } from './track';

export const CAMERA = {
  /** Angle down from the horizon, and turn around the vertical, in degrees. */
  pitch: 56,
  yaw: 35,
  /** Metres of world that fit on screen, top to bottom and at least side to side. */
  viewHeight: 58,
  minViewWidth: 56,
  /** The view aims this many seconds of driving ahead of the car. */
  lookAhead: 0.35,
  /** The view rests until its aim is this far away. */
  deadZone: 3,
  /** How quickly it catches up; lower is calmer. */
  ease: 2.5,
};

/** The next spot the camera should look at. It trails gently instead of sticking to the car. */
export function followTarget(
  target: Point,
  car: Point,
  heading: number,
  speed: number,
  dt: number,
): Point {
  const dx = car.x + Math.cos(heading) * speed * CAMERA.lookAhead - target.x;
  const dy = car.y + Math.sin(heading) * speed * CAMERA.lookAhead - target.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= CAMERA.deadZone) return target;
  const move = ((1 - Math.exp(-CAMERA.ease * dt)) * (distance - CAMERA.deadZone)) / distance;
  return { x: target.x + dx * move, y: target.y + dy * move };
}
