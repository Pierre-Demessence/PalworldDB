import type { ReactElement } from 'react';
import type { CakeType } from '@/domain/breeding';

import { useMemo, useState } from 'react';

import { estimateCakes, GRINTALE_DOUBLE_CHANCE, RANKUP_PALS } from '@/domain/breeding';

import styles from './CakeCalculator.module.css';

const STAR_PRESETS = [1, 2, 3, 4];

export function CakeCalculator(): ReactElement {
  const [palsNeeded, setPalsNeeded] = useState(48);
  const [cake, setCake] = useState<CakeType>('vegetable');
  const [grintalePresent, setGrintalePresent] = useState(true);
  const [grintaleRank, setGrintaleRank] = useState(4);

  const estimate = useMemo(
    () => estimateCakes({ palsNeeded, cake, grintalePresent, grintaleRank }),
    [palsNeeded, cake, grintalePresent, grintaleRank],
  );
  const approximate = estimate.doubleChance > 0;

  return (
    <section className={`panel ${styles.calculator}`}>
      <h2>Rank-up cake calculator</h2>
      <p className="subtitle">
        Estimate how many cakes you need to breed enough same-species pals to condense a pal.
      </p>

      <div className={styles.calcControls}>
        <label className="control">
          <span>Pals needed</span>
          <input
            type="number"
            min={0}
            value={palsNeeded}
            onChange={event => setPalsNeeded(Math.max(0, Number.parseInt(event.target.value, 10) || 0))}
          />
        </label>

        <div className={styles.presets}>
          {STAR_PRESETS.map(star => (
            <button
              key={star}
              type="button"
              className={palsNeeded === RANKUP_PALS[star] ? `${styles.preset} ${styles.active}` : styles.preset}
              onClick={() => setPalsNeeded(RANKUP_PALS[star])}
            >
              {`${star}★ · ${RANKUP_PALS[star]}`}
            </button>
          ))}
        </div>

        <label className="control">
          <span>Cake</span>
          <select value={cake} onChange={event => setCake(event.target.value as CakeType)}>
            <option value="vegetable">Vegetable Cake (2 eggs)</option>
            <option value="normal">Cake (1 egg)</option>
          </select>
        </label>

        <label className="control checkbox">
          <input
            type="checkbox"
            checked={grintalePresent}
            onChange={event => setGrintalePresent(event.target.checked)}
          />
          <span>Grintale in team</span>
        </label>

        <label className="control">
          <span>Grintale rank</span>
          <select
            value={grintaleRank}
            disabled={!grintalePresent}
            onChange={event => setGrintaleRank(Number.parseInt(event.target.value, 10))}
          >
            {GRINTALE_DOUBLE_CHANCE.map((chance, rank) => (
              <option key={rank} value={rank}>
                {`${rank}★ · ${Math.round(chance * 100)}%`}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="calc-result">
        <div className="big">
          {approximate ? '≈ ' : ''}
          {estimate.cakesNeeded}
          {' cakes'}
        </div>
        <p className="muted">
          {approximate
            ? `${estimate.eggsNeeded} eggs · ${estimate.baseEggs} × (1 + ${Math.round(estimate.doubleChance * 100)}%) = ${estimate.eggsPerCake.toFixed(2)} eggs/cake · approximate`
            : `${estimate.eggsNeeded} eggs · ${estimate.baseEggs} eggs/cake (exact)`}
        </p>
      </div>
    </section>
  );
}
