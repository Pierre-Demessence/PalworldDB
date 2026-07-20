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
- [ ] **Multi-job selection** — pick several jobs and find the best low-food pal per
  job, or pals that hit Lv10 across multiple chosen jobs at once.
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
- A specific (better) cake type → 2 eggs per cycle instead of 1. _[TODO: confirm which cake]_
- **Grintale** in the team → 50–75% chance (scales with Grintale's rank) to get 2 eggs
  when collecting. _[TODO: exact % per Grintale rank 0–4]_
- Fusing counts per rank-up: **4 / 8 / 12 / 24** pals → **48 total** for 0★→4★.

**Config (planned):**

- Pals needed (default **48** = full rank-up; adjustable for partial goals).
- Cake type (1 vs 2 eggs), Grintale present + rank, expected eggs-per-cake.
- Output: approximate cakes needed (and optionally the ingredient totals per cake).
  _[TODO: cake recipe / ingredient list]_

**Open questions to resolve before building:**

1. Which cake recipe yields 2 eggs instead of 1?
2. Exact Grintale double-egg chance per rank (0–4)?
3. Is 1 egg always 1 pal of the target species (same-species breeding → same species)?
4. Should cake ingredient totals (flour, milk, eggs, honey, berries) be included?
