import type { ReactElement } from 'react';
import type { Pal } from '@/domain/types';

import { PalIcon } from './PalIcon';
import styles from './PalNameCell.module.css';

interface Props {
  pal: Pal;
  onSelect: (pal: Pal) => void;
  /** Show the external paldb link (default true). */
  ext?: boolean;
}

/** A pal's icon + name (opens its detail) + optional paldb link, for table cells. */
export function PalNameCell({ pal, onSelect, ext = true }: Props): ReactElement {
  return (
    <span className={styles.palName}>
      <PalIcon pal={pal} size={24} alt="" />
      <button
        type="button"
        className="link-button"
        onClick={(event) => {
          event.stopPropagation();
          onSelect(pal);
        }}
      >
        {pal.name}
      </button>
      {ext && (
        <a
          className="ext"
          href={`https://paldb.cc/en/${pal.slug}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`${pal.name} on paldb`}
        >
          ↗
        </a>
      )}
    </span>
  );
}
