import type { WorkMap } from './works';

export interface Pal {
  slug: string;
  name: string;
  dex: string;
  elements: string[];
  work: WorkMap;
  /** Numeric Food stat (higher = eats more). Primary ranking metric. */
  food: number;
  /** Food-meter bar count (1-10), secondary display metric. */
  foodBars: number;
}
