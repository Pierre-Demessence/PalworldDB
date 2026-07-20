# Base Planner

Plan for the **Base Planner** feature (backlog: "Base team planner") plus the
supporting **partner-skill dataset** (backlog: "Name the +1 buff pals").

## Goal

Let the user plan a Palworld base: pick the jobs the base needs and how many
workers each needs, then either (a) **manually** place pals into slots and see
totals/coverage, or (b) **automatically** compute the lowest-food set of pals
that satisfies the requirements. Partner-skill pals (per-job +1 buffs and base
utility buffs) become first-class, placeable, slot- and food-costing pals.

## Background: partner skills

paldb lists every pal's **partner skill** (master list: `/en/Partner_Skill`).
Two kinds matter here:

### Work-boost pals — flat **+1 to one job**, any rank

These replace the app's blunt generic "+1 base-buff pal present" toggle with a
*precise* per-job buff that only applies when the specific pal is in the base
(and therefore costs a slot + food). They also have normal work suitability of
their own.

| Job | Buff pal |
| --- | --- |
| Kindling | Katress Ignis |
| Watering | Amione |
| Planting | Petallia |
| Generating Electricity | Puffolt |
| Handiwork | Ribbuny |
| Gathering | Clovee |
| Lumbering | Eikthyrdeer Terra |
| Mining | Tertroise |
| Medicine | Mycora |
| Cooling | Smokie Cryst |
| Transporting | Wumpo |
| Farming | Cinnamoth |

### Utility pals — base-wide buffs (they still do jobs too)

Per-rank ranges below are `0★~4★`; exact per-rank values to be scraped from each
pal's paldb page. **Staple** = enable by default in the planner.

| Pal | Effect | Range (0★~4★) | Tier |
| --- | --- | --- | --- |
| Woolipop | Base Pal hunger depletion | -10% ~ -20% | staple |
| Woolipop Terra | Base Pal hunger depletion | -15% ~ -25% | staple |
| Shroomer Noct | Ally SAN decrease slowed | 10% ~ 15% | staple |
| Lullu | Crop growth rate | +50% ~ +70% | situational |
| Prunelia | Crop harvest amount | +18% ~ +35% | situational |
| Dynamoff | Egg incubation time | -20% ~ -40% | situational |
| Braloha | Breeding Farm egg production speed | +20% ~ +50% | situational |

**Stacking rule:** partner skills identified by **name** do not stack — two of
the same pal, or two different pals sharing an identically-named skill, apply the
effect once. All pals listed above have distinct skill names, so they stack. The
planner must flag a duplicate same-name skill as a **wasted slot**.

## Locked decisions

1. **Data source (hybrid).** Do NOT hand-edit `pals.json`. Extend the scraper to
   capture each pal's raw partner skill `{ name, description, values? }` into
   `pals.json` (all ~299 pals). Attach typed *meaning* in a curated,
   version-controlled `src/domain/partnerSkills.ts` map keyed by skill name
   (`category` + optional `work` target). Only the skills we model need entries;
   unknown skills fall back to their description.
2. **Generic "+1" toggle stays** on Best Worker / Multi-Job / Overall pages
   (hypothetical "what could this pal do"). The planner uses **precise** per-job
   buffs only.
3. **Hunger reduction uses the 4★ value** to start; per-rank selection can come
   later.
4. **Manual coverage = naive per-job count + a matching feasibility flag** (see
   "Assignment subtlety"). Full matching drives the auto planner.
5. **Utility pals do jobs too** — include their work suitability in every
   total/average/min/max/coverage calculation. They are not buff-only.

## Data model

Confirmed from the cached paldb pal pages: each pal page has a Partner Skill
card (`h5.card-title` text `Partner Skill: <name>`) followed by a values table
(`table.table` whose header row is `level`/`value`). Each level row (1..5 =
0★..4★) lists one or more machine-readable **effect keys** with a
`span.Status_Up` number, e.g.:

- Woolipop → `FullStomatch_Decrease_BaseCamp` = -10,-12,-14,-16,-20
- Ribbuny → `WorkSuitabilityAddRank_Handcraft` = 1 (flat) + an irrelevant party
  `AttackUp_Normal_PartnerSkill`

These keys — not the English description — are the reliable categorization source.
The skill **name** remains the stacking identity (Pierre's rule: same name = no
stack).

```ts
interface PartnerSkillEffect {
  key: string;           // e.g. 'WorkSuitabilityAddRank_Handcraft'
  values: number[];      // per level 1..5 (0★..4★)
}
interface PartnerSkill {
  name: string;          // stacking identity
  description: string;   // collapsed text of the base + party effect
  effects: PartnerSkillEffect[];  // ALL keys, raw (domain filters base-relevant)
}
// Pal gains: partnerSkill?: PartnerSkill
```

The scraper stays "dumb": it captures every effect key/value verbatim. The domain
layer interprets. Curated typing lives in `src/domain/partnerSkills.ts` (NOT
generated), keyed by **effect key**:

```ts
type SkillCategory =
  | 'work-boost' | 'hunger' | 'sanity'
  | 'crop-growth' | 'crop-harvest' | 'egg-incubation' | 'breeding-speed';
interface SkillEffect { category: SkillCategory; work?: WorkName }
// map: effectKey -> SkillEffect  (e.g. WorkSuitabilityAddRank_* -> work-boost)
```

## Planner design

### Shared config (manual + auto)

- **Max pals** — free number 1–50 (not tied to base level).
- **Jobs wanted** + **min count each** (default 1 when a job is selected).
  Selecting jobs filters the pal picker to pals with ≥1 in some selected job.
