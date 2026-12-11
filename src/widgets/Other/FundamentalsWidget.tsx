import React, { useEffect, useState } from 'react';
import { Frame, Hourglass } from 'react95';
import { useSelectionStore } from '../../store/useStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { BORDER, COLOR, SPACE, TYPE, Badge, Button, EmptyState } from '../../ds';
import { getDisplayName, getDisplayTicker, isIsin } from '../../utils/liveSymbols';
import { WidgetSymbolSearch } from '../../components/WidgetSearch/WidgetSymbolSearch';
import { WidgetShell } from '../../ds/components/WidgetShell';
import { Price } from '../../ds/components/Price';
import { upstoxApi } from '../../services/upstoxApi';
import { NIFTY_50 } from '../../utils/defaultSymbol';

interface Ratio { name: string; company_value?: string; sector_value?: string }
interface YearRange { low: number; high: number; first: number; last: number }

// What each of Upstox's ratio names means, in words.
const MEANING: Record<string, string> = {
  'P/E': 'Price for each ₹1 of yearly profit',
  'P/B': 'Price for each ₹1 of net assets',
  ROA: 'Profit on everything it owns',
  ROE: 'Profit on shareholders\u2019 money',
  ROCE: 'Profit on all the money it uses',
  NIM: 'What it earns on lending',
  'Net NPA': 'Loans unlikely to be repaid',
  CASA: 'Share of low-cost deposits',
  'Quick Ratio': 'Cash for each ₹1 due soon',
  'EV/EBITDA': 'Whole-company price against earnings',
};

const cache = new Map<string, Ratio[]>();
/** Its own request: a refusal here must not sign anyone out the way a failed trading call does. */
const getRatios = async (isin: string, token: string): Promise<Ratio[]> => {
  const hit = cache.get(isin);
  if (hit) return hit;
  const res = await fetch(`https://api.upstox.com/v2/fundamentals/${isin}/key-ratios`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Api-Version': '2.0' },
  });
  if (!res.ok) throw new Error(String(res.status));
  const data = (await res.json())?.data;
  const rows = Array.isArray(data) ? data.filter((r: Ratio) => r?.name && r?.company_value) : [];
  if (rows.length) cache.set(isin, rows);
  return rows;
};

const getYear = async (key: string, token: string): Promise<YearRange | null> => {
  const now = new Date();
  const from = new Date(now.getTime() - 365 * 86_400_000);
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const res = await upstoxApi.getHistoricalData(token, key, 'day', day(from), day(now));
  const rows: any[] = (res?.data?.candles ?? []).filter((c: any) => c?.[4] > 0);
  if (!rows.length) return null;
  return {
    low: Math.min(...rows.map((c) => c[3])),
    high: Math.max(...rows.map((c) => c[2])),
    last: rows[0][4],
    first: rows[rows.length - 1][4],
  };
};

