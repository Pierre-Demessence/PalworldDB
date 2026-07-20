import type { PartnerSkill, PartnerSkillEffect } from '../src/domain/types';
/**
 * One-off scraper for paldb.cc.
 *
 * Parses the single `/en/Pals` list page for every pal's base data (name, dex,
 * elements, base work suitabilities), then fetches each pal's detail page for
 * the numeric Food stat + the food-meter bar count. Raw HTML is cached under
 * `scripts/.cache/` so re-runs are offline and polite. Output: `src/data/pals.json`.
 *
 * Run with: npm run scrape
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';

import { fileURLToPath } from 'node:url';

import { load } from 'cheerio';

import { WORK_NAMES } from '../src/domain/works';

const HERE = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = join(HERE, '.cache');
const OUT = join(HERE, '..', 'src', 'data', 'pals.json');

const BASE = 'https://paldb.cc/en/';
const LIST_URL = `${BASE}Pals`;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const CONCURRENCY = 5;
const POLITE_DELAY_MS = 150;

const WORK_BY_CODE: Record<string, string> = {
  '00': 'Kindling',
  '01': 'Watering',
  '02': 'Planting',
  '03': 'GeneratingElectricity',
  '04': 'Handiwork',
  '05': 'Gathering',
  '06': 'Lumbering',
  '07': 'Mining',
  '08': 'Medicine',
  // Code '09' is unused in paldb.cc's work icons (gap between Medicine and Cooling).
  '10': 'Cooling',
  '11': 'Transporting',
  '12': 'Farming',
};

const ELEMENT_BY_CODE: Record<string, string> = {
  '00': 'Neutral',
  '01': 'Fire',
  '02': 'Water',
  '03': 'Electric',
  '04': 'Grass',
  '05': 'Dark',
  '06': 'Dragon',
  '07': 'Ground',
  '08': 'Ice',
};

interface Pal {
  slug: string;
  name: string;
  dex: string;
  elements: string[];
  work: Record<string, number>;
  food: number;
  foodBars: number;
  icon?: string;
  partnerSkill?: PartnerSkill;
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, { headers: { 'user-agent': UA } });
  if (!res.ok)
    throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function fetchCached(url: string, cacheFile: string): Promise<string> {
  if (existsSync(cacheFile))
    return readFileSync(cacheFile, 'utf8');
  const html = await fetchHtml(url);
  mkdirSync(dirname(cacheFile), { recursive: true });
  writeFileSync(cacheFile, html);
  await delay(POLITE_DELAY_MS);
  return html;
}

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results: R[] = Array.from({ length: items.length });
  let cursor = 0;
  async function worker(): Promise<void> {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await fn(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

function emptyWork(): Record<string, number> {
  const work: Record<string, number> = {};
  for (const name of WORK_NAMES)
    work[name] = 0;
  return work;
}

function normalizeSlug(href: string): string {
  return href.replace(/^\/?en\//, '').replace(/^\//, '').trim();
}

function elementFromAlt(alt: string): string {
  return ELEMENT_BY_CODE[alt.replace('TIconelements', '')] ?? '';
}

type PalBase = Omit<Pal, 'food' | 'foodBars' | 'partnerSkill'>;

function parseList(html: string): PalBase[] {
  const $ = load(html);
  const pals: PalBase[] = [];
  const seen = new Set<string>();

  $('div.col').each((_, col) => {
    const $col = $(col);
    const $name = $col.find('a.itemname').first();
    if ($name.length === 0)
      return;

    const slug = normalizeSlug($name.attr('href') ?? '');
    if (!slug || seen.has(slug))
      return;
    seen.add(slug);

    const name = $name.text().trim();
    const dex = $col.find('span.text-white-50').first().text().trim().replace(/^#/, '');

    const elements: string[] = [];
    $col.find('img[alt^="TIconelements"]').each((__, img) => {
      const title = $(img).attr('data-bs-title')?.trim();
      const element = title || elementFromAlt($(img).attr('alt') ?? '');
      if (element && !elements.includes(element))
        elements.push(element);
    });

    const work = emptyWork();
    $col.find('button[data-filter] img[alt^="Ticonpalwork"]').each((__, img) => {
      const code = ($(img).attr('alt') ?? '').replace('Ticonpalwork', '');
      const workName = WORK_BY_CODE[code];
      if (!workName)
        return;
      const level = Number.parseInt($(img).parent().text().trim(), 10);
      if (Number.isFinite(level))
        work[workName] = level;
    });

    pals.push({ slug, name, dex, elements, work });
  });

  return pals;
}

function parseFood(html: string): { food: number; foodBars: number } {
  const $ = load(html);

  // A detail page can contain several stat blocks (base pal + its Tribe Boss).
  // The base pal is always first in the DOM, so take the first match of each.
  let food = 0;
  $('.d-flex.justify-content-between').each((_, row) => {
    const $kids = $(row).children('div');
    if ($kids.length < 2 || $kids.first().text().trim() !== 'Food')
      return undefined;
    const valText = $kids.last().text().trim();
    if (!/^\d+$/.test(valText))
      return undefined;
    food = Number.parseInt(valText, 10);
    return false;
  });

  let foodBars = 0;
  $('div').each((_, div) => {
    const $kids = $(div).children('div');
    if ($kids.length < 2 || $kids.first().text().trim() !== 'Food')
      return undefined;
    const $meter = $kids.last().find('img[src*="foodamount"]');
    if ($meter.length === 0)
      return undefined;
    foodBars = $kids.last().find('img[src*="T_Icon_foodamount_on"]').length;
    return false;
  });

  return { food, foodBars };
}

/** The pal's icon URL from the page's og:image meta tag. */
function parseIcon(html: string): string | undefined {
  const $ = load(html);
  return $('meta[property="og:image"]').attr('content')?.trim() || undefined;
}

