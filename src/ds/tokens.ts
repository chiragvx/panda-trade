// OPENTRADER DESIGN SYSTEM TOKENS vNext
// Single source of truth for the terminal visual language.
//
// Chrome colors below (bg.*, text.*, interactive.*, semantic.*) are CSS custom-property
// references, NOT hardcoded hex — they resolve live from whichever react95 theme is active
// (src/react95/theme.tsx writes them to <html> on every theme change, see themeToCssVars in
// src/react95/themes.ts). This means components using these tokens repaint instantly on a
// theme switch with no re-render required, and it applies just as much to values baked into
// a template literal below (e.g. BORDER.standard) since the var() reference survives string
// interpolation.
//
// Financial semantics (up/down/danger/success/warning/purple) keep their brand hue fixed in
// every theme (green always means gains, red always means losses) but their LIGHTNESS is
// theme-adaptive — see ensureReadableColor in src/react95/themes.ts. A single static hex
// cannot pass WCAG AA against every theme's chrome (verified: even the default Original theme
// fails 4.5:1 for these as text-on-button-face at their originally-fixed shade), so these
// still resolve through the same CSS-var bridge as everything else, just computed to preserve
// hue while guaranteeing contrast rather than mapped 1:1 from a theme field.
//
// IMPORTANT: because these are var() strings, never read COLOR.semantic.* from code that hands
// a color to a canvas/WebGL context (chart libraries, Three.js, etc. cannot resolve CSS custom
// properties) — call getSemanticColors(theme) from src/react95/themes.ts directly instead, the
// same way src/widgets/Chart/KLineChart.tsx and src/widgets/vol-surface/VolSurface3DChart.tsx do.
//
// Base 16 root | flat edges (Win95 has no border-radius either) | border-led surfaces

export const COLOR = {
  bg: {
    base: 'var(--bg-base)',           // desktop background — outermost app/page background
    surface: 'var(--bg-surface)',     // window/panel face (react95 `material`)
    elevated: 'var(--bg-elevated)',   // slightly raised face (react95 `flatLight`)
    overlay: 'var(--bg-overlay)',     // modal/dropdown face
    tabbar: 'var(--bg-tabbar)',       // tab strip face — selected tab (canvas) sits above it
    canvas: 'var(--canvas)',          // sunken content well (react95 `canvas`) — table/list bodies
    border: 'var(--border)',          // react95 `borderDark`
    subtle: 'var(--bg-subtle)',       // react95 `borderLight`
    statusError: '#ffd6d6',
    statusWarning: '#fff2c2',
    statusSuccess: '#d3f3df',
    statusInfo: '#d8e6ff',
  },
  text: {
    primary: 'var(--text-primary)',     // react95 `canvasText`
    secondary: 'var(--text-secondary)',
    muted: 'var(--text-muted)',         // react95 `canvasTextDisabled`
    inverse: 'var(--text-inverse)',     // react95 `canvasTextInvert` — for dark surfaces (title bars, accent fills)
    // Text sitting ON TOP of a semantic fill (e.g. Wordle's correct/present tiles). NOT the same
    // as `inverse` — semantic.up/down/warning aren't guaranteed dark, so neither is white text on
    // them; these are computed per-theme via bestTextOn() to whichever of black/white contrasts.
    onUp: 'var(--text-on-up)',
    onDown: 'var(--text-on-down)',
    onWarning: 'var(--text-on-warning)',
    // Text sitting directly on bg.base (theme.desktopBackground) — that's the react95 "desktop"
    // color, not guaranteed dark (14/59 themes fail white text on it, e.g. blackAndWhite is
    // literally white). Used by LandingPage's footer, which paints straight onto bg.base.
    onBase: 'var(--text-on-base)',
    // Text/indicators painted on top of an active WindowHeader's own background — NOT the same
    // as `inverse`; canvasTextInvert isn't guaranteed to contrast against headerBackground.
    onHeader: 'var(--text-on-header)',
  },
  semantic: {
    up: 'var(--color-up)',
    down: 'var(--color-down)',
    danger: 'var(--color-down)',
    success: 'var(--color-up)',
    warning: 'var(--color-warning)',
    info: 'var(--color-info)',      // react95 `headerBackground` — the title-bar accent, doubles as the accent color
    purple: 'var(--color-purple)',
    accent: 'var(--color-info)',
    muted: 'var(--text-muted)',
    primary: 'var(--text-primary)',
  },
  interactive: {
    hover: 'var(--interactive-hover)',
    selected: 'var(--interactive-selected)',  // classic Explorer/listview selection highlight
    // The correct label color for text sitting ON TOP of interactive.selected — NOT
    // text.inverse. interactive.selected isn't guaranteed to be dark (verified: 16 of 59
    // themes have a light/mid-toned one), so white text on it isn't guaranteed either; this
    // is computed per-theme (bestTextOn in src/react95/themes.ts) to pick whichever actually
    // has the higher contrast against that specific background.
    selectedText: 'var(--interactive-selected-text)',
    focus: 'var(--interactive-focus)',        // react95 `focusSecondary` — the dotted-focus color
    active: 'var(--interactive-active)',
  },
  chart: {
    grid: 'var(--bg-elevated)',
    axis: 'var(--text-secondary)',
    crosshair: 'var(--color-info)',
    volumeUp: 'rgba(10, 125, 50, 0.35)',
    volumeDown: 'rgba(196, 0, 29, 0.35)',
  },
} as const;