const money = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const FundamentalsWidget: React.FC = () => {
  const { selectedSymbol: globalSymbol } = useSelectionStore();
  const [localSymbol, setLocalSymbol] = useState<any>(null);
  const { prices, setInstrumentMeta, accessToken } = useUpstoxStore();

  const symbol = localSymbol || globalSymbol || NIFTY_50;
  const key: string = symbol.instrument_key || '';
  const isin = key.split('|')[1] ?? '';
  const isCompany = isIsin(isin);

  const [ratios, setRatios] = useState<Ratio[]>([]);
  const [year, setYear] = useState<YearRange | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setRatios([]);
    setYear(null);
    if (!key || !accessToken) return;
    let stale = false;
    setLoading(true);
    Promise.allSettled([
      isCompany ? getRatios(isin, accessToken) : Promise.resolve([]),
      getYear(key, accessToken),
    ]).then(([r, y]) => {
      if (stale) return;
      if (r.status === 'fulfilled') setRatios(r.value);
      if (y.status === 'fulfilled') setYear(y.value);
      setLoading(false);
    });
    return () => { stale = true; };
  }, [key, isin, isCompany, accessToken]);

  const ticker = getDisplayTicker({ ticker: symbol.ticker, name: symbol.name, instrumentKey: key });
  const name = getDisplayName({ ticker: symbol.ticker, name: symbol.name, instrumentKey: key });
  const price = Number(prices[key]?.ltp || symbol.ltp || year?.last || 0);
  const change = year && price ? (price / year.first - 1) * 100 : null;
  const low = year ? Math.min(year.low, price || year.low) : 0;
  const high = year ? Math.max(year.high, price || year.high) : 0;
  const spot = year && high > low ? ((price - low) / (high - low)) * 100 : 50;

  const small: React.CSSProperties = { fontSize: TYPE.size.sm, color: COLOR.text.muted };

  return (
    <WidgetShell>
      <WidgetShell.Toolbar style={{ height: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: TYPE.size.lg, fontWeight: TYPE.weight.bold }}>{ticker}</span>
              <Badge label={String(symbol.exchange || 'NSE').split('_')[0]} variant="default" />
            </div>
            {name !== ticker && <div style={small}>{name}</div>}
          </div>
          <Price value={price} size="lg" weight="black" />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <WidgetSymbolSearch
            onSelect={(res) => {
              setLocalSymbol({ instrument_key: res.instrumentKey, ticker: res.ticker, name: res.name, exchange: res.exchange });
              setInstrumentMeta({ [res.instrumentKey]: { ticker: res.ticker, name: res.name, exchange: res.exchange } });
            }}
            placeholder="Look up another stock"
          />
          {localSymbol && <Button size="sm" variant="ghost" onClick={() => setLocalSymbol(null)}>Reset</Button>}
        </div>
      </WidgetShell.Toolbar>

      <div style={{ flex: 1, overflowY: 'auto', padding: SPACE[3], display: 'flex', flexDirection: 'column', gap: SPACE[3] }}>
        {!accessToken ? (
          <EmptyState message="Not connected" subMessage="Connect Upstox to see a company's figures." />
        ) : loading ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            <Hourglass size={24} /> Loading…
          </div>
        ) : !year && !ratios.length ? (
          <EmptyState message={`Nothing to show for ${ticker}`} subMessage="Upstox has no figures for this one." />
        ) : (
          <>
            {year && (
              <Frame variant="field" style={{ padding: SPACE[3] }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <span style={small}>Past year</span>
                  {change != null && (
                    <strong style={{ color: change >= 0 ? COLOR.semantic.up : COLOR.semantic.down, fontFamily: TYPE.family.mono, fontSize: TYPE.size.sm }}>
                      {change >= 0 ? '+' : '−'}{Math.abs(change).toFixed(1)}%
                    </strong>
                  )}
                </div>
                <div style={{ position: 'relative', height: '8px', background: COLOR.bg.elevated, border: BORDER.standard }}>
                  <div title={money(price)} style={{ position: 'absolute', left: `calc(${spot}% - 5px)`, top: '-5px', width: '10px', height: '16px', background: COLOR.semantic.info }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', fontFamily: TYPE.family.mono, fontSize: TYPE.size.sm }}>
                  <span>Low {money(low)}</span>
                  <span>High {money(high)}</span>
                </div>
              </Frame>
            )}

            {ratios.length > 0 && (
              <Frame variant="field" style={{ display: 'block' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: TYPE.size.sm }}>
                  <thead>
                    <tr style={{ color: COLOR.text.muted, textAlign: 'right' }}>
                      <th style={{ textAlign: 'left', padding: '8px 10px', fontWeight: 400 }}>Figure</th>
                      <th style={{ padding: '8px 10px', fontWeight: 400 }}>Company</th>
                      <th style={{ padding: '8px 10px', fontWeight: 400 }}>Sector</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ratios.map((r) => (
                      <tr key={r.name} style={{ borderTop: BORDER.standard }}>
                        <td style={{ padding: '8px 10px' }}>
                          <strong>{r.name}</strong>
                          {MEANING[r.name] && <div style={{ ...small, fontSize: TYPE.size.xs }}>{MEANING[r.name]}</div>}
                        </td>
                        <td style={{ padding: '8px 10px', textAlign: 'right', fontFamily: TYPE.family.mono, fontWeight: TYPE.weight.bold }}>{r.company_value}</td>
                        <td style={{ padding: '8px 10px', textAlign: 'right', fontFamily: TYPE.family.mono, color: COLOR.text.muted }}>{r.sector_value ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Frame>
            )}
            {isCompany && !ratios.length && <div style={small}>Upstox has no company ratios for this one.</div>}
          </>
        )}
      </div>
    </WidgetShell>
  );
};
