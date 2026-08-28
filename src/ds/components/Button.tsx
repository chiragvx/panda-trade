import React from 'react';
import { Button as R95Button, Hourglass } from 'react95';
import { COLOR, SPACE, TYPE } from '../tokens';
import { humanizeLabel } from '../textFormat';

type ButtonVariant = 'ghost' | 'filled' | 'accent' | 'buy' | 'sell' | 'danger' | 'primary' | 'secondary' | 'outline';
type ButtonSize = 'xs' | 'sm' | 'md';

interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
  title?: string;
  style?: React.CSSProperties;
  className?: string;
  loading?: boolean;
}

// react95 Button only ships 3 heights (sm=28 / md=36 / lg=44). Ours had xs=28 / sm=32 / md=36 —
// xs and (old) md land on exact react95 matches, so the tiers are shifted up one notch rather
// than collapsed, preserving 3 visually distinct sizes.
const R95_SIZE: Record<ButtonSize, 'sm' | 'md' | 'lg'> = { xs: 'sm', sm: 'md', md: 'lg' };

const FONT_SIZE: Record<ButtonSize, string> = { xs: TYPE.size.xs, sm: TYPE.size.sm, md: TYPE.size.md };

// Bevel/emphasis comes ONLY from react95's own `variant`/`primary` props (its real chrome) —
// never hand-rolled. Semantic meaning (buy/sell/danger/accent) is carried purely by text
// color, per the migration contract: react95 Button chrome itself must stay unmodified.
const VARIANT_CONFIG: Record<ButtonVariant, { variant95: 'default' | 'flat' | 'thin' | 'raised'; primary?: boolean; color?: string }> = {
  // 'thin' = invisible border until hover/focus/active — the closest react95 analog to a ghost button.
  ghost: { variant95: 'thin' },
  filled: { variant95: 'default' },
  // 'primary' adds react95's own inset "default action" outline — used for both our old
  // `primary` and `accent` variants, with accent additionally tinted the Win95 title-bar blue.
  primary: { variant95: 'default', primary: true },
  accent: { variant95: 'default', primary: true, color: COLOR.semantic.info },
  buy: { variant95: 'default', color: COLOR.semantic.up },
  sell: { variant95: 'default', color: COLOR.semantic.down },
  danger: { variant95: 'default', primary: true, color: COLOR.semantic.down },
  // 'flat' = react95's 2D low-emphasis chrome, for our two lowest-emphasis variants.
  secondary: { variant95: 'flat', color: COLOR.text.secondary },
  outline: { variant95: 'flat', color: COLOR.text.muted },
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'ghost',
  size = 'sm',
  disabled,
  onClick,
  children,
  title,
  style,
  className,
  loading,
}) => {
  const renderedChildren = typeof children === 'string' ? humanizeLabel(children) : children;
  const cfg = VARIANT_CONFIG[variant] ?? VARIANT_CONFIG.ghost;

  return (
    <R95Button
      title={title}
      disabled={disabled}
      onClick={onClick}
      variant={cfg.variant95}
      primary={cfg.primary}
      size={R95_SIZE[size]}
      className={className}
      style={{
        fontSize: FONT_SIZE[size],
        color: cfg.color,
        cursor: loading ? 'wait' : undefined,
        opacity: loading ? 0.75 : undefined,
        ...style,
      }}
    >
      {loading ? (
        <Hourglass size={size === 'xs' ? 10 : 12} style={{ marginRight: children ? SPACE[2] : 0, flexShrink: 0 }} />
      ) : null}
      {renderedChildren}
    </R95Button>
  );
};
