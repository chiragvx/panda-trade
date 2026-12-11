import React, { useEffect, useMemo, useState, useRef } from 'react';
import { TextInput, MenuList, MenuListItem, Button as R95Button, Frame } from 'react95';
import { useSelectionStore, useLayoutStore } from '../../store/useStore';
import { COLOR, BORDER, TYPE, LAYOUT, SPACE } from '../../ds/tokens';
import { Change } from '../../ds/components/Change';
import { Button } from '../../ds/components/Button';
import { Text } from '../../ds/components/Text';
import { Divider } from '../../ds/components/Divider';
import { Toolbar } from '../../ds/components/Toolbar';
import { Select } from '../../ds/components/Select';
import { SegmentedControl } from '../../ds/components/SegmentedControl';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { buildSymbolFromFeed, getDisplayTicker } from '../../utils/liveSymbols';
import { upstoxSearch, UpstoxSearchResult } from '../../services/upstoxSearch';
import { BarChart2, LineChart, X, Trash2, Eye, EyeOff, Search, Plus } from 'lucide-react';
import { KLineChart } from './KLineChart';
import { upstoxApi } from '../../services/upstoxApi';
import { useNavigate } from 'react-router-dom';
import { format, subDays, startOfYear, differenceInDays } from 'date-fns';

import {
  calculateSMASeries, calculateEMASeries, calculateRSISeries,
  calculateBollingerBandsSeries, calculateMACDSeries,
  calculateVWAPSeries, calculateStochasticSeries, calculateATRSeries,
} from '../../utils/ta';

const COMPARE_COLORS = [
  '#e8710a', '#9334e6', '#12a39a', '#d01884', '#b08900', '#5f7f1f',
];

interface CompareSymbol {
  instrument_key: string;
  ticker: string;
  name?: string;
  exchange?: string;
  hidden?: boolean;
}

interface IndicatorConfig {
  id: string;
  type: 'SMA' | 'EMA' | 'RSI' | 'BB' | 'MACD' | 'VWAP' | 'STOCH' | 'ATR';
  params: { period: number };
  color: string;
  pane?: 'main' | 'own';
}

interface RangePreset { label: string; range: string; interval: string; days: number; }

const RANGE_PRESETS: RangePreset[] = [
  { label: '1D',  range: '1D',  interval: '1minute',  days: 1 },
  { label: '3D',  range: '3D',  interval: '5minute',  days: 3 },
  { label: '1M',  range: '1M',  interval: 'day',      days: 30 },
  { label: '6M',  range: '6M',  interval: 'day',      days: 180 },
  { label: 'YTD', range: 'YTD', interval: 'day',      days: 0 },
  { label: '1Y',  range: '1Y',  interval: 'day',      days: 365 },
  { label: '5Y',  range: '5Y',  interval: 'month',     days: 1825 },
  { label: 'Max', range: 'MAX', interval: 'month',    days: 4380 },
];

const INTERVAL_OPTIONS = [
  { value: '1minute',  label: '1m' },
  { value: '5minute',  label: '5m' },
  { value: '15minute', label: '15m' },
  { value: '60minute', label: '1H' },
  { value: 'day',      label: 'Daily' },
  { value: 'month',    label: 'Monthly' },
];

const INDICATOR_LIST = [
  { label: 'SMA 20', type: 'SMA', period: 20 },
  { label: 'SMA 50', type: 'SMA', period: 50 },
  { label: 'EMA 13', type: 'EMA', period: 13 },
  { label: 'EMA 21', type: 'EMA', period: 21 },
  { label: 'BB 20',  type: 'BB',  period: 20 },
  { label: 'RSI 14', type: 'RSI', period: 14 },
  { label: 'MACD',   type: 'MACD',period: 12 },
  { label: 'VWAP',   type: 'VWAP',period: 14 },
  { label: 'Stochastic', type: 'STOCH', period: 14 },
  { label: 'ATR 14', type: 'ATR', period: 14 },
];

// ── Inline symbol search input (shared for primary & compare) ─────────────────
interface SymbolSearchInputProps {
  placeholder: string;
  onSelect: (res: UpstoxSearchResult) => void;
  onClose: () => void;
  accessToken: string | null;
  inputRef?: React.RefObject<HTMLInputElement>;
  style?: React.CSSProperties;
}

