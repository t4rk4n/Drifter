import { useEffect, useRef, useState } from 'react';
import {
  buyCar,
  carUpgrades,
  drive,
  drivingCar,
  carBefore,
  forSale,
  freePoints,
  giveCar,
  ownedCars,
  resetGarage,
  saveUpgrades,
  totalStars,
} from './garage';
import { useBack } from './menuKeys';
import { carPreview } from './preview';
import { devMode } from './progress';
import {
  type CarId,
  CARS,
  MAX_LEVEL,
  MAX_POINTS,
  pointsSpent,
  type Upgrade,
  UPGRADES,
} from './upgrades';

const UPGRADE_TEXT: Record<Upgrade, { name: string; effect: string }> = {
  engine: { name: 'Engine', effect: 'Faster, but much of the green turns yellow' },
  tires: { name: 'Tires', effect: 'A little more green and yellow, less red' },
  turbo: { name: 'Turbo', effect: 'A harder kick from every boost, and dark green for a super boost' },
};

const Preview = ({ car }: { car: CarId }) => (
  <img className="preview" src={carPreview(car)} alt={CARS[car].name} />
);

function CarList({ onSelect, onBack }: { onSelect: (car: CarId) => void; onBack: () => void }) {
  const [, setChanges] = useState(0);
  const refresh = () => setChanges((n) => n + 1);
  const owned = ownedCars();
  const driving = drivingCar();
  const free = freePoints();
  // One new car at a time.
  const next = (['blue', 'yellow'] as const).find((car) => !owned.includes(car));
  useBack(onBack);

  return (
    <div className="screen">
      <div className="card menu wide">
        <h1>GARAGE</h1>
        <div className="cars">
          {owned.map((car) => (
            <button
              type="button"
              className="owned"
              autoFocus={car === driving}
              key={car}
              onClick={() => onSelect(car)}
            >
              <Preview car={car} />
              <strong>{CARS[car].name}</strong>
              <small>
                Upgrades {pointsSpent(carUpgrades(car))}/{MAX_POINTS}
                {car === driving && ' · Driving'}
              </small>
            </button>
          ))}
          {next && (
            <button
              type="button"
              className="owned"
              disabled={!forSale(next) || free < CARS[next].price}
              onClick={() => {
                buyCar(next);
                refresh();
              }}
            >
              <Preview car={next} />
              <strong>
                Buy {CARS[next].name} · {CARS[next].price} ★
              </strong>
              <small>
                {forSale(next)
                  ? `You have ${free} of the ${CARS[next].price} stars`
                  : `Max out the ${CARS[carBefore(next)].name} first`}
              </small>
            </button>
          )}
        </div>
        <button type="button" onClick={onBack}>
          Back
        </button>
        {devMode() && next && (
          <button
            type="button"
            className="dev"
            onClick={() => {
              giveCar(next);
              refresh();
            }}
          >
            DEV · get the {CARS[next].name} for free
          </button>
        )}
      </div>
    </div>
  );
}

function UpgradeScreen({ car, onBack }: { car: CarId; onBack: () => void }) {
  const { name } = CARS[car];
  const [saved, setSaved] = useState(() => carUpgrades(car));
  const [draft, setDraft] = useState(saved);
  const [driving, setDriving] = useState(() => drivingCar() === car);
  const stars = totalStars();
  // What is free already has the saved points taken off.
  const free = Math.max(0, freePoints() - pointsSpent(draft) + pointsSpent(saved));
  const changed = UPGRADES.some((kind) => draft[kind] !== saved[kind]);
  useBack(onBack);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => card.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus(), []);

  const change = (kind: Upgrade, by: number) => setDraft({ ...draft, [kind]: draft[kind] + by });

  return (
    <div className="screen">
      <div className="card menu wide" ref={card}>
        <Preview car={car} />
        <p>
          {name} · <strong>{free}</strong> of {stars} stars left to spend.
        </p>
        <button
          type="button"
          disabled={driving}
          onClick={() => {
            drive(car);
            setDriving(true);
          }}
        >
          {driving ? 'Driving this car' : 'Drive this car'}
        </button>
        {UPGRADES.map((kind) => {
          const text = UPGRADE_TEXT[kind];
          const level = draft[kind];
          return (
            <div className="upgrade" key={kind}>
              <div>
                <strong>{text.name}</strong>
                <small>{text.effect}</small>
              </div>
              <span className="pips" aria-label={`${level} of ${MAX_LEVEL}`}>
                {'■'.repeat(saved[kind])}
                <span className="unsaved">{'■'.repeat(level - saved[kind])}</span>
                <span className="off">{'■'.repeat(MAX_LEVEL - level)}</span>
              </span>
              <button
                type="button"
                aria-label={`Less ${text.name}`}
                disabled={level === saved[kind]}
                onClick={() => change(kind, -1)}
              >
                −
              </button>
              <button
                type="button"
                aria-label={`More ${text.name}`}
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
            saveUpgrades(car, draft);
            setSaved(draft);
          }}
        >
          Save
          <small>Saved points are locked in for good</small>
        </button>
        <button type="button" onClick={onBack}>
          {changed ? 'Back without saving' : 'Back'}
        </button>
        {devMode() && (
          <button
            type="button"
            className="dev"
            onClick={() => {
              resetGarage();
              onBack();
            }}
          >
            DEV · reset garage
          </button>
        )}
      </div>
    </div>
  );
}

export function Garage({ onBack }: { onBack: () => void }) {
  const [open, setOpen] = useState<CarId | null>(null);
  return open ? (
    <UpgradeScreen car={open} onBack={() => setOpen(null)} />
  ) : (
    <CarList onSelect={setOpen} onBack={onBack} />
  );
}