export const TYPE = {
  family: {
    // Numeric/tabular data keeps a monospace face for column alignment — do not
    // switch price/quantity/table-cell text to ms_sans_serif.
    mono: '"JetBrains Mono", monospace',
    // Chrome/labels/headings: prefer composing an actual react95 component (it
    // inherits ms_sans_serif from <body> automatically) over reading this token.
    sans: "'ms_sans_serif', Tahoma, Arial, sans-serif",
    heading: "'ms_sans_serif', Tahoma, Arial, sans-serif",
  },
  size: {
    xs: '0.75rem',   // 12px
    sm: '0.75rem',   // 12px
    md: '0.875rem',  // 14px
    lg: '1rem',      // 16px
    xl: '1.25rem',   // 20px
    '2xl': '1.5rem', // 24px
    '3xl': '2rem',   // 32px
    '4xl': '2.5rem', // 40px
  },
  weight: {
    regular: '400',
    medium: '500',
    semibold: '500',
    bold: '600',
    extrabold: '600',
    black: '600',
  },
  lineHeight: {
    tight: '1.2',
    standard: '1.4',
    relaxed: '1.6',
  },
  letterSpacing: {
    tight: '-0.01em',
    normal: '0em',
    wide: '0.02em',
    caps: '0em',
  },
} as const;

export const SPACE = {
  px: '1px',
  0.5: '0.125rem', // 2px
  1: '0.25rem',    // 4px
  2: '0.5rem',     // 8px
  3: '0.75rem',    // 12px
  4: '1rem',       // 16px
  5: '1.25rem',    // 20px
  6: '1.5rem',     // 24px
  8: '2rem',       // 32px
  standard: '0.75rem',
} as const;

export const RADIUS = {
  sm: '0.25rem',   // 4px
  md: '0.5rem',    // 8px
  lg: '0.75rem',   // 12px
  full: '9999px',
} as const;

export const SIZE = {
  icon: {
    xs: '0.75rem',  // 12px
    sm: '1rem',     // 16px
    md: '1.125rem', // 18px
  },
  wrapper: {
    icon: '1.125rem',       // 18px
    headerAction: '1.75rem',   // 28px — fills compact header
    headerActionLg: '2.5rem',   // 40px — fills widgetHeader bar
    metric: '1.75rem',         // 28px
  },
  shell: {
    widgetHeader: '2.5rem',  // 40px — needs room for title + subtitle stack
    toolbar: '1.75rem',     // 28px — was 36px
    topbar: '2.75rem',      // 44px — nav btn target size
    filter: '1.75rem',      // 28px — was 36px
    modalBar: '2.5rem',     // 40px — modals unchanged
  },
} as const;

export const ROW_HEIGHT = {
  compact: '1.625rem',  // 26px — was 32px
  default: '1.875rem',  // 30px — was 36px
  relaxed: '2.25rem',   // 36px — was 40px
  header: '1.375rem',   // 22px — was 32px
} as const;

export const LAYOUT = {
  cellPadH: '0.5rem',        // 8px — was 12px
  cellPadV: '0',
  widgetPad: '0.75rem',      // 12px — was 16px
  toolbarH: SIZE.shell.toolbar,
  widgetHeaderH: SIZE.shell.widgetHeader,
  topbarH: SIZE.shell.topbar,
  filterH: SIZE.shell.filter,
  sectionGap: '1px',
  pagePad: '1.5rem',        // 24px
  pagePadLg: '2rem',        // 32px
} as const;

export const BORDER = {
  color: COLOR.bg.border,
  width: '1px',
  style: 'solid',
  standard: `1px solid ${COLOR.bg.border}`,
  strong: `1px solid ${COLOR.bg.subtle}`,
  up: `2px solid ${COLOR.semantic.up}`,
  down: `2px solid ${COLOR.semantic.down}`,
  info: `2px solid ${COLOR.semantic.info}`,
  warning: `2px solid ${COLOR.semantic.warning}`,
} as const;

export const STATE = {
  disabledOpacity: 0.45,
  selectedInset: `inset 2px 0 0 ${COLOR.semantic.info}`,
} as const;

export const MOTION = {
  duration: {
    hover: '80ms',
    reveal: '120ms',
    panel: '160ms',
  },
  easing: {
    standard: 'linear',
    enter: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    exit: 'cubic-bezier(0.4, 0, 1, 1)',
  },
} as const;

export const CHART = {
  candleUp: COLOR.semantic.up,
  candleDown: COLOR.semantic.down,
  grid: COLOR.chart.grid,
  axis: COLOR.chart.axis,
  crosshair: COLOR.chart.crosshair,
  volumeUp: COLOR.chart.volumeUp,
  volumeDown: COLOR.chart.volumeDown,
} as const;

// Scaleable nav button size — override --nav-btn-size in CSS or JS for accessibility scaling.
// Falls back to 2.75rem (44px at default font-size), which also scales with browser font-size via rem.
export const NAV_BTN = 'var(--nav-btn-size, 2.75rem)' as const;

export const Z = {
  base: 0,
  panel: 1,
  overlay: 10,
  dropdown: 100,
  sticky: 200,
  notification: 1000,
  topbar: 1000,
  modal: 5000,
  modalTop: 6000,
  critical: 9999,
  tooltip: 10000,
} as const;
