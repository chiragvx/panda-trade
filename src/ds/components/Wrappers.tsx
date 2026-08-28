import React from 'react';
import { Button, Frame } from 'react95';
import { BORDER, COLOR, MOTION, SIZE, SPACE, TYPE } from '../tokens';
import { Dot } from './Dot';
import { humanizeLabel, maybeHumanizeNode } from '../textFormat';

type WrapperTone = 'neutral' | 'accent' | 'semantic';
type WrapperSize = 'sm' | 'md' | 'lg';

const TONE_COLORS: Record<WrapperTone, { border: string; fg: string; bg: string }> = {
  neutral: {
    border: COLOR.bg.border,
    fg: COLOR.text.secondary,
    bg: COLOR.bg.elevated,
  },
  accent: {
    border: `color-mix(in srgb, ${COLOR.semantic.info} 40%, transparent)`,
    fg: COLOR.semantic.info,
    bg: `color-mix(in srgb, ${COLOR.semantic.info} 8%, transparent)`,
  },
  semantic: {
    border: `color-mix(in srgb, ${COLOR.semantic.up} 27%, transparent)`,
    fg: COLOR.semantic.up,
    bg: `color-mix(in srgb, ${COLOR.semantic.up} 8%, transparent)`,
  },
};

// Used instead of TONE_COLORS whenever a wrapper sits on top of a react95
// blue titlebar (WindowHeader) instead of the usual grey chrome — keeps icon/
// text legible against `theme.headerBackground` without touching the
// titlebar's own background/border (owned entirely by react95).
const INVERT_TONE: { border: string; fg: string; bg: string } = {
  border: 'rgba(254, 254, 254, 0.4)',
  // text.onHeader, not text.inverse — canvasTextInvert isn't guaranteed to contrast against
  // headerBackground (verified: 8/59 themes fail even a lenient 3:1 threshold there).
  fg: COLOR.text.onHeader,
  bg: 'rgba(254, 254, 254, 0.16)',
};

const BOX_SIZES: Record<WrapperSize, string> = {
  sm: SIZE.wrapper.icon,
  md: '1.5rem',
  lg: '2rem',
};

export interface IconWrapperProps {
  icon: React.ReactNode;
  tone?: WrapperTone;
  size?: WrapperSize;
  active?: boolean;
  /** Render on the light-on-blue palette used inside a react95 WindowHeader titlebar. */
  invert?: boolean;
  style?: React.CSSProperties;
}

export const IconWrapper: React.FC<IconWrapperProps> = ({
  icon,
  tone = 'neutral',
  size = 'sm',
  active = false,
  invert = false,
  style,
}) => {
  const palette = invert ? INVERT_TONE : active ? TONE_COLORS.accent : TONE_COLORS[tone];
  return (
    <div
      style={{
        width: BOX_SIZES[size],
        height: BOX_SIZES[size],
        border: `1px solid ${palette.border}`,
        background: palette.bg,
        color: palette.fg,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        transition: `border-color ${MOTION.duration.hover} ${MOTION.easing.standard}, color ${MOTION.duration.hover} ${MOTION.easing.standard}, background ${MOTION.duration.hover} ${MOTION.easing.standard}`,
        ...style,
      }}
    >
      {icon}
    </div>
  );
};

export interface LogoWrapperProps {
  src?: string;
  alt?: string;
  children?: React.ReactNode;
  tone?: WrapperTone;
  height?: string;
  /** Render on the light-on-blue palette used inside a react95 WindowHeader titlebar. */
  invert?: boolean;
  style?: React.CSSProperties;
}

export const LogoWrapper: React.FC<LogoWrapperProps> = ({
  src,
  alt = 'logo',
  children,
  tone = 'accent',
  height = SIZE.wrapper.icon,
  invert = false,
  style,
}) => {
  const palette = invert ? INVERT_TONE : TONE_COLORS[tone];
  return (
    <div
      style={{
        minHeight: height,
        padding: `0 ${SPACE[2]}`,
        border: `1px solid ${palette.border}`,
        background: palette.bg,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        ...style,
      }}
    >
      {src ? <img src={src} alt={alt} style={{ height, display: 'block', objectFit: 'contain' }} /> : children}
    </div>
  );
};

