import { metresInto } from './physics';
import { type Session, updateSession } from './session';
import type { Track } from './track';
import { pressZone, releaseZone } from './zones';

export type TutorialStep =
  | 'approach'
  | 'press'
  | 'drift'
  | 'release'
  | 'boost'
  | 'mission'
  | 'practice'
  | 'complete';

export const GOAL = 3;
/** Where the car stops in the first corner to ask for the press; inside the green. */
const PRESS_AT = -1;
const SLOW = 0.25;

export interface Tutorial {
  step: TutorialStep;
  count: number;
  /** Seconds left before the next popup. */
  wait: number;
  /** True once the button is in the position the next action starts from. */
  armed: boolean;
  seenVerdict: number;
  finished: boolean;
}

export function createTutorial(): Tutorial {
  return { step: 'approach', count: 0, wait: 0, armed: false, seenVerdict: 0, finished: false };
}

const intoFirstCorner = (session: Session, track: Track) =>
  metresInto(track, track.corners[0], session.car.distance);

/** How fast the world runs: 0 is frozen, 1 is normal. */
export function timeScale(tutorial: Tutorial, session: Session, track: Track): number {
  const { step } = tutorial;
  if (step === 'press' || step === 'release' || step === 'mission' || step === 'complete') return 0;
  const into = intoFirstCorner(session, track);
  if (step === 'approach') return into > PRESS_AT - 22 && into < PRESS_AT + 5 ? SLOW : 1;
  if (step === 'drift') return into > track.corners[0].length - 14 ? SLOW : 0.6;
  return 1;
}

/** Closes the popup that is showing. */
export function continueTutorial(tutorial: Tutorial, session: Session) {
  if (tutorial.step === 'mission') {
    tutorial.step = 'practice';
    tutorial.armed = false;
    tutorial.seenVerdict = session.car.verdict?.id ?? 0;
  } else if (tutorial.step === 'complete') {
    tutorial.finished = true;
  }
}

export function updateTutorial(
  tutorial: Tutorial,
  session: Session,
  track: Track,
  held: boolean,
  dt: number,
) {
  // Countdown and pause work as in a race.
  if (session.paused || session.resume > 0 || session.phase !== 'racing') {
    updateSession(session, track, false, dt);
    return;
  }
  const run = (input: boolean) =>
    updateSession(session, track, input, dt * timeScale(tutorial, session, track));
  const go = (step: TutorialStep) => {
    tutorial.step = step;
    tutorial.armed = false;
  };

  switch (tutorial.step) {
    case 'approach': {
      run(false);
      const into = intoFirstCorner(session, track);
      if (into >= PRESS_AT && into < PRESS_AT + 5) go('press');
      break;
    }
    case 'press':
      // Waits for a fresh press, so a button already down does not count.
      if (!held) tutorial.armed = true;
      else if (tutorial.armed) {
        updateSession(session, track, true, dt);
        go('drift');
      }
      break;
    case 'drift':
      // The drift is held for the player until it is time to learn the release.
      run(true);
      if (intoFirstCorner(session, track) >= track.corners[0].length) go('release');
      break;
    case 'release':
      if (held) tutorial.armed = true;
      else if (tutorial.armed) {
        updateSession(session, track, false, dt);
        go('boost');
        tutorial.wait = 1.6;
      }
      break;
    case 'boost':
      run(false);
      tutorial.wait -= dt;
      if (tutorial.wait <= 0) go('mission');
      break;
    case 'mission':
    case 'complete':
      if (!held) tutorial.armed = true;
      else if (tutorial.armed) continueTutorial(tutorial, session);
      break;
    case 'practice': {
      // The press that closed the popup must be let go before it counts.
      if (!held) tutorial.armed = true;
      run(tutorial.armed && held);
      const verdict = session.car.verdict;
      if (verdict && verdict.id !== tutorial.seenVerdict) {
        tutorial.seenVerdict = verdict.id;
        if (verdict.kind === 'perfect' && tutorial.count < GOAL) {
          tutorial.count++;
          tutorial.wait = 1.2;
        }
      }
      if (tutorial.count >= GOAL) {
        tutorial.wait -= dt;
        if (tutorial.wait <= 0) go('complete');
      }
      break;
    }
  }
}

/** The strip the on-screen pointer should mark, as metres along the track. */
export function pointerAt(tutorial: Tutorial, session: Session, track: Track): number | null {
  const corner = track.corners[0];
  const { step } = tutorial;
  const slow = timeScale(tutorial, session, track) <= SLOW;
  const middle = ({ from, to }: { from: number; to: number }) => corner.start + (from + to) / 2;
  if (step === 'press' || (step === 'approach' && slow)) return middle(pressZone(corner));
  if (step === 'release' || (step === 'drift' && slow)) return middle(releaseZone(corner));
  return null;
}
