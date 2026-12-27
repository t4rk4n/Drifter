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
  /** A drift car in a sharp corner lies this far on its side. */
  sharpDriftAngle: 1.4,
  /** Corners with no more radius than this are sharp, like a street corner. */
  sharpRadius: 12,
  /** Seconds after a saved drift until the car steers back to the middle at full rate. */
  exitSettle: 0.8,

  /*
   * Timing strips for each kind of corner. Green lies between "from" and "to",
   * with a yellow band and then a red band on each side of it.
   */
  strips: {
    long: {
      // Press positions are metres past the corner start.
      press: { from: -7, to: 5, yellow: 7, red: 2 },
      // The release green starts this share through the corner and ends after the exit.
      release: { sweetFrom: 0.7, afterExit: 5, yellow: 6, red: 2 },
    },
    normal: {
      press: { from: -5, to: 3, yellow: 5, red: 5 },
      release: { sweetFrom: 0.78, afterExit: 4, yellow: 4, red: 4 },
    },
    tight: {
      press: { from: -4, to: 2, yellow: 5, red: 7 },
      release: { sweetFrom: 0.82, afterExit: 3, yellow: 4, red: 6 },
    },
  },

  /*
   * Sharp corners. A drift car starts its drift early and lets go inside the corner. The
   * others have no green at all: only yellow and red around one spot.
   */
  sharp: {
    drifter: {
      press: { from: -17, to: -10, yellow: 4, red: 3 },
      // Green starts this share through the corner and is this many metres long.
      release: { sweetFrom: 0.45, length: 7, yellow: 3, red: 3 },
    },
    other: {
      // Metres past the corner start; the release is measured from the corner's end.
      press: { at: -7, yellow: 4, red: 3 },
      release: { at: 0, yellow: 4, red: 3 },
    },
  },

  /** Both press and release in the green. */
  boostKick: 6.5,
  boostTime: 1.3,
  /** The kick of the two smaller boosts, Good and Ok. */
  smallKick: 4.5,
  /** One in the green and the other in the yellow. */
  goodTime: 1,
  /** Both in the yellow. */
  okTime: 0.7,
  /** Added to every kick for each point of turbo. */
  turboKick: 0.5,
  boostSpeed: 52,
  /** Dark green on both press and release: how long the perfect boost then lasts. */
  superBoostTime: 1.6,

  spinTime: 0.9,
  spinPush: 9,
  spinDecel: 14,
  /** Share of the speed left when a slide out starts. */
  spinSpeedKept: 0.6,

  offroadSpeed: 13,
  offroadDecel: 34,

  laps: 3,

  /** What each upgrade point does, as a share of the stock value. */
  upgrade: {
    /** Engine: more top speed and acceleration... */
    engineSpeed: 0.008,
    /** ...but much less green, which turns mostly into yellow. */
    engineGreen: 0.12,
    /** How much of the green an engine takes turns red; the rest turns yellow. */
    engineRed: 0.2,
    /** Tires: a little more green and somewhat more yellow, both taken from the red. */
    tiresGreen: 0.04,
    tiresYellow: 0.06,
    /** Turbo: this share of the green, in its middle, turns dark green per point. */
    turboDark: 0.02,
  },
} as const;
