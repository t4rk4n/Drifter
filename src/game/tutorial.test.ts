import { describe, expect, it } from 'vitest';
import { metresInto } from './physics';
import { createSession } from './session';
import { buildTrack } from './track';
import { nextTrack, TRACKS, TUTORIAL_TRACK } from './tracks';
import { createTutorial, GOAL, timeScale, updateTutorial } from './tutorial';

const track = buildTrack(TUTORIAL_TRACK);
const DT = 1 / 120;

function start() {
  const session = createSession(null, Infinity);
  session.phase = 'racing';
  return { session, tutorial: createTutorial() };
}

describe('tutorial', () => {
  it('stops in the green and waits for the press', () => {
    const { session, tutorial } = start();
    for (let i = 0; i < 2000; i++) updateTutorial(tutorial, session, track, false, DT);
    expect(tutorial.step).toBe('press');
    expect(timeScale(tutorial, session, track)).toBe(0);
  });

  it('teaches one perfect drift, then finishes after three more', () => {
    const { session, tutorial } = start();
    let held = false;
    let guided: string | undefined;

    for (let i = 0; i < 120 * 200 && !tutorial.finished; i++) {
      const { step } = tutorial;
      if (step === 'press') held = tutorial.armed;
      // Like the player: still holding when the car stops, then lets go.
      if (step === 'release') held = !tutorial.armed;
      if (step === 'mission' || step === 'complete') {
        guided ??= session.car.verdict?.kind;
        held = !held && tutorial.armed;
      }
      if (step === 'practice') {
        // Let go of the press that closed the popup.
        if (!tutorial.armed) held = false;
        for (const corner of track.corners) {
          const into = metresInto(track, corner, session.car.distance);
          if (into >= -1 && into < 0) held = true;
          if (session.car.drift && into >= corner.length && into < corner.length + 2) held = false;
        }
      }
      updateTutorial(tutorial, session, track, held, DT);
    }

    expect(guided).toBe('perfect');
    expect(tutorial.count).toBe(GOAL);
    expect(tutorial.finished).toBe(true);
  });
});

describe('next track', () => {
  it('is the first built one that has not been finished', () => {
    const list = TRACKS.map((t, i) => (i < 3 ? { ...t, definition: TUTORIAL_TRACK } : t));
    expect(nextTrack(list, (id) => id === list[0].id).id).toBe(list[1].id);
    expect(nextTrack(list.slice(0, 3), () => true).id).toBe(list[2].id);
  });
});
