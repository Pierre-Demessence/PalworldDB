# AGENTS.md

Agent operating notes for **PalworldDB** (a Palworld best-worker calculator).
See [docs/INDEX.md](docs/INDEX.md) and [docs/agent/README.md](docs/agent/README.md).

## Workflow

- TypeScript + React; import via the `@/` alias.
- Co-locate tests as `*.test.ts(x)`; keep `src/domain/` pure and React-free.
- `src/data/pals.json` is generated — change `scripts/scrape.ts` and run `npm run scrape`; do not hand-edit the JSON.
- Run lint + test + build before marking work complete.
- **Do NOT run the dev server or browser E2E** — Pierre owns E2E; hand off after the static pipeline passes.
- Keep `docs/` current when behavior changes; record non-trivial work under `docs/plans/`.
