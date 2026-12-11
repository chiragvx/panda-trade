// react95 theme plumbing — the ONLY place that touches ThemeProvider/global reset.
// The active theme is user-selectable (Display Properties dialog, src/components/
// DisplayPropertiesModal.tsx) and persisted in useSettingsStore; it defaults to
// `original`. See src/react95/themes.ts for the full theme registry.
import React, { useLayoutEffect } from 'react';
import { StyleSheetManager, ThemeProvider, createGlobalStyle } from 'styled-components';
import { styleReset } from 'react95';
import ms_sans_serif from 'react95/dist/fonts/ms_sans_serif.woff2';
import ms_sans_serif_bold from 'react95/dist/fonts/ms_sans_serif_bold.woff2';
import { useSettingsStore } from '../store/useSettingsStore';
import { applyThemeVars, getTheme } from './themes';

const GlobalStyle = createGlobalStyle`
  ${styleReset}

  @font-face {
    font-family: 'ms_sans_serif';
    src: url('${ms_sans_serif}') format('woff2');
    font-weight: 400;
    font-style: normal;
  }
  @font-face {
    font-family: 'ms_sans_serif';
    src: url('${ms_sans_serif_bold}') format('woff2');
    font-weight: bold;
    font-style: normal;
  }

  /* react95's own styleReset (interpolated above) ships a hardcoded
     body selector setting font-family: sans-serif and color: black. Because this
     style tag is mounted by styled-components AFTER src/index.css's own body rule
     (font-family: var(--font-ui), color: var(--text-primary)) — that one loads as
     a plain CSS import at module-eval time, before React even renders — the two
     rules have equal specificity and styleReset's, being later in the DOM,
     silently wins, resetting the whole app's inherited font/color back to a
     generic sans-serif on plain black. Every element that relies on inheriting
     from body (which is most of react95's own chrome — Button, Window, etc. don't
     set their own font-family) was showing the wrong typeface/color as a result.
     Re-assert both here, after the interpolation, so this rule — same file, later
     in source order — wins.
  */
  body {
    font-family: var(--font-ui);
    color: var(--text-primary);
  }

  html, body {
    height: 100%;
  }

  /* Everything else (::-webkit-scrollbar theming, sizing/spacing tokens) lives in
     src/index.css (CSS vars mirroring this theme) so plain-CSS and styled-
     components code share one source of truth. */
  #root {
    height: 100%;
  }
`;

const STYLE_ONLY = new Set(['active', 'primary', 'square', 'shadow', 'show', 'fixed', 'native', 'invert', 'fullWidth', 'noPadding', 'isDisabled', 'isPressed', 'hasIcon', 'hideTrack']);
const forwardProp = (prop: string, target: unknown) => typeof target !== 'string' || !STYLE_ONLY.has(prop);

export const React95Provider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const themeName = useSettingsStore((s) => s.react95ThemeName);
  const theme = getTheme(themeName);

  // Keep the CSS-variable bridge (src/index.css, tailwind.config.js, src/ds/tokens.ts)
  // in lockstep with the styled-components theme — see themeToCssVars in ./themes for why.
  useLayoutEffect(() => {
    applyThemeVars(theme);
  }, [theme]);

  return (
    // react95 hands its own props (active, primary…) to DOM elements, which React warns about.
    <StyleSheetManager shouldForwardProp={forwardProp}>
      <ThemeProvider theme={theme}>
        <GlobalStyle />
        {children}
      </ThemeProvider>
    </StyleSheetManager>
  );
};
