import type { Verdict } from './physics';
import { clock } from './progress';
import type { HudState } from './session';
import { GOAL, type TutorialStep } from './tutorial';

const VERDICTS: Record<Verdict, string> = {
  'drift-perfect': 'Perfect drift',
  'drift-good': 'Drift',
  'drift-risky': 'Drift: aim for green!',
  perfect: 'PERFECT! BOOST',
  good: 'Good: small boost',
  ok: 'OK, no boost',
  slide: 'SLIDE OUT!',
};

export interface TutorialView {
  step: TutorialStep;
  count: number;
  armed: boolean;
  /** Where on screen to point, as shares of its size. */
  pointer: { x: number; y: number } | null;
}

function coaching({ step, armed }: TutorialView): string | null {
  if (step === 'approach') return 'Your car steers and accelerates by itself. A turn is coming…';
  if (step === 'press') return 'Now! Press and HOLD Space on the green strip';
  if (step === 'drift') return 'Drifting! Keep holding…';
  if (step === 'release') return armed ? 'Now! Let GO of Space on the green' : 'Hold Space again';
  if (step === 'boost') return 'Green to green: the biggest boost!';
  return null;
}

const percent = (share: number) => `${share * 100}%`;

interface Props {
  hud: HudState;
  trackName: string;
  lesson: TutorialView | null;
  onResume: () => void;
  onRestart: () => void;
  onContinue: () => void;
  onExit: () => void;
}

export function Hud({ hud, trackName, lesson, onResume, onRestart, onContinue, onExit }: Props) {
  const tip = lesson && hud.phase === 'racing' && !hud.paused ? coaching(lesson) : null;
  const popup = !hud.paused && (lesson?.step === 'mission' || lesson?.step === 'complete');

  return (
    <div className="hud">
      <div className="panel top-left">
        <strong>{trackName}</strong>
        {!lesson && (
          <span>
            Lap {hud.lap}/{hud.laps}
          </span>
        )}
        <span>Esc: menu</span>
      </div>
      {lesson ? (
        (lesson.step === 'practice' || lesson.step === 'complete') && (
          <div className="panel top-right">
            <span>Perfect drifts</span>
            <strong className="counter">
              {lesson.count}/{GOAL}
            </strong>
          </div>
        )
      ) : (
        <div className="panel top-right">
          <strong>{clock(hud.time)}</strong>
          <span>Best {hud.best === null ? '–' : clock(hud.best)}</span>
        </div>
      )}

      {hud.verdict && <div className={`verdict ${hud.verdict}`}>{VERDICTS[hud.verdict]}</div>}
      {hud.countdown !== null && <div className="big">{hud.countdown}</div>}

      {tip && <div className="coach">{tip}</div>}
      {lesson?.pointer && !hud.paused && (
        <div
          className="pointer"
          style={{ left: percent(lesson.pointer.x), top: percent(lesson.pointer.y) }}
        >
          <span>GREEN</span>▼
        </div>
      )}

      {popup && (
        <div className="card menu">
          {lesson.step === 'mission' ? (
            <>
              <h1>NEW MISSION</h1>
              <p>Do {GOAL} perfect drifts: press on green and let go on green.</p>
            </>
          ) : (
            <>
              <h1>WELL DONE!</h1>
              <p>You have finished the tutorial.</p>
            </>
          )}
          <button type="button" onClick={onContinue}>
            {lesson.step === 'mission' ? 'Go' : 'Main menu'} <kbd>Space</kbd>
          </button>
        </div>
      )}

      {hud.paused && (
        <div className="card menu">
          <h1>PAUSED</h1>
          <button type="button" onClick={onResume}>
            Resume <kbd>Esc</kbd>
          </button>
          <button type="button" onClick={onRestart}>
            Restart <kbd>R</kbd>
          </button>
          <button type="button" onClick={onExit}>
            Main menu
          </button>
        </div>
      )}

      {hud.phase === 'finished' && (
        <div className="card menu">
          <h1>FINISH</h1>
          <p>Time {clock(hud.time)}</p>
          {hud.time === hud.best && <p className="green">New best time!</p>}
          <button type="button" onClick={onRestart}>
            Race again <kbd>R</kbd>
          </button>
          <button type="button" onClick={onExit}>
            Main menu
          </button>
        </div>
      )}

      {/* A helper for tuning and debugging; production builds rely on the strips alone. */}
      {import.meta.env.DEV && hud.phase === 'racing' && hud.meter && (
        <div className="bottom">
          <div className="meter">
            {hud.meter.stretches.map((part, i) => (
              <div
                key={i}
                className={`stretch ${part.colour}`}
                style={{ left: percent(part.left), width: percent(part.width) }}
              />
            ))}
            <div className="needle" style={{ left: percent(hud.meter.needle) }} />
          </div>
          <div className="debug">
            DEV · {hud.meter.action} · {hud.meter.into.toFixed(1)} m
          </div>
        </div>
      )}

      <div className="panel speed">
        <strong>{hud.kmh}</strong>
        <span>km/h</span>
      </div>
    </div>
  );
}