const SymbolSearchInput: React.FC<SymbolSearchInputProps> = ({
  placeholder, onSelect, onClose, accessToken, inputRef, style,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UpstoxSearchResult[]>([]);
  const [done, setDone] = useState('');
  const localRef = useRef<HTMLInputElement>(null);
  const ref = inputRef || localRef;

  useEffect(() => { ref.current?.focus(); }, []);

  useEffect(() => {
    if (query.length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      if (accessToken) {
        try { setResults(await upstoxSearch.searchSymbols(accessToken, query)); } catch { setResults([]); }
      }
      setDone(query);
    }, 250);
    return () => clearTimeout(t);
  }, [query, accessToken]);

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: SPACE[1], minWidth: '180px', ...style }}>
      <Search size={11} style={{ color: COLOR.semantic.info, flexShrink: 0 }} />
      <TextInput
        ref={ref}
        value={query}
        onChange={e => setQuery(e.target.value)}
        onKeyDown={e => { if (e.key === 'Escape') onClose(); if (e.key === 'Enter' && results[0]) { onSelect(results[0]); onClose(); } }}
        placeholder={placeholder}
        style={{ fontFamily: TYPE.family.mono, fontSize: TYPE.size.xs, width: '150px', flexShrink: 0 }}
      />
      {query && (
        <button onClick={() => setQuery('')} aria-label="Clear search" style={{ border: 'none', background: 'transparent', color: COLOR.text.muted, cursor: 'pointer', padding: 0, lineHeight: 1, flexShrink: 0 }}>
          <X size={10} />
        </button>
      )}
      {query.length >= 2 && results.length === 0 && done === query && (
        <Frame variant="window" shadow style={{ position: 'absolute', top: '100%', left: 0, padding: '8px 12px', zIndex: 300, fontSize: TYPE.size.xs }}>{accessToken ? 'Nothing found' : 'Connect Upstox to search'}</Frame>
      )}
      {results.length > 0 && (
        <MenuList fullWidth shadow style={{ position: 'absolute', top: '100%', left: 0, minWidth: '260px', maxHeight: '280px', overflowY: 'auto', zIndex: 300 }}>
          {results.map(res => (
            <MenuListItem
              key={res.instrumentKey}
              onMouseDown={e => { e.preventDefault(); onSelect(res); onClose(); }}
              style={{ justifyContent: 'space-between', height: 'auto', lineHeight: 'normal', padding: '6px 10px' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', alignItems: 'flex-start' }}>
                <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.black, fontFamily: TYPE.family.mono, color: 'inherit' }}>{res.ticker}</span>
                {res.name && res.name !== res.ticker && (
                  <span style={{ fontSize: TYPE.size.xs, color: 'inherit', opacity: 0.7, fontFamily: TYPE.family.mono }}>{res.name}</span>
                )}
              </div>
              <span style={{ fontSize: TYPE.size.xs, color: 'inherit', opacity: 0.7, fontFamily: TYPE.family.mono, letterSpacing: TYPE.letterSpacing.wide }}>{res.exchange}</span>
            </MenuListItem>
          ))}
        </MenuList>
      )}
    </div>
  );
};

// ── Floating series legend (overlaid on chart top-left) ───────────────────────
interface SeriesLegendProps {
  compareSymbols: CompareSymbol[];
  legendData: Array<{ id: string; label: string; color: string; pctChange: number | null }> | null;
  currentPrice: number;
  liveChangePct: number;
  isComparing: boolean;
  accessToken: string | null;
  onChangePrimary: (res: UpstoxSearchResult) => void;
  onAddCompare: (res: UpstoxSearchResult) => void;
  onRemoveCompare: (key: string) => void;
  onToggleHidden: (key: string) => void;
}

