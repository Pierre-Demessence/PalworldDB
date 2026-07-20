import type { ReactElement } from 'react';
import type { Pal } from '@/domain/types';

import { useEffect, useMemo } from 'react';

import { condensationPath, suitabilitiesByRank } from '@/domain/condensation';
import { WORK_LABELS, WORK_NAMES } from '@/domain/works';

import styles from './PalDetail.module.css';
import { PalIcon } from './PalIcon';
import { WorkIcon } from './WorkIcon';

interface Props {
  pal: Pal;
  onClose: () => void;
}

const STAR_LABELS = ['0★', '1★', '2★', '3★', '4★'];

export function PalDetail({ pal, onClose }: Props): ReactElement {
  const ranks = useMemo(() => suitabilitiesByRank(pal.work), [pal]);
  const path = useMemo(() => condensationPath(pal.work), [pal]);
  const ownedWorks = useMemo(() => WORK_NAMES.filter(work => pal.work[work] >= 1), [pal]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape')
        onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label={`${pal.name} details`}
        onClick={event => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <div className={styles.modalTitle}>
            <PalIcon pal={pal} size={48} alt="" />
            <h2>
              {pal.name}
              {pal.dex ? <span className="muted">{` #${pal.dex}`}</span> : null}
            </h2>
          </div>
          <button type="button" className={styles.close} aria-label="Close" onClick={onClose}>×</button>
        </header>

        <p className={styles.modalMeta}>
          {pal.elements.join(' / ') || 'No element'}
          {' · Food '}
          {pal.food}
          {' · '}
          {pal.foodBars}
          {' food bars · '}
          <a href={`https://paldb.cc/en/${pal.slug}`} target="_blank" rel="noreferrer">paldb ↗</a>
        </p>

        {ownedWorks.length === 0
          ? <p className="empty">This pal has no work suitabilities.</p>
          : (
              <table className={styles.rankTable}>
                <caption>Work suitability by condensation rank</caption>
                <thead>
                  <tr>
                    <th scope="col">Work</th>
                    {STAR_LABELS.map(label => (
                      <th key={label} scope="col" className="num">{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ownedWorks.map(work => (
                    <tr key={work}>
                      <th scope="row">
                        <WorkIcon work={work} />
                        {WORK_LABELS[work]}
                      </th>
                      {ranks.map((rank, star) => (
                        <td key={STAR_LABELS[star]} className={rank[work] >= 10 ? `num ${styles.hit}` : 'num'}>
                          {rank[work]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

        {path.length > 0 && (
          <div className={styles.path}>
            <h3>Condensation path</h3>
            <ul>
              {path.map(gain => (
                <li key={gain.star}>
                  <strong>{`${gain.star}★`}</strong>
                  {' '}
                  {gain.star === 4 ? '+1 to all: ' : ''}
                  {gain.works.map((work, index) => (
                    <span key={work} className={styles.pathWork}>
                      {index > 0 ? ', ' : ''}
                      <WorkIcon work={work} />
                      {WORK_LABELS[work]}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
            <p className="muted">Raw condensation values; the +1 base-buff toggle adds one more.</p>
          </div>
        )}
      </div>
    </div>
  );
}
