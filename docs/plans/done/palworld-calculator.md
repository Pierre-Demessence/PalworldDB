# Plan: Palworld Work-Suitability Calculator (COMPLETED)

Personal Vite + React SPA (TypeScript, no SSR) reading a committed `pals.json`
scraped from paldb.cc. Core feature: per Work Suitability, list pals that can reach
Lv 10 (via condensation + optional +1 buff) ranked by lowest Food.

## Locked decisions

- Stack: Vite + React SPA, committed `pals.json`, separate `tsx` scraper. No SSR.
- Food metric: numeric **Food** stat (lower = better); food-meter bars stored as secondary.
- Base-buff: UI **"+1" toggle** only (no partner-skill detection).
- Scope: all ~299 pals on `/en/Pals`, no filtering.
- E2E: Pierre owns it; hand off after lint + tsc + vitest + build pass.

## Checklist

- [x] **Phase A** — Scaffold via create-corniflex + add React (main.tsx, App, plugin-react, JSX, deps). Baseline build/lint green.
- [x] **Phase B** — `scripts/scrape.ts`: parse list page (works/elements/dex/slug) + detail pages (Food stat + food bars); cache raw HTML; generate `src/data/pals.json` (299 pals). Spot-checked Lamball (100/1) & Elizabee.
- [x] **Phase C** — `src/domain/`: `works.ts`, `types.ts`, `condensation.ts` (ranks 0–4 per rules), `bestWorker.ts` (reach-10 + lowest-Food). Vitest: 11 tests (Elizabee star-3, Lamball, farming catch-up, single-skill, ranking + buff).
- [x] **Phase D** — React UI: job selector, +1 buff toggle, reachers toggle, OverviewTable (best per job) + WorkerTable (ranked), dark theme.
- [x] **Phase E** — Docs (README, INDEX, tech-stack, codebase, features, scraping, agent notes), moved `rankup_rules.md` → `docs/`, this plan. Full validation: lint + tsc + vitest + build all green.

## Notes / assumptions to revisit

- Condensation assumes star-4 "+1 to every suitability" applies only to skills the
  pal already has (base ≥ 1); a base-0 job is never granted. Matches pre-1.0 behavior.
- Tie-break order = Farming first, then stat-screen order (`WORK_PRIORITY`).
- Food ranking uses the numeric Food stat per decision; `foodBars` is available if we
  later prefer the meter.
