import type { Pal } from './types';
import type { WorkName } from './works';

import { suitabilitiesByRank } from './condensation';

/** Cumulative pals to fuse to reach each star (0★..4★): 4/8/12/24 per rank-up. */
const FUSE_COST = [0, 4, 12, 24, 48] as const;

export interface WorkerRanking {
  pal: Pal;
  baseLevel: number;
  /** Suitability at 4-star condensation. */
  condensedLevel: number;
  /** Condensed level plus the optional +1 base-buff toggle. */
  reachableLevel: number;
  reachesTen: boolean;
  /** Fewest condensation stars (0-4) to reach 10, buff included; null if unreachable. */
  minStars: number | null;
  /** Cumulative pals to fuse for `minStars`; null if unreachable. */
  fuseCost: number | null;
}

/**
 * Rank every pal that can perform `work` (base >= 1) for that job.
 * Sorted: reaches-10 first, then lowest Food, then fewest stars to reach 10, then name.
 * `buff` adds +1 to model a base-buff pal being present.
 */
export function rankWorkers(pals: Pal[], work: WorkName, buff: boolean): WorkerRanking[] {
  const bonus = buff ? 1 : 0;

  return pals
    .filter(pal => pal.work[work] >= 1)
    .map((pal) => {
      const ranks = suitabilitiesByRank(pal.work);
      const condensedLevel = ranks[ranks.length - 1][work];
      const reachableLevel = condensedLevel + bonus;
      const reachesTen = reachableLevel >= 10;

      let minStars: number | null = null;
      for (let star = 0; star < ranks.length; star += 1) {
        if (ranks[star][work] + bonus >= 10) {
          minStars = star;
          break;
        }
      }

      return {
        pal,
        baseLevel: pal.work[work],
        condensedLevel,
        reachableLevel,
        reachesTen,
        minStars,
        fuseCost: minStars === null ? null : FUSE_COST[minStars],
      };
    })
    .sort((a, b) => {
      if (a.reachesTen !== b.reachesTen)
        return a.reachesTen ? -1 : 1;
      // Non-reachers rank by highest reach first.
      if (!a.reachesTen && a.reachableLevel !== b.reachableLevel)
        return b.reachableLevel - a.reachableLevel;
      // Reachers rank by lowest Food, then fewest stars to reach 10.
      if (a.pal.food !== b.pal.food)
        return a.pal.food - b.pal.food;
      if (a.minStars !== null && b.minStars !== null && a.minStars !== b.minStars)
        return a.minStars - b.minStars;
      return a.pal.name.localeCompare(b.pal.name);
    });
}

/** The single best worker for a job: reaches 10 with the lowest Food. */
export function bestWorker(pals: Pal[], work: WorkName, buff: boolean): WorkerRanking | null {
  const reachers = rankWorkers(pals, work, buff).filter(ranking => ranking.reachesTen);
  return reachers[0] ?? null;
}
