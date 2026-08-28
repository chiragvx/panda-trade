import React from 'react';
import { Button } from 'react95';
import { COLOR, SPACE } from '../tokens';
import { humanizeLabel } from '../textFormat';

interface Option {
  label: string;
  value: string;
  icon?: React.ReactNode;
}

interface SegmentedControlProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  size?: 'xs' | 'sm';
  className?: string;
  style?: React.CSSProperties;
}

// react95 Sizes are 'sm' | 'md' | 'lg' — map our compact external sizes onto
// the two smallest so callers asking for 'xs' still get a tighter row.
const R95_SIZE: Record<'xs' | 'sm', 'sm' | 'md'> = {
  xs: 'sm',
  sm: 'md',
};

export const SegmentedControl: React.FC<SegmentedControlProps> = ({
  options,
  value,
  onChange,
  size = 'xs',
  className,
  style,
}) => {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        gap: SPACE[0.5],
        ...style,
      }}
    >
      {options.map((opt) => {
        const isActive = value === opt.value;
        return (
          <Button
            key={opt.value}
            variant="thin"
            active={isActive}
            size={R95_SIZE[size]}
            onClick={() => onChange(opt.value)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: SPACE[1],
              // Text tint only — the pressed-bevel state stays react95's own. variant="thin" is
              // required here, not cosmetic: the default variant fills active buttons with a
              // hatched dither pattern (react95's own Button.js — createHatchedBackground) that
              // reads fine for a plain icon but makes multi-character labels like these
              // unreadable. "thin" gives the same authentic pressed look via a border/bevel
              // change instead, with no pattern drawn over the text.
              //
              // COLOR.semantic.info, not COLOR.interactive.selected: "thin" variant keeps the
              // SAME material-colored face for both active and inactive (only the border changes
              // to show the pressed state) — interactive.selected is tuned to be legible as a
              // *background* (paired with text.inverse elsewhere, e.g. Row.tsx), not as text
              // against material, and on themes where the two are close in tone (verified: this
              // was reported low-contrast on multiple themes, e.g. active text nearly invisible
              // against its own button face) it reads as barely-there. semantic.info is
              // contrast-checked against material specifically (see getSemanticColors in
              // src/react95/themes.ts), so it stays legible everywhere.
              color: isActive ? COLOR.semantic.info : COLOR.text.muted,
            }}
          >
            {opt.icon}
            {humanizeLabel(opt.label)}
          </Button>
        );
      })}
    </div>
  );
};
