/** Every number that shapes how the car feels. Units: metres and seconds. */
export const TUNING = {
  maxSpeed: 40,
  /** Acceleration from standstill; it tapers off close to top speed. */
  accel: 16,
  brakeDecel: 26,
  /** Higher means corners can be taken faster without sliding wide. */
  grip: 17,
  /** How fast the car is pushed outwards per m/s above the safe corner speed. */
  slide: 0.8,

  driftMinSpeed: 12,
  driftDecel: 5,
  driftFloorSpeed: 24,
  driftAngle: 0.6,

  /*
   * Timing strips. Green lies between "from" and "to"; a yellow band and then a
   * red band of the same width sit on each side of it.
   */
  /** Where to press, in metres past the corner start. */
  pressFrom: -5,
  pressTo: 3,
  pressBand: 5,
  /** Where to release: from this share of the corner... */
  sweetFrom: 0.78,
  /** ...to this many metres after the corner exit. */
  sweetAfterExit: 4,
  releaseBand: 4,

  /** Both press and release in the green. */
  boostKick: 8,
  boostTime: 1.3,
  /** One in the green and the other in the yellow. */
  goodKick: 4,
  goodTime: 0.7,
  boostSpeed: 52,

  spinTime: 0.9,
  spinPush: 9,
  spinDecel: 14,
  /** Share of the speed left when a slide out starts. */
  spinSpeedKept: 0.6,

  offroadSpeed: 13,
  offroadDecel: 34,

  laps: 3,
} as const;
