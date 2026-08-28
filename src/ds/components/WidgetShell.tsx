import React from 'react';
import { COLOR } from '../tokens';
import { Toolbar } from './Toolbar';

// COLOR.bg.base is the desktop background (react95 `desktopBackground`) — correct for
// the outermost app page, but wrong for a widget's own content well. Widget content
// (tables, feeds, charts) sits on react95 `canvas` by default, same as a real Win95
// app's client area below its toolbar — COLOR.bg.canvas tracks that live per-theme.
const VARIANT_BG: Record<'base' | 'surface' | 'elevated', string> = {
  base: COLOR.bg.canvas,
  surface: COLOR.bg.surface,
  elevated: COLOR.bg.elevated,
};

interface WidgetShellProps {
  children: React.ReactNode;
  variant?: 'base' | 'surface' | 'elevated';
  className?: string;
  style?: React.CSSProperties;
}

export const WidgetShell: React.FC<WidgetShellProps> & {
  Toolbar: typeof Toolbar;
} = ({ children, variant = 'base', className, style }) => (
  <div
    className={className}
    style={{
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      background: VARIANT_BG[variant],
      // No hardcoded fontFamily here: this wraps arbitrary widget chrome (labels,
      // headings, buttons), which should inherit ms_sans_serif from <body>. Numeric/
      // tabular cells set TYPE.family.mono themselves at the point of use.
      overflow: 'hidden',
      minHeight: 0,
      ...style,
    }}
  >
    {children}
  </div>
);

WidgetShell.Toolbar = Toolbar;
