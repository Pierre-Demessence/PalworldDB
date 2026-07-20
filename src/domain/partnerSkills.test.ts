import type { WorkName } from './works';

import { describe, expect, it } from 'vitest';

import { pals } from '@/data/pals';

import { baseEffects, workBuff } from './partnerSkills';
import { WORK_NAMES } from './works';

function bySlug(slug: string): (typeof pals)[number] {
  const pal = pals.find(item => item.slug === slug);
  if (!pal)
    throw new Error(`missing pal fixture: ${slug}`);
  return pal;
}

/** The 12 job-buff pals Pierre supplied, one per work. */
const WORK_BUFF_PALS: Record<string, WorkName> = {
  Katress_Ignis: 'Kindling',
  Amione: 'Watering',
  Petallia: 'Planting',
  Puffolt: 'GeneratingElectricity',
  Ribbuny: 'Handiwork',
  Clovee: 'Gathering',
  Eikthyrdeer_Terra: 'Lumbering',
  Tetroise: 'Mining',
  Mycora: 'Medicine',
  Smokie_Cryst: 'Cooling',
  Wumpo: 'Transporting',
  Cinnamoth: 'Farming',
};

describe('workBuff', () => {
  it('maps each of the 12 job-buff pals to its job', () => {
    for (const [slug, work] of Object.entries(WORK_BUFF_PALS))
      expect(workBuff(bySlug(slug)), slug).toBe(work);
  });

  it('the 12 job-buff pals cover every work exactly once', () => {
    const covered = Object.values(WORK_BUFF_PALS).sort();
    expect(covered).toEqual([...WORK_NAMES].sort());
  });

  it('returns null for a utility or party-only pal', () => {
    expect(workBuff(bySlug('Woolipop'))).toBeNull();
    expect(workBuff(bySlug('Kitsun'))).toBeNull();
  });
});

describe('baseEffects', () => {
  it('exposes a flat +1 work-boost and ignores the party attack buff', () => {
    const effects = baseEffects(bySlug('Ribbuny'));
    expect(effects).toHaveLength(1);
    expect(effects[0]).toEqual({ category: 'work-boost', work: 'Handiwork', values: [1, 1, 1, 1, 1] });
  });

  it('reads hunger reduction per rank for both Woolipops (distinct, stacking skills)', () => {
    expect(baseEffects(bySlug('Woolipop'))).toEqual([
      { category: 'hunger', work: undefined, values: [-10, -12, -14, -16, -20] },
    ]);
    expect(baseEffects(bySlug('Woolipop_Terra'))).toEqual([
      { category: 'hunger', work: undefined, values: [-15, -17, -19, -21, -25] },
    ]);
  });

  it('reads the sanity skill', () => {
    const effects = baseEffects(bySlug('Shroomer_Noct'));
    expect(effects).toHaveLength(1);
    expect(effects[0].category).toBe('sanity');
    expect(effects[0].values).toHaveLength(5);
  });

  it('reads crop growth and merges the per-level crop-harvest rows', () => {
    expect(baseEffects(bySlug('Lullu'))).toEqual([
      { category: 'crop-growth', work: undefined, values: [50, 55, 60, 65, 70] },
    ]);
    expect(baseEffects(bySlug('Prunelia'))).toEqual([
      { category: 'crop-harvest', work: undefined, values: [18, 22, 26, 30, 35] },
    ]);
  });

  it('categorizes the opaque egg skills', () => {
    expect(baseEffects(bySlug('Dynamoff'))[0]?.category).toBe('egg-incubation');
    expect(baseEffects(bySlug('Braloha'))[0]?.category).toBe('breeding-speed');
  });

  it('returns [] for a pal whose partner skill has only party effects', () => {
    expect(baseEffects(bySlug('Kitsun'))).toEqual([]);
  });
});
