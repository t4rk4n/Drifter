import { TUNING } from './config';
import { type CarState, createCar, metresInto, step, type Verdict } from './physics';
import type { Track } from './track';
import { pressZone, releaseZone, stretches, type Zone } from './zones';

export type Phase = 'ready' | 'countdown' | 'racing' | 'finished';

export interface Session {
  phase: Phase;
  car: CarState;
  countdown: number;
  time: number;
  best: number | null;
  verdictAge: number;
  /** Laps to the finish; Infinity never finishes. */
  laps: number;
  /** Duration of each completed lap. */
  lapTimes: number[];
  /** Lap times of drives to judge the pace against; see referenceDrives. */
  reference: number[][];
  paused: boolean;
  /** Seconds left before the race moves again after a pause. */
  resume: number;
}

export function createSession(
  best: number | null,
  laps: number = TUNING.laps,
  reference: number[][] = [],
): Session {
  return {
    laps,
    reference,
    lapTimes: [],
    phase: 'ready',
    car: createCar(),
    countdown: 3,
    time: 0,
    best,
    verdictAge: Infinity,
    paused: false,
    resume: 0,
  };
}

/** Opens or closes the pause menu. Only a race that is under way can be paused. */
export function togglePause(session: Session) {
  if (session.phase !== 'countdown' && session.phase !== 'racing') return;
  session.paused = !session.paused;
  // A countdown to the start already gives time to get ready.
  session.resume = !session.paused && session.phase === 'racing' ? 3 : 0;
}

export function updateSession(session: Session, track: Track, held: boolean, dt: number) {
  const { car } = session;
  if (session.paused) return;
  if (session.resume > 0) {
    session.resume -= dt;
    return;
  }
  if (session.phase === 'countdown') {
    session.countdown -= dt;
    if (session.countdown <= 0) session.phase = 'racing';
    return;
  }
  if (session.phase === 'ready') return;

  const verdictId = car.verdict?.id;
  // After the finish line the car brakes to a stop by itself.
  const finished = session.phase === 'finished';
  step(car, track, finished ? car.speed > 0 : held, dt);
  session.verdictAge = car.verdict?.id === verdictId ? session.verdictAge + dt : 0;

  if (!finished) {
    session.time += dt;
    if (car.distance >= track.length * (session.lapTimes.length + 1)) {
      const earlier = session.lapTimes.reduce((sum, lap) => sum + lap, 0);
      session.lapTimes.push(session.time - earlier);
    }
    if (car.distance >= track.length * session.laps) {
      session.phase = 'finished';
      car.drift = null;
      session.best = Math.min(session.best ?? Infinity, session.time);
    }
  }
}

/** Everything the on-screen overlay needs. */
export interface HudState {
  phase: Phase;
  paused: boolean;
  /** The number to count down on screen, or null. */
  countdown: number | null;
  kmh: number;
  lap: number;
  laps: number;
  time: number;
  best: number | null;
  /** Race time if the laps so far are kept up, or null during the first lap. */
  pace: number | null;
  verdict: Verdict | null;
  /** Timing bar for development builds, or null away from the strips. */
  meter: Meter | null;
}

export interface Meter {
  action: 'press' | 'release';
  /** Metres past the corner start. */
  into: number;
  /** Positions are shares of the bar's width. */
  needle: number;
  stretches: { left: number; width: number; colour: string }[];
}

/** Road shown on the bar before the first red strip. */
const LEAD_IN = 8;

function meterFor(action: Meter['action'], zone: Zone, into: number): Meter | null {
  const parts = stretches(zone);
  const start = parts[0].from - LEAD_IN;
  const width = parts[4].to - start;
  if (action === 'press' && (into < start || into > parts[4].to)) return null;
  return {
    action,
    into,
    needle: Math.max(0, Math.min(1, (into - start) / width)),
    stretches: parts.map(({ from, to, colour }) => ({
      left: (from - start) / width,
      width: (to - from) / width,
      colour,
    })),
  };
}

function currentMeter(car: CarState, track: Track): Meter | null {
  if (car.drift) {
    const corner = track.corners[car.drift.corner];
    return meterFor('release', releaseZone(corner), metresInto(track, corner, car.distance));
  }
  for (const corner of track.corners) {
    const meter = meterFor('press', pressZone(corner), metresInto(track, corner, car.distance));
    if (meter) return meter;
  }
  return null;
}

/**
 * The time driven so far, plus what the laps left took in reference drives that stood at
 * the same time here, interpolated between the two nearest. Beyond the slowest or fastest
 * of them the rest is taken from that one, so a single mistake is counted only once.
 */
function paceOf({ lapTimes, laps, reference }: Session): number | null {
  const done = lapTimes.length;
  if (done === 0 || !Number.isFinite(laps)) return null;
  const sum = (times: number[]) => times.reduce((total, lap) => total + lap, 0);
  const driven = sum(lapTimes);
  const points = reference
    .map((times) => ({ at: sum(times.slice(0, done)), rest: sum(times.slice(done, laps)) }))
    .sort((a, b) => a.at - b.at);
  if (points.length === 0) return (driven / done) * laps;

  const next = points.findIndex((point) => point.at >= driven);
  if (next === 0) return driven + points[0].rest;
  if (next < 0) return driven + points[points.length - 1].rest;
  const a = points[next - 1];
  const b = points[next];
  return driven + a.rest + ((b.rest - a.rest) * (driven - a.at)) / (b.at - a.at);
}

export function toHud(session: Session, track: Track): HudState {
  const { car } = session;
  return {
    phase: session.phase,
    paused: session.paused,
    countdown: session.paused
      ? null
      : session.resume > 0
        ? Math.ceil(session.resume)
        : session.phase === 'countdown'
          ? Math.ceil(session.countdown)
          : null,
    kmh: Math.round(car.speed * 3.6),
    lap: Math.min(session.laps, Math.floor(car.distance / track.length) + 1),
    laps: session.laps,
    time: session.time,
    best: session.best,
    pace: paceOf(session),
    verdict: session.verdictAge < 1.2 ? (car.verdict?.kind ?? null) : null,
    meter: currentMeter(car, track),
  };
}
