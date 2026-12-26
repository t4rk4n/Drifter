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
  /** A drift can be started this far before the corner begins. */
  driftEntryMargin: 7,
  /** A drift cannot start later than this share of the way through a corner. */
  driftLatestStart: 0.5,
  driftDecel: 5,
  driftFloorSpeed: 24,
  driftAngle: 0.6,

  /** The sweet spot starts this far through the corner (0..1)... */
  sweetFrom: 0.78,
  /** ...and ends this many metres after the corner exit. */
  sweetAfterExit: 4,
  /** Share of the corner that must be drifted to earn a boost. */
  minDriftShare: 0.3,

  boostKick: 8,
  boostSpeed: 52,
  boostTime: 1.3,

  offroadSpeed: 13,
  offroadDecel: 34,

  laps: 3,
} as const;
