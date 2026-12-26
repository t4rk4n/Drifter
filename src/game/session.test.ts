import { describe, expect, it } from 'vitest';
import { createSession, togglePause, toHud, updateSession } from './session';
import { buildTrack, LEVEL_1 } from './track';

const track = buildTrack(LEVEL_1);

function racing() {
  const session = createSession(null);
  session.phase = 'racing';
  updateSession(session, track, false, 0.5);
  return session;
}

describe('pace', () => {
  it('adds what the laps left took in reference drives at the same stage', () => {
    const reference = [
      [14, 12, 12],
      [16, 13, 13],
    ];
    const session = createSession(null, 3, reference);
    session.lapTimes = [15];
    expect(toHud(session, track).pace).toBe(40);
    // A bad mistake is added once, not to every lap.
    session.lapTimes = [20];
    expect(toHud(session, track).pace).toBe(46);
  });

  it('is the average completed lap times the number of laps', () => {
    const session = racing();
    expect(toHud(session, track).pace).toBeNull();
    session.lapTimes = [12];
    expect(toHud(session, track).pace).toBe(36);
    session.lapTimes = [12, 10];
    expect(toHud(session, track).pace).toBe(33);
  });
});

describe('pause', () => {
  it('freezes the car and the clock', () => {
    const session = racing();
    togglePause(session);
    const { distance } = session.car;
    updateSession(session, track, false, 5);
    expect(session.car.distance).toBe(distance);
    expect(session.time).toBe(0.5);
  });

  it('counts down from 3 before the race moves again', () => {
    const session = racing();
    togglePause(session);
    togglePause(session);
    expect(toHud(session, track).countdown).toBe(3);
    updateSession(session, track, false, 3);
    expect(session.time).toBe(0.5);
    updateSession(session, track, false, 0.5);
    expect(session.time).toBe(1);
  });

  it('is not available before the start', () => {
    const session = createSession(null);
    togglePause(session);
    expect(session.paused).toBe(false);
  });
});
