import type { WorkMap } from './works';

/** One machine-readable partner-skill effect line, valued per level 1..5 (0★..4★). */
export interface PartnerSkillEffect {
  /** paldb's internal effect key, e.g. 'WorkSuitabilityAddRank_Handcraft'. */
  key: string;
  /** Value at each condensation level, index 0 = 0★ (level 1) .. index 4 = 4★ (level 5). */
  values: number[];
}

/** A pal's partner skill, scraped verbatim. The domain layer interprets `effects`. */
export interface PartnerSkill {
  /** Skill name — the stacking identity (same name never stacks). */
  name: string;
  /** Collapsed description text (party + base effects). */
  description: string;
  /** Every effect key/value from the paldb values table, raw and unfiltered. */
  effects: PartnerSkillEffect[];
}

export interface Pal {
  slug: string;
  name: string;
  dex: string;
  elements: string[];
  work: WorkMap;
  /** Numeric Food stat (higher = eats more). Primary ranking metric. */
  food: number;
  /** Food-meter bar count (1-10), secondary display metric. */
  foodBars: number;
  /** paldb pal icon URL (from the page's og:image), if parsed. */
  icon?: string;
  /** Partner skill (absent for the rare pal with none parsed). */
  partnerSkill?: PartnerSkill;
}
