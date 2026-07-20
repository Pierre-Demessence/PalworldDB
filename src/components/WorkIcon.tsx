import type { ReactElement } from 'react';
import type { WorkName } from '@/domain/works';

import { WORK_ICONS } from '@/assets/workIcons';
import { WORK_LABELS } from '@/domain/works';

interface Props {
  work: WorkName;
}

export function WorkIcon({ work }: Props): ReactElement {
  return (
    <img
      className="work-icon"
      src={WORK_ICONS[work]}
      alt=""
      title={WORK_LABELS[work]}
      width={20}
      height={20}
    />
  );
}
