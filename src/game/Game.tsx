import { useEffect, useMemo, useRef, useState } from 'react';
import { Hud, type TutorialView } from './Hud';
import { carUpgrades, drivingCar } from './garage';
import { loadBest, markTutorialDone, saveBest } from './progress';
import { isBack } from './menuKeys';
import { createScene } from './scene';
import { referenceDrives, starLimits } from './stars';
import { createSession, type HudState, togglePause, toHud, updateSession } from './session';
import { buildTrack, withUpgrades } from './track';
import { type TrackEntry, TUTORIAL_TRACK } from './tracks';
import { CARS } from './upgrades';
import {
  continueTutorial,
  createTutorial,
  pointerAt,
  timeScale,
  updateTutorial,
} from './tutorial';

const STEP = 1 / 120;

interface Props {
  entry: TrackEntry;
  tutorial: boolean;
  onExit: () => void;
  onNext: (() => void) | null;
}

export function Game({ entry, tutorial, onExit, onNext }: Props) {
  const road = useMemo(
    () => buildTrack(tutorial ? TUTORIAL_TRACK : entry.definition!),
    [entry, tutorial],
  );
  // The tutorial is driven in the stock car.
  const car = tutorial ? 'red' : drivingCar();
  const track = useMemo(
    () =>
      tutorial
        ? road
        : withUpgrades(road, carUpgrades(car), CARS[car].speed, CARS[car].drifter),
    [road, tutorial, car],
  );
  // The tutorial is not rated.
  const limits = useMemo(() => (tutorial ? null : (entry.stars ?? starLimits(road, entry.laps))), [entry, road, tutorial]);
  const reference = useMemo(() => (tutorial ? [] : referenceDrives(track, entry.laps)), [entry, track, tutorial]);
  const stage = useRef<HTMLDivElement>(null);
  const [hud, setHud] = useState<HudState | null>(null);
  const [lesson, setLesson] = useState<TutorialView | null>(null);
  const menu = useRef({ resume: () => {}, restart: () => {}, proceed: () => {} });

  useEffect(() => {
    const scene = createScene(stage.current!, track, car, tutorial ? 'day' : entry.theme);
    const newSession = () => {
      const session = tutorial
        ? createSession(null, Infinity)
        : createSession(loadBest(entry.id), entry.laps, reference);
      session.phase = 'countdown';
      return session;
    };
    let session = newSession();
    let guide = tutorial ? createTutorial() : null;
    let held = false;
    let frame = 0;
    let last = performance.now();
    let pending = 0;

    const release = () => {
      held = false;
    };
    const restart = () => {
      session = newSession();
      guide = tutorial ? createTutorial() : null;
      scene.reset();
    };
    menu.current = {
      resume: () => togglePause(session),
      restart,
      proceed: () => guide && continueTutorial(guide, session),
    };
    const keyDown = (event: KeyboardEvent) => {
      if (isBack(event)) {
        event.preventDefault();
        // After the finish there is nothing to pause, so back leaves the race.
        if (session.phase === 'finished') onExit();
        else togglePause(session);
      }
      if (event.code === 'Space') {
        event.preventDefault();
        // A button still down from a menu does not brake.
        if (!event.repeat) held = true;
      }
      if (event.code === 'KeyR' && !event.repeat) restart();
    };
    const keyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') release();
    };

    const tick = (now: number) => {
      // Cap the gap so a background tab does not teleport the car.
      const elapsed = Math.min((now - last) / 1000, 0.1);
      last = now;
      pending += elapsed;
      while (pending >= STEP) {
        const before = session.phase;
        if (guide) updateTutorial(guide, session, track, held, STEP);
        else updateSession(session, track, held, STEP);
        if (before === 'racing' && session.phase === 'finished') saveBest(entry.id, session.best!);
        pending -= STEP;
      }
      if (guide?.finished) {
        markTutorialDone();
        onExit();
        return;
      }
      const frozen = session.paused || session.resume > 0;
      const speed = guide ? timeScale(guide, session, track) : 1;
      scene.render(session.car, frozen ? 0 : elapsed * speed);
      setHud(toHud(session, track));
      if (guide) {
        const at = pointerAt(guide, session, track);
        // The outer edge of the first corner, where the strip is easiest to see.
        const side = -track.corners[0].dir * (track.halfWidth + 0.8);
        setLesson({
          step: guide.step,
          count: guide.count,
          armed: guide.armed,
          pointer: at === null ? null : scene.project(at, side),
        });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', release);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', release);
      scene.dispose();
    };
  }, [entry, tutorial, track, car, onExit]);

  return (
    <div className={!tutorial && entry.theme === 'night' ? 'game night' : 'game'}>
      <div className="stage" ref={stage} />
      {hud && (
        <Hud
          hud={hud}
          trackName={tutorial ? track.name : `Track ${entry.number} · ${entry.name}`}
          lesson={lesson}
          limits={limits}
          onResume={() => menu.current.resume()}
          onRestart={() => menu.current.restart()}
          onContinue={() => menu.current.proceed()}
          onNext={onNext}
          onExit={onExit}
        />
      )}
    </div>
  );
}
