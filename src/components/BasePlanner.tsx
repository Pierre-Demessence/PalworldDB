import type { DragEvent, ReactElement } from 'react';
import type { PlannerConfig } from '@/domain/basePlanner';
import type { Pal } from '@/domain/types';
import type { WorkName } from '@/domain/works';

import { useEffect, useMemo, useRef, useState } from 'react';

import { PalDetail } from '@/components/PalDetail';
import { PalIcon } from '@/components/PalIcon';
import { WorkIcon } from '@/components/WorkIcon';
import { pals } from '@/data/pals';
import { planBase } from '@/domain/basePlanner';
import { maxSuitability } from '@/domain/condensation';
import { baseEffects, workBuff } from '@/domain/partnerSkills';
import { WORK_LABELS, WORK_NAMES } from '@/domain/works';

import styles from './BasePlanner.module.css';

const CATEGORY_LABELS: Record<string, string> = {
  'hunger': 'Hunger',
  'sanity': 'Sanity',
  'crop-growth': 'Crop growth',
  'crop-harvest': 'Crop harvest',
  'egg-incubation': 'Egg incubation',
  'breeding-speed': 'Breeding speed',
};

type SortKey = WorkName | 'food';

const bySlug = new Map(pals.map(pal => [pal.slug, pal]));
const maxSuit = new Map(pals.map(pal => [pal.slug, maxSuitability(pal.work)]));
const buffPalsAll = pals.filter(pal => workBuff(pal) !== null);
const utilityPalsAll = pals
  .filter(pal => workBuff(pal) === null && baseEffects(pal).some(effect => effect.category !== 'work-boost'))
  .sort((a, b) => a.name.localeCompare(b.name));
const buffSlugs = new Set(buffPalsAll.map(pal => pal.slug));
const utilitySlugs = new Set(utilityPalsAll.map(pal => pal.slug));

/** Display suitability at 4★ (no buff), from the precomputed condensation map. */
function displayLevel(pal: Pal, work: WorkName): number {
  if (pal.work[work] < 1)
    return 0;
  return Math.min(10, maxSuit.get(pal.slug)?.[work] ?? 0);
}

/** Short human tag for a pal's partner skill. */
function skillTag(pal: Pal): string {
  const buff = workBuff(pal);
  if (buff)
    return `+1 ${WORK_LABELS[buff]}`;
  const util = baseEffects(pal).find(effect => effect.category !== 'work-boost');
  return util ? CATEGORY_LABELS[util.category] ?? util.category : '';
}

