---
last-updated: 2026-07-20
applicable: ['**']
owner: Pierre Demessence
---

# Agent operational notes

Concise instructions for AI agents working in this repository.

## Commands

- Dev server: `npm run dev` — **Pierre owns running this / browser E2E; agents don't.**
- Build: `npm run build` (runs `tsc --noEmit` then `vite build`)
- Lint: `npm run lint` / `npm run lint:fix`
- Test: `npm test` / `npm run test:watch`
- Regenerate data: `npm run scrape` → writes `src/data/pals.json` (raw HTML cached in `scripts/.cache/`)

## Data & domain

- `pals.json` is generated; edit `scripts/scrape.ts` and re-scrape rather than hand-editing the JSON.
- Pal Condensation rules live in `docs/rankup_rules.md` and are implemented (and unit-tested) in `src/domain/condensation.ts`.
- Ranking uses the numeric **Food** stat (lower is better); `foodBars` is a secondary display metric.

## Invariants

- Keep the `@/*` alias in sync across `tsconfig.json`, `vite.config.ts`, and
  `vitest.config.ts` if you change it.
- The app name comes from `brand.json`; do not hard-code it in `index.html`.
- Run the static pipeline (lint + test + build) before considering work done.
- Do NOT run the dev server or browser E2E — hand off after the static pipeline passes (Pierre owns E2E).
