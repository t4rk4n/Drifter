import { useEffect, useState } from 'react';
import { Stars } from './Hud';
import { clock, loadBest } from './progress';
import { starLimits, starsFor } from './stars';
import { buildTrack } from './track';
import { nextTrack, type TrackEntry, TRACKS } from './tracks';

const PER_PAGE = 6;

/** Working out star times means simulating races, so keep the answers. */
const limitCache = new Map<string, number[]>();

function earned(track: TrackEntry, best: number | null): number {
  if (best === null || !track.definition) return 0;
  let limits = track.stars ?? limitCache.get(track.id);
  if (!limits) limitCache.set(track.id, (limits = starLimits(buildTrack(track.definition))));
  return starsFor(best, limits);
}

function useEscape(onEscape: () => void) {
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      if (event.code === 'Escape') onEscape();
    };
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, [onEscape]);
}

export const defaultTrack = () => nextTrack(TRACKS, (id) => loadBest(id) !== null);

interface MainProps {
  selected: TrackEntry;
  onRace: () => void;
  onTracks: () => void;
  onCar: () => void;
  onTutorial: () => void;
}

export function MainMenu({ selected, onRace, onTracks, onCar, onTutorial }: MainProps) {
  return (
    <div className="screen">
      <div className="card menu">
        <h1>DRIFTER</h1>
        <button type="button" autoFocus onClick={onRace}>
          Race
          <small>
            Track {selected.number} · {selected.name}
          </small>
        </button>
        <button type="button" onClick={onTracks}>
          Track
        </button>
        <button type="button" onClick={onCar}>
          Car
        </button>
        <button type="button" onClick={onTutorial}>
          Tutorial
        </button>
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
  useEscape(onBack);

  return (
    <div className="screen">
      <div className="card menu wide">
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
                <span>{track.name}</span>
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

export function CarScreen({ onBack }: { onBack: () => void }) {
  useEscape(onBack);
  return (
    <div className="screen">
      <div className="card menu">
        <h1>CAR</h1>
        <p>You drive the red racer. More cars are coming.</p>
        <button type="button" autoFocus onClick={onBack}>
          Back
        </button>
      </div>
    </div>
  );
}
