# Codebase map

- `src/`
  - `main.tsx` — React entry; mounts `<App/>` into `#root`; imports `index.css`.
  - `App.tsx` — hash-routed shell + top nav (`#/` Best Worker, `#/multi` Multi-Job, `#/overall` Overall, `#/planner` Base Planner, `#/cakes` Cake Calculator).
  - `index.css` — global dark theme.
  - `components/`
    - `WorkerCalculator.tsx` — the best-worker page (job selector, toggles, both tables, detail modal).
    - `MultiJobCalculator.tsx` — the multi-job page: pals reaching Lv 10 in all selected jobs.
    - `OverallCalculator.tsx` — the overall page: all pals ranked by total capped suitability.
    - `OverviewTable.tsx` — best worker per job (click a row to select that job).
    - `WorkerTable.tsx` — ranked pals for the selected job (base / 4★ / reach / To-10 / food).
    - `PalDetail.tsx` — modal: a pal's suitabilities across ranks 0★–4★ + condensation path.
    - `CakeCalculator.tsx` — breeding "cakes needed to rank up" page.
    - `BasePlanner.tsx` — manual base planner: pick jobs + min counts, place pals into slots, see food / per-job coverage / active partner-skill buffs.
    - `WorkIcon.tsx` — the paldb work-suitability icon for a work (from `src/assets/works/`).
    - `PalIcon.tsx` — circular pal icon (from the scraped paldb `og:image`).
    - `PalNameCell.tsx` — pal icon + name (opens detail) + optional paldb link, for table cells.
    - `WorkSelect.tsx` — custom icon dropdown for picking a job.
  - `domain/` — pure, unit-tested logic (no React):
    - `works.ts` — the 12 works, key order, tie-break priority, display labels.
    - `types.ts` — the `Pal` interface (incl. its optional `partnerSkill` and `icon`).
    - `condensation.ts` — Pal Condensation rules → per-rank suitabilities (`suitabilitiesByRank`, `maxSuitability`, `condensationPath`).
    - `bestWorker.ts` — `rankWorkers` / `bestWorker` (reach-10 filter, lowest-Food + fewest-stars sort, min-stars/fuse-cost); `rankMultiWorkers` (pals reaching 10 in all selected jobs); `rankOverall` (total capped suitability).
    - `partnerSkills.ts` — curated map from paldb effect keys to typed base effects (`SKILL_EFFECTS`), plus `baseEffects` / `workBuff` helpers.
    - `basePlanner.ts` — manual base-planner math: `effectiveSuitability` (4★ + precise buff), `planBase` (food, per-job coverage, distinct-pal assignment matching, non-stacking duplicate + hunger folding).
    - `breeding.ts` — `estimateCakes` (cakes needed to breed enough pals to condense).
    - `*.test.ts` — Vitest specs.
  - `data/`
    - `pals.json` — scraped dataset (generated, committed).
    - `pals.ts` — typed loader exporting `pals: Pal[]`.
- `scripts/scrape.ts` — one-off paldb.cc scraper (`npm run scrape`); raw HTML cached in `scripts/.cache/` (gitignored).
- `docs/` — documentation (start at [INDEX.md](INDEX.md)); `docs/rankup_rules.md` holds the condensation rules.

## Conventions

- Import from `@/…` instead of long relative paths.
- Co-locate tests with source as `<name>.test.ts(x)`.
- 2-space indent, single quotes, semicolons (enforced by ESLint).
- No enums / constructor param-properties (`erasableSyntaxOnly`); type-only imports use `import type`.
- Keep `src/domain/` pure and React-free so it stays easy to unit-test.
- **Styling:** component-specific styles live in a co-located `Component.module.css`
  (CSS Modules, imported as `styles`); `src/index.css` holds only the global
  foundation — theme variables (`:root`), reset, base element styles, and shared
  UI-kit classes (`.panel`, `.worker-table`, `.num`, `.calc-result`, `.pal-icon`, …).
