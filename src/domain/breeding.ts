/**
 * Breeding "cakes needed to rank up" estimate.
 *
 * Model (approximate, shown transparently in the UI so it can be validated):
 *   expected eggs per cake = baseEggs(cakeType) × (1 + Grintale double-egg chance)
 *   cakes needed           = ceil(pals needed / expected eggs per cake)
 *
 * - A Breeding Farm pair + 1 cake yields eggs; a normal Cake → 1 egg, a
 *   Vegetable Cake → 2 eggs (guaranteed).
 * - Grintale in the team gives a chance (by its condensation rank) for a picked-up
 *   egg to become 2.
 * - We assume same-species breeding, so 1 egg = 1 usable pal of the target species.
 */

/** Grintale's double-egg chance by condensation rank (0★..4★). */
export const GRINTALE_DOUBLE_CHANCE = [0.5, 0.55, 0.6, 0.65, 0.75] as const;

export type CakeType = 'normal' | 'vegetable';

/** Guaranteed eggs per breeding cycle by cake type. */
export const CAKE_BASE_EGGS: Record<CakeType, number> = {
  normal: 1,
  vegetable: 2,
};

/** Cumulative pals to fuse to reach each star (0★..4★). */
export const RANKUP_PALS = [0, 4, 12, 24, 48] as const;

export interface CakeEstimateInput {
  palsNeeded: number;
  cake: CakeType;
  grintalePresent: boolean;
  grintaleRank: number;
}

export interface CakeEstimate {
  /** Grintale double-egg chance applied (0 when absent). */
  doubleChance: number;
  baseEggs: number;
  eggsPerCake: number;
  eggsNeeded: number;
  cakesNeeded: number;
}

function clampRank(rank: number): number {
  return Math.min(4, Math.max(0, Math.round(rank)));
}

export function estimateCakes(input: CakeEstimateInput): CakeEstimate {
  const doubleChance = input.grintalePresent
    ? GRINTALE_DOUBLE_CHANCE[clampRank(input.grintaleRank)]
    : 0;
  const baseEggs = CAKE_BASE_EGGS[input.cake];
  const eggsPerCake = baseEggs * (1 + doubleChance);
  const eggsNeeded = Math.max(0, Math.ceil(input.palsNeeded));
  const cakesNeeded = eggsPerCake > 0 ? Math.ceil(eggsNeeded / eggsPerCake) : 0;

  return { doubleChance, baseEggs, eggsPerCake, eggsNeeded, cakesNeeded };
}
