import { useEffect, useRef, useState } from 'react';
import { Hud } from './Hud';
import { createScene } from './scene';
import { createSession, type HudState, togglePause, toHud, updateSession } from './session';
import { buildTrack, LEVEL_1 } from './track';
import './game.css';

const BEST_KEY = 'drifter.best.level1';
const STEP = 1 / 120;
const track = buildTrack(LEVEL_1);

function loadBest(): number | null {
  const value = Number(localStorage.getItem(BEST_KEY));
  return value > 0 ? value : null;
}

export function Game() {
  const stage = useRef<HTMLDivElement>(null);
  const [hud, setHud] = useState<HudState>(() => toHud(createSession(loadBest()), track));
  const menu = useRef({ resume: () => {}, restart: () => {} });

  useEffect(() => {
    const scene = createScene(stage.current!, track);
    let session = createSession(loadBest());
    let held = false;
    let frame = 0;
    let last = performance.now();
    let pending = 0;

    const release = () => {
      held = false;
    };
    const restart = () => {
      session = createSession(loadBest());
      session.phase = 'countdown';
      scene.reset();
    };
    menu.current = { resume: () => togglePause(session), restart };
    const keyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape' && !event.repeat) togglePause(session);
      if (event.code === 'Space') {
        event.preventDefault();
        held = true;
        if (session.phase === 'ready') session.phase = 'countdown';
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
        updateSession(session, track, held, STEP);
        if (before === 'racing' && session.phase === 'finished') {
          localStorage.setItem(BEST_KEY, String(session.best));
        }
        pending -= STEP;
      }
      // No time passes on screen while the race is held.
      scene.render(session.car, session.paused || session.resume > 0 ? 0 : elapsed);
      setHud(toHud(session, track));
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
  }, []);

  return (
    <div className="game">
      <div className="stage" ref={stage} />
      <Hud
        hud={hud}
        trackName={track.name}
        onResume={() => menu.current.resume()}
        onRestart={() => menu.current.restart()}
      />
    </div>
  );
}
