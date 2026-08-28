import type { NavigateFunction } from 'react-router-dom';
import { WIDGET_REGISTRY } from '../../widgets/registry';
import { useLayoutStore, useSelectionStore } from '../../store/useStore';
import { useDisplayPropertiesStore } from '../../store/useDisplayPropertiesStore';
import { useConditionalOrderStore } from '../../store/useConditionalOrderStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { THEME_OPTIONS } from '../../react95/themes';

export interface CommandCtx {
  navigate: NavigateFunction;
}

export interface PaletteCommand {
  id: string;
  label: string;
  category: string;
  keywords?: string;
  run: (ctx: CommandCtx) => void;
}

// Static, hand-authored commands — actions that already exist elsewhere in the app (TopBar's
// "System controls" menu, WidgetDropdown, order modal) but had no single place a keyboard-only
// user could reach them from. Slash-prefixing in the palette surfaces this list instead of the
// default symbol search.
const STATIC_COMMANDS: PaletteCommand[] = [
  {
    id: 'nav:app',
    label: 'Go to Terminal',
    category: 'Navigate',
    run: ({ navigate }) => navigate('/app'),
  },
  {
    id: 'nav:api',
    label: 'Go to API Settings',
    category: 'Navigate',
    keywords: 'upstox login broker config',
    run: ({ navigate }) => navigate('/api'),
  },
  {
    id: 'trade:buy',
    label: 'New Buy Order',
    category: 'Trade',
    keywords: 'order entry long',
    run: () => useLayoutStore.getState().openOrderModal('BUY'),
  },
  {
    id: 'trade:sell',
    label: 'New Sell Order',
    category: 'Trade',
    keywords: 'order entry short',
    run: () => useLayoutStore.getState().openOrderModal('SELL'),
  },
  {
    id: 'trade:conditional',
    label: 'New Conditional Order (GTT)',
    category: 'Trade',
    keywords: 'algo target stoploss trailing bracket',
    run: () => {
      const { selectedSymbol } = useSelectionStore.getState();
      if (!selectedSymbol?.instrument_key) {
        (window as any).targetWidget?.('orderEntry', 'ORDER_ENTRY');
        return;
      }
      useConditionalOrderStore.getState().open({
        ticker: selectedSymbol.ticker,
        instrumentKey: selectedSymbol.instrument_key,
        side: 'BUY',
        quantity: 1,
        product: 'I',
        ltp: Number(selectedSymbol.ltp || 0),
      });
    },
  },
  {
    id: 'sys:display-properties',
    label: 'Display Properties...',
    category: 'System',
    keywords: 'theme skin appearance color',
    run: () => useDisplayPropertiesStore.getState().open(),
  },
  {
    id: 'sys:add-funds',
    label: 'Add Funds',
    category: 'System',
    keywords: 'wallet deposit money',
    run: () => window.open('https://pro.upstox.com/funds/securities/wallet', '_blank'),
  },
  {
    id: 'sys:save-layout',
    label: 'Save Layout',
    category: 'System',
    keywords: 'workspace persist',
    run: () => {
      const model = (window as any).flexLayoutModel;
      if (model) localStorage.setItem('opentrader_layout', JSON.stringify(model.toJson()));
    },
  },
  {
    id: 'sys:reset-viewport',
    label: 'Reset Viewport',
    category: 'System',
    keywords: 'layout default restore',
    run: () => {
      localStorage.removeItem('opentrader_layout');
      window.location.reload();
    },
  },
  {
    id: 'sys:logout',
    label: 'Log Out',
    category: 'System',
    keywords: 'disconnect sign out',
    run: () => useUpstoxStore.getState().logout(),
  },
];

// One "Open <widget>" command per registry entry — keeps this list in sync with the actual
// widget set (WidgetDropdown's source of truth) without a second hand-maintained list.
const WIDGET_COMMANDS: PaletteCommand[] = Object.values(WIDGET_REGISTRY).map((w) => ({
  id: `widget:${w.id}`,
  label: `Open ${w.displayName}`,
  category: 'Widgets',
  keywords: w.category,
  run: () => (window as any).addNodeToLayout(w.id, w.displayName),
}));

// One "Theme: <label>" command per react95 theme — same registry themes.ts already exposes to
// the Display Properties picker, so adding a theme there adds it here for free.
const THEME_COMMANDS: PaletteCommand[] = THEME_OPTIONS.map(({ name, label }) => ({
  id: `theme:${name}`,
  label: `Theme: ${label}`,
  category: 'Appearance',
  keywords: 'color skin display properties',
  run: () => useSettingsStore.getState().setReact95ThemeName(name),
}));

export const COMMAND_REGISTRY: PaletteCommand[] = [
  ...STATIC_COMMANDS,
  ...WIDGET_COMMANDS,
  ...THEME_COMMANDS,
];

export function searchCommands(query: string, limit = 20): PaletteCommand[] {
  const q = query.trim().toLowerCase();
  if (!q) return COMMAND_REGISTRY.slice(0, limit);

  // Word-by-word AND match, not a single substring test — "theme red wine" must find
  // "Theme: Red Wine" even though that exact phrase (with the colon) never appears verbatim.
  const words = q.split(/\s+/).filter(Boolean);

  return COMMAND_REGISTRY
    .map((c) => {
      const haystack = `${c.label} ${c.keywords || ''} ${c.category}`.toLowerCase();
      if (!words.every((w) => haystack.includes(w))) return null;
      // Rank exact-phrase / label-prefix matches above word-order-independent ones.
      const label = c.label.toLowerCase();
      const rank = label.startsWith(q) ? 0 : label.includes(q) ? 1 : 2;
      return { c, rank };
    })
    .filter((x): x is { c: PaletteCommand; rank: number } => x !== null)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map((x) => x.c);
}
