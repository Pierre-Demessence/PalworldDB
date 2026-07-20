import type { SkillCategory } from './partnerSkills';
import type { Pal } from './types';
import type { WorkName } from './works';

import { maxSuitability } from './condensation';
import { baseEffects } from './partnerSkills';

/** Suitability level that counts as "reaches Lv 10" for coverage. */
const REACH = 10;

export interface JobRequirement {
  work: WorkName;
  /** Minimum pals that must reach Lv 10 in this job. */
  min: number;
}

export interface PlannerConfig {
  maxPals: number;
  jobs: JobRequirement[];
}

/**
 * Effective Lv-10-scale suitability of a pal for a job, at full 4★ condensation
 * (the app-wide assumption), with the precise +1 applied only when `buffed`.
 * Returns 0 for a job the pal cannot do (base suitability < 1).
 */
export function effectiveSuitability(pal: Pal, work: WorkName, buffed: boolean): number {
  if (pal.work[work] < 1)
    return 0;
  const condensed = maxSuitability(pal.work)[work];
  return Math.min(REACH, condensed + (buffed ? 1 : 0));
}

export interface UtilityEffect {
  skillName: string;
  category: SkillCategory;
  palName: string;
  /** 4★ value of the effect (hunger/sanity are negative). */
  value: number;
}

export interface DuplicateSkill {
  skillName: string;
  count: number;
  palNames: string[];
}

interface ActiveState {
  /** Placed-pal indices that project each work-boost aura (buffs OTHER pals). */
  providers: Map<WorkName, number[]>;
  buffedJobs: Set<WorkName>;
  hungerReductionPct: number;
  utilities: UtilityEffect[];
  duplicates: DuplicateSkill[];
}

/**
 * Fold the placed pals' partner skills into active base state. Work-boost auras
 * affect all OTHER base pals, so each providing pal's index is recorded (a pal
 * never buffs itself). Utility skills follow the non-stacking rule: a skill NAME
 * applies once, and same-named extras are flagged as wasted duplicates.
 */
function computeActive(placed: Pal[]): ActiveState {
  const applied = new Set<string>();
  const providers = new Map<WorkName, number[]>();
  const utilities: UtilityEffect[] = [];
  const byName = new Map<string, string[]>();
  let hungerReductionPct = 0;

  placed.forEach((pal, index) => {
    const skill = pal.partnerSkill;
    if (!skill)
      return;
    const effects = baseEffects(pal);
    if (effects.length === 0)
      return;

    const names = byName.get(skill.name) ?? [];
    names.push(pal.name);
    byName.set(skill.name, names);

    for (const effect of effects) {
      if (effect.category === 'work-boost' && effect.work) {
        const list = providers.get(effect.work) ?? [];
        list.push(index);
        providers.set(effect.work, list);
      }
    }

    if (applied.has(skill.name))
      return;
    applied.add(skill.name);

    for (const effect of effects) {
      if (effect.category === 'work-boost')
        continue;
      utilities.push({ skillName: skill.name, category: effect.category, palName: pal.name, value: effect.values.at(-1) ?? 0 });
      if (effect.category === 'hunger')
        hungerReductionPct += -(effect.values.at(-1) ?? 0);
    }
  });

  const duplicates = [...byName.entries()]
    .filter(([, palNames]) => palNames.length > 1)
    .map(([skillName, palNames]) => ({ skillName, count: palNames.length, palNames }));

  return { providers, buffedJobs: new Set(providers.keys()), hungerReductionPct, utilities, duplicates };
}

export interface JobSummary {
  work: WorkName;
  min: number;
  buffed: boolean;
  /** Placed pals reaching Lv 10 in this job. */
  reachers: number;
  /** Placed pals able to do this job at all (effective >= 1). */
  contributors: number;
  /** Sum of effective suitabilities over contributors. */
  total: number;
  /** Average effective suitability over contributors (0 if none). */
  average: number;
  /** Highest effective suitability among placed pals. */
  max: number;
  /** reachers >= min (ignores that a pal works one job at a time). */
  meetsMinNaive: boolean;
  /** Distinct pals the assignment could dedicate to this job (respects one-job-per-pal). */
  assigned: number;
  /** assigned >= min. */
  feasible: boolean;
}

