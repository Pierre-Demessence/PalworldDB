# Backlog / TODO

Future upgrade ideas for PalworldDB. This is a tracking list — not a commitment to
build all of them. Check items off (`- [x]`) as they ship; move anything with a real
design into `docs/plans/`.

## Quick wins / config

- [x] Default the **"+1 base-buff pal present"** toggle to **ON**, and default
  **"Only show pals that reach 10"** to **OFF**.

## Calculator features

- [x] **Per-pal detail view** — click a pal to see all 12 works across ranks 0★–4★,
  plus food, food bars, and a paldb link. (Natural home for the 5-rank table.)
- [x] **Condensation path** — show which star adds each point (e.g. "★1 Farming,
  ★2 Handiwork, ★3 Lumbering, ★4 all"), so it's clear *why* a pal reaches 10.
- [x] **Minimum stars to reach 10** — instead of always assuming full 4★, compute the
  fewest stars needed, and therefore the fuse-pal cost (4 / 8 / 12 / 24). Also used as a
  tie-breaker after Food in the worker ranking.
- [x] **Multi-job selection** — pick several jobs and find pals that hit Lv 10 across
  all of them at once (own page), ranked by lowest Food then fewest stars.
- [ ] **Best overall pal** — rank all pals by the sum of their work suitabilities
  (each capped at 10), using the same tie-breaks as the worker ranking (lowest Food,
  then fewest stars). A "jack of all trades" ranking.
- [ ] **Search / filter** — by name or element, plus "reaches 10 in any job"; and
  **sortable columns** (click a header to sort by base / reach / food).
- [ ] **Both buff states at once** — no-buff vs +buff "Reach" columns side by side.
- [ ] **Base team planner** — given the jobs a base needs (and its pal-slot limit),
  suggest a team covering all jobs at Lv10 with the lowest total food.
- [ ] **Name the +1 buff pals** — scrape partner skills so the buff toggle can tell you
  *which* pal grants the +1.
- [ ] **Persist UI state** (selected job + buff) in the URL / localStorage; show the
  scrape / game-version date (paldb footer shows game version + date).

## Cake / breeding rank-up calculator

Estimate how many cakes are needed to breed enough pals to fully condense (rank up) a
target pal.

**Mechanics (from Pierre):**

- 2 pals in a Breeding Farm + 1 cake → 1 egg.
- **Vegetable Cake** → 2 eggs per cycle (guaranteed); normal Cake → 1.
- **Grintale** in the team → double-egg chance by rank: **50 / 55 / 60 / 65 / 75%** (0★–4★).
- Fusing counts per rank-up: **4 / 8 / 12 / 24** pals → **48 total** for 0★→4★.

**Status: [x] implemented (v1)** — `src/domain/breeding.ts` + `CakeCalculator`.
Model: expected eggs/cake = baseEggs (1 or 2) × (1 + Grintale chance);
cakes = ceil(pals ÷ eggs/cake). 1 egg assumed = 1 usable same-species pal.

**Resolved decisions:**

1. Vegetable Cake yields 2 eggs (guaranteed).
2. Grintale double-egg chance per rank: 50 / 55 / 60 / 65 / 75%.
3. Yes — 1 egg = 1 usable pal of the target species (no gender/hatch modeling).
4. Ingredient totals: deferred (not in v1).

**Possible follow-ups:** cake ingredient totals; per-pal integration (use that pal's min-stars as the pals-needed default).