export interface HeaderStackProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  capsSubtitle?: boolean;
  align?: 'left' | 'center' | 'right';
  /** Render on the light-on-blue palette used inside a react95 WindowHeader titlebar. */
  invert?: boolean;
  style?: React.CSSProperties;
}

export const HeaderStack: React.FC<HeaderStackProps> = ({
  title,
  subtitle,
  capsSubtitle = false,
  align = 'left',
  invert = false,
  style,
}) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: align === 'left' ? 'flex-start' : align === 'center' ? 'center' : 'flex-end',
      gap: SPACE[0.5],
      minWidth: 0,
      ...style,
    }}
  >
    {/* Heading text, not tabular data — inherits ms_sans_serif from body rather than hardcoding a fontFamily. */}
    <span
      style={{
        fontSize: TYPE.size.sm,
        fontWeight: TYPE.weight.bold,
        color: invert ? COLOR.text.onHeader : COLOR.text.primary,
        lineHeight: TYPE.lineHeight.tight,
        letterSpacing: TYPE.letterSpacing.tight,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}
    >
        {maybeHumanizeNode(title)}
      </span>
    {subtitle ? (
      <span
        style={{
          fontSize: TYPE.size.xs,
          fontWeight: TYPE.weight.medium,
          color: invert ? COLOR.text.onHeader : COLOR.text.muted,
          lineHeight: TYPE.lineHeight.tight,
          letterSpacing: capsSubtitle ? TYPE.letterSpacing.wide : TYPE.letterSpacing.normal,
          textTransform: 'none',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
          {maybeHumanizeNode(subtitle)}
        </span>
    ) : null}
  </div>
);

export interface BrandLockupProps {
  icon?: React.ReactNode;
  logo?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  tone?: WrapperTone;
  active?: boolean;
  /** Render on the light-on-blue palette used inside a react95 WindowHeader titlebar. */
  invert?: boolean;
  style?: React.CSSProperties;
}

export const BrandLockup: React.FC<BrandLockupProps> = ({
  icon,
  logo,
  title,
  subtitle,
  tone = 'neutral',
  active = false,
  invert = false,
  style,
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: SPACE[3],
      minWidth: 0,
      ...style,
    }}
  >
    {logo ? <LogoWrapper tone={tone} invert={invert}>{logo}</LogoWrapper> : null}
    {!logo && icon ? <IconWrapper icon={icon} tone={tone} active={active} invert={invert} /> : null}
    <HeaderStack title={title} subtitle={subtitle} invert={invert} />
  </div>
);

export interface ActionWrapperProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: WrapperTone;
  size?: 'sm' | 'md';
  active?: boolean;
}

export const ActionWrapper = React.forwardRef<HTMLButtonElement, ActionWrapperProps>(
  ({ children, tone = 'neutral', size = 'sm', active = false, style, className, ...rest }, ref) => {
    const palette = active ? TONE_COLORS.accent : TONE_COLORS[tone];
    const box = size === 'sm' ? SIZE.wrapper.headerAction : SIZE.wrapper.headerActionLg;
    return (
      // A real react95 Button gives the icon its own raised/pressed Win95 bevel and
      // handles hover/active/disabled chrome natively — only layout (size) and icon
      // tint are set here, the button's own border/background is left untouched.
      // variant="thin" (not the default) matters here: react95's default-variant Button
      // fills its active state with a hatched dither pattern that can visually swallow a
      // small icon glyph on some themes — "thin" gives the same authentic pressed look via
      // a border/bevel change instead, with nothing drawn over the icon.
      <Button
        ref={ref}
        variant="thin"
        square
        size="sm"
        active={active}
        className={className}
        style={{
          width: box,
          height: box,
          color: palette.fg,
          flexShrink: 0,
          ...style,
        }}
        {...rest}
      >
        {children}
      </Button>
    );
  }
);

ActionWrapper.displayName = 'ActionWrapper';

