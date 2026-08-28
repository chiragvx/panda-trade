import React from 'react';
import { Window, WindowHeader, WindowContent } from 'react95';
import { BORDER, COLOR, LAYOUT, SPACE, Z } from '../tokens';
import { HeaderMode } from '../../widgets/types';
import { BrandLockup } from './Wrappers';

const TONE_ACCENT: Record<string, string | undefined> = {
  accent: COLOR.semantic.info,
  semantic: COLOR.semantic.up,
  neutral: undefined,
};

// COLOR.bg.base is the desktop background (react95 `desktopBackground`) — correct for
// the outermost app page (see PageShell below), but wrong for an individual panel's own
// content well. Panel content (tables, feeds, charts) sits on react95 `canvas` by
// default, same as WidgetShell — COLOR.bg.canvas tracks that live per-theme.
const PANEL_BG: Record<'base' | 'surface' | 'elevated', string> = {
  base: COLOR.bg.canvas,
  surface: COLOR.bg.surface,
  elevated: COLOR.bg.elevated,
};

interface BaseShellProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

interface HeaderContentProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  logo?: React.ReactNode;
  tone?: 'neutral' | 'accent' | 'semantic';
  headerMode?: HeaderMode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  headerStyle?: React.CSSProperties;
}

const HeaderContent: React.FC<HeaderContentProps> = ({
  title,
  subtitle,
  icon,
  logo,
  tone = 'neutral',
  headerMode = 'stacked',
  actions,
  meta,
  headerStyle,
}) => {
  if (headerMode === 'hidden') return null;

  const modeHeight = headerMode === 'minimal' ? LAYOUT.toolbarH : LAYOUT.widgetHeaderH;
  const accentColor = TONE_ACCENT[tone];

  return (
    <div
      style={{
        minHeight: modeHeight,
        height: modeHeight,
        padding: `0 ${LAYOUT.cellPadH}`,
        borderBottom: BORDER.standard,
        background: COLOR.bg.surface,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: SPACE[2],
        flexShrink: 0,
        ...headerStyle,
      }}
    >
      <BrandLockup
        icon={icon}
        logo={logo}
        title={title}
        subtitle={headerMode === 'minimal' ? undefined : subtitle}
        tone={tone}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[1], minWidth: 0 }}>
        {meta}
        {actions}
      </div>
    </div>
  );
};

interface PanelShellProps extends BaseShellProps, HeaderContentProps {
  variant?: 'base' | 'surface' | 'elevated';
}

export const PanelShell: React.FC<PanelShellProps> = ({
  children,
  variant = 'base',
  title,
  subtitle,
  icon,
  logo,
  tone = 'neutral',
  headerMode = 'stacked',
  actions,
  meta,
  headerStyle,
  className,
  style,
}) => (
  <div
    className={className}
    style={{
      height: '100%',
      width: '100%',
      background: PANEL_BG[variant],
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      ...style,
    }}
  >
    <HeaderContent
      title={title}
      subtitle={subtitle}
      icon={icon}
      logo={logo}
      tone={tone}
      headerMode={headerMode}
      actions={actions}
      meta={meta}
      headerStyle={headerStyle}
    />
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: PANEL_BG[variant] }}>
      {children}
    </div>
  </div>
);

interface PageShellProps extends BaseShellProps, HeaderContentProps {
  footer?: React.ReactNode;
  fullViewport?: boolean;
}

export const PageShell: React.FC<PageShellProps> = ({
  children,
  title,
  subtitle,
  icon,
  logo,
  tone = 'accent',
  headerMode = 'stacked',
  actions,
  meta,
  headerStyle,
  footer,
  fullViewport = true,
  className,
  style,
}) => (
  <div
    className={className}
    style={{
      minHeight: fullViewport ? '100vh' : '100%',
      height: fullViewport ? 'auto' : '100%',
      width: '100%',
      background: COLOR.bg.base,
      display: 'flex',
      flexDirection: 'column',
      ...style,
    }}
  >
    <HeaderContent
      title={title}
      subtitle={subtitle}
      icon={icon}
      logo={logo}
      tone={tone}
      headerMode={headerMode}
      actions={actions}
      meta={meta}
      headerStyle={headerStyle}
    />
    <div style={{ flex: 1, minHeight: 0, padding: LAYOUT.pagePad, display: 'flex', flexDirection: 'column' }}>{children}</div>
    {footer ? <div style={{ borderTop: BORDER.standard, minHeight: '2rem', padding: `0 ${LAYOUT.pagePad}`, display: 'flex', alignItems: 'center' }}>{footer}</div> : null}
  </div>
);

