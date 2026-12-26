import { useEffect, useRef, useState } from 'react';
import { loadUpgrades, resetUpgrades, saveUpgrades, totalStars } from './garage';
import { useBack } from './menuKeys';
import { carPreview } from './preview';
import { MAX_LEVEL, MAX_POINTS, pointsSpent, type Upgrade, UPGRADES } from './upgrades';

const RED_RACER = { name: 'Red racer', paint: 0xe63329 };

const UPGRADE_TEXT: Record<Upgrade, { name: string; effect: string }> = {
  engine: { name: 'Engine', effect: 'Faster, but much of the green turns yellow' },
  tires: { name: 'Tires', effect: 'A little more green and yellow, less red' },
  turbo: { name: 'Turbo', effect: 'Dark green: hit it twice for a super boost' },
};

const Preview = () => (
  <img className="preview" src={carPreview(RED_RACER.paint)} alt={RED_RACER.name} />
);

function CarList({ onSelect, onBack }: { onSelect: () => void; onBack: () => void }) {
  const [asked, setAsked] = useState(false);
  const spent = pointsSpent(loadUpgrades());
  const maxed = spent === MAX_POINTS;
  useBack(onBack);

  return (
    <div className="screen">
      <div className="card menu">
        <h1>GARAGE</h1>
        <button type="button" className="owned" autoFocus onClick={onSelect}>
          <Preview />
          <strong>{RED_RACER.name}</strong>
          <small>
            Upgrades {spent}/{MAX_POINTS}
          </small>
        </button>
        <button type="button" disabled={!maxed} onClick={() => setAsked(true)}>
          Buy new car
          {!maxed && <small>Max out the {RED_RACER.name} first</small>}
        </button>
        {asked && <p>New cars are coming soon.</p>}
        <button type="button" onClick={onBack}>
          Back
        </button>
      </div>
    </div>
  );
}

function UpgradeScreen({ onBack }: { onBack: () => void }) {
  const [saved, setSaved] = useState(loadUpgrades);
  const [draft, setDraft] = useState(saved);
  const stars = totalStars();
  const free = Math.max(0, stars - pointsSpent(draft));
  const changed = UPGRADES.some((kind) => draft[kind] !== saved[kind]);
  useBack(onBack);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => card.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus(), []);

  const change = (kind: Upgrade, by: number) => setDraft({ ...draft, [kind]: draft[kind] + by });

  return (
    <div className="screen">
      <div className="card menu wide" ref={card}>
        <Preview />
        <p>
          {RED_RACER.name} · <strong>{free}</strong> of {stars} points left. Every star is a point.
        </p>
        {UPGRADES.map((kind) => {
          const { name, effect } = UPGRADE_TEXT[kind];
          const level = draft[kind];
          return (
            <div className="upgrade" key={kind}>
              <div>
                <strong>{name}</strong>
                <small>{effect}</small>
              </div>
              <span className="pips" aria-label={`${level} of ${MAX_LEVEL}`}>
                {'■'.repeat(saved[kind])}
                <span className="unsaved">{'■'.repeat(level - saved[kind])}</span>
                <span className="off">{'■'.repeat(MAX_LEVEL - level)}</span>
              </span>
              <button
                type="button"
                aria-label={`Less ${name}`}
                disabled={level === saved[kind]}
                onClick={() => change(kind, -1)}
              >
                −
              </button>
              <button
                type="button"
                aria-label={`More ${name}`}
                disabled={level === MAX_LEVEL || free === 0}
                onClick={() => change(kind, 1)}
              >
                +
              </button>
            </div>
          );
        })}
        <button
          type="button"
          disabled={!changed}
          onClick={() => {
            saveUpgrades(draft);
            setSaved(draft);
          }}
        >
          Save
          <small>Saved points are locked in for good</small>
        </button>
        <button type="button" onClick={onBack}>
          {changed ? 'Back without saving' : 'Back'}
        </button>
        {import.meta.env.DEV && (
          <button
            type="button"
            className="dev"
            onClick={() => {
              resetUpgrades();
              setSaved(loadUpgrades());
              setDraft(loadUpgrades());
            }}
          >
            DEV · reset upgrades
          </button>
        )}
      </div>
    </div>
  );
}

export function Garage({ onBack }: { onBack: () => void }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <UpgradeScreen onBack={() => setOpen(false)} />
  ) : (
    <CarList onSelect={() => setOpen(true)} onBack={onBack} />
  );
}
