import type { ReactElement } from 'react';
import type { Pal } from '@/domain/types';
import type { WorkName } from '@/domain/works';

import { useMemo } from 'react';

import { bestWorker } from '@/domain/bestWorker';
import { WORK_LABELS, WORK_NAMES } from '@/domain/works';

import { WorkIcon } from './WorkIcon';

interface Props {
  pals: Pal[];
  buff: boolean;
  selectedWork: WorkName;
  onSelect: (work: WorkName) => void;
  onSelectPal: (pal: Pal) => void;
}

export function OverviewTable({ pals, buff, selectedWork, onSelect, onSelectPal }: Props): ReactElement {
  const bestByWork = useMemo(
    () => WORK_NAMES.map(work => ({ work, best: bestWorker(pals, work, buff) })),
    [pals, buff],
  );

  return (
    <table className="overview-table">
      <caption>Best worker per job (lowest Food that reaches level 10)</caption>
      <thead>
        <tr>
          <th scope="col">Job</th>
          <th scope="col">Best Pal</th>
          <th scope="col" className="num">Reach</th>
          <th scope="col" className="num">Food</th>
        </tr>
      </thead>
      <tbody>
        {bestByWork.map(({ work, best }) => (
          <tr
            key={work}
            className={work === selectedWork ? 'selected' : undefined}
            onClick={() => onSelect(work)}
          >
            <th scope="row">
              <button type="button" className="link-button">
                <WorkIcon work={work} />
                {WORK_LABELS[work]}
              </button>
            </th>
            <td>
              {best
                ? (
                    <button
                      type="button"
                      className="link-button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelectPal(best.pal);
                      }}
                    >
                      {best.pal.name}
                    </button>
                  )
                : '—'}
            </td>
            <td className="num">{best ? best.reachableLevel : '—'}</td>
            <td className="num">{best ? best.pal.food : '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
