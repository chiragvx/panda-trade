// Registry of every official react95 theme, keyed exactly as react95 ships them
// (node_modules/react95/dist/themes/index.js). Used by the Display Properties
// dialog (src/components/DisplayPropertiesModal.tsx) to let the user re-skin the
// whole app with an unmodified react95 theme — no react95 component is touched,
// only which theme object ThemeProvider is handed (see src/react95/theme.tsx).
import themes from 'react95/dist/themes';
import type { Theme } from 'react95/dist/themes/types';

export type React95ThemeName = keyof typeof themes;

export const DEFAULT_THEME_NAME: React95ThemeName = 'original';

// Human-friendly labels for themes whose camelCase key isn't already readable at a glance.
const LABEL_OVERRIDES: Partial<Record<React95ThemeName, string>> = {
  azureOrange: 'Azure Orange',
  blackAndWhite: 'Black & White',
  coldGray: 'Cold Gray',
  counterStrike: 'Counter Strike',
  darkTeal: 'Dark Teal',
  fxDev: 'FX Dev',
  highContrast: 'High Contrast',
  hotChocolate: 'Hot Chocolate',
  hotdogStand: 'Hotdog Stand',
  lilacRoseDark: 'Lilac Rose Dark',
  modernDark: 'Modern Dark',
  ninjaTurtles: 'Ninja Turtles',
  pamelaAnderson: 'Pamela Anderson',
  peggysPastels: "Peggy's Pastels",
  powerShell: 'PowerShell',
  rainyDay: 'Rainy Day',
  redWine: 'Red Wine',
  shelbiTeal: 'Shelbi Teal',
  solarizedDark: 'Solarized Dark',
  solarizedLight: 'Solarized Light',
  stormClouds: 'Storm Clouds',
  theSixtiesUSA: 'The Sixties USA',
  tokyoDark: 'Tokyo Dark',
  tooSexy: 'Too Sexy',
  vaporTeal: 'Vapor Teal',
  violetDark: 'Violet Dark',
  vistaesqueMidnight: 'Vistaesque Midnight',
  windows1: 'Windows 1.0',
};

