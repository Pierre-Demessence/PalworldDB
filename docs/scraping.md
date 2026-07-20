# Scraping paldb.cc

`npm run scrape` runs `scripts/scrape.ts` (via `tsx`) and regenerates
`src/data/pals.json`.

## What it does

1. Fetches the single list page `https://paldb.cc/en/Pals` and parses every pal
   card:
   - name + slug — `a.itemname` (text + relative `href`)
   - dex number — `span.text-white-50` (e.g. `#1`, `#5B`)
   - elements — `img[alt^="TIconelements"]` `data-bs-title`
   - base work suitabilities — work buttons: `img[alt="Ticonpalwork NN"]` + the
     level text inside the button
2. Fetches each pal's detail page `…/en/<slug>` for:
   - the numeric **Food** stat — first `.d-flex.justify-content-between` row whose
     label is `Food` and whose value cell is numeric
   - the **food-meter bar** count — number of `img[src*="T_Icon_foodamount_on"]`
   - the **pal icon** URL — the page's `meta[property="og:image"]` content
   - the **partner skill** — the `h5.card-title` name (`Partner Skill: <name>`),
     its collapsed description, and every effect key/value from the adjacent
     values table (`table.table` with a `level`/`value` header; levels 1..5 map
     to ranks 0★..4★). Effects are stored verbatim; `src/domain/partnerSkills.ts`
     decides which keys are base-relevant.
3. Writes `src/data/pals.json` (pretty-printed, committed).

## Notes

- Detail pages contain several stat blocks (the base pal + its Tribe Boss). The
  scraper takes the **first** (base pal) for both Food values.
- Raw HTML is cached under `scripts/.cache/` (gitignored) so re-runs are offline
  and polite — delete a cached file to refetch it.
- Politeness: concurrency 5, 150 ms delay between live fetches, browser UA.

## Work-icon codes

`00` Kindling · `01` Watering · `02` Planting · `03` Generating Electricity ·
`04` Handiwork · `05` Gathering · `06` Lumbering · `07` Mining ·
`08` Medicine Production · `10` Cooling · `11` Transporting · `12` Farming.
