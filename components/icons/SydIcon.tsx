import type { CSSProperties } from 'react';
import { SYD_ICON_BODIES, type SydIconName } from './syd-icons.ts';

export type SydIconProps = {
  name: SydIconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
};

export function SydIcon({ name, size = 14, className, style }: SydIconProps) {
  if (!Object.prototype.hasOwnProperty.call(SYD_ICON_BODIES, name)) return null;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      style={{
        display: 'inline-block',
        verticalAlign: '-0.14em',
        flexShrink: 0,
        ...style,
      }}
      dangerouslySetInnerHTML={{ __html: SYD_ICON_BODIES[name] }}
    />
  );
}

export default SydIcon;
