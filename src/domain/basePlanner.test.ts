import type { Pal, PartnerSkill } from './types';
import type { WorkMap } from './works';

import { describe, expect, it } from 'vitest';

import { effectiveSuitability, planBase } from './basePlanner';
import { WORK_NAMES } from './works';

function makePal(work: Partial<WorkMap>, extra: Partial<Pal> = {}): Pal {
  const base = Object.fromEntries(WORK_NAMES.map(name => [name, 0])) as WorkMap;
  return {
    slug: extra.slug ?? extra.name ?? 'pal',
    name: extra.name ?? 'Pal',
    dex: '0',
    elements: [],
    work: { ...base, ...work },
    food: extra.food ?? 100,
    foodBars: 1,
    partnerSkill: extra.partnerSkill,
  };
}

function workBuffSkill(name: string, key: string): PartnerSkill {
  return { name, description: '', effects: [{ key, values: [1, 1, 1, 1, 1] }] };
}

function hungerSkill(name: string, valueAt4: number): PartnerSkill {
  return { name, description: '', effects: [{ key: 'FullStomatch_Decrease_BaseCamp', values: [0, 0, 0, 0, valueAt4] }] };
}

describe('effectiveSuitability', () => {
  it('is 0 for a job the pal cannot do', () => {
    expect(effectiveSuitability(makePal({ Mining: 5 }), 'Handiwork', false)).toBe(0);
  });

  it('condenses to 4★ (single-job base+4) and caps at 10', () => {
    expect(effectiveSuitability(makePal({ Handiwork: 5 }), 'Handiwork', false)).toBe(9);
    expect(effectiveSuitability(makePal({ Handiwork: 6 }), 'Handiwork', false)).toBe(10);
  });

  it('adds the +1 buff, still capped at 10', () => {
    expect(effectiveSuitability(makePal({ Handiwork: 5 }), 'Handiwork', true)).toBe(10);
    expect(effectiveSuitability(makePal({ Handiwork: 6 }), 'Handiwork', true)).toBe(10);
  });
});

describe('planBase coverage', () => {
  const config = { maxPals: 5, jobs: [{ work: 'Handiwork' as const, min: 1 }] };

  it('a Lv-9 pal fails the job until its buff pal is placed', () => {
    const worker = makePal({ Handiwork: 5 }, { name: 'Worker' });
    const solo = planBase(config, [worker]);
    expect(solo.jobs[0].reachers).toBe(0);
    expect(solo.feasible).toBe(false);
    expect(solo.unmetJobs).toEqual(['Handiwork']);

    const buffPal = makePal({}, { name: 'Buffer', partnerSkill: workBuffSkill('Handy', 'WorkSuitabilityAddRank_Handcraft') });
    const withBuff = planBase(config, [worker, buffPal]);
    expect(withBuff.buffedJobs).toEqual(['Handiwork']);
    expect(withBuff.jobs[0].buffed).toBe(true);
    expect(withBuff.jobs[0].reachers).toBe(1);
    expect(withBuff.feasible).toBe(true);
  });
});

describe('planBase assignment (one job per pal)', () => {
  const config = {
    maxPals: 5,
    jobs: [{ work: 'Handiwork' as const, min: 1 }, { work: 'Mining' as const, min: 1 }],
  };

  it('a dual-job pal counts naively for both but can only be assigned to one', () => {
    const dual = makePal({ Handiwork: 8, Mining: 8 }, { name: 'Dual' });
    const result = planBase(config, [dual]);
    expect(result.jobs.every(job => job.meetsMinNaive)).toBe(true);
    expect(result.feasible).toBe(false);
    expect(result.unmetJobs).toHaveLength(1);
  });

  it('a second pal makes both jobs simultaneously feasible', () => {
    const dual = makePal({ Handiwork: 8, Mining: 8 }, { name: 'Dual' });
    const miner = makePal({ Mining: 6 }, { name: 'Miner' });
    const result = planBase(config, [dual, miner]);
    expect(result.feasible).toBe(true);
    expect(result.unmetJobs).toEqual([]);
  });
});

