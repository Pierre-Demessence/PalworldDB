import type { ReactElement } from 'react';
import type { Pal } from '@/domain/types';

import { useMemo, useState } from 'react';

import { PalDetail } from '@/components/PalDetail';
import { pals } from '@/data/pals';
import { rankOverall } from '@/domain/bestWorker';

export function OverallCalculator(): ReactElement {
  const [buff, setBuff] = useState(true);
  const [selectedPal, setSelectedPal] = useState<Pal | null>(null);

  const rankings = useMemo(() => rankOverall(pals, buff), [buff]);

  return (
    <>
      <header className="app-header">
        <h1>Best Overall Pal</h1>
        <p className="subtitle">
          Every pal ranked by total work capability — the sum of its suitabilities at full
          condensation, each capped at 10. Ties break on lowest Food, then fewest stars.
        </p>

        <div className="controls">
          <label className="control checkbox">
            <input type="checkbox" checked={buff} onChange={event => setBuff(event.target.checked)} />
            <span>+1 base-buff pal present</span>
          </label>
        </div>
      </header>

      <section className="panel">
        <table className="worker-table">
          <caption>Total work suitability (max 120), best all-rounder first</caption>
          <thead>
            <tr>
              <th scope="col" className="num">#</th>
              <th scope="col">Pal</th>
              <th scope="col" className="num">Score</th>
              <th scope="col" className="num" title="Fewest condensation stars (and pals to fuse) to reach this score">To max</th>
              <th scope="col" className="num">Food</th>
            </tr>
          </thead>
          <tbody>
            {rankings.map((ranking, index) => (
              <tr key={ranking.pal.slug}>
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
                <td className="num">{ranking.score}</td>
                <td className="num">
                  {ranking.minStars}
                  ★
                  {' '}
                  <span className="muted">
                    (
                    {ranking.fuseCost}
                    )
                  </span>
                </td>
                <td className="num">{ranking.pal.food}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {selectedPal && (
        <PalDetail pal={selectedPal} onClose={() => setSelectedPal(null)} />
      )}
    </>
  );
}
