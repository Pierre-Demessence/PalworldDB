import type { Pal } from './types';
import type { WorkName } from './works';

/**
 * Typed meaning for paldb partner-skill effects. This is curated (NOT generated):
 * the scraper stores raw effect keys, and this map turns the base-relevant ones
 * into typed categories. Party-only effects (e.g. `AttackUp_Normal_PartnerSkill`)
 * are absent here and therefore ignored.
 */

export type SkillCategory
  = | 'work-boost'
    | 'hunger'
    | 'sanity'
    | 'crop-growth'
    | 'crop-harvest'
    | 'egg-incubation'
    | 'breeding-speed';

export interface SkillEffect {
  category: SkillCategory;
  /** Target job, for `work-boost` only. */
  work?: WorkName;
}

/**
 * Maps a NORMALIZED effect key (trailing `_<digits>` stripped, so the five
 * `FarmCropHarvestNumRate_0N` rows collapse to one) to its typed base effect.
 * The 12 `WorkSuitabilityAddRank_*` keys each grant +1 to one job. The two egg
 * skills use opaque per-pal keys, so they are mapped by their exact key.
 *
 * Deferred (intentionally unmapped for now): base-relevant work-*speed* skills
 * such as `Logging/Mining_upN_Otomo_only`, `WorkSpeedUp_Farm_*` and the extra-egg
 * `EggObtainExtraEgg_*` (e.g. Grintale). Those are a different mechanic from the
 * +1 suitability buffs and embed their level mid-key, so they need separate
 * handling if a later phase models work speed.
 */
export const SKILL_EFFECTS: Readonly<Record<string, SkillEffect>> = {
  WorkSuitabilityAddRank_EmitFlame: { category: 'work-boost', work: 'Kindling' },
  WorkSuitabilityAddRank_Watering: { category: 'work-boost', work: 'Watering' },
  WorkSuitabilityAddRank_Seeding: { category: 'work-boost', work: 'Planting' },
  WorkSuitabilityAddRank_GenerateElectricity: { category: 'work-boost', work: 'GeneratingElectricity' },
  WorkSuitabilityAddRank_Handcraft: { category: 'work-boost', work: 'Handiwork' },
  WorkSuitabilityAddRank_Collection: { category: 'work-boost', work: 'Gathering' },
  WorkSuitabilityAddRank_Deforest: { category: 'work-boost', work: 'Lumbering' },
  WorkSuitabilityAddRank_Mining: { category: 'work-boost', work: 'Mining' },
  WorkSuitabilityAddRank_ProductMedicine: { category: 'work-boost', work: 'Medicine' },
  WorkSuitabilityAddRank_Cool: { category: 'work-boost', work: 'Cooling' },
  WorkSuitabilityAddRank_Transport: { category: 'work-boost', work: 'Transporting' },
  WorkSuitabilityAddRank_MonsterFarm_ToBaseCampPal: { category: 'work-boost', work: 'Farming' },

  FullStomatch_Decrease_BaseCamp: { category: 'hunger' },
  FullStomatch_Decrease_BaseCamp_SweetsSheep_Ground: { category: 'hunger' },
  BaseCampPal_SAN_Down: { category: 'sanity' },
  FarmCropGrowupSpeed_Up: { category: 'crop-growth' },
  FarmCropHarvestNumRate: { category: 'crop-harvest' },
  ThunderFluffyBird_PartnerSkill: { category: 'egg-incubation' },
  Plesiosaur_PartnerSkill: { category: 'breeding-speed' },
};

export interface ResolvedEffect {
  category: SkillCategory;
  work?: WorkName;
  /** Per-rank values, index 0 = 0★ .. index 4 = 4★. */
  values: number[];
}

/** Strip a trailing `_<digits>` group so per-level keys collapse to one. */
function normalizeKey(key: string): string {
  return key.replace(/_\d+$/, '');
}

/**
 * Element-wise merge keeping the value with the greater magnitude (non-zero wins).
 * Assumes multi-row effects grow in magnitude by rank (true for crop-harvest, the
 * only multi-row case today); a future decreasing-magnitude effect would need a
 * different merge.
 */
function mergeValues(a: number[], b: number[]): number[] {
  const length = Math.max(a.length, b.length);
  const out: number[] = [];
  for (let i = 0; i < length; i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    out.push(Math.abs(x) >= Math.abs(y) ? x : y);
  }
  return out;
}

/**
 * The base-relevant typed effects of a pal's partner skill (empty if none).
 * Effects that share a normalized key (e.g. the per-level crop-harvest rows) are
 * merged into a single per-rank value array.
 */
export function baseEffects(pal: Pal): ResolvedEffect[] {
  const skill = pal.partnerSkill;
  if (!skill)
    return [];

  const byKey = new Map<string, ResolvedEffect>();
  for (const effect of skill.effects) {
    const key = normalizeKey(effect.key);
    const typed = SKILL_EFFECTS[key];
    if (!typed)
      continue;
    const existing = byKey.get(key);
    if (existing)
      existing.values = mergeValues(existing.values, effect.values);
    else
      byKey.set(key, { category: typed.category, work: typed.work, values: [...effect.values] });
  }

  return [...byKey.values()];
}

/** The job a pal's partner skill boosts by +1 while at a base, or null. */
export function workBuff(pal: Pal): WorkName | null {
  for (const effect of baseEffects(pal)) {
    if (effect.category === 'work-boost' && effect.work)
      return effect.work;
  }
  return null;
}
