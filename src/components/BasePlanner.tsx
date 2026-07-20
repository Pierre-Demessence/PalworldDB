import type { ChangeEvent, ReactElement } from 'react';
import type { PlannerConfig } from '@/domain/basePlanner';
import type { Pal } from '@/domain/types';
import type { WorkName } from '@/domain/works';

import { useMemo, useState } from 'react';

import { PalDetail } from '@/components/PalDetail';
import { WorkIcon } from '@/components/WorkIcon';
import { pals } from '@/data/pals';
import { planBase } from '@/domain/basePlanner';
import { baseEffects, workBuff } from '@/domain/partnerSkills';
import { WORK_LABELS, WORK_NAMES } from '@/domain/works';

const CATEGORY_LABELS: Record<string, string> = {
  'hunger': 'Hunger',
  'sanity': 'Sanity',
  'crop-growth': 'Crop growth',
  'crop-harvest': 'Crop harvest',
  'egg-incubation': 'Egg incubation',
  'breeding-speed': 'Breeding speed',
};

const bySlug = new Map(pals.map(pal => [pal.slug, pal]));
const utilityPals = pals.filter(pal => baseEffects(pal).some(effect => effect.category !== 'work-boost'));

/** Short human tag for a pal's partner skill, shown in the roster. */
function skillTag(pal: Pal): string {
  const buff = workBuff(pal);
  if (buff)
    return `+1 ${WORK_LABELS[buff]}`;
  const util = baseEffects(pal).find(effect => effect.category !== 'work-boost');
  return util ? CATEGORY_LABELS[util.category] ?? util.category : '—';
}

export function BasePlanner(): ReactElement {
  const [maxPals, setMaxPals] = useState(15);
  const [jobMins, setJobMins] = useState<Partial<Record<WorkName, number>>>({});
  const [placed, setPlaced] = useState<Pal[]>([]);
  const [detail, setDetail] = useState<Pal | null>(null);

  const selectedJobs = useMemo(() => WORK_NAMES.filter(work => jobMins[work] !== undefined), [jobMins]);

  const config = useMemo<PlannerConfig>(
    () => ({ maxPals, jobs: selectedJobs.map(work => ({ work, min: jobMins[work] ?? 1 })) }),
    [maxPals, jobMins, selectedJobs],
  );
  const result = useMemo(() => planBase(config, placed), [config, placed]);

  const workerPool = useMemo(() => {
    const pool = selectedJobs.length === 0
      ? pals
      : pals.filter(pal => selectedJobs.some(work => pal.work[work] >= 1));
    return [...pool].sort((a, b) => a.name.localeCompare(b.name));
  }, [selectedJobs]);

  const toggleJob = (work: WorkName): void => {
    setJobMins((prev) => {
      const next = { ...prev };
      if (next[work] === undefined)
        next[work] = 1;
      else
        delete next[work];
      return next;
    });
  };

  const setMin = (work: WorkName, min: number): void => {
    setJobMins(prev => ({ ...prev, [work]: Math.max(1, Math.min(maxPals, min)) }));
  };

  const addPal = (event: ChangeEvent<HTMLSelectElement>): void => {
    const pal = bySlug.get(event.target.value);
    if (pal)
      setPlaced(prev => [...prev, pal]);
    event.target.value = '';
  };

  const removeAt = (index: number): void => {
    setPlaced(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <>
      <header className="app-header">
        <h1>Base Planner</h1>
        <p className="subtitle">
          Pick the jobs your base needs, place pals into slots, and see food, coverage, and
          partner-skill buffs. Suitabilities assume full 4★ condensation.
        </p>

        <div className="controls">
          <label className="control">
            <span>Max pals</span>
            <input
              type="number"
              min={1}
              max={50}
              value={maxPals}
              onChange={event => setMaxPals(Math.min(50, Math.max(1, Number(event.target.value) || 1)))}
            />
          </label>
        </div>

        <div className="chips">
          {WORK_NAMES.map(work => (
            <button
              key={work}
              type="button"
              className={jobMins[work] !== undefined ? 'chip active' : 'chip'}
              aria-pressed={jobMins[work] !== undefined}
              onClick={() => toggleJob(work)}
            >
              <WorkIcon work={work} />
              {WORK_LABELS[work]}
            </button>
          ))}
        </div>

        {selectedJobs.length > 0 && (
          <div className="job-mins">
            {selectedJobs.map(work => (
              <div key={work} className="job-min">
                <WorkIcon work={work} />
                <span className="job-min-label">{WORK_LABELS[work]}</span>
                <div className="stepper">
                  <button type="button" onClick={() => setMin(work, (jobMins[work] ?? 1) - 1)} aria-label={`Fewer ${WORK_LABELS[work]}`}>−</button>
                  <span className="num">{jobMins[work]}</span>
                  <button type="button" onClick={() => setMin(work, (jobMins[work] ?? 1) + 1)} aria-label={`More ${WORK_LABELS[work]}`}>+</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </header>

      <section className="panel roster-panel">
        <div className="roster-pickers">
          <label className="control">
            <span>Add worker</span>
            <select defaultValue="" onChange={addPal}>
              <option value="" disabled>Select a pal…</option>
              {workerPool.map(pal => (
                <option key={pal.slug} value={pal.slug}>{pal.name}</option>
              ))}
            </select>
          </label>
          <label className="control">
            <span>Add utility pal</span>
            <select defaultValue="" onChange={addPal}>
              <option value="" disabled>Select a pal…</option>
              {utilityPals.map(pal => (
                <option key={pal.slug} value={pal.slug}>
                  {pal.name}
                  {' — '}
                  {skillTag(pal)}
                </option>
              ))}
            </select>
          </label>
          <span className={result.overCapacity ? 'slots over' : 'slots'}>
            {result.slotsUsed}
            {' / '}
            {maxPals}
            {' slots'}
          </span>
        </div>

        {placed.length === 0
          ? <p className="empty">No pals placed yet. Add workers or utility pals above.</p>
          : (
              <ul className="roster">
                {placed.map((pal, index) => (
                  <li key={`${pal.slug}-${index}`} className="roster-item">
                    <button type="button" className="link-button" onClick={() => setDetail(pal)}>{pal.name}</button>
                    <span className="muted">{skillTag(pal)}</span>
                    <span className="num roster-food">{pal.food}</span>
                    <button type="button" className="remove" onClick={() => removeAt(index)} aria-label={`Remove ${pal.name}`}>✕</button>
                  </li>
                ))}
              </ul>
            )}
      </section>

      <section className="panel calculator">
        <div className="summary">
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
                    % hunger)
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="calc-result">
            <div className="muted">Coverage</div>
            <div className={result.feasible && selectedJobs.length > 0 ? 'big ok' : 'big'}>
              {selectedJobs.length === 0
                ? 'No jobs selected'
                : result.feasible ? 'All jobs covered' : `${result.unmetJobs.length} job(s) short`}
            </div>
          </div>
        </div>

        {selectedJobs.length > 0 && (
          <table className="worker-table">
            <caption>Per-job coverage at Lv 10 (values are 4★ + active buffs)</caption>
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
                    {job.buffed && <span className="badge">+1</span>}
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
        )}

        {(result.overCapacity || result.unmetJobs.length > 0 || result.duplicates.length > 0) && (
          <ul className="warnings">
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
          <div className="utilities">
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

      {detail && <PalDetail pal={detail} onClose={() => setDetail(null)} />}
    </>
  );
}