interface ModalShellProps extends BaseShellProps, HeaderContentProps {
  footer?: React.ReactNode;
  width?: string;
  height?: string;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  children,
  title,
  subtitle,
  icon,
  logo,
  tone = 'accent',
  headerMode = 'stacked',
  actions,
  meta,
  headerStyle,
  footer,
  width = '50rem',
  height = '31.25rem',
  style,
  className,
}) => {
  const showHeader = headerMode !== 'hidden';
  const modeHeight = headerMode === 'minimal' ? LAYOUT.toolbarH : LAYOUT.widgetHeaderH;
  return (
    // The real react95 Window + WindowHeader + WindowContent chrome — an actual
    // titled Win95 dialog. Only layout (width/height/flex/padding) is set below;
    // the raised window bevel, the blue titlebar fill, and the sunken/etc. chrome
    // all come from react95 itself, untouched.
    <Window
      className={className}
      style={{
        width,
        height,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        ...style,
      }}
    >
      {showHeader ? (
        <WindowHeader
          style={{
            minHeight: modeHeight,
            height: modeHeight,
            lineHeight: 'normal',
            padding: `0 ${LAYOUT.cellPadH}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: SPACE[2],
            flexShrink: 0,
            ...headerStyle,
          }}
        >
          {/* Win95 titlebars are always the same blue-on-white regardless of semantic
              tone, so the title/icon are always rendered inverted here (`tone` still
              flows through in case a future header treatment wants it). */}
          <BrandLockup
            icon={icon}
            logo={logo}
            title={title}
            subtitle={headerMode === 'minimal' ? undefined : subtitle}
            tone={tone}
            invert
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[1], minWidth: 0 }}>
            {meta}
            {actions}
          </div>
        </WindowHeader>
      ) : null}
      <WindowContent
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
        }}
      >
        <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: LAYOUT.pagePad }}>{children}</div>
        {footer ? (
          <div style={{ minHeight: '2.5rem', borderTop: BORDER.standard, padding: `0 ${LAYOUT.pagePad}`, display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            {footer}
          </div>
        ) : null}
      </WindowContent>
    </Window>
  );
};

interface OverlayShellProps extends BaseShellProps {
  onClick?: () => void;
}

export const OverlayShell: React.FC<OverlayShellProps> = ({ children, onClick, className, style }) => (
  <div
    className={className}
    onClick={onClick}
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: Z.modal,
      background: 'rgba(5,5,5,0.88)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: LAYOUT.pagePad,
      ...style,
    }}
  >
    {children}
  </div>
);

interface CommandSurfaceProps extends BaseShellProps {
  header?: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
  /** Titlebar text — CommandSurface backs the Ctrl+K command palette by default. */
  title?: React.ReactNode;
}

export const CommandSurface: React.FC<CommandSurfaceProps> = ({
  children,
  header,
  footer,
  width = '31.25rem',
  title = 'Command Palette',
  className,
  style,
}) => (
  // Same real Window + WindowHeader + WindowContent treatment as ModalShell — the
  // command palette is a floating Win95 dialog too. Only layout is set here.
  <Window
    className={className}
    style={{
      width,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      ...style,
    }}
  >
    <WindowHeader style={{ flexShrink: 0 }}>{title}</WindowHeader>
    <WindowContent
      style={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        padding: 0,
        overflow: 'hidden',
      }}
    >
      {header ? <div style={{ borderBottom: BORDER.standard }}>{header}</div> : null}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>{children}</div>
      {footer ? <div style={{ borderTop: BORDER.standard }}>{footer}</div> : null}
    </WindowContent>
  </Window>
);
