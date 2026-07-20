import type { ReactElement } from 'react';
import type { Pal } from '@/domain/types';
import type { WorkName } from '@/domain/works';

import { useMemo } from 'react';

import { rankWorkers } from '@/domain/bestWorker';
import { WORK_LABELS } from '@/domain/works';

import { WorkIcon } from './WorkIcon';

interface Props {
  pals: Pal[];
  work: WorkName;
  buff: boolean;
  onlyReachers: boolean;
  onSelectPal: (pal: Pal) => void;
}

export function WorkerTable({ pals, work, buff, onlyReachers, onSelectPal }: Props): ReactElement {
  const rankings = useMemo(() => rankWorkers(pals, work, buff), [pals, work, buff]);
  const rows = onlyReachers ? rankings.filter(r => r.reachesTen) : rankings;

  return (
    <table className="worker-table">
      <caption>
        Pals that can perform
        {' '}
        <WorkIcon work={work} />
        <strong>{WORK_LABELS[work]}</strong>
        , best worker first
      </caption>
      <thead>
        <tr>
          <th scope="col" className="num">#</th>
          <th scope="col">Pal</th>
          <th scope="col" className="num">Base</th>
          <th scope="col" className="num">4★</th>
          <th scope="col" className="num">Reach</th>
          <th scope="col" className="num" title="Fewest condensation stars (and pals to fuse) to reach Lv 10">To 10</th>
          <th scope="col" className="num">Food</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((ranking, index) => (
          <tr key={ranking.pal.slug} className={ranking.reachesTen ? 'reaches' : 'short'}>
            <td className="num">{index + 1}</td>
            <td>
              <button type="button" className="link-button" onClick={() => onSelectPal(ranking.pal)}>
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
            <td className="num">{ranking.baseLevel}</td>
            <td className="num">{ranking.condensedLevel}</td>
            <td className="num reach-cell">
              {ranking.reachableLevel}
              {ranking.reachesTen ? ' ✓' : ''}
            </td>
            <td className="num">
              {ranking.reachesTen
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
        {rows.length === 0 && (
          <tr>
            <td colSpan={7} className="empty">No pals reach level 10 for this job.</td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
