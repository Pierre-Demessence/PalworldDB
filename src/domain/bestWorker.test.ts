import type { Pal } from './types';

import type { WorkMap } from './works';

import { describe, expect, it } from 'vitest';
import { bestWorker, rankMultiWorkers, rankOverall, rankWorkers } from './bestWorker';
import { WORK_NAMES } from './works';

function work(partial: Partial<WorkMap>): WorkMap {
  const full = {} as WorkMap;
  for (const name of WORK_NAMES)
    full[name] = partial[name] ?? 0;
  return full;
}

function pal(name: string, food: number, w: Partial<WorkMap>): Pal {
  return { slug: name, name, dex: '0', elements: [], work: work(w), food, foodBars: 0 };
}

// Single-skill condensation adds +4: base5 -> 9, base8 -> 12, base9 -> 13.
const miners: Pal[] = [
  pal('LowMiner', 200, { Mining: 5 }),
  pal('MidMiner', 500, { Mining: 8 }),
  pal('TopMiner', 100, { Mining: 9 }),
  pal('NonMiner', 50, { Handiwork: 5 }),
];

describe('rankWorkers', () => {
  it('excludes pals that cannot do the job (base 0)', () => {
    const ranked = rankWorkers(miners, 'Mining', false);
    expect(ranked.map(r => r.pal.name)).not.toContain('NonMiner');
    expect(ranked).toHaveLength(3);
  });

  it('sorts reachers-of-10 first, then by lowest Food', () => {
    const ranked = rankWorkers(miners, 'Mining', false);
    expect(ranked.map(r => r.pal.name)).toEqual(['TopMiner', 'MidMiner', 'LowMiner']);
    expect(ranked[0].reachesTen).toBe(true);
    expect(ranked[2].reachesTen).toBe(false); // LowMiner tops out at 9
  });

  it('the +1 buff lets a base-5 miner reach 10', () => {
    const low = rankWorkers(miners, 'Mining', true).find(r => r.pal.name === 'LowMiner');
    expect(low?.condensedLevel).toBe(9);
    expect(low?.reachableLevel).toBe(10);
    expect(low?.reachesTen).toBe(true);
  });

  it('sorts non-reachers by highest reach, then lowest food', () => {
    const shortfall = [
      pal('Close', 500, { Mining: 5 }), // 9
      pal('Far', 50, { Mining: 3 }), //    7
      pal('Mid', 900, { Mining: 4 }), //   8
    ];
    const ranked = rankWorkers(shortfall, 'Mining', false);
    expect(ranked.map(r => r.pal.name)).toEqual(['Close', 'Mid', 'Far']);
  });

  it('breaks non-reacher reach ties on lowest food', () => {
    const shortfall = [
      pal('Hungry', 500, { Mining: 5 }), // 9
      pal('Light', 100, { Mining: 5 }), //  9
    ];
    expect(rankWorkers(shortfall, 'Mining', false).map(r => r.pal.name)).toEqual(['Light', 'Hungry']);
  });
});

describe('bestWorker', () => {
  it('returns the lowest-Food pal that reaches 10', () => {
    expect(bestWorker(miners, 'Mining', false)?.pal.name).toBe('TopMiner');
  });

  it('returns null when nobody reaches 10', () => {
    const weak = [pal('Weak', 100, { Mining: 3 })]; // 3 + 4 = 7
    expect(bestWorker(weak, 'Mining', false)).toBeNull();
  });
});

