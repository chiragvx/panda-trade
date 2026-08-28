import React from 'react';
import { Toolbar as R95Toolbar } from 'react95';
import { COLOR, BORDER, LAYOUT } from '../tokens';

interface FilterRowProps {
  children:      React.ReactNode;
  noBorder?:     boolean;
  noBackground?: boolean;
  style?:        React.CSSProperties;
  className?:    string;
}

/**
 * FilterRow — standardized 32px filter / search bar row.
 * Used as the top control row inside widgets: expiry picker, strike filters,
 * segment controls, etc.
 *
 * Height: LAYOUT.filterH = 32px
 * Padding: 0 12px horizontal (cellPadH)
 * Gap: 8px between children
 *
 * react95's own Toolbar ships with no background/border of its own (just a
 * flex row + padding reset), so composing it here isn't overriding any of
 * its chrome — we use it as the flex-row primitive and layer this app's
 * surface/border on top via style, same as ds/components/Toolbar.tsx.
 */
export const FilterRow: React.FC<FilterRowProps> = ({
  children,
  noBorder     = false,
  noBackground = false,
  style,
  className,
}) => (
  <R95Toolbar
    noPadding
    className={className}
    style={{
      height:      LAYOUT.filterH,
      minHeight:   LAYOUT.filterH,
      padding:     '0 12px',
      gap:         '8px',
      background:  noBackground ? 'transparent' : COLOR.bg.surface,
      borderBottom: noBorder ? 'none' : BORDER.standard,
      flexShrink:  0,
      ...style,
    }}
  >
    {children}
  </R95Toolbar>
);
