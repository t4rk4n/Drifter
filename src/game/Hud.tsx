import { TUNING } from './config';
import type { Verdict } from './physics';
import type { HudState } from './session';

const VERDICTS: Record<Verdict, string> = {
  boost: 'PERFECT! BOOST',
  early: 'Too early',
  late: 'Too late!',
  short: 'Drift too short',
};

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(2).padStart(5, '0')}`;

const percent = (share: number) => `${share * 100}%`;

export function Hud({ hud, trackName }: { hud: HudState; trackName: string }) {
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

      {hud.phase === 'countdown' && <div className="big">{hud.countdown}</div>}

      {hud.phase === 'ready' && (
        <div className="card">
          <h1>DRIFTER</h1>
          <p>The car steers itself and the gas is always on.</p>
          <p>
            <kbd>Space</kbd> on a straight brakes.
          </p>
          <p>
            <kbd>Space</kbd> held in a turn drifts. Let go in the <b className="green">green zone</b>{' '}
            for a boost.
          </p>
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

      {hud.phase === 'racing' && (
        <div className="bottom">
          {hud.meter && (
            <div className="meter">
              <div
                className="sweet"
                style={{
                  left: percent(hud.meter.sweetFrom),
                  width: percent(hud.meter.sweetTo - hud.meter.sweetFrom),
                }}
              />
              <div className="needle" style={{ left: percent(hud.meter.progress) }} />
            </div>
          )}
          <div className={hud.urgent ? 'hint urgent' : 'hint'}>{hud.hint}</div>
        </div>
      )}

      <div className="panel speed">
        <strong>{hud.kmh}</strong>
        <span>km/h</span>
      </div>
    </div>
  );
}