- **Staple utility toggles** — Woolipop / Woolipop Terra / Shroomer Noct on by
  default; situational ones available but off.

### Manual planner (Phase 2)

- N slots (= max pals); add pals from a filtered, searchable picker. Utility pals
  shown in a separate picker section.
- Outputs:
  - Slots used vs max.
  - **Total food**, reduced by hunger-reduction pals present (4★ value).
  - Per-job total / average suitability (each capped at 10, +1 only when that
    job's buff pal is placed).
  - Per-job **coverage** — is the min count met at Lv 10? plus a feasibility flag
    from matching so a dual-job pal isn't double-counted.
  - **Warnings** — job under-covered, over max, duplicate same-name skill.

### Auto planner (Phase 3)

Reuse the shared config → find the **lowest-total-food set of ≤ max pals** that
meets every job's min count at Lv 10, deciding whether each +1 buff pal (a
slot+food cost) earns its place, plus forced staples. Min-cost assignment /
set-cover; tractable at this scale.

### Assignment subtlety

A pal works **one job at a time**, so a pal that reaches Lv 10 in two jobs cannot
truly satisfy two separate minimums simultaneously. Naive per-job sums
double-count flexible pals. The honest check is a bipartite **matching**: can
each required job-slot be handed a distinct Lv-10-capable pal? Manual planner
shows naive counts plus this feasibility flag; auto planner optimizes over it.

## Ideas parked for later

- **Per-pal job allow/disallow** — mirror the in-game restriction of which jobs a
  pal may do (among suitability > 0). e.g. place Ribbuny for +1 Handiwork but
  mark it "not allowed to do Handiwork" so it drops out of that job's
  sum/average/min/max. Affects coverage + assignment. Not V1.
- **Save / share a base** via URL + localStorage (also a standalone backlog item).
- **Show which pal grants each +1** on the Best Worker page, once the data exists.
- **Situational utility pals** (crop / egg / breeding) surfaced for specific base
  types.

## Tasks

### Phase 1 — partner-skill data

- [x] Inspect a cached paldb pal detail page; nail the partner-skill DOM (name,
  description, per-rank values). Confirmed: `h5.card-title` name + `table.table`
  (`level`/`value` header) with effect keys + `Status_Up` values per level 1..5.
- [x] Extend `scripts/scrape.ts` to parse `partnerSkill` and write it to
  `pals.json`; run `npm run scrape`.
- [x] Add `PartnerSkill` to `src/domain/types.ts`.
- [x] Add `src/domain/partnerSkills.ts` — curated skill-name → effect map + a
  pure helper (e.g. resolve a pal's typed effect, active buffs for a set of
  pals) with tests.
- [x] Verify the 12 job-buff pals and 7 utility pals resolve to the right typed
  effects.

### Phase 2 — manual planner

- [x] `src/domain/basePlanner.ts` — pure config + computation (totals, coverage,
  matching feasibility, warnings) with tests.
- [x] `BasePlanner` page component + config panel + slots + picker; new hash
  route + nav entry in `App.tsx`.
- [x] Docs: `features.md`, `codebase.md` as needed.
- Note: staple utilities are offered via the separate utility picker rather than
  auto-placed (auto-placing conflicts with a *manual* planner); revisit for the
  auto planner.

### Phase 2.5 — planner UX overhaul

- [x] Scrape each pal's icon (`og:image`) into `pals.json`; add `Pal.icon`.
- [x] `PalIcon` component — circular 64×64 pal image.
- [x] Replace the add-pal dropdowns with a left-hand pal list (Multi-Job style)
  showing icon + name + per-selected-job suitability, split into sections so the
  **+1 buff pals** and **utility pals** are easy to find separately from workers.
- [x] Base slots as a 64×64 grid — empty or filled with the pal icon.
- [x] Drag-and-drop a pal from the list into a slot (keep click-to-add as a
  fallback); remove from a slot on click.

### Phase 2.6 — planner layout pass

- [x] Merge job-select + min into one game-style 2×6 "work needed" table
  (`[icon] [name] <amount>`, 0 = not wanted) on the right.
- [x] Fold max-pals into the "Slots N / M" header with inc/dec arrows.
- [x] Empty slots rendered as a circle with a `+`.
- [x] Left pal list as a wider sortable table: work icons in a clickable header
  row (sort by column), no per-row pal name/work-icons; +1 and Utility groups
  first and collapsible (collapsed by default), Workers expanded.
- [x] Left table reflects placed +1 buff pals (levels rise live) and colors job
  levels green at ≥10; planner page widened (`app-wide` 1400px). E2E-verified.
- [x] Perf: memoize per-group pal rows so collapse/expand and the slot/job-amount
  steppers don't rebuild the ~226 worker rows (row deps narrowed to columns,
  levels, sort, capacity; add-capacity via a ref). Converted the pal list from a
  `<table>` to CSS-grid rows with `content-visibility: auto` so the browser skips
  off-screen row layout — adding a 6th job column with 231 rows now blocks the
  main thread for <50ms (was ~293ms). Verified via in-page long-task observer.

### Phase 3 — auto planner

- [ ] Optimization over the shared config (lowest-food feasible set).
- [ ] Wire into the planner page (manual/auto toggle).

### Enhancements (done)

- [x] Pal icons across Best Worker, Multi-Job, Overall, and the detail modal
  (shared `PalNameCell`); planner +1 pals show a job-icon badge, utility pals a
  hover tooltip (tag text removed).

## Definition of done (per phase)

- [ ] lint + test + build green.
- [ ] Docs updated; hand off to Pierre for E2E (per AGENTS.md — no dev server /
  browser here).
