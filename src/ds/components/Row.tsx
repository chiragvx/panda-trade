import React from 'react';
import { COLOR, ROW_HEIGHT, BORDER } from '../tokens';

type RowDensity = 'compact' | 'default' | 'relaxed';

interface RowProps {
  density?:   RowDensity;
  selected?:  boolean;
  noBorder?:  boolean;
  onClick?:   () => void;
  className?: string;
  style?:     React.CSSProperties;
  children:   React.ReactNode;
}

/**
 * Row — universal data row.
 * Enforces the 4px-grid row heights and consistent horizontal padding.
 * compact=28px | default=32px | relaxed=36px
 */
export const Row: React.FC<RowProps> = ({
  density   = 'default',
  selected  = false,
  noBorder  = false,
  onClick,
  className,
  style,
  children,
}) => (
  <div
    className={className}
    onClick={onClick}
    onKeyDown={onClick ? (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); }
    } : undefined}
    tabIndex={onClick ? 0 : undefined}
    role={onClick ? 'button' : undefined}
    style={{
      display:    'flex',
      alignItems: 'center',
      height:     ROW_HEIGHT[density],
      minHeight:  ROW_HEIGHT[density],
      padding:    '0 12px',
      background: selected ? COLOR.interactive.selected : 'transparent',
      // COLOR.interactive.selectedText, not text.inverse — interactive.selected isn't
      // guaranteed to be dark across every theme, so neither is white-on-it; selectedText is
      // computed per-theme to whichever of black/white actually contrasts against it.
      color:      selected ? COLOR.interactive.selectedText : undefined,
      borderBottom: noBorder ? 'none' : BORDER.standard,
      cursor:     onClick ? 'pointer' : 'default',
      flexShrink: 0,
      transition: 'background 60ms linear',
      ...style,
    }}
    onMouseEnter={onClick ? (e) => {
      e.currentTarget.style.background = selected
        ? COLOR.interactive.selected
        : COLOR.interactive.hover;
    } : undefined}
    onMouseLeave={onClick ? (e) => {
      e.currentTarget.style.background = selected
        ? COLOR.interactive.selected
        : 'transparent';
    } : undefined}
  >
    {children}
  </div>
);
