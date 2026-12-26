import { useCallback, useState } from 'react';
import { Game } from './Game';
import { CarScreen, defaultTrack, MainMenu, TrackSelect } from './Menus';
import { tutorialDone } from './progress';
import type { TrackEntry } from './tracks';
import './game.css';

type Screen = 'menu' | 'tracks' | 'car' | 'race' | 'tutorial';

export function App() {
  // A first visit goes straight into the tutorial.
  const [screen, setScreen] = useState<Screen>(() => (tutorialDone() ? 'menu' : 'tutorial'));
  const [chosen, setChosen] = useState<TrackEntry | null>(null);
  const selected = chosen ?? defaultTrack();

  const toMenu = useCallback(() => {
    // Forget the choice, so a finished track moves on to the next one.
    setChosen((track) => (track && defaultTrack().id !== track.id ? track : null));
    setScreen('menu');
  }, []);

  if (screen === 'race' || screen === 'tutorial') {
    return (
      <Game key={screen} entry={selected} tutorial={screen === 'tutorial'} onExit={toMenu} />
    );
  }
  if (screen === 'tracks') {
    return (
      <TrackSelect
        selected={selected}
        onSelect={(track) => {
          setChosen(track);
          setScreen('menu');
        }}
        onBack={toMenu}
      />
    );
  }
  if (screen === 'car') return <CarScreen onBack={toMenu} />;
  return (
    <MainMenu
      selected={selected}
      onRace={() => setScreen('race')}
      onTracks={() => setScreen('tracks')}
      onCar={() => setScreen('car')}
      onTutorial={() => setScreen('tutorial')}
    />
  );
}
