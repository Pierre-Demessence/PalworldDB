# PalworldDB — Best Worker Calculator

A personal Palworld tool: for each **Work Suitability**, find which pals can reach
**Lv 10** (via full Pal Condensation, plus an optional +1 base-buff) and which of
those eats the least (lowest **Food**) — i.e. the best worker for every job.

Data is scraped from [paldb.cc](https://paldb.cc) into a static `src/data/pals.json`;
the app itself is a Vite + React SPA with no backend.

## Getting started

```sh
npm install
npm run dev
```

## Scripts

| Script                  | Description                                    |
| ----------------------- | ---------------------------------------------- |
| `npm run dev`           | Start the Vite dev server.                     |
| `npm run build`         | Type-check, then build for production.         |
| `npm run preview`       | Preview the production build.                  |
| `npm run scrape`        | Re-scrape paldb.cc → `src/data/pals.json`.     |
| `npm run lint`          | Lint with ESLint.                              |
| `npm run lint:fix`      | Lint and auto-fix.                             |
| `npm test`              | Run Vitest once.                               |
| `npm run test:watch`    | Run Vitest in watch mode.                      |
| `npm run test:coverage` | Run Vitest with coverage.                      |

## How it works

- **Condensation** (`src/domain/condensation.ts`) implements the rules in
  [docs/rankup_rules.md](docs/rankup_rules.md): stars 1–3 add one point each
  (Farming catch-up, highest/lowest-per-cycle selection, tie-breaks), and star 4
  adds +1 to every skill the pal already has.
- **Ranking** (`src/domain/bestWorker.ts`): candidates are pals with base ≥ 1 in
  the job; reachable level = 4★ suitability + optional buff; those ≥ 10 are sorted
  by lowest Food.

See [docs/INDEX.md](docs/INDEX.md) for full documentation.
