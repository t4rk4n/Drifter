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
  paused: boolean;
  /** Seconds left before the race moves again after a pause. */
  resume: number;
}

export function createSession(best: number | null, laps: number = TUNING.laps): Session {
  return {
    laps,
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
    const meter = meterFor('press', pressZone(), metresInto(track, corner, car.distance));
    if (meter) return meter;
  }
  return null;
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
    verdict: session.verdictAge < 1.2 ? (car.verdict?.kind ?? null) : null,
    meter: currentMeter(car, track),
  };
}