interface FieldWrapperProps {
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

export const FieldWrapper: React.FC<FieldWrapperProps> = ({ prefix, suffix, children, style }) => (
  // A react95 Frame variant="field" is the real sunken Win95 text-entry well (white
  // canvas + inset bevel) — only layout is set here, its own border/background is
  // left to the component.
  <Frame
    variant="field"
    style={{
      display: 'flex',
      alignItems: 'stretch',
      width: '100%',
      minHeight: SIZE.shell.toolbar,
      ...style,
    }}
  >
    {prefix ? (
      <div style={{ display: 'inline-flex', alignItems: 'center', padding: `0 ${SPACE[3]}`, color: COLOR.text.muted }}>
        {prefix}
      </div>
    ) : null}
    <div style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 0 }}>{children}</div>
    {suffix ? (
      <div style={{ display: 'inline-flex', alignItems: 'center', padding: `0 ${SPACE[3]}`, color: COLOR.text.muted }}>
        {suffix}
      </div>
    ) : null}
  </Frame>
);

interface MetricWrapperProps {
  label: React.ReactNode;
  value: React.ReactNode;
  tone?: WrapperTone;
  inline?: boolean;
  bare?: boolean;
  style?: React.CSSProperties;
}

export const MetricWrapper: React.FC<MetricWrapperProps> = ({
  label,
  value,
  tone = 'neutral',
  inline = true,
  bare = false,
  style,
}) => {
  const palette = TONE_COLORS[tone];
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: inline ? 'row' : 'column',
        alignItems: inline ? 'center' : 'flex-start',
        gap: SPACE[2],
        minHeight: SIZE.wrapper.metric,
        padding: bare ? `0 ${SPACE[2]}` : `0 ${SPACE[3]}`,
        border: bare ? 'none' : BORDER.standard,
        background: bare ? 'transparent' : COLOR.bg.surface,
        color: palette.fg,
        ...style,
      }}
    >
      {/* Caption label, not tabular data — inherits ms_sans_serif rather than hardcoding a fontFamily. */}
      <span
        style={{
          fontSize: TYPE.size.xs,
          fontWeight: TYPE.weight.bold,
          color: COLOR.text.muted,
          letterSpacing: TYPE.letterSpacing.caps,
          whiteSpace: 'nowrap',
        }}
      >
        {maybeHumanizeNode(label)}
      </span>
      {/* The metric's actual value is numeric/tabular — keeps mono for column alignment. */}
      <span
        style={{
          fontFamily: TYPE.family.mono,
          fontSize: TYPE.size.sm,
          fontWeight: TYPE.weight.bold,
          color: COLOR.text.primary,
          whiteSpace: 'nowrap',
        }}
      >
        {maybeHumanizeNode(value)}
      </span>
    </div>
  );
};

interface StatusWrapperProps {
  label: React.ReactNode;
  tone?: 'up' | 'down' | 'warning' | 'muted' | 'accent';
  withDot?: boolean;
  bare?: boolean;
  style?: React.CSSProperties;
}

export const StatusWrapper: React.FC<StatusWrapperProps> = ({
  label,
  tone = 'muted',
  withDot = true,
  bare = false,
  style,
}) => {
  const colorMap = {
    up: COLOR.semantic.up,
    down: COLOR.semantic.down,
    warning: COLOR.semantic.warning,
    muted: COLOR.text.muted,
    accent: COLOR.semantic.info,
  };
  const color = colorMap[tone];
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: SPACE[2],
        minHeight: SIZE.wrapper.metric,
        padding: bare ? `0 ${SPACE[2]}` : `0 ${SPACE[3]}`,
        border: bare ? 'none' : BORDER.standard,
        background: bare ? 'transparent' : COLOR.bg.surface,
        ...style,
      }}
    >
      {withDot ? <Dot color={tone === 'accent' ? 'info' : (tone as any)} size={6} /> : null}
      {/* Status label, not tabular data — inherits ms_sans_serif rather than hardcoding a fontFamily. */}
      <span
        style={{
          fontSize: TYPE.size.xs,
          fontWeight: TYPE.weight.bold,
          color,
          letterSpacing: TYPE.letterSpacing.caps,
          whiteSpace: 'nowrap',
        }}
      >
        {typeof label === 'string' ? humanizeLabel(label) : label}
      </span>
    </div>
  );
};
