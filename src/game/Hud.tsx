import type { Verdict } from './physics';
import { clock } from './progress';
import type { HudState } from './session';
import { starsFor } from './stars';
import { GOAL, type TutorialStep } from './tutorial';

const VERDICTS: Record<Verdict, string> = {
  'drift-super': 'Dark green!',
  'drift-perfect': 'Perfect drift',
  'drift-good': 'Drift',
  'drift-risky': 'Drift: aim for green!',
  super: 'SUPER BOOST!',
  perfect: 'PERFECT! BOOST',
  good: 'Good: small boost',
  ok: 'OK boost',
  'no-boost': 'No boost',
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

export function Stars({ count }: { count: number }) {
  return (
    <span className="stars" aria-label={`${count} of 5 stars`}>
      {'★'.repeat(count)}
      <span className="off">{'★'.repeat(5 - count)}</span>
    </span>
  );
}

/** Every star time, with the row you are on course for marked. */
function StarTimes(props: { limits: number[]; pace: number | null; label: string }) {
  const { limits, pace, label } = props;
  const onCourse = starsFor(pace, limits);
  return (
    <div className="star-times">
      {[5, 4, 3, 2, 1].map((count) => (
        <div key={count} className={count === onCourse ? 'row current' : 'row'}>
          <Stars count={count} />
          <span>{clock(limits[count - 1])}</span>
        </div>
      ))}
      {pace !== null && (
        <div className="pace">
          {label} {clock(pace)}
          <Stars count={onCourse} />
        </div>
      )}
    </div>
  );
}

const percent = (share: number) => `${share * 100}%`;

interface Props {
  hud: HudState;
  trackName: string;
  lesson: TutorialView | null;
  /** Times for 1 to 5 stars, or null where there are none. */
  limits: number[] | null;
  onResume: () => void;
  onRestart: () => void;
  /** Goes on to the following track, or null after the last one. */
  onNext: (() => void) | null;
  onContinue: () => void;
  onExit: () => void;
}

export function Hud(props: Props) {
  const { hud, trackName, lesson, limits, onResume, onRestart, onNext, onContinue, onExit } = props;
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
          {limits && (
            <StarTimes
              limits={limits}
              pace={hud.phase === 'finished' ? hud.time : hud.pace}
              label={hud.phase === 'finished' ? 'Your time' : 'On pace for'}
            />
          )}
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
          <button type="button" autoFocus onClick={onContinue}>
            {lesson.step === 'mission' ? 'Go' : 'Main menu'} <kbd>Space</kbd>
          </button>
        </div>
      )}

      {hud.paused && (
        <div className="card menu">
          <h1>PAUSED</h1>
          <button type="button" autoFocus onClick={onResume}>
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
        // Remembers when it appeared, so a late press from driving picks nothing.
        <div className="card menu" ref={(card) => void (card && (card.dataset.since ??= String(performance.now())))}>
          <h1>FINISH</h1>
          {limits && (
            <p className="result">
              <Stars count={starsFor(hud.time, limits)} />
            </p>
          )}
          <p>Time {clock(hud.time)}</p>
          {hud.time === hud.best && <p className="green">New best time!</p>}
          {onNext && (
            <button type="button" autoFocus onClick={onNext}>
              Next track
            </button>
          )}
          <button type="button" autoFocus={!onNext} onClick={onRestart}>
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
