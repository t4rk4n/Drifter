import { useCallback, useState } from 'react';
import { Game } from './Game';
import { Garage } from './GarageScreen';
import { defaultTrack, MainMenu, TrackSelect } from './Menus';
import { useMenuKeys } from './menuKeys';
import { tutorialDone } from './progress';
import { type TrackEntry, TRACKS } from './tracks';
import './game.css';

type Screen = 'menu' | 'tracks' | 'garage' | 'race' | 'tutorial';

export function App() {
  useMenuKeys();
  // A first visit goes straight into the tutorial.
  const [screen, setScreen] = useState<Screen>(() => (tutorialDone() ? 'menu' : 'tutorial'));
  const [chosen, setChosen] = useState<TrackEntry | null>(null);
  const selected = chosen ?? defaultTrack();
  // Only to draw the menu again once the saved progress is gone.
  const [, setResets] = useState(0);

  const toMenu = useCallback(() => {
    // Forget the choice, so a finished track moves on to the next one.
    setChosen((track) => (track && defaultTrack().id !== track.id ? track : null));
    setScreen('menu');
  }, []);

  if (screen === 'race' || screen === 'tutorial') {
    const following = TRACKS.find((track) => track.number === selected.number + 1);
    return (
      <Game
        // A new track starts a new race.
        key={`${screen}-${selected.id}`}
        entry={selected}
        tutorial={screen === 'tutorial'}
        onExit={toMenu}
        onNext={following?.definition ? () => setChosen(following) : null}
      />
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
  if (screen === 'garage') return <Garage onBack={toMenu} />;
  return (
    <MainMenu
      selected={selected}
      onRace={() => setScreen('race')}
      onTracks={() => setScreen('tracks')}
      onGarage={() => setScreen('garage')}
      onTutorial={() => setScreen('tutorial')}
      onReset={() => {
        setChosen(null);
        setResets((count) => count + 1);
      }}
    />
  );
}