export interface PlannerResult {
  slotsUsed: number;
  maxPals: number;
  overCapacity: boolean;
  rawFood: number;
  /** Raw food scaled down by total hunger reduction (approximate food pressure). */
  adjustedFood: number;
  hungerReductionPct: number;
  buffedJobs: WorkName[];
  jobs: JobSummary[];
  /** Every job's minimum can be met at once with distinct pals. */
  feasible: boolean;
  unmetJobs: WorkName[];
  duplicates: DuplicateSkill[];
  utilities: UtilityEffect[];
}

/**
 * Distinct-pal assignment (bipartite matching): can we hand each job-slot its own
 * Lv-10-capable pal, with no pal used twice? Returns the count assigned per job.
 */
function assignCounts(
  placed: Pal[],
  jobs: JobRequirement[],
  reaches: (palIndex: number, work: WorkName) => boolean,
): number[] {
  const slotJob: number[] = [];
  jobs.forEach((job, jobIndex) => {
    for (let k = 0; k < job.min; k += 1)
      slotJob.push(jobIndex);
  });

  const palToSlot = Array.from<number>({ length: placed.length }).fill(-1);
  const slotToPal = Array.from<number>({ length: slotJob.length }).fill(-1);

  const augment = (slotIndex: number, visited: boolean[]): boolean => {
    const work = jobs[slotJob[slotIndex]].work;
    for (let p = 0; p < placed.length; p += 1) {
      if (visited[p] || !reaches(p, work))
        continue;
      visited[p] = true;
      if (palToSlot[p] === -1 || augment(palToSlot[p], visited)) {
        palToSlot[p] = slotIndex;
        slotToPal[slotIndex] = p;
        return true;
      }
    }
    return false;
  };

  for (let s = 0; s < slotJob.length; s += 1)
    augment(s, Array.from<boolean>({ length: placed.length }).fill(false));

  const assigned = Array.from<number>({ length: jobs.length }).fill(0);
  slotJob.forEach((jobIndex, slotIndex) => {
    if (slotToPal[slotIndex] !== -1)
      assigned[jobIndex] += 1;
  });
  return assigned;
}

/** Compute the full manual-planner summary for a set of placed pals. */
export function planBase(config: PlannerConfig, placed: Pal[]): PlannerResult {
  const { providers, buffedJobs, hungerReductionPct, utilities, duplicates } = computeActive(placed);

  /** A pal is buffed for a job only if a DIFFERENT placed pal provides that aura. */
  const buffedFor = (palIndex: number, work: WorkName): boolean => {
    const list = providers.get(work);
    return list !== undefined && list.some(index => index !== palIndex);
  };

  const reaches = (palIndex: number, work: WorkName): boolean =>
    effectiveSuitability(placed[palIndex], work, buffedFor(palIndex, work)) >= REACH;

  const validJobs = config.jobs.filter(job => job.min >= 1);
  const assigned = assignCounts(placed, validJobs, reaches);

  const assignedByWork = new Map<WorkName, number>();
  validJobs.forEach((job, index) => assignedByWork.set(job.work, assigned[index]));

  const jobs: JobSummary[] = config.jobs.map((job) => {
    let reachers = 0;
    let contributors = 0;
    let total = 0;
    let max = 0;
    placed.forEach((pal, index) => {
      const value = effectiveSuitability(pal, job.work, buffedFor(index, job.work));
      if (value < 1)
        return;
      contributors += 1;
      total += value;
      max = Math.max(max, value);
      if (value >= REACH)
        reachers += 1;
    });
    const assignedCount = assignedByWork.get(job.work) ?? 0;
    return {
      work: job.work,
      min: job.min,
      buffed: buffedJobs.has(job.work),
      reachers,
      contributors,
      total,
      average: contributors > 0 ? total / contributors : 0,
      max,
      meetsMinNaive: reachers >= job.min,
      assigned: assignedCount,
      feasible: assignedCount >= job.min,
    };
  });

  const unmetJobs = jobs.filter(job => !job.feasible).map(job => job.work);
  const rawFood = placed.reduce((sum, pal) => sum + pal.food, 0);
  const adjustedFood = Math.round(rawFood * Math.max(0, 1 - hungerReductionPct / 100));

  return {
    slotsUsed: placed.length,
    maxPals: config.maxPals,
    overCapacity: placed.length > config.maxPals,
    rawFood,
    adjustedFood,
    hungerReductionPct,
    buffedJobs: [...buffedJobs],
    jobs,
    feasible: unmetJobs.length === 0,
    unmetJobs,
    duplicates,
    utilities,
  };
}
