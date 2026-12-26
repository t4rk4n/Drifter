import { TUNING } from './config';
import type { Verdict } from './physics';
import type { HudState } from './session';

const VERDICTS: Record<Verdict, string> = {
  'drift-perfect': 'Perfect drift',
  'drift-good': 'Drift',
  perfect: 'PERFECT! BOOST',
  'drift-risky': 'Drift: aim for green!',
  good: 'Good: small boost',
  ok: 'OK, no boost',
  slide: 'SLIDE OUT!',
};

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(2).padStart(5, '0')}`;

const percent = (share: number) => `${share * 100}%`;

interface Props {
  hud: HudState;
  trackName: string;
  onResume: () => void;
  onRestart: () => void;
}

export function Hud({ hud, trackName, onResume, onRestart }: Props) {
  return (
    <div className="hud">
      <div className="panel top-left">
        <strong>{trackName}</strong>
        <span>
          Lap {hud.lap}/{TUNING.laps}
        </span>
      </div>
      <div className="panel top-right">
        <strong>{clock(hud.time)}</strong>
        <span>Best {hud.best === null ? '–' : clock(hud.best)}</span>
      </div>

      {hud.verdict && <div className={`verdict ${hud.verdict}`}>{VERDICTS[hud.verdict]}</div>}

      {hud.countdown !== null && <div className="big">{hud.countdown}</div>}

      {hud.paused && (
        <div className="card menu">
          <h1>PAUSED</h1>
          <button type="button" onClick={onResume}>
            Resume <kbd>Esc</kbd>
          </button>
          <button type="button" onClick={onRestart}>
            Restart <kbd>R</kbd>
          </button>
        </div>
      )}

      {hud.phase === 'ready' && (
        <div className="card">
          <h1>DRIFTER</h1>
          <p>The car steers itself and the gas is always on.</p>
          <p>
            Hold <kbd>Space</kbd> on the <b className="green">green strip</b> before a turn to drift.
          </p>
          <p>
            Let go on the next <b className="green">green strip</b> for the biggest boost.
          </p>
          <p>Yellow and red count for less; too much of them and you slide out.</p>
          <p>Away from the strips, Space brakes.</p>
          <p className="start">Press Space to start</p>
        </div>
      )}

      {hud.phase === 'finished' && (
        <div className="card">
          <h1>FINISH</h1>
          <p>Time {clock(hud.time)}</p>
          {hud.time === hud.best && <p className="green">New best time!</p>}
          <p className="start">Press R to race again</p>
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
