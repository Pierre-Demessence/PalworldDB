import type { ReactElement } from 'react';
import type { WorkName } from '@/domain/works';

import { useEffect, useRef, useState } from 'react';

import { WORK_LABELS, WORK_NAMES } from '@/domain/works';

import { WorkIcon } from './WorkIcon';

interface Props {
  value: WorkName;
  onChange: (work: WorkName) => void;
}

export function WorkSelect({ value, onChange }: Props): ReactElement {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open)
      return;
    const onDocClick = (event: MouseEvent): void => {
      if (ref.current && !ref.current.contains(event.target as Node))
        setOpen(false);
    };
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape')
        setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="work-select" ref={ref}>
      <button
        type="button"
        className="work-select-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(isOpen => !isOpen)}
      >
        <WorkIcon work={value} />
        {WORK_LABELS[value]}
        <span className="caret">▾</span>
      </button>
      {open && (
        <ul className="work-select-list" role="listbox">
          {WORK_NAMES.map(work => (
            <li key={work} role="option" aria-selected={work === value}>
              <button
                type="button"
                className={work === value ? 'active' : undefined}
                onClick={() => {
                  onChange(work);
                  setOpen(false);
                }}
              >
                <WorkIcon work={work} />
                {WORK_LABELS[work]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
