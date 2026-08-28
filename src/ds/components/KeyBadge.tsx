import React from 'react';
import { Frame } from 'react95';
import { COLOR, SPACE, TYPE } from '../tokens';
import { humanizeLabel } from '../textFormat';

interface KeyBadgeProps {
  keys: string;
  style?: React.CSSProperties;
}

// Frame variant="button" gives the raised Win95 bevel (light top-left / dark
// bottom-right) straight from the theme — reads naturally as a small key-cap
// without hand-rolling a box-shadow (hard rule: prefer Frame over hand-rolled CSS).
export const KeyBadge: React.FC<KeyBadgeProps> = ({ keys, style }) => (
  <Frame
    variant="button"
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: `${SPACE[0.5]} ${SPACE[2]}`,
      color: COLOR.text.muted,
      fontSize: TYPE.size.xs,
      fontWeight: TYPE.weight.bold,
      letterSpacing: TYPE.letterSpacing.caps,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {humanizeLabel(keys)}
  </Frame>
);
