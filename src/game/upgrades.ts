import { TUNING } from './config';

export type Upgrade = 'engine' | 'tires' | 'turbo';
export type Upgrades = Readonly<Record<Upgrade, number>>;

export const UPGRADES: Upgrade[] = ['engine', 'tires', 'turbo'];
export const MAX_LEVEL = 5;
export const MAX_POINTS = MAX_LEVEL * UPGRADES.length;
export const STOCK: Upgrades = { engine: 0, tires: 0, turbo: 0 };

export const pointsSpent = (upgrades: Upgrades) =>
  UPGRADES.reduce((sum, kind) => sum + upgrades[kind], 0);

/**
 * Cuts levels down to whole numbers within the limit, and to no more than the points
 * there are.
 */
export function affordable(wanted: Partial<Record<Upgrade, unknown>>, points: number): Upgrades {
  let left = points;
  const result = { ...STOCK } as Record<Upgrade, number>;
  for (const kind of UPGRADES) {
    const level = Math.floor(Number(wanted[kind]) || 0);
    result[kind] = Math.max(0, Math.min(level, MAX_LEVEL, left));
    left -= result[kind];
  }
  return result;
}

export type CarId = 'red' | 'blue';

export interface CarSpec {
  name: string;
  paint: number;
  /** Stars it costs to buy. */
  price: number;
  /** Speed before upgrades, compared with the red racer. Strips are not affected. */
  speed: number;
}

export const CARS: Record<CarId, CarSpec> = {
  red: { name: 'Red racer', paint: 0xe63329, price: 0, speed: 1 },
  // As fast as a red racer with a full engine.
  blue: {
    name: 'Blue bolt',
    paint: 0x1f6fe5,
    price: 20,
    speed: 1 + TUNING.upgrade.engineSpeed * MAX_LEVEL,
  },
};