function toLabel(name: string): string {
  if (LABEL_OVERRIDES[name as React95ThemeName]) return LABEL_OVERRIDES[name as React95ThemeName]!;
  // camelCase -> Title Case for everything else (original -> Original, matrix -> Matrix, ...)
  const spaced = name.replace(/([a-z])([A-Z])/g, '$1 $2');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export const THEME_NAMES = (Object.keys(themes) as React95ThemeName[]).sort((a, b) =>
  toLabel(a).localeCompare(toLabel(b))
);

export const THEME_OPTIONS = THEME_NAMES.map((name) => ({ name, label: toLabel(name) }));

export function getTheme(name: string | undefined | null): Theme {
  if (name && name in themes) return themes[name as React95ThemeName];
  return themes[DEFAULT_THEME_NAME];
}

export function getThemeLabel(name: string): string {
  return toLabel(name);
}

// ── Live CSS-variable bridge ────────────────────────────────────────────────
// react95's ThemeProvider only reskins actual react95 components (they read
// `props.theme.*` via styled-components context). Everything else in this app —
// src/ds/tokens.ts's COLOR object, tailwind.config.js's color classes, and the
// flexlayout-react CSS skin in src/index.css — is plain CSS/inline-style code
// that has no access to that context. Bridge the two with CSS custom properties:
// these functions compute one --var per theme-dependent token, applyThemeVars
// writes them onto <html> whenever the active theme changes, and every consumer
// (COLOR.bg.surface, tailwind's `bg-bg-surface`, `.flexlayout__tabset`, ...)
// just reads `var(--bg-surface)` and updates live with zero React re-render.
//
function hexOrRgbToRgb(color: string): [number, number, number] {
  const rgbMatch = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgbMatch) return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  const clean = color.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(colorA: string, colorB: string, t: number): string {
  const [r1, g1, b1] = hexOrRgbToRgb(colorA);
  const [r2, g2, b2] = hexOrRgbToRgb(colorB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

function darken(color: string, amount: number): string {
  return mix(color, '#000000', amount);
}

// Format-agnostic alpha application — hex's "#rrggbbAA" suffix trick only works when the input
// is already hex; theme colors are sometimes rgb() (see extractSolidColor above), where
// appending a hex alpha suffix produces an invalid string a canvas context can't parse at all.
export function withAlpha(color: string, alpha: number): string {
  const [r, g, b] = hexOrRgbToRgb(color);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// WCAG 2.x relative luminance / contrast ratio (https://www.w3.org/TR/WCAG21/#dfn-relative-luminance).
function relativeLuminance(color: string): number {
  const [r, g, b] = hexOrRgbToRgb(color).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(colorA: string, colorB: string): number {
  const la = relativeLuminance(colorA);
  const lb = relativeLuminance(colorB);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

// Shared "nudge a low-contrast color toward the theme's own full-contrast text color until it
// clears `target`:1 against BOTH backgrounds" search. react95 themes sometimes give a "disabled"
// or "border" field a value nearly identical to canvas/material (verified: vistaesqueMidnight's
// canvasTextDisabled is rgb(21,21,21) against a canvas of rgb(0,0,0) — 1.15:1, essentially
// invisible) — since that's authored as a legitimately low-emphasis token, hardcoding one fixed
// override would only be correct for the one theme it was checked against, so this recomputes
// per-theme instead.
function ensureContrast(base: string, theme: Theme, target: number): string {
  const passes = contrastRatio(base, theme.canvas) >= target && contrastRatio(base, theme.material) >= target;
  if (passes) return base;
  for (let t = 0.1; t <= 1; t += 0.1) {
    const candidate = mix(base, theme.canvasText, t);
    if (contrastRatio(candidate, theme.canvas) >= target && contrastRatio(candidate, theme.material) >= target) {
      return candidate;
    }
  }
  return theme.canvasText;
}

// react95's `canvasTextDisabled` is authored for genuinely disabled controls, which WCAG exempts
// from contrast requirements — but this app reuses it (via COLOR.text.muted, and in chart axis/
// grid text — see src/widgets/Chart/KLineChart.tsx) far more broadly, for de-emphasized text/
// lines that are still fully visible/interactive. WCAG AA normal-text minimum is 4.5:1.
export function ensureReadableMuted(theme: Theme): string {
  return ensureContrast(theme.canvasTextDisabled, theme, 4.5);
}

// Same idea for non-text UI boundaries (gridlines, axis lines, separators) — WCAG 1.4.11
// non-text contrast only requires 3:1, a lower bar than muted text, so this stays closer to the
// theme's own borderDark in themes where canvasTextDisabled needed a bigger nudge.
export function ensureReadableBorder(theme: Theme): string {
  return ensureContrast(theme.borderDark, theme, 3.0);
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  switch (max) {
    case r: h = ((g - b) / d + (g < b ? 6 : 0)); break;
    case g: h = (b - r) / d + 2; break;
    default: h = (r - g) / d + 4;
  }
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hn = h / 360;
  return [
    Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, hn) * 255),
    Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  ];
}

// Financial semantics (buy=green/sell=red/warning/purple) and the accent color must clear
// WCAG AA against every background they actually render as text on in this app — the sunken
// content well (canvas) and the raised chrome face (material) — for EVERY theme, not just the
// one they were picked against. A single static hex can't do that: a green tuned for Original's
// light grey material is a 3:1 failure on a theme with a mid-dark material, and there is no one
// shade that works everywhere. So these are theme-adaptive in LIGHTNESS ONLY (hue and saturation
// never change) — green stays recognizably green in every skin, sell stays recognizably red, only
// how light/dark that green or red is shifts per theme.
//
// Searches OUTWARD from the base color's own lightness (±1%, ±2%, ...) rather than sweeping the
// full range from one end — the first candidate found is by construction the closest possible
// match to the original brand color, not just any passing shade. (An earlier version swept
// light-to-dark and stopped at the first pass, which for a light theme meant "the first shade
// dark enough" was often near-black — technically 4.5:1, but no longer recognizable as the brand
// color at all. Searching outward from the original avoids that.)
function ensureReadableColor(baseHex: string, theme: Theme): string {
  const [r, g, b] = hexOrRgbToRgb(baseHex);
  const [h, s, l0] = rgbToHsl(r, g, b);
  const canvas = theme.canvas;
  const material = theme.material;

  const worstRatio = (hex: string) => Math.min(contrastRatio(hex, canvas), contrastRatio(hex, material));
  if (worstRatio(baseHex) >= 4.5) return baseHex;

  const l0Pct = l0 * 100;
  let best = baseHex;
  let bestScore = worstRatio(baseHex);
  for (let d = 1; d <= 98; d++) {
    for (const lPct of [l0Pct - d, l0Pct + d]) {
      if (lPct < 1 || lPct > 99) continue;
      const [cr, cg, cb] = hslToRgb(h, s, lPct / 100);
      const candidate = `rgb(${cr}, ${cg}, ${cb})`;
      const score = worstRatio(candidate);
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
      if (bestScore >= 4.5) return best;
    }
  }
  return best;
}

export function getSemanticColors(theme: Theme): { up: string; down: string; warning: string; purple: string; accent: string } {
  return {
    up: ensureReadableColor('#0a7d32', theme),
    down: ensureReadableColor('#c4001d', theme),
    warning: ensureReadableColor('#8a6400', theme),
    purple: ensureReadableColor('#4b2e83', theme),
    accent: ensureReadableColor(extractSolidColor(theme.headerBackground), theme),
  };
}

// A handful of react95 themes (windows1, cherry, honey, hotdogStand, solarizedDark, ...)
// give `headerBackground` a `linear-gradient(...)` value instead of a solid color — fine
// for react95's own titlebar (a real background), but invalid wherever we use it as a
// single accent color (text/icon tint, a 1px border, a canvas fillStyle) and would
// silently fail to apply. Extract the gradient's first color stop as a solid stand-in.
export function extractSolidColor(color: string): string {
  if (!color.includes('gradient')) return color;
  const match = color.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/);
  return match ? match[0] : color;
}

// A third recurring mistake (after "muted text too close to its background" and "financial
// colors too close to material"): several places pair a background token with a text color
// that was simply ASSUMED to contrast well against it — e.g. Row.tsx/CommandPalette.tsx use
// white (text.inverse) on interactive.selected on the assumption that a "selection" color is
// always dark. It often isn't (verified: 16 of 59 themes have a hoverBackground light/mid-toned
// enough that white text on it fails 4.5:1 — e.g. "blue" theme's hoverBackground is a bright
// rgb(51,153,255)). Rather than assume a direction, pick whichever of the theme's own two
// canonical text colors (canvasText / canvasTextInvert) actually has better contrast against
// the SPECIFIC background in question, falling back to pure black/white if neither clears 4.5:1.
export function bestTextOn(background: string, theme: Theme): string {
  const candidates = [theme.canvasText, theme.canvasTextInvert, '#000000', '#ffffff'];
  let best = candidates[0];
  let bestRatio = 0;
  for (const c of candidates) {
    const ratio = contrastRatio(c, background);
    if (ratio > bestRatio) { bestRatio = ratio; best = c; }
    if (bestRatio >= 4.5) break;
  }
  return best;
}

export function themeToCssVars(theme: Theme): Record<string, string> {
  const semantic = getSemanticColors(theme);
  return {
    '--bg-base': theme.desktopBackground,
    // desktopBackground isn't guaranteed dark (14/59 themes fail white-text contrast on it,
    // e.g. blackAndWhite is literally white) — anything painted on top (LandingPage's footer)
    // needs a computed pairing, not a hardcoded canvasTextInvert assumption.
    '--text-on-base': bestTextOn(theme.desktopBackground, theme),
    '--bg-surface': theme.material,
    '--bg-elevated': theme.flatLight,
    '--bg-overlay': theme.material,
    '--bg-tabbar': theme.material,
    '--bg-subtle': theme.borderLight,
    '--canvas': theme.canvas,
    '--border': ensureReadableBorder(theme),
    '--border-light': theme.borderLight,
    '--border-lightest': theme.borderLightest,
    '--border-darkest': theme.borderDarkest,
    '--text-primary': theme.canvasText,
    '--text-secondary': mix(theme.canvasText, theme.canvasTextDisabled, 0.4),
    '--text-muted': ensureReadableMuted(theme),
    '--text-inverse': theme.canvasTextInvert,
    '--color-info': semantic.accent,
    '--color-up': semantic.up,
    '--color-down': semantic.down,
    '--color-warning': semantic.warning,
    '--color-purple': semantic.purple,
    // Text sitting ON TOP of a semantic color used as a fill (e.g. a Wordle "correct" tile) —
    // same bestTextOn treatment, since a color tuned to be legible AS TEXT isn't automatically
    // a safe BACKGROUND for a second, different text color.
    '--text-on-up': bestTextOn(semantic.up, theme),
    '--text-on-down': bestTextOn(semantic.down, theme),
    '--text-on-warning': bestTextOn(semantic.warning, theme),
    // Active WindowHeader's own background (headerBackground/headerText are react95's problem to
    // theme, not ours) — but app-added elements painted on top of it (e.g. a LIVE/PAPER status
    // dot) need their own verified color: headerText isn't exposed for arbitrary reuse, and
    // canvasTextInvert is NOT guaranteed to contrast against headerBackground (verified: 8/59
    // themes fail even a lenient 3:1 non-text threshold, e.g. honey is literally
    // canvasTextInvert === headerBackground, both pure yellow).
    '--text-on-header': bestTextOn(extractSolidColor(theme.headerBackground), theme),
    '--interactive-hover': theme.borderLight,
    '--interactive-selected': theme.hoverBackground,
    '--interactive-selected-text': bestTextOn(theme.hoverBackground, theme),
    '--interactive-focus': theme.focusSecondary,
    '--interactive-active': darken(theme.hoverBackground, 0.3),
  };
}

export function applyThemeVars(theme: Theme, target: HTMLElement = document.documentElement): void {
  const vars = themeToCssVars(theme);
  for (const key in vars) target.style.setProperty(key, vars[key]);
}

export default themes;
