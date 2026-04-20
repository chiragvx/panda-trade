import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, ShoppingBag, TrendingUp, Wallet, Edit2, X, Info } from 'lucide-react';
import {
  COLOR, TYPE, BORDER, SPACE,
  Text, Badge, Price, Change,
  WidgetShell, DataTable, EmptyState, HoverActions,
  Button,
} from '../../ds';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { useLayoutStore, useSelectionStore } from '../../store/useStore';
import { upstoxApi } from '../../services/upstoxApi';
import { useToastStore } from '../../components/ToastContainer';
import { buildSymbolFromFeed, getDisplayTicker } from '../../utils/liveSymbols';

type Tab = 'orders' | 'positions' | 'holdings';

const toNum = (v: unknown, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const CANCELLABLE = ['open', 'put order req received', 'trigger pending', 'after market order req received', 'pending'];

const ActivityWidget: React.FC = () => {
  const { accessToken, status, prices, instrumentMeta } = useUpstoxStore();
  const { setSelectedSymbol } = useSelectionStore();
  const { openOrderModal, openModifyModal, openOrderDetails } = useLayoutStore();
  const { addToast } = useToastStore();

  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<any[]>([]);
  const [positions, setPositions] = useState<any[]>([]);
  const [holdings, setHoldings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const handleSort = (col: string) => {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortCol(col); setSortDir('desc'); }
  };

  const fetchAll = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const [o, p, h] = await Promise.allSettled([
        upstoxApi.getOrders(accessToken),
        upstoxApi.getPositions(accessToken),
        upstoxApi.getHoldings(accessToken),
      ]);
      if (o.status === 'fulfilled') setOrders(o.value?.data || []);
      if (p.status === 'fulfilled') setPositions(p.value?.data || []);
      if (h.status === 'fulfilled') setHoldings(h.value?.data || []);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (accessToken && status === 'connected') fetchAll();
  }, [accessToken, status, fetchAll]);

  // ─── symbol helpers ──────────────────────────────────────────────────
  const resolveSymbolFromRaw = (raw: any) => {
    const key = String(raw?.instrument_token || '');
    const meta = instrumentMeta[key] || { ticker: raw?.trading_symbol, name: raw?.trading_symbol, exchange: raw?.exchange };
    return buildSymbolFromFeed(key, prices[key], meta);
  };

  const displayTicker = (raw: any) =>
    getDisplayTicker({
      ticker: instrumentMeta[String(raw?.instrument_token || '')]?.ticker || raw?.trading_symbol || raw?.tradingsymbol,
      name: instrumentMeta[String(raw?.instrument_token || '')]?.name || raw?.name,
      instrumentKey: String(raw?.instrument_token || ''),
      fallback: raw?.trading_symbol || '--',
    }) || '--';

  // ─── cancel order ────────────────────────────────────────────────────
  const handleCancel = async (e: React.MouseEvent, orderId: string) => {
    e.stopPropagation();
    if (!accessToken) return;
    try {
      const res = await upstoxApi.cancelOrder(accessToken, orderId);
      if (res.status === 'success') { addToast('CANCEL REQUEST SENT', 'info'); setTimeout(fetchAll, 600); }
      else addToast(`CANCEL FAILED: ${res.errors?.[0]?.message}`, 'error');
    } catch (err: any) {
      addToast(`ERROR: ${err.response?.data?.errors?.[0]?.message || 'Service unavailable'}`, 'error');
    }
  };

  // ─── sort helper ─────────────────────────────────────────────────────
  const sorted = <T extends Record<string, any>>(data: T[]): T[] => {
    if (!sortCol) return data;
    return [...data].sort((a, b) => {
      const av = a[sortCol], bv = b[sortCol];
      if (typeof av === 'string') return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      return sortDir === 'asc' ? (av ?? 0) - (bv ?? 0) : (bv ?? 0) - (av ?? 0);
    });
  };

  // ─── ORDERS columns ──────────────────────────────────────────────────
  const orderColumns = useMemo(() => [
    {
      key: 'order_timestamp', label: 'Time', width: 78, sortable: true,
      render: (v: string) => (
        <Text color="muted" size="xs" weight="medium" family="mono">
          {v?.split(' ')[1]?.slice(0, 8) || '--'}
        </Text>
      ),
    },
    {
      key: 'trading_symbol', label: 'Symbol', sortable: true,
      render: (v: string, item: any) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <Text weight="bold" size="sm" color="primary">{displayTicker(item)}</Text>
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <Badge label={item.exchange} variant={item.exchange === 'NSE' ? 'exchange-nse' : 'exchange-bse'} />
            <Text size="xs" color="muted">{item.product} · {item.order_type}</Text>
          </div>
        </div>
      ),
    },
    {
      key: 'transaction_type', label: 'Side', width: 44, sortable: true,
      render: (v: string) => (
        <Text weight="bold" color={v === 'BUY' ? 'up' : 'down'} size="xs">{v === 'BUY' ? 'B' : 'S'}</Text>
      ),
    },
    {
      key: 'quantity', label: 'Qty', align: 'right' as const, width: 60, sortable: true,
      render: (v: number) => <Text size="sm" weight="medium">{v}</Text>,
    },
    {
      key: 'trigger_price', label: 'Trig Px', align: 'right' as const, width: 76, sortable: true,
      render: (v: number) => v > 0 ? <Price value={v} size="xs" color="warning" /> : <Text color="muted" size="xs">—</Text>,
    },
    {
      key: 'price', label: 'Avg Px', align: 'right' as const, width: 84, sortable: true,
      render: (v: any, item: any) => {
        const px = toNum(item.average_price) || toNum(v);
        return px > 0 ? <Price value={px} size="sm" weight="bold" /> : <Text color="muted" size="xs">MKT</Text>;
      },
    },
    {
      key: 'status', label: 'Status', align: 'right' as const, width: 160, sortable: true,
      render: (v: string, item: any, idx: number) => {
        const lower = (v || '').toLowerCase();
        const isCancellable = CANCELLABLE.includes(lower);
        const statusColor: any =
          lower === 'complete' ? 'up' :
          lower === 'rejected' ? 'danger' :
          lower === 'cancelled' ? 'muted' :
          CANCELLABLE.includes(lower) ? 'info' : 'primary';

        const normalized = {
          id: item.order_id,
          time: item.order_timestamp?.split(' ')[1] || '--',
          symbol: displayTicker(item),
          side: item.transaction_type,
          quantity: item.quantity,
          price: toNum(item.average_price) || toNum(item.price),
          status: v?.toUpperCase(),
          statusVariant: lower === 'complete' ? 'status-executed' : lower === 'cancelled' || lower === 'rejected' ? 'status-cancelled' : 'status-pending',
          exchange: item.exchange,
          raw: item,
        };

        return (
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}
               onMouseEnter={() => setHoveredIdx(idx)} onMouseLeave={() => setHoveredIdx(null)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 3, height: 12, background: COLOR.semantic[statusColor as keyof typeof COLOR.semantic] }} />
              <Text weight="bold" color={statusColor} size="xs" style={{ letterSpacing: '0.04em' }}>
                {v?.charAt(0).toUpperCase()}{v?.slice(1).toLowerCase()}
              </Text>
            </div>
            <HoverActions
              isVisible={hoveredIdx === idx}
              onInfo={() => openOrderDetails(normalized)}
              onBuy={() => { setSelectedSymbol(resolveSymbolFromRaw(item)); setTimeout(() => openOrderModal('BUY'), 0); }}
              onSell={() => { setSelectedSymbol(resolveSymbolFromRaw(item)); setTimeout(() => openOrderModal('SELL'), 0); }}
              extraActions={isCancellable ? (
                <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); openModifyModal(normalized); }} style={{ padding: '0 4px', color: COLOR.text.primary }} title="Modify">
                  <Edit2 size={13} />
                </Button>
              ) : undefined}
              onDelete={isCancellable ? (e) => handleCancel(e, item.order_id) : undefined}
            />
          </div>
        );
      },
    },
  ], [hoveredIdx, instrumentMeta, prices]);

  // ─── POSITIONS columns ───────────────────────────────────────────────
  const positionColumns = useMemo(() => [
    {
      key: 'trading_symbol', label: 'Symbol', sortable: true,
      render: (v: string, item: any) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <Text weight="bold" size="sm" color="primary">{displayTicker(item)}</Text>
          <div style={{ display: 'flex', gap: 4 }}>
            <Badge label={item.exchange} variant={item.exchange === 'NSE' ? 'exchange-nse' : 'exchange-bse'} />
            <Text size="xs" color="muted">{item.product}</Text>
          </div>
        </div>
      ),
    },
    {
      key: 'quantity', label: 'Net Qty', align: 'right' as const, width: 70, sortable: true,
      render: (v: number) => (
        <Text size="sm" weight="bold" color={v > 0 ? 'up' : v < 0 ? 'down' : 'muted'}>{v > 0 ? `+${v}` : v}</Text>
      ),
    },
    {
      key: 'average_price', label: 'Avg Px', align: 'right' as const, width: 84, sortable: true,
      render: (v: any, item: any) => {
        const px = toNum(item.buy_price || v);
        return px > 0 ? <Price value={px} size="sm" /> : <Text color="muted" size="xs">—</Text>;
      },
    },
    {
      key: 'last_price', label: 'LTP', align: 'right' as const, width: 84, sortable: true,
      render: (v: any, item: any) => {
        const ltp = toNum(prices[String(item.instrument_token || '')]?.ltp, toNum(v));
        return ltp > 0 ? <Price value={ltp} size="sm" weight="bold" /> : <Text color="muted" size="xs">—</Text>;
      },
    },
    {
      key: 'pnl', label: 'P&L', align: 'right' as const, width: 100, sortable: true,
      render: (v: any, item: any) => {
        const key = String(item.instrument_token || '');
        const ltp = toNum(prices[key]?.ltp, toNum(item.last_price));
        const avg = toNum(item.buy_price || item.average_price);
        const qty = toNum(item.quantity);
        const pnl = toNum(v, (ltp - avg) * qty);
        return (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <Change value={pnl} format="absolute" size="sm" weight="bold" />
            {avg > 0 && <Change value={((ltp - avg) / avg) * 100} format="percent" size="xs" />}
          </div>
        );
      },
    },
    {
      key: 'day_change_percentage', label: 'Day%', align: 'right' as const, width: 70, sortable: true,
      render: (v: any) => <Change value={toNum(v)} format="percent" size="xs" />,
    },
  ], [prices, instrumentMeta]);

  // ─── HOLDINGS columns ────────────────────────────────────────────────
  const holdingColumns = useMemo(() => [
    {
      key: 'trading_symbol', label: 'Symbol', sortable: true,
      render: (v: string, item: any) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <Text weight="bold" size="sm" color="primary">{displayTicker(item)}</Text>
          <div style={{ display: 'flex', gap: 4 }}>
            <Badge label={item.exchange} variant={item.exchange === 'NSE' ? 'exchange-nse' : 'exchange-bse'} />
            {item.t1_quantity > 0 && <Text size="xs" color="info">T1: {item.t1_quantity}</Text>}
          </div>
        </div>
      ),
    },
    {
      key: 'quantity', label: 'Qty', align: 'right' as const, width: 60, sortable: true,
      render: (v: number) => <Text size="sm" weight="medium">{v}</Text>,
    },
    {
      key: 'average_price', label: 'Avg Cost', align: 'right' as const, width: 84, sortable: true,
      render: (v: any) => toNum(v) > 0 ? <Price value={toNum(v)} size="sm" /> : <Text color="muted" size="xs">—</Text>,
    },
    {
      key: 'last_price', label: 'LTP', align: 'right' as const, width: 84, sortable: true,
      render: (v: any, item: any) => {
        const ltp = toNum(prices[String(item.instrument_token || '')]?.ltp, toNum(v));
        return ltp > 0 ? <Price value={ltp} size="sm" weight="bold" /> : <Text color="muted" size="xs">—</Text>;
      },
    },
    {
      key: 'pnl', label: 'P&L', align: 'right' as const, width: 110, sortable: true,
      render: (v: any, item: any) => {
        const pnl = toNum(v);
        const cost = toNum(item.average_price) * toNum(item.quantity);
        const pct = cost > 0 ? (pnl / cost) * 100 : 0;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <Change value={pnl} format="absolute" size="sm" weight="bold" />
            <Change value={pct} format="percent" size="xs" />
          </div>
        );
      },
    },
    {
      key: 'day_change_percentage', label: 'Day%', align: 'right' as const, width: 70, sortable: true,
      render: (v: any) => <Change value={toNum(v)} format="percent" size="xs" />,
    },
  ], [prices, instrumentMeta]);

  // ─── derived summaries ───────────────────────────────────────────────
  const orderStats = useMemo(() => {
    const pending = orders.filter(o => CANCELLABLE.includes((o.status || '').toLowerCase())).length;
    const filled = orders.filter(o => (o.status || '').toLowerCase() === 'complete').length;
    return { pending, filled, total: orders.length };
  }, [orders]);

  const posPnl = useMemo(() =>
    positions.reduce((acc, p) => {
      const key = String(p.instrument_token || '');
      const ltp = toNum(prices[key]?.ltp, toNum(p.last_price));
      const avg = toNum(p.buy_price || p.average_price);
      const qty = toNum(p.quantity);
      return acc + toNum(p.pnl, (ltp - avg) * qty);
    }, 0),
  [positions, prices]);

  const holdPnl = useMemo(() =>
    holdings.reduce((acc, h) => acc + toNum(h.pnl), 0),
  [holdings]);

  // ─── tab config ──────────────────────────────────────────────────────
  const tabs: { id: Tab; label: string; icon: React.ReactNode; count: number }[] = [
    { id: 'orders', label: 'Orders', icon: <ShoppingBag size={11} />, count: orders.length },
    { id: 'positions', label: 'Positions', icon: <TrendingUp size={11} />, count: positions.length },
    { id: 'holdings', label: 'Holdings', icon: <Wallet size={11} />, count: holdings.length },
  ];

  const activeData = tab === 'orders' ? orders : tab === 'positions' ? positions : holdings;
  const activeColumns = tab === 'orders' ? orderColumns : tab === 'positions' ? positionColumns : holdingColumns;
  const isEmpty = activeData.length === 0;

  const tabBtnStyle = (active: boolean): React.CSSProperties => ({
    display: 'flex', alignItems: 'center', gap: 5,
    padding: '0 12px', height: '100%',
    background: 'none', border: 'none',
    borderBottom: active ? `2px solid ${COLOR.text.primary}` : '2px solid transparent',
    color: active ? COLOR.text.primary : COLOR.text.muted,
    fontFamily: TYPE.family.mono,
    fontSize: TYPE.size.xs,
    fontWeight: active ? TYPE.weight.bold : TYPE.weight.medium,
    cursor: 'pointer',
    letterSpacing: '0.04em',
    transition: 'color 0.1s',
  });

  return (
    <WidgetShell>
      {/* Tab bar */}
      <div style={{ height: 36, display: 'flex', alignItems: 'stretch', borderBottom: BORDER.strong, flexShrink: 0, background: COLOR.bg.surface }}>
        {tabs.map(t => (
          <button key={t.id} style={tabBtnStyle(tab === t.id)} onClick={() => { setTab(t.id); setSortCol(null); }}>
            {t.icon}
            {t.label}
            {t.count > 0 && (
              <span style={{
                background: tab === t.id ? COLOR.text.primary : COLOR.bg.subtle,
                color: tab === t.id ? COLOR.bg.base : COLOR.text.muted,
                borderRadius: 3, padding: '0 4px',
                fontSize: '10px', fontWeight: 700, lineHeight: '16px',
              }}>{t.count}</span>
            )}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <button
          onClick={fetchAll}
          style={{ background: 'none', border: 'none', color: COLOR.text.muted, cursor: 'pointer', padding: '0 12px' }}
          title="Refresh"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Content */}
      {isEmpty ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <EmptyState
            icon={tab === 'orders' ? <ShoppingBag size={40} color={COLOR.text.muted} strokeWidth={1} /> :
                  tab === 'positions' ? <TrendingUp size={40} color={COLOR.text.muted} strokeWidth={1} /> :
                  <Wallet size={40} color={COLOR.text.muted} strokeWidth={1} />}
            message={`No ${tab}`}
            subMessage={tab === 'orders' ? 'Placed orders will appear here.' :
                       tab === 'positions' ? 'Open intraday positions will appear here.' :
                       'Long-term holdings will appear here.'}
          />
        </div>
      ) : (
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <DataTable
            data={sorted(activeData)}
            columns={activeColumns as any}
            sortCol={sortCol}
            sortDir={sortDir}
            onSort={handleSort}
            onRowClick={(item) => setSelectedSymbol(resolveSymbolFromRaw(item))}
            stickyFirstColumn
          />
        </div>
      )}

      {/* Footer summary */}
      <div style={{ height: 28, padding: '0 12px', background: COLOR.bg.surface, borderTop: BORDER.strong, display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
        {tab === 'orders' && (
          <>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: COLOR.semantic.info }} />
              <Text size="xs" color="muted" weight="medium">Pending: {orderStats.pending}</Text>
            </div>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: COLOR.semantic.up }} />
              <Text size="xs" color="muted" weight="medium">Filled: {orderStats.filled}</Text>
            </div>
          </>
        )}
        {tab === 'positions' && (
          <>
            <Text size="xs" color="muted" weight="medium">Total P&L</Text>
            <Change value={posPnl} format="absolute" size="xs" weight="bold" />
          </>
        )}
        {tab === 'holdings' && (
          <>
            <Text size="xs" color="muted" weight="medium">Total P&L</Text>
            <Change value={holdPnl} format="absolute" size="xs" weight="bold" />
          </>
        )}
        <div style={{ marginLeft: 'auto' }}>
          <Text size="xs" color="muted" weight="bold" style={{ letterSpacing: '0.05em' }}>
            {tab === 'orders' ? 'Upstox_OMS_v3' : tab === 'positions' ? 'Upstox_POS_v2' : 'Upstox_HOLD_v2'}
          </Text>
        </div>
      </div>
    </WidgetShell>
  );
};

export default ActivityWidget;
