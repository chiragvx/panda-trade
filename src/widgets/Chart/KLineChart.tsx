import React, { useEffect, useRef, useState } from 'react';
import {
  init,
  dispose,
  registerIndicator,
  type Chart,
  type KLineData as KChartBar,
  type Styles,
  type DeepPartial,
} from 'klinecharts';
import { Hourglass } from 'react95';
import { COLOR, TYPE } from '../../ds/tokens';
import { useContextMenuStore } from '../../store/useContextMenuStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { getTheme, getSemanticColors, withAlpha, ensureReadableMuted, ensureReadableBorder } from '../../react95/themes';
import type { Theme } from 'react95/dist/themes/types';
import { Copy } from 'lucide-react';

// Swapped from TradingView's lightweight-charts to KLineChart (github.com/klinecharts/KLineChart) —
// open-source, zero-dependency, canvas-based, with a runtime setStyles() API purpose-built for exactly
// the live theme-switching this app needs (lightweight-charts' colors were "paint once"; these are not).
//
// KLineChart draws to <canvas>, which — like any canvas/WebGL API — cannot resolve a CSS var(). Every
// color handed to init()/setStyles() below is read from the live react95 theme object directly
// (getTheme()), not from src/ds/tokens.ts's COLOR (those are var() references, see src/react95/themes.ts).
// The one exception is the container's own background, which IS plain CSS and uses COLOR.bg.canvas so it
// updates with zero JS involvement, same as every other panel in the app.

const MARKET_TIMEZONE = 'Asia/Kolkata';

const toUnixSeconds = (time: any): number => {
  if (typeof time === 'number') return time;
  if (typeof time === 'string') return new Date(`${time}T00:00:00+05:30`).getTime() / 1000;
  if (time && typeof time === 'object') {
    if ('timestamp' in time) return Number(time.timestamp);
    if ('year' in time) {
      const { year, month, day } = time as { year: number; month: number; day: number };
      return new Date(`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T00:00:00+05:30`).getTime() / 1000;
    }
  }
  return 0;
};

// KLineChart wants millisecond timestamps (lightweight-charts, which this app's `time` fields were
// originally shaped for, used seconds) — the app's own data plumbing is unchanged, only this adapter.
const toTimestampMs = (time: any): number => Math.round(toUnixSeconds(time) * 1000);

// KLineChart's own Store._processDataLoad only invokes the DataLoader's getBars() when BOTH
// a symbol and a period are set (verified in node_modules/klinecharts/dist/index.esm.js —
// `if (!this._loading && isValid(this._dataLoader) && isValid(this._symbol) && isValid(this._period))`).
// Neither has any bearing on how this app fetches/feeds data (that's still done entirely by
// ChartWidget.tsx via the `data` prop) — they exist purely to satisfy that internal guard, which
// is why the chart showed a grid with no candles: setDataLoader()/resetData() were being called,
// but the loader was never actually invoked without these.
const CHART_SYMBOL = { ticker: 'CHART' };
function parsePeriod(interval: string): { type: 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year'; span: number } {
  const match = interval.match(/^(\d+)?(minute|hour|day|week|month|year)/);
  if (!match) return { type: 'day', span: 1 };
  return { type: match[2] as any, span: match[1] ? Number(match[1]) : 1 };
}

interface ComparisonSeriesData {
  id: string;
  ticker: string;
  color: string;
  data: any[];
}

interface IndicatorSeriesData {
  id: string;
  type: string;
  lines: {
    id: string;
    data: any[];
    color: string;
    type?: 'line' | 'histogram';
    lineStyle?: number;
  }[];
  pane?: 'main' | 'own';
}

interface KLineChartProps {
  data: any[];
  volumeData?: any[];
  comparisonData?: ComparisonSeriesData[];
  indicators?: IndicatorSeriesData[];
  isLoading?: boolean;
  chartType: 'candle' | 'line';
  interval: string;
  range: string;
}