const SeriesLegend: React.FC<SeriesLegendProps> = ({
  compareSymbols, legendData, currentPrice, liveChangePct, isComparing,
  accessToken, onChangePrimary, onAddCompare, onRemoveCompare, onToggleHidden,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [primarySearchOpen, setPrimarySearchOpen] = useState(false);
  const [addSearchOpen, setAddSearchOpen] = useState(false);

  const primary = compareSymbols[0];
  const comparisons = compareSymbols.slice(1);
  const primaryLabel = getDisplayTicker({
    ticker: primary?.ticker,
    name: primary?.name,
    instrumentKey: primary?.instrument_key,
    fallback: '--',
  });

  const getPct = (id: string) => legendData?.find(l => l.id === id || l.label === (compareSymbols.find(s => s.instrument_key === id)?.ticker))?.pctChange ?? null;
  const primaryPct = legendData?.find(l => l.id === 'main')?.pctChange ?? null;

  const ROW: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: SPACE[2],
    padding: '2px 2px', fontSize: TYPE.size.xs,
    fontFamily: TYPE.family.mono, fontWeight: TYPE.weight.bold,
    letterSpacing: TYPE.letterSpacing.wide, whiteSpace: 'nowrap',
  };

  // Small square react95 buttons for the inline row actions (change/hide/remove) —
  // real Win95 chrome (bevel appears on hover/press), just sized for a dense legend.
  const iconBtnStyle: React.CSSProperties = { padding: '1px', minWidth: 0, lineHeight: 1 };

  return (
    <Frame
      variant="window"
      shadow
      style={{
        position: 'absolute', top: '10px', left: '10px', zIndex: 20,
        display: 'flex', flexDirection: 'column', gap: '2px',
        padding: '4px 6px', minWidth: '190px', pointerEvents: 'auto',
      }}
    >
      {/* Primary symbol row */}
      <div
        onMouseEnter={() => setHoveredId('__primary')}
        onMouseLeave={() => setHoveredId(null)}
        style={{ ...ROW, cursor: 'text' }}
      >
        {primarySearchOpen ? (
          <>
            <div onClick={() => setPrimarySearchOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 298 }} />
            <div style={{ position: 'relative', zIndex: 299, flex: 1 }}>
              <SymbolSearchInput
                placeholder="Change symbol..."
                onSelect={res => { onChangePrimary(res); setPrimarySearchOpen(false); }}
                onClose={() => setPrimarySearchOpen(false)}
                accessToken={accessToken}
              />
            </div>
          </>
        ) : (
          <>
            <span style={{ width: '8px', height: '8px', background: COLOR.semantic.info, flexShrink: 0, display: 'inline-block' }} />
            <span
              onClick={() => setPrimarySearchOpen(true)}
              style={{ color: COLOR.text.primary, fontWeight: TYPE.weight.black, cursor: 'pointer' }}
              title="Change symbol"
            >
              {primaryLabel}
            </span>
            {primary?.exchange && (
              <span style={{ color: COLOR.text.muted }}>· {primary.exchange.replace('NSE_INDEX|', '').replace('NSE_EQ|', '').split('|')[0]}</span>
            )}
            {hoveredId === '__primary' ? (
              <R95Button variant="thin" size="sm" square onClick={() => setPrimarySearchOpen(true)} title="Change symbol" aria-label="Change symbol" style={{ ...iconBtnStyle, color: COLOR.text.secondary }}>
                <Search size={11} />
              </R95Button>
            ) : (
              <>
                {!isComparing && currentPrice > 0 && (
                  <span style={{ color: COLOR.text.secondary }}>₹{currentPrice.toFixed(2)}</span>
                )}
                {!isComparing && <Change value={liveChangePct} format="percent" size="sm" />}
                {isComparing && primaryPct !== null && (
                  <span style={{ color: primaryPct >= 0 ? COLOR.semantic.up : COLOR.semantic.down }}>
                    {primaryPct >= 0 ? '+' : ''}{primaryPct.toFixed(2)}%
                  </span>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Comparison rows */}
      {comparisons.map((s, idx) => {
        const color = COMPARE_COLORS[idx % COMPARE_COLORS.length];
        const ld = legendData?.find(l => l.id === s.instrument_key);
        const pct = ld?.pctChange ?? null;
        const isHovered = hoveredId === s.instrument_key;
        const compareLabel = getDisplayTicker({
          ticker: s.ticker,
          name: s.name,
          instrumentKey: s.instrument_key,
        });
        return (
          <div
            key={s.instrument_key}
            onMouseEnter={() => setHoveredId(s.instrument_key)}
            onMouseLeave={() => setHoveredId(null)}
            style={{ ...ROW, opacity: s.hidden ? 0.4 : 1 }}
          >
            <span style={{ width: '8px', height: '8px', background: color, flexShrink: 0, display: 'inline-block' }} />
            <span style={{ color: COLOR.text.primary }}>{compareLabel}</span>
            {s.exchange && (
              <span style={{ color: COLOR.text.muted }}>· {s.exchange.replace('NSE_INDEX|', '').replace('NSE_EQ|', '').split('|')[0]}</span>
            )}
            {isHovered ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '2px', marginLeft: SPACE[1] }}>
                <R95Button variant="thin" size="sm" square onClick={() => onToggleHidden(s.instrument_key)} title={s.hidden ? 'Show' : 'Hide'} aria-label={s.hidden ? 'Show' : 'Hide'} style={iconBtnStyle}>
                  {s.hidden ? <EyeOff size={11} /> : <Eye size={11} />}
                </R95Button>
                <R95Button variant="thin" size="sm" square onClick={() => onRemoveCompare(s.instrument_key)} title="Remove" aria-label={`Remove ${compareLabel}`} style={{ ...iconBtnStyle, color: COLOR.semantic.down }}>
                  <Trash2 size={11} />
                </R95Button>
              </div>
            ) : (
              pct !== null && (
                <span style={{ color: pct >= 0 ? COLOR.semantic.up : COLOR.semantic.down, marginLeft: SPACE[1] }}>
                  {pct >= 0 ? '+' : ''}{pct.toFixed(2)}%
                </span>
              )
            )}
          </div>
        );
      })}

      <Divider style={{ margin: '1px 0' }} />

      {/* Add comparison */}
      {addSearchOpen ? (
        <>
          <div onClick={() => setAddSearchOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 298 }} />
          <div style={{ ...ROW, position: 'relative', zIndex: 299 }}>
            <SymbolSearchInput
              placeholder="Add symbol..."
              onSelect={res => { onAddCompare(res); setAddSearchOpen(false); }}
              onClose={() => setAddSearchOpen(false)}
              accessToken={accessToken}
            />
          </div>
        </>
      ) : (
        <R95Button variant="flat" size="sm" onClick={() => setAddSearchOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: SPACE[1], color: COLOR.text.secondary, justifyContent: 'flex-start' }}>
          <Plus size={11} />
          <span>Add symbol</span>
        </R95Button>
      )}

    </Frame>
  );
};


