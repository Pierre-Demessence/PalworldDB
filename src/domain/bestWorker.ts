import type { Pal } from './types';
import type { WorkName } from './works';

import { maxSuitability } from './condensation';

export interface WorkerRanking {
  pal: Pal;
  baseLevel: number;
  /** Suitability at 4-star condensation. */
  condensedLevel: number;
  /** Condensed level plus the optional +1 base-buff toggle. */
  reachableLevel: number;
  reachesTen: boolean;
}

/**
 * Rank every pal that can perform `work` (base >= 1) for that job.
 * Sorted: reaches-10 first, then lowest Food, then name. `buff` adds +1 to model
 * a base-buff pal being present.
 */
export function rankWorkers(pals: Pal[], work: WorkName, buff: boolean): WorkerRanking[] {
  const bonus = buff ? 1 : 0;

  return pals
    .filter(pal => pal.work[work] >= 1)
    .map((pal) => {
      const condensedLevel = maxSuitability(pal.work)[work];
      const reachableLevel = condensedLevel + bonus;
      return {
        pal,
        baseLevel: pal.work[work],
        condensedLevel,
        reachableLevel,
        reachesTen: reachableLevel >= 10,
      };
    })
    .sort((a, b) => {
      if (a.reachesTen !== b.reachesTen)
        return a.reachesTen ? -1 : 1;
      // Reachers rank by lowest Food; non-reachers rank by highest reach, then Food.
      if (!a.reachesTen && a.reachableLevel !== b.reachableLevel)
        return b.reachableLevel - a.reachableLevel;
      if (a.pal.food !== b.pal.food)
        return a.pal.food - b.pal.food;
      return a.pal.name.localeCompare(b.pal.name);
    });
}

/** The single best worker for a job: reaches 10 with the lowest Food. */
export function bestWorker(pals: Pal[], work: WorkName, buff: boolean): WorkerRanking | null {
  const reachers = rankWorkers(pals, work, buff).filter(ranking => ranking.reachesTen);
  return reachers[0] ?? null;
}
