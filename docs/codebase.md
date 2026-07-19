# Codebase map

- `src/`
  - `main.tsx` — React entry; mounts `<App/>` into `#root`; imports `index.css`.
  - `App.tsx` — top-level UI: job selector, buff/reachers toggles, two panels.
  - `index.css` — global dark theme.
  - `components/`
    - `OverviewTable.tsx` — best worker per job (click a row to select that job).
    - `WorkerTable.tsx` — ranked pals for the selected job.
  - `domain/` — pure, unit-tested logic (no React):
    - `works.ts` — the 12 works, key order, tie-break priority, display labels.
    - `types.ts` — the `Pal` interface.
    - `condensation.ts` — Pal Condensation rules → suitabilities per rank (`suitabilitiesByRank`, `maxSuitability`).
    - `bestWorker.ts` — `rankWorkers` / `bestWorker` (reach-10 filter + lowest-Food sort).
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