// ── Custom "external line" indicator ────────────────────────────────────────
// SMA/EMA/RSI/Bollinger/MACD are already computed elsewhere in this app (see
// ChartWidget.tsx's calculatedIndicators, built from src/utils/ta.ts) — this chart never
// computes an indicator itself, it only needs to DRAW pre-computed {time,value} lines.
// KLineChart's indicator system is built around the library computing values FROM OHLC
// data via `calc()`; the idiomatic way to inject externally-computed data is a custom
// indicator whose calc() just looks values up by timestamp from a Map stashed in
// `extendData` — registered once here, then createIndicator()'d per line with its own id.
const EXTERNAL_LINE = 'PT_EXTERNAL_LINE';
let externalLineRegistered = false;
function ensureExternalLineIndicator() {
  if (externalLineRegistered) return;
  externalLineRegistered = true;
  registerIndicator<{ value: number | null }, unknown, { map: Map<number, number>; color: string; dashed?: boolean }>({
    name: EXTERNAL_LINE,
    shortName: '',
    series: 'price',
    precision: 2,
    calc: (dataList, indicator) => {
      const map = indicator.extendData?.map;
      return dataList.map((bar) => ({ value: map ? map.get(bar.timestamp) ?? null : null }));
    },
    figures: [
      {
        key: 'value',
        title: '',
        type: 'line',
        styles: ({ indicator }) => {
          // klinecharts' IndicatorFigureStylesCallback only types `indicator` on the D
          // (result) generic, dropping the E (extendData) one registerIndicator<D,C,E>
          // above was given — extendData's real shape is asserted here instead.
          const ext = indicator.extendData as { map: Map<number, number>; color: string; dashed?: boolean } | undefined;
          return {
            color: ext?.color,
            style: ext?.dashed ? 'dashed' : 'solid',
            dashedValue: [4, 4],
            size: 1,
          };
        },
      },
    ],
  });
}

function buildStyles(theme: Theme): DeepPartial<Styles> {
  // getSemanticColors resolves financial colors AND accent to real, WCAG-contrast-guaranteed
  // values for THIS theme — never read them off COLOR.semantic.* here, those are var()
  // references (see src/ds/tokens.ts) that a canvas context cannot resolve at all.
  const { up, down, accent } = getSemanticColors(theme);
  // Raw theme.canvasTextDisabled/borderDark can be nearly invisible against theme.canvas on some
  // themes (verified: vistaesqueMidnight's canvasTextDisabled is rgb(21,21,21) against a canvas
  // of rgb(0,0,0) — 1.15:1) — same fix as COLOR.text.muted/--border, applied directly since this
  // is a canvas context and can't read those CSS vars (see the note at the top of this file).
  const muted = ensureReadableMuted(theme);
  const border = ensureReadableBorder(theme);
  return {
    grid: {
      horizontal: { color: border, style: 'dashed' },
      vertical: { show: false },
    },
    candle: {
      bar: {
        upColor: up,
        downColor: down,
        noChangeColor: muted,
        upBorderColor: up,
        downBorderColor: down,
        noChangeBorderColor: muted,
        upWickColor: up,
        downWickColor: down,
        noChangeWickColor: muted,
      },
      area: {
        lineColor: accent,
        value: 'close',
        backgroundColor: [
          { offset: 0, color: withAlpha(accent, 0.2) },
          { offset: 1, color: withAlpha(accent, 0) },
        ],
      },
      priceMark: {
        last: { upColor: up, downColor: down, noChangeColor: muted },
      },
      tooltip: { showRule: 'none' },
    } as DeepPartial<Styles['candle']>,
    indicator: {
      // Matches the volume histogram (built-in 'VOL' indicator) to the same up/down as candles.
      ohlc: { upColor: up, downColor: down, noChangeColor: muted },
      tooltip: { showRule: 'none' },
      lastValueMark: { show: false },
    },
    xAxis: { axisLine: { color: border }, tickLine: { color: border }, tickText: { color: muted } },
    yAxis: { axisLine: { color: border }, tickLine: { color: border }, tickText: { color: muted } },
    separator: { color: border },
    crosshair: {
      horizontal: { line: { color: muted }, text: { backgroundColor: accent, color: theme.canvasTextInvert } },
      vertical: { line: { color: muted }, text: { backgroundColor: accent, color: theme.canvasTextInvert } },
    },
  };
}

