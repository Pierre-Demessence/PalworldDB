import type { Pal } from './types';
import type { WorkMap, WorkName } from './works';

import { suitabilitiesByRank } from './condensation';
import { WORK_NAMES } from './works';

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

export interface MultiJobCell {
  work: WorkName;
  base: number;
  condensed: number;
  reachable: number;
  reachesTen: boolean;
}

export interface MultiRanking {
  pal: Pal;
  cells: MultiJobCell[];
  /** How many of the selected jobs reach Lv 10. */
  reachedCount: number;
  reachesAll: boolean;
  /** Max stars needed across jobs when the pal reaches all; null otherwise. */
  minStars: number | null;
  fuseCost: number | null;
}

/**
 * Rank pals compatible with the selected jobs (base >= 1 in every job).
 * Does NOT filter by reaching 10 — every compatible pal is returned with its
 * per-job reachable level; `reachesAll` marks those that hit Lv 10 everywhere.
 * Sorted: reaches-all first, then most jobs reached, then lowest Food, then stars.
 */
export function rankMultiWorkers(pals: Pal[], works: WorkName[], buff: boolean): MultiRanking[] {
  if (works.length === 0)
    return [];
  const bonus = buff ? 1 : 0;
  const result: MultiRanking[] = [];

  for (const pal of pals) {
    if (!works.every(work => pal.work[work] >= 1))
      continue;

    const ranks = suitabilitiesByRank(pal.work);
    const last = ranks[ranks.length - 1];
    const cells: MultiJobCell[] = [];
    let reachedCount = 0;
    let maxStars = 0;
    let reachesAll = true;

    for (const work of works) {
      const condensed = last[work];
      const reachable = condensed + bonus;
      const reachesTen = reachable >= 10;

      if (reachesTen) {
        reachedCount += 1;
        let stars = ranks.length - 1;
        for (let star = 0; star < ranks.length; star += 1) {
          if (ranks[star][work] + bonus >= 10) {
            stars = star;
            break;
          }
        }
        maxStars = Math.max(maxStars, stars);
      }
      else {
        reachesAll = false;
      }

      cells.push({ work, base: pal.work[work], condensed, reachable, reachesTen });
    }

    result.push({
      pal,
      cells,
      reachedCount,
      reachesAll,
      minStars: reachesAll ? maxStars : null,
      fuseCost: reachesAll ? FUSE_COST[maxStars] : null,
    });
  }

  return result.sort((a, b) => {
    if (a.reachesAll !== b.reachesAll)
      return a.reachesAll ? -1 : 1;
    if (a.reachedCount !== b.reachedCount)
      return b.reachedCount - a.reachedCount;
    if (a.pal.food !== b.pal.food)
      return a.pal.food - b.pal.food;
    if (a.minStars !== null && b.minStars !== null && a.minStars !== b.minStars)
      return a.minStars - b.minStars;
    return a.pal.name.localeCompare(b.pal.name);
  });
}

export interface OverallRanking {
  pal: Pal;
  /** Sum of the pal's work suitabilities at 4★ (+buff), each capped at 10. */
  score: number;
  /** Fewest stars to reach that score. */
  minStars: number;
  fuseCost: number;
}

/**
 * Rank all pals by total work capability — the sum of their suitabilities at full
 * condensation (each capped at 10; buff adds +1 to owned works). A "jack of all
 * trades" ranking. Sorted by score desc, then lowest Food, then fewest stars.
 */
export function rankOverall(pals: Pal[], buff: boolean): OverallRanking[] {
  const bonus = buff ? 1 : 0;

  const scoreOf = (pal: Pal, snapshot: WorkMap): number =>
    WORK_NAMES.reduce(
      (sum, work) => sum + (pal.work[work] >= 1 ? Math.min(10, snapshot[work] + bonus) : 0),
      0,
    );

  return pals
    .map((pal) => {
      const ranks = suitabilitiesByRank(pal.work);
      const score = scoreOf(pal, ranks[ranks.length - 1]);
      let minStars = ranks.length - 1;
      for (let star = 0; star < ranks.length; star += 1) {
        if (scoreOf(pal, ranks[star]) >= score) {
          minStars = star;
          break;
        }
      }
      return { pal, score, minStars, fuseCost: FUSE_COST[minStars] };
    })
    .sort((a, b) => {
      if (a.score !== b.score)
        return b.score - a.score;
      if (a.pal.food !== b.pal.food)
        return a.pal.food - b.pal.food;
      if (a.minStars !== b.minStars)
        return a.minStars - b.minStars;
      return a.pal.name.localeCompare(b.pal.name);
    });
}
