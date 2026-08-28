import React from 'react';
import { Frame } from 'react95';
import { COLOR, TYPE } from '../tokens';
import { humanizeLabel } from '../textFormat';

type TagVariant = 'up' | 'down' | 'info' | 'warning' | 'muted' | 'nse' | 'bse';

// Frame variant="status" gives the flat Win95 chip bevel + face color from the theme
// (hard rule: never override a react95 component's own border/background) — only the
// label color is tinted per variant.
const VARIANT_TEXT_COLOR: Record<TagVariant, string> = {
  up:      COLOR.semantic.up,
  down:    COLOR.semantic.down,
  info:    COLOR.semantic.info,
  warning: COLOR.semantic.warning,
  muted:   COLOR.text.muted,
  nse:     '#1d4ed8',
  bse:     '#a15c00',
};

interface TagProps {
  label:    string;
  variant?: TagVariant;
  style?:   React.CSSProperties;
  onClick?: () => void;
}

/**
 * Tag — compact Win95 chip label for exchange names, order types, statuses.
 * Sharp corners, flat status-bar bevel (Frame variant="status").
 */
export const Tag: React.FC<TagProps> = ({ label, variant = 'muted', style, onClick }) => (
  <Frame
    variant="status"
    onClick={onClick}
    style={{
      display:       'inline-flex',
      alignItems:    'center',
      padding:       '1px 4px',
      fontSize:      TYPE.size.xs,
      fontWeight:    TYPE.weight.bold,
      letterSpacing: TYPE.letterSpacing.caps,
      color:         VARIANT_TEXT_COLOR[variant],
      whiteSpace:    'nowrap',
      lineHeight:    1,
      flexShrink:    0,
      ...(onClick ? { cursor: 'pointer' } : {}),
      ...style,
    }}
  >
    {humanizeLabel(label)}
  </Frame>
);
