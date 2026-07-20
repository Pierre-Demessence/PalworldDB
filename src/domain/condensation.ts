import type { WorkMap, WorkName } from './works';

import { WORK_NAMES, WORK_PRIORITY } from './works';

/**
 * Pal Condensation work-suitability rules (see docs/rankup_rules.md).
 *
 * Stars 1-3 each add ONE point to a single skill; star 4 adds +1 to every skill
 * the pal already has. Selection each star:
 *  - Rule 1 (Farming catch-up): if the pal HAS Farming and its current Farming is
 *    below the base highest skill, the point goes to Farming (supersedes Rule 2,
 *    so it can happen multiple stars in a row).
 *  - Rule 2 (one point per skill per cycle): otherwise pick a skill not yet given a
 *    point this cycle — highest base for stars 1&2, lowest base for star 3. When
 *    every skill has had a turn, the cycle resets.
 *  - Rule 3 (tie-break): equal base values -> Farming first, then WORK_PRIORITY order.
 *
 * Assumption: only skills the pal already has (base >= 1) can gain points, including
 * the star-4 "+1 to every suitability" (a pal cannot start doing a job it has 0 in).
 */

function priorityIndex(work: WorkName): number {
  return WORK_PRIORITY.indexOf(work);
}

export function suitabilitiesByRank(base: WorkMap): WorkMap[] {
  const skills = WORK_NAMES.filter(work => base[work] >= 1);
  const baseHighest = skills.reduce((max, work) => Math.max(max, base[work]), 0);

  const current: WorkMap = { ...base };
  const ranks: WorkMap[] = [{ ...current }];
  const givenThisCycle = new Set<WorkName>();

  function pick(preferHighest: boolean): WorkName | null {
    if (skills.length === 0)
      return null;
    if (skills.every(work => givenThisCycle.has(work)))
      givenThisCycle.clear();

    const pool = skills.filter(work => !givenThisCycle.has(work));
    let best = pool[0];
    for (const work of pool) {
      if (base[work] === base[best]) {
        if (priorityIndex(work) < priorityIndex(best))
          best = work;
      }
      else if (preferHighest ? base[work] > base[best] : base[work] < base[best]) {
        best = work;
      }
    }
    return best;
  }

  for (let star = 1; star <= 3; star += 1) {
    if (base.Farming >= 1 && current.Farming < baseHighest) {
      current.Farming += 1;
    }
    else {
      const target = pick(star <= 2);
      if (target) {
        current[target] += 1;
        givenThisCycle.add(target);
      }
    }
    ranks.push({ ...current });
  }

  for (const work of skills)
    current[work] += 1;
  ranks.push({ ...current });

  return ranks;
}

/** Work suitabilities at full condensation (4 stars). */
export function maxSuitability(base: WorkMap): WorkMap {
  const ranks = suitabilitiesByRank(base);
  return ranks[ranks.length - 1];
}

export interface StarGain {
  /** Star level 1..4. */
  star: number;
  /** Works that gained +1 at this star (1 for stars 1-3, all owned for star 4). */
  works: WorkName[];
}

/** Which work(s) each condensation star adds a point to. */
export function condensationPath(base: WorkMap): StarGain[] {
  const ranks = suitabilitiesByRank(base);
  const path: StarGain[] = [];
  for (let star = 1; star < ranks.length; star += 1) {
    const works = WORK_NAMES.filter(work => ranks[star][work] > ranks[star - 1][work]);
    path.push({ star, works });
  }
  return path;
}
