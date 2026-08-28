/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // CSS-variable references, not hardcoded hex — these track whichever react95
        // theme is active (src/react95/theme.tsx writes the vars to <html> on every
        // theme change; see themeToCssVars in src/react95/themes.ts). Keep in sync with
        // src/ds/tokens.ts COLOR and src/index.css's :root defaults.
        bg: {
          base: 'var(--bg-base)',
          surface: 'var(--bg-surface)',
          elevated: 'var(--bg-elevated)',
          overlay: 'var(--bg-overlay)',
          canvas: 'var(--canvas)',
          border: 'var(--border)',
          subtle: 'var(--bg-subtle)',
        },
        text: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
          inverse: 'var(--text-inverse)',
        },
        // Financial semantics keep a fixed hue in every theme but adaptive lightness for
        // WCAG contrast — see ensureReadableColor in src/react95/themes.ts.
        semantic: {
          up: 'var(--color-up)',
          down: 'var(--color-down)',
          warning: 'var(--color-warning)',
          info: 'var(--color-info)',
          purple: 'var(--color-purple)',
        },
        accent: {
          info: 'var(--color-info)',
          green: 'var(--color-up)',
          red: 'var(--color-down)',
          warning: 'var(--color-warning)',
          purple: 'var(--color-purple)',
        },
        interactive: {
          hover: 'var(--interactive-hover)',
          selected: 'var(--interactive-selected)',
          focus: 'var(--interactive-focus)',
          active: 'var(--interactive-active)',
        },
        border: {
          DEFAULT: 'var(--border)',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', 'monospace'],
        sans: ["'ms_sans_serif'", 'Tahoma', 'Arial', 'sans-serif'],
        heading: ["'ms_sans_serif'", 'Tahoma', 'Arial', 'sans-serif'],
        ui: ["'ms_sans_serif'", 'Tahoma', 'Arial', 'sans-serif'],
        data: ['"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1.2' }],
        sm: ['0.75rem', { lineHeight: '1.2' }],
        base: ['0.875rem', { lineHeight: '1.4' }],
        md: ['0.875rem', { lineHeight: '1.4' }],
        lg: ['1rem', { lineHeight: '1.2' }],
        xl: ['1.25rem', { lineHeight: '1.2' }],
        '2xl': ['1.5rem', { lineHeight: '1.2' }],
        '3xl': ['2rem', { lineHeight: '1.2' }],
        '4xl': ['2.5rem', { lineHeight: '1.1' }],
      },
      borderRadius: {
        none: '0',
        sm: '0',
        DEFAULT: '0',
        md: '0',
        lg: '0',
        xl: '0',
        full: '9999px',
      },
      spacing: {
        '0.5': '0.125rem',
        '1': '0.25rem',
        '2': '0.5rem',
        '3': '0.75rem',
        '4': '1rem',
        '5': '1.25rem',
        '6': '1.5rem',
        '8': '2rem',
      },
      height: {
        'row-compact': '2rem',
        'row-default': '2.25rem',
        'row-relaxed': '2.5rem',
        'row-header': '2rem',
        'toolbar': '2.25rem',
        'topbar': '2.5rem',
        'filter': '2.25rem',
      },
    },
  },
  plugins: [],
}
