import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Button, COLOR, DataTable, TYPE } from '../../ds';
import { useSelectionStore, useWatchlistStore } from '../../store/useStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { monthNo, squares, type Box, type Stock, type Verdict } from './engine';
import { GROUPS, LENSES, VERDICT, heat, monthLabel, pct, priceAt, rs, verdictColor, type Lens } from './lenses';

export const text: React.CSSProperties = { fontSize: TYPE.size.sm, color: COLOR.text.primary, lineHeight: 1.4 };
export const soft: React.CSSProperties = { ...text, color: COLOR.text.secondary };
export const well: React.CSSProperties = { background: COLOR.bg.canvas, border: `1px solid ${COLOR.bg.border}` };
const bareButton: React.CSSProperties = { border: 0, padding: 0, margin: 0, font: 'inherit', color: 'inherit', background: 'none', cursor: 'pointer' };

export function useSize<T extends HTMLElement>(): [React.RefObject<T | null>, { w: number; h: number }] {
  const ref = useRef<T>(null);
  const [size, set] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => set({ w: Math.floor(e.contentRect.width), h: Math.floor(e.contentRect.height) }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

interface ViewProps { list: Stock[]; selected: string | null; onPick: (t: string) => void }

// ── map ──
const Tile: React.FC<{ box: Box<Stock>; lens: Lens; month: string | null; selected: boolean; onPick: (t: string) => void }> = ({ box, lens, month, selected, onPick }) => {
  const o = box.item;
  const w = Math.max(0, box.w - 2);
  const h = Math.max(0, box.h - 2);
  const v = lens.value(o, month);
  const long = o.n.length <= 12 && w > 92 ? o.n : o.sn;
  // Largest name that fits on one line; the ticker stands in when the short name can't.
  const fit = (s: string) => Math.min(18, h / 2.6, (w - 6) / (s.length * 0.6));
  const name = fit(long) >= 10 ? long : fit(o.t) > fit(o.sn) ? o.t : o.sn;
  const fs = fit(name);
  const label = `${o.n}\n${VERDICT[o.v]}\n${lens.short}: ${pct(v, 1, !lens.oneWay)}\nPrice: ${rs(priceAt(o, month) ?? o.price)}`;
  return (
    <button
      type="button"
      onClick={() => onPick(o.t)}
      title={label}
      aria-label={label.replace(/\n/g, ', ')}
      style={{
        ...bareButton, ...heat(lens, v), position: 'absolute', left: box.x + 1, top: box.y + 1, width: w, height: h, overflow: 'hidden',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: 1.15,
        outline: selected ? `3px solid ${COLOR.semantic.info}` : undefined, outlineOffset: -3, zIndex: selected ? 2 : undefined,
      }}
    >
      {fs >= 8 && <span style={{ fontSize: fs, fontWeight: TYPE.weight.bold, whiteSpace: 'nowrap' }}>{name}</span>}
      {fs >= 8 && h >= 30 && w >= 34 && v != null && <span style={{ fontSize: Math.min(13, Math.max(10, fs * 0.8)) }}>{pct(v, 0, !lens.oneWay)}</span>}
    </button>
  );
};

export const HeatMap: React.FC<ViewProps & { lens: Lens; month: string | null }> = ({ list, lens, month, selected, onPick }) => {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const groups = useMemo(() => {
    const by = GROUPS.map((g) => list.filter((o) => o.gp === g)).filter((g) => g.length);
    const sized = by.map((g) => ({ item: g, w: g.reduce((a, o) => a + o.size ** 0.62, 0) }));
    return squares(sized, 0, 0, w, h).map((b) => {
      const head = b.h > 44 && b.w > 40 ? 16 : 0;
      return { name: b.item[0].gp, x: b.x, y: b.y, w: b.w, head, tiles: squares(b.item.map((o) => ({ item: o, w: o.size ** 0.62 })), b.x + 1, b.y + head, b.w - 3, b.h - head - 3) };
    });
  }, [list, w, h]);
  return (
    <div ref={ref} style={{ ...well, position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden' }}>
      {groups.map((g) => (
        <React.Fragment key={g.name}>
          {g.head > 0 && (
            <div style={{ position: 'absolute', left: g.x + 3, top: g.y, width: g.w - 6, height: g.head, lineHeight: '16px', fontSize: 11, fontWeight: TYPE.weight.bold, color: COLOR.text.primary, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{g.name}</div>
          )}
          {g.tiles.map((b) => <Tile key={b.item.t} box={b} lens={lens} month={month} selected={selected === b.item.t} onPick={onPick} />)}
        </React.Fragment>
      ))}
    </div>
  );
};

// ── quadrant: price against profit growth ──
export const Quadrant: React.FC<ViewProps> = ({ list, selected, onPick }) => {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const pts = list.filter((o) => o.gap != null && o.g != null).sort((a, b) => b.size - a.size); // big dots behind small ones
  const [x0, x1, y0, y1] = [-50, 50, -20, 50];
  const L = 42, R = 14, T = 30, B = 34;
  const cl = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const X = (v: number) => L + ((cl(v, x0, x1) - x0) / (x1 - x0)) * (w - L - R);
  const Y = (v: number) => h - B - ((cl(v, y0, y1) - y0) / (y1 - y0)) * (h - T - B);
  const corners: [string, number, number, 'start' | 'end'][] = [
    ['Cheap and growing', X(x0) + 6, T + 14, 'start'], ['Expensive but growing', X(x1) - 6, T + 14, 'end'],
    ['Cheap and shrinking', X(x0) + 6, h - B - 8, 'start'], ['Expensive and shrinking', X(x1) - 6, h - B - 8, 'end'],
  ];
  const labelled = new Set(pts.slice(0, w > 700 ? 14 : 6).map((o) => o.t));
  if (selected) labelled.add(selected);
  const t: React.CSSProperties = { fontSize: 11, fill: COLOR.text.primary };
  return (
    <div ref={ref} style={{ ...well, position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden' }}>
      {w > 60 && h > 80 && (
        <svg width={w} height={h} style={{ display: 'block' }} role="group" aria-label="Price against fair value, and profit growth">
          {corners.map(([s, x, y, a]) => <text key={s} x={x} y={y} textAnchor={a} style={{ ...t, fill: COLOR.text.secondary, fontWeight: 600 }}>{s}</text>)}
          <line x1={X(0)} x2={X(0)} y1={T} y2={h - B} stroke={COLOR.text.primary} strokeOpacity={0.3} />
          <line x1={L} x2={w - R} y1={Y(0)} y2={Y(0)} stroke={COLOR.text.primary} strokeOpacity={0.3} />
          {[-50, -25, 0, 25, 50].map((v) => <text key={v} x={X(v)} y={h - B + 14} textAnchor={v === 50 ? 'end' : 'middle'} style={t}>{pct(v)}</text>)}
          {[0, 25, 50].map((v) => <text key={v} x={L - 6} y={Y(v) + 4} textAnchor="end" style={t}>{pct(v)}</text>)}
          <text x={w - R} y={h - 5} textAnchor="end" style={t}>Price against fair value</text>
          <text x={6} y={16} style={t}>Profit growth a year</text>
          {pts.map((o) => {
            const [cx, cy] = [X(o.gap!), Y(o.g!)];
            const r = Math.min(13, 3 + Math.sqrt(o.size) * 2.4);
            const on = o.t === selected;
            return (
              <g key={o.t} role="button" tabIndex={0} aria-label={o.n} style={{ cursor: 'pointer' }} onClick={() => onPick(o.t)} onKeyDown={(e) => { if (e.key === 'Enter') onPick(o.t); }}>
                <title>{`${o.n}\nPrice against fair value: ${pct(o.gap)}\nProfit growth: ${pct(o.g)} a year`}</title>
                <circle cx={cx} cy={cy} r={Math.max(12, r)} fill="transparent" />
                <circle cx={cx} cy={cy} r={r} fill={verdictColor[o.v]} fillOpacity={on ? 1 : 0.6} stroke={on ? COLOR.semantic.info : COLOR.bg.canvas} strokeWidth={on ? 3 : 1.5} />
                {labelled.has(o.t) && <text x={cx} y={cy - r - 3} textAnchor={cx > w - 70 ? 'end' : cx < 100 ? 'start' : 'middle'} style={{ ...t, fontWeight: 600, pointerEvents: 'none' }}>{o.sn}</text>}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
};

// ── scorecard ──
const cell = (lens: Lens, v: number | null) => (
  <span style={{ ...heat(lens, v), display: 'block', padding: '0 8px', textAlign: 'right', fontFamily: TYPE.family.mono }}>{pct(v, 0, !lens.oneWay)}</span>
);
export const Scorecard: React.FC<ViewProps> = ({ list, selected, onPick }) => {
  const [col, setCol] = useState('gap');
  const [dir, setDir] = useState<'asc' | 'desc'>('asc');
  const rows = useMemo(() => {
    const key = (o: Stock): number | string | null =>
      col === 'n' ? o.n : col === 'v' ? ['cheap', 'fair', 'dear', 'hard'].indexOf(o.v) : col === 'y5' ? LENSES.y5.value(o, null) : (o as any)[col];
    return [...list].sort((a, b) => {
      const [x, y] = [key(a), key(b)];
      if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1; // blanks last either way
      return (x < y ? -1 : x > y ? 1 : 0) * (dir === 'asc' ? 1 : -1);
    });
  }, [list, col, dir]);
  return (
    <div style={{ ...well, flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
      <DataTable<Stock>
        data={rows}
        stickyFirstColumn
        sortCol={col}
        sortDir={dir}
        onSort={(c) => { if (c === col) setDir(dir === 'asc' ? 'desc' : 'asc'); else { setCol(c); setDir(['n', 'v', 'gap'].includes(c) ? 'asc' : 'desc'); } }}
        onRowClick={(o) => onPick(o.t)}
        getRowStyle={(o) => (o.t === selected ? { outline: `2px solid ${COLOR.semantic.info}`, outlineOffset: -2 } : undefined)}
        columns={[
          { key: 'n', label: 'Company', sortable: true, width: 150 },
          { key: 'v', label: 'Verdict', sortable: true, width: 110, render: (v: Verdict) => VERDICT[v] },
          { key: 'price', label: 'Price', sortable: true, align: 'right', width: 80, render: (v) => rs(v) },
          { key: 'gap', label: 'vs fair value', sortable: true, align: 'right', width: 100, render: (v) => cell(LENSES.gap, v) },
          { key: 'y1', label: '1 year', sortable: true, align: 'right', width: 80, render: (v) => cell(LENSES.y1, v) },
          { key: 'y5', label: '5 years, a year', sortable: true, align: 'right', width: 110, render: (_v, o) => cell(LENSES.y5, LENSES.y5.value(o, null)) },
          { key: 'g', label: 'Profit growth, a year', sortable: true, align: 'right', width: 140, render: (v) => cell(LENSES.g, v) },
          { key: 'roe', label: 'Return on money', sortable: true, align: 'right', width: 120, render: (v) => cell(LENSES.roe, v) },
        ]}
      />
    </div>
  );
};

// ── one company ──
const PriceChart: React.FC<{ o: Stock }> = ({ o }) => {
  const [ref, { w }] = useSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const H = 150, L = 50, B = 18, T = 8;
  const pts = o.px.slice(-61);
  if (pts.length < 2) return <div ref={ref} style={soft}>No price history.</div>;
  const first = monthNo(pts[0][0]);
  const last = monthNo(pts[pts.length - 1][0]);
  const x = (k: string) => L + ((monthNo(k) - first) / Math.max(1, last - first)) * (w - L - 6);
  const band = o.band.filter((b) => monthNo(b[0]) >= first);
  const all = [...pts.map((p) => p[1]), ...band.flatMap((b) => [b[1], b[3]])];
  const [lo, hi] = [Math.min(...all), Math.max(...all)];
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);
  const i = hover != null && hover < pts.length ? hover : pts.length - 1;
  const b = band.find((d) => d[0] === pts[i][0]);
  const years = pts.filter((p) => p[0].endsWith('-01'));
  return (
    <div ref={ref}>
      <div style={soft}>
        {hover == null ? 'Today' : monthLabel(pts[i][0])}: <b style={{ color: COLOR.text.primary }}>{rs(pts[i][1])}</b>
        {b && `, fair range ${rs(b[1])} to ${rs(b[3])}`}
      </div>
      {w > 80 && (
        <svg
          width={w} height={H} style={{ display: 'block' }} role="img" aria-label={`${o.n} price, with its fair range shaded`}
          onMouseMove={(e) => {
            const at = e.clientX - e.currentTarget.getBoundingClientRect().left;
            let best = 0;
            pts.forEach((p, n) => { if (Math.abs(x(p[0]) - at) < Math.abs(x(pts[best][0]) - at)) best = n; });
            setHover(best);
          }}
          onMouseLeave={() => setHover(null)}
        >
          {[lo, (lo + hi) / 2, hi].map((v, n) => (
            <g key={n}>
              <line x1={L} x2={w} y1={y(v)} y2={y(v)} stroke={COLOR.text.primary} strokeOpacity={0.12} />
              <text x={L - 5} y={y(v) + 4} textAnchor="end" style={{ fontSize: 10, fill: COLOR.text.primary }}>{rs(v)}</text>
            </g>
          ))}
          {years.map((p) => <text key={p[0]} x={x(p[0])} y={H - 4} textAnchor="middle" style={{ fontSize: 10, fill: COLOR.text.primary }}>{p[0].slice(0, 4)}</text>)}
          {band.length > 1 && <polygon points={[...band.map((d) => `${x(d[0])},${y(d[3])}`), ...[...band].reverse().map((d) => `${x(d[0])},${y(d[1])}`)].join(' ')} fill={COLOR.semantic.info} fillOpacity={0.25} />}
          <polyline points={pts.map((p) => `${x(p[0])},${y(p[1])}`).join(' ')} fill="none" stroke={COLOR.text.primary} strokeWidth={2} />
          {hover != null && <line x1={x(pts[i][0])} x2={x(pts[i][0])} y1={T} y2={H - B} stroke={COLOR.text.primary} strokeOpacity={0.5} />}
          <circle cx={x(pts[i][0])} cy={y(pts[i][1])} r={4} fill={COLOR.text.primary} stroke={COLOR.bg.canvas} strokeWidth={2} />
        </svg>
      )}
      {band.length > 1 && <div style={{ ...soft, fontSize: 11 }}>Shaded: fair range</div>}
    </div>
  );
};

const Bars: React.FC<{ title: string; rows: [string, number][] }> = ({ title, rows }) => {
  if (!rows.length) return null;
  const max = Math.max(...rows.map((r) => Math.abs(r[1]))) || 1;
  const short = (v: number) => (Math.abs(v) >= 1e5 ? `${(v / 1e5).toFixed(1)}L` : Math.abs(v) >= 1e4 ? `${Math.round(v / 1e3)}k` : Math.abs(v) >= 1e3 ? `${(v / 1e3).toFixed(1)}k` : String(Math.round(v)));
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ ...text, fontWeight: TYPE.weight.bold }}>{title}</div>
      <div style={{ display: 'flex', gap: 4, height: 84, alignItems: 'flex-end', marginTop: 4 }}>
        {rows.map(([p, v]) => (
          <div key={p} title={`Year to ${p}: ₹${Math.round(v).toLocaleString('en-IN')} crore`} style={{ flex: 1, textAlign: 'center', fontSize: 10, color: COLOR.text.primary }}>
            {short(v)}
            <div style={{ height: Math.max(2, (Math.abs(v) / max) * 50), background: v < 0 ? COLOR.semantic.down : COLOR.semantic.info }} />
            {`’${p.slice(-2)}`}
          </div>
        ))}
      </div>
    </div>
  );
};

export const Company: React.FC<{ o: Stock; onClose: () => void }> = ({ o, onClose }) => {
  const key = `NSE_EQ|${o.isin}`;
  const watched = useWatchlistStore((s) => s.watchlists.find((w) => w.id === s.activeWatchlistId)?.keys.includes(key) ?? false);
  const symbol = ({ MM: 'M&M', BAJAJAUTO: 'BAJAJ-AUTO' } as Record<string, string>)[o.t] ?? o.t;
  const remember = () => useUpstoxStore.getState().setInstrumentMeta({ [key]: { ticker: symbol, name: o.n, exchange: 'NSE' } });
  const openChart = () => {
    remember();
    useSelectionStore.getState().setSelectedSymbol({ ticker: symbol, name: o.n, exchange: 'NSE', instrument_key: key, ltp: o.price ?? 0, change: 0, changePct: 0, volume: 0, open: 0, high: 0, low: 0, close: 0 });
    (window as any).targetWidget?.('chart', 'Chart');
  };
  const watch = () => { remember(); useWatchlistStore.getState().addKeyToActive(key); };
  const facts: [string, string][] = [
    ['Price', rs(o.price)],
    ['Fair range', o.lo != null ? `${rs(o.lo)} to ${rs(o.hi)}` : 'Can’t tell'],
    ['Price for each ₹1 of yearly profit', o.pe != null && o.pe > 0 ? `₹${o.pe.toFixed(1)}` : '–'],
    ['What people usually paid', o.peu != null ? `₹${o.peu.toFixed(1)}` : '–'],
    ['Profit growth a year', pct(o.g)],
    ['Return on owners’ money', pct(o.roe, 0, false)],
    ['1 year', pct(o.y1)],
    ['5 years, a year', pct(LENSES.y5.value(o, null))],
  ];
  return (
    <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 10, ...text }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: TYPE.size.lg, fontWeight: TYPE.weight.bold }}>{o.n}</div>
          <div style={soft}>{o.type}</div>
        </div>
        <Button size="xs" variant="filled" title="Close" onClick={onClose}><X size={12} /></Button>
      </div>
      <div style={{ fontSize: TYPE.size.md, fontWeight: TYPE.weight.bold, color: verdictColor[o.v] }}>
        {VERDICT[o.v]}{o.gap != null && <span style={{ color: COLOR.text.primary }}> ({pct(o.gap)} against fair value)</span>}
      </div>
      <div>{o.about}</div>
      {o.note && <div style={{ ...well, padding: 8 }}>{o.note} <span style={{ color: COLOR.text.secondary }}>(December 2026)</span></div>}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <Button size="xs" variant="filled" onClick={openChart}>Open chart</Button>
        <Button size="xs" variant="filled" disabled={watched} onClick={watch}>{watched ? 'In watchlist' : 'Add to watchlist'}</Button>
      </div>
      <div style={{ ...well, padding: 8 }}><PriceChart o={o} /></div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, background: COLOR.bg.border, border: `1px solid ${COLOR.bg.border}` }}>
        {facts.map(([k, v]) => (
          <div key={k} style={{ background: COLOR.bg.canvas, padding: '5px 7px' }}>
            <div style={{ fontWeight: TYPE.weight.bold, fontFamily: TYPE.family.mono }}>{v}</div>
            <div style={{ ...soft, fontSize: 11 }}>{k}</div>
          </div>
        ))}
      </div>
      <div style={{ ...well, padding: 8, display: 'flex', gap: 14 }}>
        <Bars title="Sales, ₹ crore" rows={o.sales} />
        <Bars title="Profit, ₹ crore" rows={o.profit} />
      </div>
    </div>
  );
};
