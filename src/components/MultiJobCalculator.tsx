import type { ReactElement } from 'react';
import type { Pal } from '@/domain/types';
import type { WorkName } from '@/domain/works';

import { useMemo, useState } from 'react';

import { PalDetail } from '@/components/PalDetail';
import { WorkIcon } from '@/components/WorkIcon';
import { pals } from '@/data/pals';
import { rankMultiWorkers } from '@/domain/bestWorker';
import { WORK_LABELS, WORK_NAMES } from '@/domain/works';

export function MultiJobCalculator(): ReactElement {
  const [selectedWorks, setSelectedWorks] = useState<WorkName[]>([]);
  const [buff, setBuff] = useState(true);
  const [selectedPal, setSelectedPal] = useState<Pal | null>(null);

  const rankings = useMemo(
    () => rankMultiWorkers(pals, selectedWorks, buff),
    [selectedWorks, buff],
  );

  const toggle = (work: WorkName): void => {
    setSelectedWorks(prev =>
      prev.includes(work) ? prev.filter(item => item !== work) : [...prev, work],
    );
  };

  return (
    <>
      <header className="app-header">
        <h1>Multi-Job Best Pal</h1>
        <p className="subtitle">
          Pick several jobs to find pals that can reach Lv 10 in
          {' '}
          <strong>all</strong>
          {' '}
          of them at once, ranked by lowest Food.
        </p>

        <div className="chips">
          {WORK_NAMES.map(work => (
            <button
              key={work}
              type="button"
              className={selectedWorks.includes(work) ? 'chip active' : 'chip'}
              onClick={() => toggle(work)}
            >
              <WorkIcon work={work} />
              {WORK_LABELS[work]}
            </button>
          ))}
        </div>

        <div className="controls">
          <label className="control checkbox">
            <input type="checkbox" checked={buff} onChange={event => setBuff(event.target.checked)} />
            <span>+1 base-buff pal present</span>
          </label>
          {selectedWorks.length > 0 && (
            <button type="button" className="preset" onClick={() => setSelectedWorks([])}>Clear jobs</button>
          )}
        </div>
      </header>

      <section className="panel">
        {selectedWorks.length === 0
          ? <p className="empty">Select one or more jobs above.</p>
          : (
              <table className="worker-table">
                <caption>
                  {rankings.length}
                  {' pals can do all '}
                  {selectedWorks.length}
                  {' selected jobs · green = reaches Lv 10 (values are 4★ + buff)'}
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="num">#</th>
                    <th scope="col">Pal</th>
                    {selectedWorks.map(work => (
                      <th key={work} scope="col" className="num">
                        <WorkIcon work={work} />
                      </th>
                    ))}
                    <th scope="col" className="num" title="Fewest condensation stars (and pals to fuse) to cover every selected job">To 10</th>
                    <th scope="col" className="num">Food</th>
                  </tr>
                </thead>
                <tbody>
                  {rankings.map((ranking, index) => (
                    <tr key={ranking.pal.slug} className={ranking.reachesAll ? 'reaches' : undefined}>
                      <td className="num">{index + 1}</td>
                      <td>
                        <button type="button" className="link-button" onClick={() => setSelectedPal(ranking.pal)}>
                          {ranking.pal.name}
                        </button>
                        {' '}
                        <a
                          className="ext"
                          href={`https://paldb.cc/en/${ranking.pal.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`${ranking.pal.name} on paldb`}
                        >
                          ↗
                        </a>
                      </td>
                      {ranking.cells.map(cell => (
                        <td key={cell.work} className={cell.reachesTen ? 'num hit' : 'num'}>
                          {cell.reachable}
                        </td>
                      ))}
                      <td className="num">
                        {ranking.reachesAll
                          ? (
                              <>
                                {ranking.minStars}
                                ★
                                {' '}
                                <span className="muted">
                                  (
                                  {ranking.fuseCost}
                                  )
                                </span>
                              </>
                            )
                          : '—'}
                      </td>
                      <td className="num">{ranking.pal.food}</td>
                    </tr>
                  ))}
                  {rankings.length === 0 && (
                    <tr>
                      <td colSpan={selectedWorks.length + 4} className="empty">No pal can do all selected jobs.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
      </section>

      {selectedPal && (
        <PalDetail pal={selectedPal} onClose={() => setSelectedPal(null)} />
      )}
    </>
  );
}