export const KLineChart: React.FC<KLineChartProps> = ({
  data,
  volumeData = [],
  comparisonData = [],
  indicators = [],
  isLoading,
  chartType,
  interval,
  range,
}) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const klineDataRef = useRef<KChartBar[]>([]);
  const volumeIndicatorId = useRef<string | null>(null);
  const overlayIndicatorIds = useRef<string[]>([]);

  const { openContextMenu } = useContextMenuStore();
  const [lastPriceUnderCursor, setLastPriceUnderCursor] = useState<number | null>(null);
  const themeName = useSettingsStore((s) => s.react95ThemeName);
  const theme = getTheme(themeName);

  ensureExternalLineIndicator();
  const fittedRef = useRef('');
  const intervalRef = useRef(interval);
  intervalRef.current = interval;

  // ── Initialize chart (once) ────────────────────────────────────────────────
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = init(chartContainerRef.current, {
      timezone: MARKET_TIMEZONE,
      styles: buildStyles(theme),
    });
    chartRef.current = chart;
    if (!chart) return;

    chart.setFormatter({
      formatDate: ({ timestamp }) => {
        const date = new Date(timestamp);
        // Daily and longer candles have no time of day worth showing, and need the year.
        if (!intervalRef.current.includes('minute')) {
          return new Intl.DateTimeFormat('en-IN', { timeZone: MARKET_TIMEZONE, day: '2-digit', month: 'short', year: '2-digit' }).format(date);
        }
        const time = new Intl.DateTimeFormat('en-IN', { timeZone: MARKET_TIMEZONE, hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
        return `${new Intl.DateTimeFormat('en-IN', { timeZone: MARKET_TIMEZONE, day: 'numeric', month: 'short' }).format(date)}, ${time}`;
      },
    });

    chart.setDataLoader({
      getBars: ({ callback }) => callback(klineDataRef.current, false),
    });
    // Must come AFTER setDataLoader — see the CHART_SYMBOL/parsePeriod comment above.
    // Either call alone would already trigger a (no-op, since the other is still unset)
    // resetData(); the second call is what actually satisfies the guard and fires getBars().
    chart.setSymbol(CHART_SYMBOL);
    chart.setPeriod(parsePeriod(interval));

    chart.subscribeAction('onCrosshairChange', (crosshair: any) => {
      setLastPriceUnderCursor(crosshair?.kLineData?.close ?? null);
    });

    const resizeObserver = new ResizeObserver(() => chartRef.current?.resize());
    resizeObserver.observe(chartContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      if (chartContainerRef.current) dispose(chartContainerRef.current);
      chartRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Re-paint theme-dependent chart chrome whenever the active react95 theme changes ──
  useEffect(() => {
    chartRef.current?.setStyles(buildStyles(theme));
  }, [theme]);

  // ── Feed OHLC data whenever it changes ──────────────────────────────────────
  // The DataLoader registered once at init reads klineDataRef.current live, so updating the
  // ref and calling resetData() (which re-invokes getBars — see the CHART_SYMBOL comment
  // above for why that actually fires) is all a data change needs; no need to re-register it.
  useEffect(() => {
    klineDataRef.current = (data || []).map((d) => ({
      timestamp: toTimestampMs(d.time),
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
      volume: d.volume,
    }));
    const chart = chartRef.current;
    if (!chart) return;
    chart.resetData();
    // Show the whole period that was asked for. Only when the period itself changes, so a
    // refresh never undoes someone's own zoom.
    const bars = klineDataRef.current;
    const fit = bars.length ? `${range}|${interval}|${bars[0].timestamp}` : '';
    if (!fit || fit === fittedRef.current) return;
    fittedRef.current = fit;
    const width = chart.getSize('candle_pane', 'main')?.width ?? 0;
    if (width > 100) {
      chart.setBarSpace(Math.min(24, Math.max(1, (width - 40) / bars.length)));
      chart.setOffsetRightDistance(20);
      chart.scrollToRealTime();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // ── Keep the chart's period in step with the selected interval ─────────────────────
  // (also re-triggers a data load via the same guard as init — harmless, resetData() is cheap).
  useEffect(() => {
    chartRef.current?.setPeriod(parsePeriod(interval));
  }, [interval]);

  // ── Candle vs line/area rendering — line/area whenever comparing (matches the old
  // Bloomberg-style rule: candles only make sense as the sole series) ────────────────
  useEffect(() => {
    const hasComparisons = comparisonData && comparisonData.length > 0;
    chartRef.current?.setStyles({
      candle: { type: chartType === 'candle' && !hasComparisons ? 'candle_solid' : 'area' },
    });
  }, [chartType, comparisonData]);

  // ── Volume histogram — hidden while comparing, same as before ──────────────────────
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    if (volumeIndicatorId.current) {
      chart.removeIndicator({ id: volumeIndicatorId.current });
      volumeIndicatorId.current = null;
    }
    const hasComparisons = comparisonData && comparisonData.length > 0;
    if (volumeData?.length && !hasComparisons) {
      volumeIndicatorId.current = chart.createIndicator('VOL', false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [volumeData, comparisonData]);

  // ── Comparison lines + technical indicator overlays ─────────────────────────────────
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    overlayIndicatorIds.current.forEach((id) => chart.removeIndicator({ id }));
    overlayIndicatorIds.current = [];

    const addLine = (points: any[], color: string, paneId: string | undefined, series: 'price' | 'normal', dashed = false) => {
      const map = new Map<number, number>();
      (points || []).forEach((p) => {
        const v = p.value ?? p.close;
        if (v != null) map.set(toTimestampMs(p.time), v);
      });
      const id = chart.createIndicator(
        { name: EXTERNAL_LINE, series, paneId, extendData: { map, color, dashed } } as any,
        false
      );
      if (id) overlayIndicatorIds.current.push(id);
    };

    (comparisonData || []).forEach((cd) => {
      addLine(cd.data.map((d) => ({ time: d.time, value: d.close })), cd.color, 'candle_pane', 'price');
    });

    (indicators || []).forEach((ind) => {
      const ownPane = ind.pane === 'own';
      ind.lines.forEach((line) => {
        addLine(line.data, line.color, ownPane ? undefined : 'candle_pane', ownPane ? 'normal' : 'price', !!line.lineStyle);
      });
    });
  }, [comparisonData, indicators]);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    openContextMenu(e.clientX, e.clientY, [
      {
        label: `Copy price ${lastPriceUnderCursor?.toFixed(2) ?? ''}`,
        icon: <Copy size={14} />,
        onClick: () => { if (lastPriceUnderCursor) navigator.clipboard.writeText(lastPriceUnderCursor.toFixed(2)); },
      },
      {
        label: 'Back to latest',
        onClick: () => chartRef.current?.scrollToRealTime(),
      },
    ]);
  };

  return (
    <div
      style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', background: COLOR.bg.canvas }}
      onContextMenuCapture={handleContextMenu}
    >
      <div style={{ flex: 1, position: 'relative' }}>
        <div ref={chartContainerRef} style={{ width: '100%', height: '100%', fontFamily: TYPE.family.mono }} />
        {isLoading && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `color-mix(in srgb, ${COLOR.bg.canvas} 80%, transparent)`, zIndex: 10 }}>
            <Hourglass size={24} />
          </div>
        )}
      </div>
    </div>
  );
};