describe('minStars & fuseCost', () => {
  it('reports fewest stars (and fuse cost) to reach 10', () => {
    const set = [pal('Eight', 300, { Mining: 8 }), pal('Nine', 300, { Mining: 9 })];
    const byName = new Map(rankWorkers(set, 'Mining', false).map(r => [r.pal.name, r]));
    // single-skill ranks: base8 -> 8,9,10,... (2 stars); base9 -> 9,10,... (1 star)
    expect(byName.get('Eight')?.minStars).toBe(2);
    expect(byName.get('Eight')?.fuseCost).toBe(12);
    expect(byName.get('Nine')?.minStars).toBe(1);
    expect(byName.get('Nine')?.fuseCost).toBe(4);
  });

  it('the +1 buff can drop the requirement to 0 stars', () => {
    const [row] = rankWorkers([pal('Nine', 100, { Mining: 9 })], 'Mining', true);
    expect(row.minStars).toBe(0);
    expect(row.fuseCost).toBe(0);
  });

  it('non-reachers have null minStars / fuseCost', () => {
    const [row] = rankWorkers([pal('Weak', 100, { Mining: 3 })], 'Mining', false);
    expect(row.minStars).toBeNull();
    expect(row.fuseCost).toBeNull();
  });

  it('breaks equal-Food reacher ties by fewest stars to reach 10', () => {
    const tie = [pal('TwoStar', 300, { Mining: 8 }), pal('OneStar', 300, { Mining: 9 })];
    expect(rankWorkers(tie, 'Mining', false).map(r => r.pal.name)).toEqual(['OneStar', 'TwoStar']);
  });
});

describe('rankMultiWorkers', () => {
  const set = [
    pal('Both', 200, { Mining: 9, Handiwork: 9 }),
    pal('MiningOnly', 100, { Mining: 9 }),
  ];

  it('keeps only pals compatible with every selected job', () => {
    const ranked = rankMultiWorkers(set, ['Mining', 'Handiwork'], true);
    expect(ranked.map(r => r.pal.name)).toEqual(['Both']); // MiningOnly lacks Handiwork
    expect(ranked[0].reachesAll).toBe(true);
    expect(ranked[0].minStars).toBe(0);
  });

  it('includes compatible pals that cannot reach 10 (not filtered out)', () => {
    const weak = [pal('WeakDual', 100, { Mining: 3, Handiwork: 3 })];
    const [row] = rankMultiWorkers(weak, ['Mining', 'Handiwork'], false);
    expect(row.reachesAll).toBe(false);
    expect(row.minStars).toBeNull();
    expect(row.cells).toHaveLength(2);
  });

  it('ranks by lowest Food among reachers', () => {
    const ranked = rankMultiWorkers(set, ['Mining'], true);
    expect(ranked.map(r => r.pal.name)).toEqual(['MiningOnly', 'Both']);
  });

  it('returns nothing when no jobs are selected', () => {
    expect(rankMultiWorkers(set, [], true)).toEqual([]);
  });

  it('minStars is the hardest job when the pal reaches all', () => {
    const one = [pal('Mixed', 300, { Mining: 9, Handiwork: 8 })];
    const [row] = rankMultiWorkers(one, ['Mining', 'Handiwork'], false);
    expect(row.reachesAll).toBe(true);
    expect(row.minStars).toBe(3);
  });
});

describe('rankOverall', () => {
  it('scores a single-skill pal capped at 10', () => {
    const [row] = rankOverall([pal('M', 100, { Mining: 9 })], false);
    expect(row.score).toBe(10); // 4★ Mining = 13, capped at 10
    expect(row.minStars).toBe(1); // base 9 → 10 after 1 star
  });

  it('ranks highest total first and all-zero last', () => {
    const list = [
      pal('Zero', 50, {}),
      pal('Mono', 100, { Mining: 9 }),
      pal('Versa', 200, { Mining: 9, Handiwork: 9, Gathering: 9 }),
    ];
    const names = rankOverall(list, false).map(r => r.pal.name);
    expect(names[0]).toBe('Versa');
    expect(names.at(-1)).toBe('Zero');
    expect(rankOverall([pal('Zero', 50, {})], false)[0].score).toBe(0);
  });

  it('breaks score ties by lowest food', () => {
    const list = [pal('Hungry', 500, { Mining: 9 }), pal('Light', 100, { Mining: 9 })];
    expect(rankOverall(list, false).map(r => r.pal.name)).toEqual(['Light', 'Hungry']);
  });
});
