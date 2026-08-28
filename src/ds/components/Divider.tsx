import React from 'react';
import { Separator } from 'react95';
import { COLOR } from '../tokens';

interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  tone?: 'default' | 'strong' | 'accent';
  length?: string;
  style?: React.CSSProperties;
}

/**
 * Divider — composes react95's Separator, an authentic Win95 grooved rule (fixed light/dark
 * bevel from the theme; it exposes no color prop).
 *
 * tone 'default' | 'strong' -> the real Separator, unmodified chrome. (These two tones used to
 * be two different flat shades; Separator has only one groove, so they now render identically —
 * an intentional loss of that distinction in exchange for authentic Win95 chrome.)
 * tone 'accent' -> Separator has no primitive for a solid colored rule, so this falls back to a
 * plain tinted bar per the hand-roll-as-last-resort rule.
 */
export const Divider: React.FC<DividerProps> = ({
  orientation = 'horizontal',
  tone = 'default',
  length,
  style,
}) => {
  if (tone === 'accent') {
    return (
      <div
        style={{
          flexShrink: 0,
          background: COLOR.semantic.info,
          width: orientation === 'vertical' ? '2px' : length || '100%',
          height: orientation === 'horizontal' ? '2px' : length || '100%',
          ...style,
        }}
      />
    );
  }

  return (
    <Separator
      orientation={orientation}
      size={length || '100%'}
      style={{ flexShrink: 0, ...style }}
    />
  );
};
