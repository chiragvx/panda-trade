import React from 'react';
import { Frame } from 'react95';
import { COLOR, TYPE } from '../tokens';

type BadgeVariant = 'exchange-nse' | 'exchange-bse' | 'status-live' | 'status-closed' |
                    'status-pending' | 'status-executed' | 'status-cancelled' | 'default' |
                    'info' | 'muted' | 'up' | 'down' | 'warning' | 'purple';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
}

// Frame variant="status" already gives the Win95 flat chip bevel + face color from
// the theme (hard rule: never override a react95 component's own border/background) —
// only the label color is tinted per semantic variant.
const VARIANT_TEXT_COLOR: Record<BadgeVariant, string> = {
  'exchange-nse':      COLOR.semantic.info,
  'exchange-bse':      COLOR.semantic.warning,
  'status-live':       COLOR.semantic.up,
  'status-closed':     COLOR.text.muted,
  'status-pending':    COLOR.semantic.warning,
  'status-executed':   COLOR.semantic.up,
  'status-cancelled':  COLOR.text.muted,
  'default':           COLOR.text.secondary,
  'info':              COLOR.semantic.info,
  'muted':             COLOR.text.muted,
  'up':                COLOR.semantic.up,
  'down':              COLOR.semantic.down,
  'warning':           COLOR.semantic.warning,
  'purple':            COLOR.semantic.purple,
};

export const Badge: React.FC<BadgeProps> = ({ label, variant = 'default' }) => (
  <Frame
    variant="status"
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      padding: '1px 0.25rem',
      fontSize: TYPE.size.xs,
      fontWeight: TYPE.weight.bold,
      letterSpacing: TYPE.letterSpacing.wide,
      color: VARIANT_TEXT_COLOR[variant],
      whiteSpace: 'nowrap',
      lineHeight: 1,
    }}
  >
    {label}
  </Frame>
);
