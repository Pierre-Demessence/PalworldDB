import { describe, expect, it } from 'vitest';

import { estimateCakes } from './breeding';

describe('estimateCakes', () => {
  it('defaults: 48 pals, vegetable cake, Grintale 4★ (75%) → 14 cakes', () => {
    const result = estimateCakes({ palsNeeded: 48, cake: 'vegetable', grintalePresent: true, grintaleRank: 4 });
    expect(result.eggsPerCake).toBeCloseTo(3.5); // 2 × 1.75
    expect(result.cakesNeeded).toBe(14); // ceil(48 / 3.5)
  });

  it('normal cake, no Grintale → 1 egg/cake → 48 cakes', () => {
    const result = estimateCakes({ palsNeeded: 48, cake: 'normal', grintalePresent: false, grintaleRank: 0 });
    expect(result.doubleChance).toBe(0);
    expect(result.eggsPerCake).toBe(1);
    expect(result.cakesNeeded).toBe(48);
  });

  it('vegetable cake, no Grintale → 2 eggs/cake → 24 cakes', () => {
    const result = estimateCakes({ palsNeeded: 48, cake: 'vegetable', grintalePresent: false, grintaleRank: 0 });
    expect(result.eggsPerCake).toBe(2);
    expect(result.cakesNeeded).toBe(24);
  });

  it('normal cake, Grintale 0★ (50%) → 1.5 eggs/cake → 32 cakes', () => {
    const result = estimateCakes({ palsNeeded: 48, cake: 'normal', grintalePresent: true, grintaleRank: 0 });
    expect(result.eggsPerCake).toBeCloseTo(1.5);
    expect(result.cakesNeeded).toBe(32);
  });

  it('clamps out-of-range Grintale rank', () => {
    const result = estimateCakes({ palsNeeded: 12, cake: 'vegetable', grintalePresent: true, grintaleRank: 9 });
    expect(result.doubleChance).toBe(0.75);
  });
});
