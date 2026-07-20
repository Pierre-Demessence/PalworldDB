import type { ReactElement } from 'react';
import type { Pal } from '@/domain/types';
import type { WorkName } from '@/domain/works';

import { useState } from 'react';

import { OverviewTable } from '@/components/OverviewTable';
import { PalDetail } from '@/components/PalDetail';
import { WorkerTable } from '@/components/WorkerTable';
import { pals } from '@/data/pals';
import { WORK_LABELS, WORK_NAMES } from '@/domain/works';

export function App(): ReactElement {
  const [selectedWork, setSelectedWork] = useState<WorkName>('Mining');
  const [buff, setBuff] = useState(true);
  const [onlyReachers, setOnlyReachers] = useState(false);
  const [selectedPal, setSelectedPal] = useState<Pal | null>(null);

  return (
    <main className="app">
      <header className="app-header">
        <h1>PalworldDB — Best Worker Calculator</h1>
        <p className="subtitle">
          Which pals can reach Work Suitability Lv 10 (via full condensation) and eat the least.
          {' '}
          Data scraped from
          {' '}
          <a href="https://paldb.cc" target="_blank" rel="noreferrer">paldb.cc</a>
          {' '}
          (
          {pals.length}
          {' '}
          pals).
        </p>

        <div className="controls">
          <label className="control">
            <span>Job</span>
            <select
              value={selectedWork}
              onChange={event => setSelectedWork(event.target.value as WorkName)}
            >
              {WORK_NAMES.map(work => (
                <option key={work} value={work}>{WORK_LABELS[work]}</option>
              ))}
            </select>
          </label>

          <label className="control checkbox">
            <input
              type="checkbox"
              checked={buff}
              onChange={event => setBuff(event.target.checked)}
            />
            <span>+1 base-buff pal present</span>
          </label>

          <label className="control checkbox">
            <input
              type="checkbox"
              checked={onlyReachers}
              onChange={event => setOnlyReachers(event.target.checked)}
            />
            <span>Only show pals that reach 10</span>
          </label>
        </div>
      </header>

      <div className="layout">
        <section className="panel">
          <OverviewTable
            pals={pals}
            buff={buff}
            selectedWork={selectedWork}
            onSelect={setSelectedWork}
            onSelectPal={setSelectedPal}
          />
        </section>

        <section className="panel">
          <WorkerTable
            pals={pals}
            work={selectedWork}
            buff={buff}
            onlyReachers={onlyReachers}
            onSelectPal={setSelectedPal}
          />
        </section>
      </div>

      {selectedPal && (
        <PalDetail pal={selectedPal} onClose={() => setSelectedPal(null)} />
      )}
    </main>
  );
}
