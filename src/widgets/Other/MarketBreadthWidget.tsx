import React, { useMemo } from 'react';
import { TabNode } from 'flexlayout-react';
import { GroupBox } from 'react95';
import { TrendingUp, TrendingDown, Minus, Activity } from 'lucide-react';
import { useWatchlistStore, useSelectionStore } from '../../store/useStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { getDisplayTicker } from '../../utils/liveSymbols';
import { COLOR, SPACE, TYPE, BORDER, WidgetShell, Text, EmptyState } from '../../ds';

interface MarketBreadthWidgetProps {
  node?: TabNode;
}

// A quick "market internals" read on whatever's in the watchlists — advancers vs decliners vs
// flat, plus the day's biggest movers either side. Nothing else in the registry summarizes
// breadth across the whole watchlist at a glance; every other viz widget (OI graph, vol skew,
// vol surface) is scoped to a single symbol.
export const MarketBreadthWidget: React.FC<MarketBreadthWidgetProps> = () => {
  const watchlists = useWatchlistStore((s) => s.watchlists);
  const { prices, instrumentMeta } = useUpstoxStore();
  const { setSelectedSymbol } = useSelectionStore();

  const breadth = useMemo(() => {
    const keys = Array.from(new Set(watchlists.flatMap((w) => w.keys)));
    const rows = keys
      .map((key) => {
        const p = prices[key];
        if (!p) return null;
        const meta = instrumentMeta[key];
        return {
          key,
          ticker: getDisplayTicker({ ticker: meta?.ticker, name: meta?.name, instrumentKey: key, fallback: key.split('|').pop() || key }),
          pChange: Number(p.pChange || 0),
        };
      })
      .filter((r): r is { key: string; ticker: string; pChange: number } => r !== null);

    const advancers = rows.filter((r) => r.pChange > 0).length;
    const decliners = rows.filter((r) => r.pChange < 0).length;
    const unchanged = rows.length - advancers - decliners;
    const sorted = [...rows].sort((a, b) => b.pChange - a.pChange);

    return {
      total: rows.length,
      advancers,
      decliners,
      unchanged,
      topGainers: sorted.slice(0, 3),
      topLosers: sorted.slice(-3).reverse(),
    };
  }, [watchlists, prices, instrumentMeta]);

  const selectRow = (key: string) => {
    const p = prices[key];
    const meta = instrumentMeta[key];
    if (!meta) return;
    setSelectedSymbol({
      ticker: meta.ticker,
      name: meta.name,
      exchange: meta.exchange as any,
      instrument_key: key,
      ltp: Number(p?.ltp || 0),
      change: Number(p?.change || 0),
      changePct: Number(p?.pChange || 0),
      volume: 0, open: 0, high: 0, low: 0, close: 0,
    });
  };

  const advPct = breadth.total ? (breadth.advancers / breadth.total) * 100 : 0;
  const decPct = breadth.total ? (breadth.decliners / breadth.total) * 100 : 0;
  const flatPct = 100 - advPct - decPct;

  return (
    <WidgetShell>
      <WidgetShell.Toolbar>
        <WidgetShell.Toolbar.Left>
          <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2] }}>
            <Activity size={14} color={COLOR.text.primary} />
            <Text size="xs" weight="bold" style={{ letterSpacing: '0.05em' }}>Market Breadth</Text>
          </div>
        </WidgetShell.Toolbar.Left>
      </WidgetShell.Toolbar>

      {breadth.total === 0 ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <EmptyState
            icon={<Activity size={48} color={COLOR.text.muted} strokeWidth={1} />}
            message="No live data yet"
            subMessage="How many of your watchlist stocks are up or down shows here once prices arrive."
          />
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto', padding: SPACE[3], display: 'flex', flexDirection: 'column', gap: SPACE[3] }}>
          <GroupBox label="Advancers / Decliners">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: SPACE[2] }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[1] }}>
                <TrendingUp size={13} color={COLOR.semantic.up} />
                <Text size="sm" weight="black" color="up">{breadth.advancers}</Text>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[1] }}>
                <Minus size={13} color={COLOR.text.muted} />
                <Text size="sm" weight="black" color="muted">{breadth.unchanged}</Text>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[1] }}>
                <TrendingDown size={13} color={COLOR.semantic.down} />
                <Text size="sm" weight="black" color="down">{breadth.decliners}</Text>
              </div>
            </div>
            {/* Custom stacked bar — react95 ProgressBar only fills a single color, no split-segment
                variant exists, so this composes plain divs (no react95 chrome touched) tinted with
                the same theme-reactive semantic colors used everywhere else in the app. */}
            <div style={{ display: 'flex', height: '14px', border: BORDER.standard, overflow: 'hidden' }}>
              {advPct > 0 && <div style={{ width: `${advPct}%`, background: COLOR.semantic.up }} />}
              {flatPct > 0 && <div style={{ width: `${flatPct}%`, background: COLOR.bg.subtle }} />}
              {decPct > 0 && <div style={{ width: `${decPct}%`, background: COLOR.semantic.down }} />}
            </div>
            <Text size="xs" color="muted" style={{ display: 'block', marginTop: SPACE[1] }}>
              {breadth.total} symbol{breadth.total === 1 ? '' : 's'} tracked across all watchlists
            </Text>
          </GroupBox>

          <GroupBox label="Top Gainers">
            <MoverList rows={breadth.topGainers} tone="up" onSelect={selectRow} />
          </GroupBox>

          <GroupBox label="Top Losers">
            <MoverList rows={breadth.topLosers} tone="down" onSelect={selectRow} />
          </GroupBox>
        </div>
      )}
    </WidgetShell>
  );
};

const MoverList: React.FC<{
  rows: { key: string; ticker: string; pChange: number }[];
  tone: 'up' | 'down';
  onSelect: (key: string) => void;
}> = ({ rows, tone, onSelect }) => {
  if (rows.length === 0) {
    return <Text size="xs" color="muted">No data</Text>;
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: SPACE[1] }}>
      {rows.map((r) => (
        <div
          key={r.key}
          onClick={() => onSelect(r.key)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(r.key); } }}
          role="button"
          tabIndex={0}
          style={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer', padding: '2px 0' }}
        >
          <Text size="xs" weight="bold" family="mono">{r.ticker}</Text>
          <Text size="xs" weight="bold" color={tone} family="mono">
            {r.pChange >= 0 ? '+' : ''}{r.pChange.toFixed(2)}%
          </Text>
        </div>
      ))}
    </div>
  );
};
