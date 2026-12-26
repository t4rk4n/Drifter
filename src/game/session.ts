import { TUNING } from './config';
import {
  type CarState,
  cornerNear,
  createCar,
  metresIntoDrift,
  step,
  sweetSpot,
  type Verdict,
} from './physics';
import { type Track, wrap } from './track';

export type Phase = 'ready' | 'countdown' | 'racing' | 'finished';

export interface Session {
  phase: Phase;
  car: CarState;
  countdown: number;
  time: number;
  best: number | null;
  verdictAge: number;
}

export function createSession(best: number | null): Session {
  return { phase: 'ready', car: createCar(), countdown: 3, time: 0, best, verdictAge: Infinity };
}

export function updateSession(session: Session, track: Track, held: boolean, dt: number) {
  const { car } = session;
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
    if (car.distance >= track.length * TUNING.laps) {
      session.phase = 'finished';
      session.best = Math.min(session.best ?? Infinity, session.time);
    }
  }
}

/** Everything the on-screen overlay needs. */
export interface HudState {
  phase: Phase;
  countdown: number;
  kmh: number;
  lap: number;
  time: number;
  best: number | null;
  verdict: Verdict | null;
  hint: string;
  urgent: boolean;
  /** Drift meter as shares of its width, or null when not drifting. */
  meter: { progress: number; sweetFrom: number; sweetTo: number } | null;
}

export function toHud(session: Session, track: Track): HudState {
  const { car } = session;
  let hint = 'The gas is always on. Space brakes.';
  let urgent = false;
  let meter: HudState['meter'] = null;

  if (car.drift) {
    const sweet = sweetSpot(track.corners[car.drift.corner]);
    const into = metresIntoDrift(track, car);
    const width = sweet.to + 2;
    meter = {
      progress: Math.max(0, Math.min(1, into / width)),
      sweetFrom: sweet.from / width,
      sweetTo: sweet.to / width,
    };
    urgent = into >= sweet.from;
    hint = urgent ? 'RELEASE NOW!' : 'Drifting… keep holding';
  } else if (car.offroad) {
    hint = 'Off the road! Hold Space in the turn to drift.';
  } else {
    const near = cornerNear(track, car.distance);
    const ahead = track.corners.some((c) => {
      const gap = wrap(c.start - car.distance, track.length);
      return gap > 0 && gap < 35;
    });
    if (ahead || (near && near.into < near.corner.length * 0.5)) {
      urgent = near !== null;
      hint = urgent ? 'HOLD SPACE to drift!' : 'Turn ahead: get ready';
    }
  }

  return {
    phase: session.phase,
    countdown: Math.ceil(session.countdown),
    kmh: Math.round(car.speed * 3.6),
    lap: Math.min(TUNING.laps, Math.floor(car.distance / track.length) + 1),
    time: session.time,
    best: session.best,
    verdict: session.verdictAge < 1.2 ? (car.verdict?.kind ?? null) : null,
    hint,
    urgent,
    meter,
  };
}
