import { useEffect, useRef, useState } from 'react';
import { drivingCar, earned } from './garage';
import { Stars } from './Hud';
import { useBack } from './menuKeys';
import { TUNING } from './config';
import { clock, devMode, loadBest, resetProgress, setDevMode } from './progress';
import { CARS } from './upgrades';
import { nextTrack, type TrackEntry, TRACKS } from './tracks';

const PER_PAGE = 6;

export const defaultTrack = () => nextTrack(TRACKS, (id) => loadBest(id) !== null);

interface MainProps {
  selected: TrackEntry;
  onRace: () => void;
  onTracks: () => void;
  onGarage: () => void;
  onTutorial: () => void;
  onReset: () => void;
}

export function MainMenu({ selected, onRace, onTracks, onGarage, onTutorial, onReset }: MainProps) {
  const car = CARS[drivingCar()];
  const [dev, setDev] = useState(devMode);
  // Erasing everything takes a second press.
  const [sure, setSure] = useState(false);
  return (
    <div className="screen">
      <div className="card menu">
        <h1>DRIFTER</h1>
        <button type="button" autoFocus onClick={onRace}>
          Race
          <small>
            Track {selected.number} · {selected.name} · {car.name}
          </small>
        </button>
        <button type="button" onClick={onTracks}>
          Track
        </button>
        <button type="button" onClick={onGarage}>
          Garage
        </button>
        <button type="button" onClick={onTutorial}>
          Tutorial
        </button>
        <div className="settings">
          <button
            type="button"
            aria-pressed={dev}
            onClick={() => {
              setDevMode(!dev);
              setDev(!dev);
            }}
          >
            Dev mode: {dev ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onBlur={() => setSure(false)}
            onClick={() => {
              if (sure) {
                resetProgress();
                onReset();
              }
              setSure(!sure);
            }}
          >
            {sure ? 'Press again to erase' : 'Reset progress'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface TracksProps {
  selected: TrackEntry;
  onSelect: (track: TrackEntry) => void;
  onBack: () => void;
}

export function TrackSelect({ selected, onSelect, onBack }: TracksProps) {
  const [page, setPage] = useState(Math.floor((selected.number - 1) / PER_PAGE));
  const pages = Math.ceil(TRACKS.length / PER_PAGE);
  useBack(onBack);
  // Start on the chosen track. Only on opening, so turning pages keeps the selection.
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => card.current?.querySelector<HTMLButtonElement>('.tile.selected')?.focus(), []);

  return (
    <div className="screen">
      <div className="card menu wide" ref={card}>
        <h1>TRACKS</h1>
        <div className="grid">
          {TRACKS.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((track) => {
            const best = loadBest(track.id);
            return (
              <button
                type="button"
                key={track.id}
                className={track.id === selected.id ? 'tile selected' : 'tile'}
                disabled={!track.definition}
                onClick={() => onSelect(track)}
              >
                <strong>Track {track.number}</strong>
                <span>
                  {track.name}
                  {track.laps !== TUNING.laps && ` · ${track.laps} laps`}
                </span>
                <Stars count={earned(track, best)} />
                <small>{best === null ? 'Not finished' : `Best ${clock(best)}`}</small>
              </button>
            );
          })}
        </div>
        <div className="pager">
          <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>
            ‹ Previous
          </button>
          <span>
            Page {page + 1} of {pages}
          </span>
          <button type="button" disabled={page === pages - 1} onClick={() => setPage(page + 1)}>
            Next ›
          </button>
        </div>
        <button type="button" onClick={onBack}>
          Back
        </button>
      </div>
    </div>
  );
}