describe('planBase utilities', () => {
  const config = { maxPals: 10, jobs: [] };

  it('stacks differently-named hunger skills and scales food', () => {
    const a = makePal({}, { name: 'A', food: 100, partnerSkill: hungerSkill('Candy', -20) });
    const b = makePal({}, { name: 'B', food: 100, partnerSkill: hungerSkill('Bitter', -25) });
    const result = planBase(config, [a, b]);
    expect(result.hungerReductionPct).toBe(45);
    expect(result.rawFood).toBe(200);
    expect(result.adjustedFood).toBe(110); // 200 * (1 - 0.45)
    expect(result.duplicates).toEqual([]);
  });

  it('applies a same-named skill once and flags the duplicate', () => {
    const a = makePal({}, { name: 'A', partnerSkill: hungerSkill('Candy', -20) });
    const b = makePal({}, { name: 'B', partnerSkill: hungerSkill('Candy', -20) });
    const result = planBase(config, [a, b]);
    expect(result.hungerReductionPct).toBe(20);
    expect(result.duplicates).toEqual([{ skillName: 'Candy', count: 2, palNames: ['A', 'B'] }]);
  });
});

describe('planBase capacity', () => {
  it('flags going over max pals', () => {
    const result = planBase({ maxPals: 1, jobs: [] }, [makePal({}), makePal({})]);
    expect(result.slotsUsed).toBe(2);
    expect(result.overCapacity).toBe(true);
  });
});

describe('planBase buff semantics', () => {
  const config = { maxPals: 5, jobs: [{ work: 'Handiwork' as const, min: 1 }] };

  it('a buff pal does not buff itself but buffs others', () => {
    const buffPal = makePal({ Handiwork: 5 }, { name: 'SelfBuff', partnerSkill: workBuffSkill('Handy', 'WorkSuitabilityAddRank_Handcraft') });
    const solo = planBase(config, [buffPal]);
    expect(solo.jobs[0].reachers).toBe(0); // 4★=9, no other provider → not buffed
    expect(solo.feasible).toBe(false);

    const worker = makePal({ Handiwork: 5 }, { name: 'Worker' });
    const pair = planBase(config, [buffPal, worker]);
    expect(pair.jobs[0].buffed).toBe(true);
    expect(pair.jobs[0].reachers).toBe(1); // worker → 10; buffPal stays 9
    expect(pair.feasible).toBe(true);
  });

  it('a duplicate work-boost skill is flagged and never double-buffs', () => {
    const b1 = makePal({}, { name: 'B1', partnerSkill: workBuffSkill('Handy', 'WorkSuitabilityAddRank_Handcraft') });
    const b2 = makePal({}, { name: 'B2', partnerSkill: workBuffSkill('Handy', 'WorkSuitabilityAddRank_Handcraft') });
    const worker = makePal({ Handiwork: 5 }, { name: 'W' });
    const result = planBase(config, [b1, b2, worker]);
    expect(result.duplicates).toEqual([{ skillName: 'Handy', count: 2, palNames: ['B1', 'B2'] }]);
    expect(result.jobs[0].reachers).toBe(1);
  });
});

describe('planBase edge cases', () => {
  it('reports infeasible when min exceeds available reachers', () => {
    const result = planBase({ maxPals: 5, jobs: [{ work: 'Mining', min: 3 }] }, [makePal({ Mining: 6 }, { name: 'M1' })]);
    expect(result.jobs[0].reachers).toBe(1);
    expect(result.jobs[0].assigned).toBe(1);
    expect(result.feasible).toBe(false);
  });

  it('empty roster is feasible only when no jobs are required', () => {
    expect(planBase({ maxPals: 5, jobs: [] }, []).feasible).toBe(true);
    expect(planBase({ maxPals: 5, jobs: [{ work: 'Mining', min: 1 }] }, []).feasible).toBe(false);
  });
});
