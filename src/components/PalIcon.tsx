import type { ReactElement } from 'react';
import type { Pal } from '@/domain/types';

interface PalIconProps {
  pal: Pal;
  size?: number;
  /** Override alt text; pass '' for a decorative icon next to a visible name. */
  alt?: string;
}

/** Circular pal icon from paldb (defaults to 64×64). Renders a placeholder when no icon. */
export function PalIcon({ pal, size = 64, alt }: PalIconProps): ReactElement {
  const dimension = { width: size, height: size };
  if (!pal.icon)
    return <span className="pal-icon pal-icon-empty" style={dimension} aria-hidden="true" />;
  return (
    <img
      className="pal-icon"
      src={pal.icon}
      alt={alt ?? pal.name}
      loading="lazy"
      width={size}
      height={size}
      style={dimension}
    />
  );
}