// ── Main ChartWidget ──────────────────────────────────────────────────────────
export const ChartWidget: React.FC = () => {
  const { prices, setInstrumentMeta, accessToken } = useUpstoxStore();
  const { selectedSymbol, setSelectedSymbol } = useSelectionStore();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [chartData, setChartData] = useState<any[]>([]);
  const [activePreset, setActivePreset] = useState<RangePreset>(RANGE_PRESETS[0]);
  const [interval, setInterval] = useState('1minute');
  const [chartType, setChartType] = useState<'candle' | 'line'>('candle');

  const [compareSymbols, setCompareSymbols] = useState<CompareSymbol[]>([
    { instrument_key: 'NSE_INDEX|Nifty 50', ticker: 'NIFTY 50', name: 'Nifty 50', exchange: 'NSE_INDEX' },
  ]);
  const [compareDataMap, setCompareDataMap] = useState<Record<string, any[]>>({});
  const [activeIndicators, setActiveIndicators] = useState<IndicatorConfig[]>([]);
  const [showIndicatorMenu, setShowIndicatorMenu] = useState(false);

  // Primary inline search (toolbar)
  const [primarySearchActive, setPrimarySearchActive] = useState(false);
  const [searchMode, setSearchMode] = useState<'change' | 'compare'>('change');

  // ─── computed ────────────────────────────────────────────────────────────────

  const daysBack = useMemo(() => {
    if (activePreset.range === 'YTD') return differenceInDays(new Date(), startOfYear(new Date()));
    return activePreset.days;
  }, [activePreset]);

  const displayTicker = useMemo(() => {
    const main = compareSymbols[0];
    if (!main) return '--';
    return getDisplayTicker({
      ticker: main.ticker,
      name: main.name,
      instrumentKey: main.instrument_key,
      fallback: '--',
    });
  }, [compareSymbols]);

  const mainSym = compareSymbols[0];
  const liveFeed = mainSym ? prices[mainSym.instrument_key] : undefined;
  const currentPrice = Number(liveFeed?.ltp ?? 0);
  const liveChangePct = Number(liveFeed?.pChange ?? 0);
  const isComparing = compareSymbols.length > 1;

  // ─── handlers ────────────────────────────────────────────────────────────────

  const handlePresetChange = (preset: RangePreset) => {
    setActivePreset(preset);
    setInterval(preset.interval);
  };

  useEffect(() => {
    if (!selectedSymbol?.instrument_key) return;
    const current = compareSymbols[0];
    if (current?.instrument_key === selectedSymbol.instrument_key) return;
    if (!selectedSymbol.instrument_key) return;
    setCompareSymbols(prev => [
      { instrument_key: selectedSymbol.instrument_key!, ticker: selectedSymbol.ticker, name: selectedSymbol.name || selectedSymbol.ticker, exchange: selectedSymbol.exchange || '' },
      ...prev.slice(1),
    ]);
  }, [selectedSymbol]);

  const changePrimary = (res: UpstoxSearchResult) => {
    setCompareSymbols(prev => [
      { instrument_key: res.instrumentKey, ticker: res.ticker, name: res.name, exchange: res.exchange },
      ...prev.slice(1),
    ]);
    setInstrumentMeta({ [res.instrumentKey]: { ticker: res.ticker, name: res.name, exchange: res.exchange } });
    // Keep the order ticket and everything else on the same stock as the chart.
    setSelectedSymbol(buildSymbolFromFeed(res.instrumentKey, prices[res.instrumentKey], { ticker: res.ticker, name: res.name, exchange: res.exchange } as any));
    setPrimarySearchActive(false);
  };

  const addCompare = (res: UpstoxSearchResult) => {
    if (compareSymbols.some(s => s.instrument_key === res.instrumentKey)) return;
    setCompareSymbols(prev => [...prev, {
      instrument_key: res.instrumentKey, ticker: res.ticker,
      name: res.name, exchange: res.exchange,
    }]);
    setInstrumentMeta({ [res.instrumentKey]: { ticker: res.ticker, name: res.name, exchange: res.exchange } });
  };

  const removeCompare = (key: string) => {
    setCompareSymbols(prev => prev.filter(s => s.instrument_key !== key));
    setCompareDataMap(prev => { const n = { ...prev }; delete n[key]; return n; });
  };

  const toggleHidden = (key: string) => {
    setCompareSymbols(prev => prev.map(s => s.instrument_key === key ? { ...s, hidden: !s.hidden } : s));
  };

  const addIndicator = (type: string, period: number = 14) => {
    const id = `${type}_${period}_${Date.now()}`;
    const COLOR_MAP: Record<string, string> = {
      SMA: '#3b82f6', EMA: '#fbbf24', RSI: '#ec4899',
      BB: '#a855f7', MACD: '#06b6d4', VWAP: '#f97316',
      STOCH: '#10b981', ATR: '#f43f5e',
    };
    const PANE_MAP: Record<string, 'main' | 'own'> = { RSI: 'own', MACD: 'own', STOCH: 'own', ATR: 'own' };
    setActiveIndicators(prev => [...prev, { id, type: type as any, params: { period }, color: COLOR_MAP[type] || '#888', pane: PANE_MAP[type] || 'main' }]);
    setShowIndicatorMenu(false);
  };

  const removeIndicator = (id: string) => setActiveIndicators(prev => prev.filter(i => i.id !== id));

  // ─── data fetch ──────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!accessToken || compareSymbols.length === 0) { setChartData([]); setCompareDataMap({}); return; }
    let stale = false;
    const fetchData = async () => {
      setLoading(true);
      setFailed(false);
      const toDate = format(new Date(), 'yyyy-MM-dd');
      // Short intraday ranges reach back past weekends and holidays, then keep the last sessions;
      // daily and monthly candles need enough days to draw more than one bar.
      const intraday = interval.includes('minute');
      const span = intraday ? Math.max(daysBack, daysBack <= 3 ? daysBack + 6 : 0)
        : Math.max(daysBack, interval === 'month' ? 730 : 10);
      const sessions = intraday && daysBack <= 3 ? daysBack : Infinity;
      const fromDate = format(subDays(new Date(), span), 'yyyy-MM-dd');
      let mainLoaded = false;
      const newMap: Record<string, any[]> = {};
      await Promise.all(compareSymbols.map(async (sym, index) => {
        try {
          const res = await upstoxApi.getHistoricalData(accessToken, sym.instrument_key, interval, fromDate, toDate);
          if (res.status === 'success' && res.data?.candles) {
            const isIntraday = interval.includes('minute');
            const toChartTime = (unix: number) => isIntraday ? unix
              : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(unix * 1000));
            const mapped = res.data.candles
              .map((c: any) => ({ time: toChartTime(c[0]), open: c[1], high: c[2], low: c[3], close: c[4], volume: c[5] }))
              .sort((a: any, b: any) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0);
            const deduped: any[] = [];
            for (let i = 0; i < mapped.length; i++) {
              if (i === 0 || mapped[i].time > mapped[i - 1].time) deduped.push(mapped[i]);
            }
            let kept = deduped;
            if (Number.isFinite(sessions)) {
              const day = (t: number) => Math.floor((t + 19800) / 86400);
              const days = [...new Set(deduped.map(d => day(d.time)))].slice(-sessions);
              kept = deduped.filter(d => days.includes(day(d.time)));
            }
            if (stale) return;
            if (index === 0) { mainLoaded = kept.length > 0; setChartData(kept); }
            else newMap[sym.instrument_key] = kept.map(d => ({ time: d.time, close: d.close }));
          }
        } catch {}
      }));
      if (stale) return;
      if (!mainLoaded) { setChartData([]); setFailed(true); }
      setCompareDataMap(newMap);
      setLoading(false);
    };
    fetchData();
    return () => { stale = true; };
  }, [compareSymbols, interval, daysBack, accessToken]);

  // ─── derived series data ──────────────────────────────────────────────────────

  const volumeData = useMemo(() => chartData.map(d => ({
    time: d.time, value: d.volume || 0,
    color: d.close >= d.open ? COLOR.chart.volumeUp : COLOR.chart.volumeDown,
  })), [chartData]);

  const calculatedIndicators = useMemo(() => {
    const ohlc = chartData.map(d => ({ time: d.time, close: d.close }));
    if (ohlc.length === 0) return [];
    return activeIndicators.map(ind => {
      let lines: any[] = [];
      if (ind.type === 'SMA') lines = [{ id: 'sma', data: calculateSMASeries(ohlc, ind.params.period), color: ind.color }];
      else if (ind.type === 'EMA') lines = [{ id: 'ema', data: calculateEMASeries(ohlc, ind.params.period), color: ind.color }];
      else if (ind.type === 'RSI') lines = [{ id: 'rsi', data: calculateRSISeries(ohlc, ind.params.period), color: ind.color }];
      else if (ind.type === 'BB') {
        const { upper, middle, lower } = calculateBollingerBandsSeries(ohlc, ind.params.period);
        lines = [
          { id: 'upper', data: upper, color: ind.color, opacity: 0.5 },
          { id: 'middle', data: middle, color: ind.color, dash: [4, 4] },
          { id: 'lower', data: lower, color: ind.color, opacity: 0.5 },
        ];
      } else if (ind.type === 'MACD') {
        const { macd, signal, histogram } = calculateMACDSeries(ohlc);
        lines = [
          { id: 'macd', data: macd, color: '#2563eb' },
          { id: 'signal', data: signal, color: '#dc2626' },
          { id: 'hist', data: histogram, color: '#10b981', type: 'histogram' },
        ];
      } else if (ind.type === 'VWAP') {
        const full = chartData.map(d => ({ time: d.time, close: d.close, volume: d.volume }));
        lines = [{ id: 'vwap', data: calculateVWAPSeries(full), color: ind.color }];
      } else if (ind.type === 'STOCH') {
        const full = chartData.map(d => ({ time: d.time, high: d.high, low: d.low, close: d.close }));
        const { k, d: dLine } = calculateStochasticSeries(full);
        lines = [{ id: 'k', data: k, color: '#3b82f6' }, { id: 'd', data: dLine, color: '#f59e0b' }];
      } else if (ind.type === 'ATR') {
        const full = chartData.map(d => ({ time: d.time, high: d.high, low: d.low, close: d.close }));
        lines = [{ id: 'atr', data: calculateATRSeries(full), color: ind.color }];
      }
      return { ...ind, lines };
    });
  }, [chartData, activeIndicators]);

  const comparisonProps = useMemo(() => compareSymbols.slice(1)
    .filter(s => !s.hidden)
    .map((s) => ({
      id: s.instrument_key,
      ticker: s.ticker,
      color: COMPARE_COLORS[compareSymbols.slice(1).indexOf(s) % COMPARE_COLORS.length],
      data: compareDataMap[s.instrument_key] || [],
    })), [compareSymbols, compareDataMap]);

  const legendData = useMemo(() => {
    if (!isComparing) return null;
    const allSeries = [
      { id: 'main', label: displayTicker, color: COLOR.semantic.info, vals: chartData.map(d => d.close) },
      ...compareSymbols.slice(1).map((s, idx) => ({
        id: s.instrument_key,
        label: getDisplayTicker({ ticker: s.ticker, name: s.name, instrumentKey: s.instrument_key }),
        color: COMPARE_COLORS[idx % COMPARE_COLORS.length],
        vals: (compareDataMap[s.instrument_key] || []).map((d: any) => d.close),
      })),
    ];
    return allSeries.map(s => {
      if (s.vals.length < 2) return { ...s, pctChange: null };
      const pctChange = ((s.vals[s.vals.length - 1] - s.vals[0]) / s.vals[0]) * 100;
      return { ...s, pctChange };
    });
  }, [isComparing, displayTicker, chartData, compareSymbols, compareDataMap]);

  const startDate = chartData.length > 0
    ? format(typeof chartData[0].time === 'string' ? new Date(chartData[0].time) : new Date(chartData[0].time * 1000), 'dd/MM/yyyy')
    : '';

  // ─── render ───────────────────────────────────────────────────────────────────

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: COLOR.bg.canvas, overflow: 'hidden' }}>

      {/* ── Toolbar ─────────────────────────────────────────────────────────── */}
      <Toolbar stretch style={{ height: 'auto', flexWrap: 'wrap', rowGap: 2, alignItems: 'center' }}>

        {/* Symbol search */}
        <div style={{ position: 'relative', height: '30px', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          {primarySearchActive ? (
            <>
              <div onClick={() => setPrimarySearchActive(false)} style={{ position: 'fixed', inset: 0, zIndex: 98 }} />
              <div style={{ position: 'relative', zIndex: 99, padding: `0 ${LAYOUT.cellPadH}` }}>
                <SymbolSearchInput
                  key={searchMode}
                  placeholder={searchMode === 'change' ? 'Show another stock' : 'Compare with'}
                  onSelect={res => { (searchMode === 'change' ? changePrimary : addCompare)(res); setPrimarySearchActive(false); }}
                  onClose={() => setPrimarySearchActive(false)}
                  accessToken={accessToken}
                />
              </div>
            </>
          ) : (
            <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setSearchMode('change'); setPrimarySearchActive(true); }}
              title="Show another stock"
              style={{ display: 'inline-flex', alignItems: 'center', gap: SPACE[2] }}
            >
              <Search size={11} style={{ color: COLOR.text.muted, flexShrink: 0 }} />
              <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.black, color: COLOR.text.primary, fontFamily: TYPE.family.mono, letterSpacing: TYPE.letterSpacing.wide, whiteSpace: 'nowrap' }}>
                {displayTicker}
              </span>
              {currentPrice > 0 && <>
                <span style={{ fontSize: TYPE.size.xs, color: COLOR.text.secondary, fontWeight: TYPE.weight.bold, fontFamily: TYPE.family.mono }}>
                  ₹{currentPrice.toFixed(2)}
                </span>
                <Change value={liveChangePct} format="percent" size="sm" />
              </>}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { setSearchMode('compare'); setPrimarySearchActive(true); }} title="Compare with another stock" style={{ display: 'inline-flex', alignItems: 'center', gap: SPACE[1] }}>
              <Plus size={11} /> Compare
            </Button>
            </>
          )}
        </div>

        {/* Range buttons */}
        <SegmentedControl
          options={RANGE_PRESETS.map(p => ({ label: p.label, value: p.range }))}
          value={activePreset.range}
          onChange={val => {
            const preset = RANGE_PRESETS.find(p => p.range === val);
            if (preset) handlePresetChange(preset);
          }}
          size="xs"
          style={{ padding: `0 ${LAYOUT.cellPadH}`, alignItems: 'center', flexWrap: 'wrap' }}
        />

        <Divider orientation="vertical" length="26px" />

        {/* Interval dropdown */}
        <div style={{ width: '5.5rem', flexShrink: 0 }}>
          <Select value={interval} onChange={e => setInterval(e.target.value)} selectSize="sm">
            {INTERVAL_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </Select>
        </div>

        <Divider orientation="vertical" length="26px" />

        {/* Chart type */}
        <R95Button variant="thin" active={chartType === 'candle'} onClick={() => setChartType('candle')} title="Candlestick" aria-label="Candlestick chart" size="sm" square style={{ color: chartType === 'candle' ? COLOR.semantic.info : COLOR.text.muted }}>
          <BarChart2 size={12} />
        </R95Button>
        <R95Button variant="thin" active={chartType === 'line'} onClick={() => setChartType('line')} title="Line" aria-label="Line chart" size="sm" square style={{ color: chartType === 'line' ? COLOR.semantic.info : COLOR.text.muted }}>
          <LineChart size={12} />
        </R95Button>

        <Divider orientation="vertical" length="26px" />

        {/* Indicators */}
        <div style={{ position: 'relative', height: '30px', display: 'flex', alignItems: 'center' }}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowIndicatorMenu(v => !v)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: SPACE[1], color: activeIndicators.length > 0 ? COLOR.semantic.info : COLOR.text.secondary }}
          >
            <span style={{ fontStyle: 'italic', fontFamily: 'serif', fontSize: '13px', lineHeight: 1 }}>ƒx</span>
            {activeIndicators.length > 0 ? `Indicators (${activeIndicators.length})` : 'Indicators'}
          </Button>
          {showIndicatorMenu && (
            <>
              <div onClick={() => setShowIndicatorMenu(false)} style={{ position: 'fixed', inset: 0, zIndex: 100 }} />
              <MenuList fullWidth shadow style={{ position: 'absolute', top: '100%', left: 0, zIndex: 200, minWidth: '150px' }}>
                {INDICATOR_LIST.map(item => (
                  <MenuListItem key={item.label} onClick={() => addIndicator(item.type, item.period)}>
                    {item.label}
                  </MenuListItem>
                ))}
                {activeIndicators.length > 0 && (
                  <>
                    <Divider style={{ margin: '2px 0' }} />
                    {activeIndicators.map(ind => (
                      <MenuListItem key={ind.id} style={{ justifyContent: 'space-between', cursor: 'default' }}>
                        <span style={{ color: ind.color, fontSize: TYPE.size.xs, fontFamily: TYPE.family.mono, fontWeight: TYPE.weight.black }}>{ind.type} {ind.params.period}</span>
                        <R95Button variant="thin" size="sm" square onClick={() => removeIndicator(ind.id)} title="Remove" aria-label={`Remove ${ind.type} ${ind.params.period} indicator`} style={{ padding: '1px', minWidth: 0, marginLeft: SPACE[2] }}>
                          <X size={10} />
                        </R95Button>
                      </MenuListItem>
                    ))}
                  </>
                )}
              </MenuList>
            </>
          )}
        </div>
      </Toolbar>

      {/* ── Chart area ──────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {!accessToken ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
            <Text color="muted" weight="bold">Connect Upstox to see charts</Text>
            <Button size="sm" variant="primary" onClick={() => navigate('/api')}>Connect</Button>
          </div>
        ) : (
          <>
            <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
              <KLineChart
                data={chartData}
                volumeData={volumeData}
                comparisonData={comparisonProps}
                indicators={calculatedIndicators}
                isLoading={loading}
                chartType={chartType}
                interval={interval}
                range={activePreset.range}
              />
              {failed && !loading && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                  <Text color="muted" weight="bold">No price history for {displayTicker} over this range</Text>
                </div>
              )}
              {/* Floating series legend */}
              {isComparing && <SeriesLegend
                compareSymbols={compareSymbols}
                legendData={legendData}
                currentPrice={currentPrice}
                liveChangePct={liveChangePct}
                isComparing={isComparing}
                accessToken={accessToken}
                onChangePrimary={changePrimary}
                onAddCompare={addCompare}
                onRemoveCompare={removeCompare}
                onToggleHidden={toggleHidden}
              />}
            </div>

            {/* Normalized legend strip */}
            {isComparing && legendData && legendData.length > 0 && (
              <Frame variant="status" style={{
                display: 'flex', alignItems: 'center', flexWrap: 'wrap',
                gap: `0 ${SPACE[4]}`, padding: `${SPACE[1]} ${LAYOUT.cellPadH}`,
                flexShrink: 0, minHeight: '1.75rem',
              }}>
                {startDate && (
                  <span style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted, fontFamily: TYPE.family.mono, fontWeight: TYPE.weight.bold, letterSpacing: TYPE.letterSpacing.wide, whiteSpace: 'nowrap', marginRight: SPACE[2] }}>
                    Change since {startDate}
                  </span>
                )}
                {legendData.map(s => (
                  <span key={s.id} style={{ display: 'inline-flex', alignItems: 'center', gap: SPACE[1], whiteSpace: 'nowrap' }}>
                    <span style={{ width: '12px', height: '2px', background: s.color, display: 'inline-block', flexShrink: 0 }} />
                    <span style={{ fontSize: TYPE.size.xs, fontFamily: TYPE.family.mono, fontWeight: TYPE.weight.black, color: s.color }}>{s.label}</span>
                    {s.pctChange !== null && (
                      <span style={{ fontSize: TYPE.size.xs, fontFamily: TYPE.family.mono, fontWeight: TYPE.weight.bold, color: s.pctChange >= 0 ? COLOR.semantic.up : COLOR.semantic.down }}>
                        {s.pctChange >= 0 ? '+' : ''}{s.pctChange.toFixed(2)}%
                      </span>
                    )}
                  </span>
                ))}
              </Frame>
            )}
          </>
        )}
      </div>
    </div>
  );
};