/**
 * Parse the pal's Partner Skill card: the name, its collapsed description, and the
 * machine-readable effect keys with their per-level values (levels 1..5 = 0★..4★).
 * Effects are captured verbatim (base + party); the app's domain layer decides
 * which keys are base-relevant.
 */
function parsePartnerSkill(html: string): PartnerSkill | undefined {
  const $ = load(html);
  const $title = $('h5.card-title')
    .filter((_, el) => $(el).text().includes('Partner Skill'))
    .first();
  if ($title.length === 0)
    return undefined;

  const name = $title.text().replace(/.*Partner Skill\s*:?\s*/s, '').trim();
  const $body = $title.closest('.card-body');
  const description = $body.find('.d-flex .flex-grow-1').first().text().replace(/\s+/g, ' ').trim();

  const $table = $body
    .find('table.table')
    .filter((_, t) => $(t).find('th').first().text().trim().toLowerCase() === 'level')
    .first();

  const byKey = new Map<string, number[]>();
  let maxLevel = 0;
  $table.find('tr').each((_, tr) => {
    const $cells = $(tr).children('td');
    if ($cells.length < 2)
      return;
    const level = Number.parseInt($($cells[0]).text().trim(), 10);
    if (!Number.isFinite(level))
      return;
    maxLevel = Math.max(maxLevel, level);
    $($cells[1]).children('div').each((__, div) => {
      const raw = $(div).text().replace(/\s+/g, ' ').trim();
      const match = raw.match(/^(\S+)\s+(-?\d+(?:\.\d+)?)$/);
      if (!match)
        return;
      const list = byKey.get(match[1]) ?? [];
      list[level - 1] = Number(match[2]);
      byKey.set(match[1], list);
    });
  });

  const effects: PartnerSkillEffect[] = [...byKey].map(([key, values]) => {
    const filled: number[] = [];
    let last = 0;
    for (let i = 0; i < maxLevel; i += 1) {
      last = values[i] ?? last;
      filled.push(last);
    }
    return { key, values: filled };
  });

  return { name, description, effects };
}

async function main(): Promise<void> {
  const listHtml = await fetchCached(LIST_URL, join(CACHE_DIR, 'pals.html'));
  const base = parseList(listHtml);
  console.log(`Parsed ${base.length} pals from list page`);

  const pals = await mapPool(base, CONCURRENCY, async (pal, index) => {
    const html = await fetchCached(`${BASE}${pal.slug}`, join(CACHE_DIR, 'pal', `${pal.slug}.html`));
    const { food, foodBars } = parseFood(html);
    const partnerSkill = parsePartnerSkill(html);
    const icon = parseIcon(html);
    if (food === 0)
      console.warn(`  ! no Food stat parsed for ${pal.slug}`);
    if ((index + 1) % 25 === 0)
      console.log(`  fetched ${index + 1}/${base.length}`);
    return { ...pal, food, foodBars, icon, partnerSkill } satisfies Pal;
  });

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, `${JSON.stringify(pals, null, 2)}\n`);
  console.log(`Wrote ${pals.length} pals -> ${OUT}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
