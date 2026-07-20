import type { WorkMap } from './works';

import { describe, expect, it } from 'vitest';
import { condensationPath, maxSuitability, suitabilitiesByRank } from './condensation';
import { WORK_NAMES } from './works';

function work(partial: Partial<WorkMap>): WorkMap {
  const full = {} as WorkMap;
  for (const name of WORK_NAMES)
    full[name] = partial[name] ?? 0;
  return full;
}

describe('suitabilitiesByRank', () => {
  it('returns 5 snapshots (rank 0..4) with rank 0 equal to base', () => {
    const base = work({ Handiwork: 1, Transporting: 1, Farming: 1 });
    const ranks = suitabilitiesByRank(base);
    expect(ranks).toHaveLength(5);
    expect(ranks[0]).toEqual(base);
  });

  it('leaves an all-zero pal untouched', () => {
    const base = work({});
    expect(maxSuitability(base)).toEqual(base);
  });
});

describe('maxSuitability (4-star condensation)', () => {
  it('lamball: even 1/1/1 spread reaches 3/3/3', () => {
    const base = work({ Handiwork: 1, Transporting: 1, Farming: 1 });
    expect(maxSuitability(base)).toEqual(
      work({ Handiwork: 3, Transporting: 3, Farming: 3 }),
    );
  });

  it('elizabee: star-3 point goes to the LOWEST base skill (Lumbering)', () => {
    // Base (paldb): Planting4 Handiwork4 Gathering4 Lumbering3 Medicine4.
    const base = work({ Planting: 4, Handiwork: 4, Gathering: 4, Lumbering: 3, Medicine: 4 });
    expect(maxSuitability(base)).toEqual(
      work({ Planting: 6, Handiwork: 6, Gathering: 5, Lumbering: 5, Medicine: 5 }),
    );
  });

  it('farming catch-up can funnel several points into Farming', () => {
    const base = work({ Gathering: 3, Farming: 1 });
    expect(maxSuitability(base)).toEqual(work({ Gathering: 4, Farming: 5 }));
  });

  it('single-skill pal funnels all points into that skill (+4 total)', () => {
    const base = work({ Mining: 5 });
    expect(maxSuitability(base)).toEqual(work({ Mining: 9 }));
  });
});

describe('condensationPath', () => {
  it('reports which work each star adds a point to (Lamball)', () => {
    const base = work({ Handiwork: 1, Transporting: 1, Farming: 1 });
    expect(condensationPath(base)).toEqual([
      { star: 1, works: ['Farming'] },
      { star: 2, works: ['Handiwork'] },
      { star: 3, works: ['Transporting'] },
      { star: 4, works: ['Handiwork', 'Transporting', 'Farming'] },
    ]);
  });

  it('star 3 goes to the lowest base skill (Elizabee)', () => {
    const base = work({ Planting: 4, Handiwork: 4, Gathering: 4, Lumbering: 3, Medicine: 4 });
    const path = condensationPath(base);
    expect(path[2]).toEqual({ star: 3, works: ['Lumbering'] });
    expect(path[3].works).toHaveLength(5); // star 4 bumps every owned skill
  });
});