export function BasePlanner(): ReactElement {
  const [maxPals, setMaxPals] = useState(15);
  const [jobMins, setJobMins] = useState<Partial<Record<WorkName, number>>>({});
  const [placed, setPlaced] = useState<Pal[]>([]);
  const [detail, setDetail] = useState<Pal | null>(null);
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' } | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({ buffs: true, utility: true, workers: false });

  // Kept current so addPal's capacity guard is correct without forcing row rebuilds on maxPals change.
  const maxPalsRef = useRef(maxPals);
  useEffect(() => {
    maxPalsRef.current = maxPals;
  }, [maxPals]);

  const selectedJobs = useMemo(() => WORK_NAMES.filter(work => jobMins[work] !== undefined), [jobMins]);

  const config = useMemo<PlannerConfig>(
    () => ({ maxPals, jobs: selectedJobs.map(work => ({ work, min: jobMins[work] ?? 1 })) }),
    [maxPals, jobMins, selectedJobs],
  );
  const result = useMemo(() => planBase(config, placed), [config, placed]);

  const buffPals = useMemo(
    () => [...buffPalsAll].sort((a, b) => {
      const aSel = selectedJobs.includes(workBuff(a) as WorkName) ? 0 : 1;
      const bSel = selectedJobs.includes(workBuff(b) as WorkName) ? 0 : 1;
      return aSel - bSel || a.name.localeCompare(b.name);
    }),
    [selectedJobs],
  );

  const workerPals = useMemo(() => {
    if (selectedJobs.length === 0)
      return [];
    return pals
      .filter(pal => !buffSlugs.has(pal.slug) && !utilitySlugs.has(pal.slug) && selectedJobs.some(work => pal.work[work] >= 1))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [selectedJobs]);

  const buffedSet = new Set(result.buffedJobs);
  /** Stable dep: which jobs currently have an active +1 aura (changes only on placement). */
  const buffedKey = result.buffedJobs.join('|');
  /** 4★ level including the base's active +1 (from placed buff pals), capped at 10. */
  const levelOf = (pal: Pal, work: WorkName): number => {
    const base = displayLevel(pal, work);
    return base === 0 ? 0 : Math.min(10, base + (buffedSet.has(work) ? 1 : 0));
  };

  const sortGroup = (list: Pal[], groupId: string): Pal[] => {
    if (sort) {
      const value = (pal: Pal): number => (sort.key === 'food' ? pal.food : levelOf(pal, sort.key));
      const dir = sort.dir === 'desc' ? -1 : 1;
      return [...list].sort((a, b) => dir * (value(a) - value(b)) || a.name.localeCompare(b.name));
    }
    if (groupId === 'workers' && selectedJobs.length > 0) {
      const best = (pal: Pal): number => Math.max(...selectedJobs.map(work => levelOf(pal, work)));
      return [...list].sort((a, b) => best(b) - best(a) || a.name.localeCompare(b.name));
    }
    return list;
  };

  const clickSort = (key: SortKey): void => {
    setSort(prev => (prev?.key === key ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' }));
  };

  const sortArrow = (key: SortKey): string => (sort?.key === key ? (sort.dir === 'desc' ? ' ▼' : ' ▲') : '');

  const setAmount = (work: WorkName, amount: number): void => {
    setJobMins((prev) => {
      const next = { ...prev };
      const clamped = Math.min(maxPals, amount);
      if (clamped <= 0)
        delete next[work];
      else
        next[work] = clamped;
      return next;
    });
    if (Math.min(maxPals, amount) <= 0)
      setSort(prev => (prev?.key === work ? null : prev));
  };

  const addPal = (pal: Pal): void => {
    setPlaced(prev => (prev.length < maxPalsRef.current ? [...prev, pal] : prev));
  };

  const removeAt = (index: number): void => {
    setPlaced(prev => prev.filter((_, i) => i !== index));
  };

  const onSlotDrop = (event: DragEvent): void => {
    event.preventDefault();
    const pal = bySlug.get(event.dataTransfer.getData('text/plain'));
    if (pal)
      addPal(pal);
  };

  const slotCount = Math.max(maxPals, placed.length);
  const atCapacity = placed.length >= maxPals;
  const gridCols = `44px minmax(80px, 1fr) repeat(${selectedJobs.length}, 40px) 64px`;

  const groups: { id: string; title: string; pals: Pal[] }[] = [
    { id: 'buffs', title: '+1 Job buffs', pals: buffPals },
    { id: 'utility', title: 'Utility pals', pals: utilityPalsAll },
    { id: 'workers', title: 'Workers', pals: workerPals },
  ];

  const renderPalRow = (pal: Pal): ReactElement => {
    const buffJob = workBuff(pal);
    const tag = skillTag(pal);
    const title = atCapacity ? 'Base is full' : (tag ? `${pal.name} — ${tag}` : `Add ${pal.name}`);
    return (
      <div key={pal.slug} className={styles.palRow} style={{ gridTemplateColumns: gridCols }}>
        <button
          type="button"
          className={styles.palGrab}
          draggable={!atCapacity}
          onDragStart={event => event.dataTransfer.setData('text/plain', pal.slug)}
          onClick={() => addPal(pal)}
          disabled={atCapacity}
          title={title}
          aria-label={tag ? `${pal.name}, ${tag}` : pal.name}
        >
          <span className={styles.palPortrait}>
            <PalIcon pal={pal} size={36} alt="" />
            {buffJob && <span className={styles.palBadge}><WorkIcon work={buffJob} /></span>}
          </span>
        </button>
        <span className={styles.tagCell} />
        {selectedJobs.map((work) => {
          const value = levelOf(pal, work);
          return (
            <span key={work} className={value >= 10 ? `${styles.lvl} ${styles.hit}` : styles.lvl}>{value > 0 ? value : '·'}</span>
          );
        })}
        <span className={styles.food}>{pal.food}</span>
      </div>
    );
  };

  // Row elements are memoized so collapsing/expanding one group does not force React
  // to re-reconcile the other groups' rows (the Workers group can hold ~77 rows).
  const rowsByGroup = useMemo<Record<string, ReactElement[]>>(() => ({
    buffs: sortGroup(buffPals, 'buffs').map(pal => renderPalRow(pal)),
    utility: sortGroup(utilityPalsAll, 'utility').map(pal => renderPalRow(pal)),
    workers: sortGroup(workerPals, 'workers').map(pal => renderPalRow(pal)),
  }), [buffPals, workerPals, sort, buffedKey, atCapacity, selectedJobs]);

  return (
    <>
      <header className="app-header">
        <h1>Base Planner</h1>
        <p className="subtitle">
          Set how many workers each job needs, then drag pals into the slots. Coverage assumes full
          4★ condensation; the +1 job buffs apply only when that buff pal is placed.
        </p>
      </header>

      <div className={styles.plannerLayout}>
        <section className={`panel ${styles.palList}`}>
          <div className={styles.palHead} style={{ gridTemplateColumns: gridCols }}>
            <span aria-hidden="true" />
            <span aria-hidden="true" />
            {selectedJobs.map(work => (
              <button key={work} type="button" className={styles.sortBtn} onClick={() => clickSort(work)} aria-label={`Sort by ${WORK_LABELS[work]}`} title={`Sort by ${WORK_LABELS[work]}`}>
                <WorkIcon work={work} />
                {sortArrow(work)}
              </button>
            ))}
            <button type="button" className={styles.sortBtn} onClick={() => clickSort('food')} title="Sort by Food">
              Food
              {sortArrow('food')}
            </button>
          </div>
          {groups.map(group => (
            <div className="pal-group" key={group.id}>
              <button type="button" className={styles.groupHead} onClick={() => setCollapsed(prev => ({ ...prev, [group.id]: !prev[group.id] }))}>
                {collapsed[group.id] ? '▸' : '▾'}
                {' '}
                {group.title}
                {' '}
                <span className="muted">
                  (
                  {group.pals.length}
                  )
                </span>
              </button>
              {!collapsed[group.id] && (
                group.id === 'workers' && selectedJobs.length === 0
                  ? <p className="empty">Set a job amount to list workers.</p>
                  : <div className={styles.palRows}>{rowsByGroup[group.id]}</div>
              )}
            </div>
          ))}
        </section>

        <aside className="planner-side">
          <div className={styles.workNeeded}>
            {WORK_NAMES.map((work) => {
              const amount = jobMins[work] ?? 0;
              return (
                <div key={work} className={amount > 0 ? `${styles.wnCell} ${styles.active}` : styles.wnCell}>
                  <WorkIcon work={work} />
                  <span className={styles.wnLabel}>{WORK_LABELS[work]}</span>
                  <div className={styles.stepper}>
                    <button type="button" onClick={() => setAmount(work, amount - 1)} aria-label={`Fewer ${WORK_LABELS[work]}`}>−</button>
                    <span className="num">{amount}</span>
                    <button type="button" onClick={() => setAmount(work, amount + 1)} aria-label={`More ${WORK_LABELS[work]}`}>+</button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className={styles.slotsHead}>
            <span>Slots</span>
            <div className={styles.stepper}>
              <button type="button" onClick={() => setMaxPals(prev => Math.max(1, prev - 1))} aria-label="Fewer slots">−</button>
              <span className={result.overCapacity ? `num ${styles.over}` : 'num'}>
                {result.slotsUsed}
                {' / '}
                {maxPals}
              </span>
              <button type="button" onClick={() => setMaxPals(prev => Math.min(50, prev + 1))} aria-label="More slots">+</button>
            </div>
          </div>

          <div className={styles.slots} onDragOver={event => event.preventDefault()} onDrop={onSlotDrop}>
            {Array.from({ length: slotCount }, (_, index) => {
              const pal = placed[index];
              if (!pal)
                return <div key={`empty-${index}`} className={`${styles.slot} ${styles.slotEmpty}`}><span aria-hidden="true">+</span></div>;
              return (
                <div key={`${pal.slug}-${index}`} className={index >= maxPals ? `${styles.slot} ${styles.slotOver}` : styles.slot}>
                  <button type="button" className={styles.slotPal} onClick={() => setDetail(pal)} title={pal.name}>
                    <PalIcon pal={pal} size={64} />
                  </button>
                  <button type="button" className={styles.slotRemove} onClick={() => removeAt(index)} aria-label={`Remove ${pal.name}`}>✕</button>
                </div>
              );
            })}
          </div>

          <div className={styles.summary}>
            <div className="calc-result">
              <div className="muted">Food (raw → adjusted)</div>
              <div className="big">
                {result.rawFood}
                {result.hungerReductionPct > 0 && (
                  <>
                    {' → '}
                    {result.adjustedFood}
                    <span className="muted">
                      {' (−'}
                      {result.hungerReductionPct}
                      %)
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="calc-result">
              <div className="muted">Coverage</div>
              <div className={result.feasible && selectedJobs.length > 0 ? `big ${styles.ok}` : 'big'}>
                {selectedJobs.length === 0
                  ? 'No jobs'
                  : result.feasible ? 'All covered' : `${result.unmetJobs.length} short`}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {selectedJobs.length > 0 && (
        <section className={`panel ${styles.results}`}>
          <table className="worker-table">
            <caption>Per-job coverage at Lv 10 (4★ + active buffs)</caption>
            <thead>
              <tr>
                <th scope="col">Job</th>
                <th scope="col" className="num" title="Minimum pals wanted at Lv 10">Min</th>
                <th scope="col" className="num" title="Placed pals reaching Lv 10">Reach</th>
                <th scope="col" className="num" title="Placed pals able to do this job">Can do</th>
                <th scope="col" className="num">Avg</th>
                <th scope="col" className="num" title="Distinct pals assignable (one job per pal)">Assign</th>
                <th scope="col">OK</th>
              </tr>
            </thead>
            <tbody>
              {result.jobs.map(job => (
                <tr key={job.work} className={job.feasible ? 'reaches' : undefined}>
                  <td>
                    <WorkIcon work={job.work} />
                    {WORK_LABELS[job.work]}
                    {job.buffed && <span className={styles.badge}>+1</span>}
                  </td>
                  <td className="num">{job.min}</td>
                  <td className="num">{job.reachers}</td>
                  <td className="num">{job.contributors}</td>
                  <td className="num">{job.average ? job.average.toFixed(1) : '—'}</td>
                  <td className="num">{job.assigned}</td>
                  <td
                    className={job.feasible ? 'hit' : 'bad'}
                    title={job.feasible ? 'Met' : job.meetsMinNaive ? 'Short — reachers overlap other jobs (one job per pal)' : 'Short'}
                  >
                    {job.feasible ? '✓' : '✗'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {(result.overCapacity || result.unmetJobs.length > 0 || result.duplicates.length > 0) && (
            <ul className={styles.warnings}>
              {result.overCapacity && (
                <li>
                  Roster has
                  {' '}
                  {result.slotsUsed}
                  {' pals but max is '}
                  {maxPals}
                  .
                </li>
              )}
              {result.unmetJobs.length > 0 && (
                <li>
                  Not enough distinct Lv-10 pals for:
                  {' '}
                  {result.unmetJobs.map(work => WORK_LABELS[work]).join(', ')}
                  .
                </li>
              )}
              {result.duplicates.map(dup => (
                <li key={dup.skillName}>
                  “
                  {dup.skillName}
                  ” is on
                  {' '}
                  {dup.count}
                  {' pals but does not stack — '}
                  {dup.count - 1}
                  {' wasted.'}
                </li>
              ))}
            </ul>
          )}

          {result.utilities.length > 0 && (
            <div className={styles.utilities}>
              <h3>Active utility buffs</h3>
              <ul>
                {result.utilities.map((util, index) => (
                  <li key={`${util.skillName}-${util.category}-${index}`}>
                    <strong>{CATEGORY_LABELS[util.category] ?? util.category}</strong>
                    {': '}
                    {util.value > 0 ? `+${util.value}` : util.value}
                    % (
                    {util.palName}
                    )
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {detail && <PalDetail pal={detail} onClose={() => setDetail(null)} />}
    </>
  );
}
