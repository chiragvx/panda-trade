import React, { useMemo, useState } from 'react';
import { Frame } from 'react95';
import { useLayoutStore, useSelectionStore } from '../../store/useStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { COLOR, TYPE, BORDER } from '../../ds/tokens';
import { Change } from '../../ds/components/Change';
import { Button } from '../../ds/components/Button';
import { Badge } from '../../ds/components/Badge';
import { DataTable } from '../../ds/components/DataTable';
import { WidgetShell } from '../../ds/components/WidgetShell';
import { buildSymbolFromFeed, getDisplayTicker } from '../../utils/liveSymbols';
import { useToastStore } from '../../components/ToastContainer';
import { upstoxApi } from '../../services/upstoxApi';
import { Info, X, Edit2, Play, Pause, ChevronUp, ChevronDown, Trash2, BarChart3, Trash, ShoppingBag, Wallet } from 'lucide-react';
import { HoverActions } from '../../ds/components/HoverActions';
import { Tooltip } from '../../ds/components/Tooltip';
import { EmptyState } from '../../ds/components/EmptyState';
import { Text } from '../../ds/components/Text';

const toNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const TrendingWidget: React.FC = () => {
  const { prices, instrumentMeta } = useUpstoxStore();
  const { setSelectedSymbol } = useSelectionStore();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const trending = useMemo(
    () =>
      Object.keys(prices)
        .filter((key) => !key.includes('_INDEX') && prices[key]?.ltp)
        .map((key) => buildSymbolFromFeed(key, prices[key], instrumentMeta[key]))
        .sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct))
        .slice(0, 20),
    [prices, instrumentMeta]
  );

  const columns = [
    {
      key: 'symbol',
      label: 'SYMBOL',
      render: (_: any, s: any) => (
        <Text preserveCase weight="medium" size="sm" color="primary">
          {getDisplayTicker({ ticker: s.ticker, name: s.name, instrumentKey: s.instrument_key, fallback: '--' })}
        </Text>
      ),
    },
    {
      key: 'ltp',
      label: 'LTP',
      width: 78,
      align: 'right' as const,
      render: (_: any, s: any) => (
        <Text size="sm" color="secondary">{s.ltp.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</Text>
      ),
    },
    {
      key: 'changePct',
      label: '% CHG',
      width: 68,
      align: 'right' as const,
      render: (val: any) => <Change value={val} format="percent" size="sm" />,
    },
    {
      key: 'actions',
      label: '',
      overlay: true,
      render: (_: any, s: any, idx: number) => (
        <HoverActions
          isVisible={hoveredIndex === idx}
          onBuy={() => {
            setSelectedSymbol(s);
            setTimeout(() => useLayoutStore.getState().openOrderModal('BUY'), 0);
          }}
          onSell={() => {
            setSelectedSymbol(s);
            setTimeout(() => useLayoutStore.getState().openOrderModal('SELL'), 0);
          }}
          onInfo={() => {
            setSelectedSymbol(s);
            (window as any).targetWidget?.('fundamentals');
          }}
          onChart={() => {
            setSelectedSymbol(s);
            (window as any).targetWidget?.('chart');
          }}
        />
      ),
    },
  ];

  return (
    <WidgetShell>
      {trending.length === 0 ? (
        <EmptyState message="No prices yet" subMessage="The biggest movers in your watchlists show up here once prices arrive." />
      ) : (
        <DataTable
          data={trending}
          columns={columns}
          rowHeight="compact"
          onRowMouseEnter={(_, idx) => setHoveredIndex(idx)}
          onRowMouseLeave={() => setHoveredIndex(null)}
        />
      )}
    </WidgetShell>
  );
};

export const PositionsWidget: React.FC = () => {
  const positions = useUpstoxStore((s) => s.positions);
  const accessToken = useUpstoxStore((s) => s.accessToken);
  const prices = useUpstoxStore((s) => s.prices);
  const instrumentMeta = useUpstoxStore((s) => s.instrumentMeta);
  const { openOrderModal, openPositionDetails } = useLayoutStore();
  const { setSelectedSymbol } = useSelectionStore();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const normalizedPositions = useMemo(
    () =>
      positions.map((p: any, index: number) => {
        const instrumentKey = String(p?.instrument_token || '');
        const ltp = toNumber(prices[instrumentKey]?.ltp, toNumber(p?.last_price));
        const quantity = toNumber(p?.quantity);
        const avgPrice = toNumber(quantity < 0 ? p?.sell_price : p?.buy_price) || toNumber(p?.average_price);
        const pnl = toNumber(p?.pnl, (ltp - avgPrice) * quantity);
        const rawSymbol = String(p?.trading_symbol || p?.tradingsymbol || p?.symbol || '');
        const meta = instrumentMeta[instrumentKey];
        const symbol = getDisplayTicker({ ticker: meta?.ticker || rawSymbol, name: meta?.name || p?.name, instrumentKey, fallback: '--' }) || '--';
        return { id: String(p?.instrument_token || `${symbol}-${index}`), symbol, quantity, avgPrice, ltp, pnl, instrumentKey, raw: p };
      }),
    [instrumentMeta, positions, prices]
  );

  // Trading against a position pre-fills the size that closes it.
  const trade = (p: any, side: 'BUY' | 'SELL') => {
    setSelectedSymbol(buildSymbolFromFeed(p.instrumentKey, prices[p.instrumentKey], instrumentMeta[p.instrumentKey] || { ticker: p.symbol, name: p.symbol, exchange: p.raw?.exchange || 'NSE' }));
    const closes = side === 'SELL' ? p.quantity > 0 : p.quantity < 0;
    setTimeout(() => openOrderModal(side, { product: p.raw?.product === 'I' ? 'I' : 'D', quantity: closes ? Math.abs(p.quantity) : undefined }), 0);
  };

  const totalPnl = normalizedPositions.reduce((acc, p) => acc + p.pnl, 0);

  const columns = [
    {
      key: 'symbol',
      label: 'SYMBOL',
      render: (_: any, p: any) => <Text preserveCase weight="medium" size="sm" color="primary">{p.symbol}</Text>,
    },
    {
      key: 'quantity',
      label: 'QTY',
      width: 52,
      align: 'right' as const,
      render: (_: any, p: any) => <Text size="sm" color="secondary">{p.quantity}</Text>,
    },
    {
      key: 'avgPrice',
      label: 'AVG',
      width: 72,
      align: 'right' as const,
      render: (_: any, p: any) => <Text size="xs" color="muted">{p.avgPrice.toFixed(2)}</Text>,
    },
    {
      key: 'ltp',
      label: 'LTP',
      width: 72,
      align: 'right' as const,
      render: (_: any, p: any) => <Text size="sm" color="primary">{p.ltp.toFixed(2)}</Text>,
    },
    {
      key: 'pnl',
      label: 'P&L',
      width: 140,
      align: 'right' as const,
      render: (_: any, p: any) => {
        const pct = p.avgPrice ? ((p.ltp - p.avgPrice) / p.avgPrice) * 100 * (p.quantity < 0 ? -1 : 1) : 0;
        return (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Change value={p.pnl} format="absolute" size="sm" />
            {p.quantity !== 0 && <Change value={pct} format="percent" size="xs" />}
          </div>
        );
      },
    },
    {
      key: 'actions',
      label: '',
      overlay: true,
      render: (_: any, p: any, idx: number) => (
        <HoverActions
          isVisible={hoveredIndex === idx}
          onInfo={() => openPositionDetails(p.raw)}
          onBuy={() => trade(p, 'BUY')}
          onSell={() => trade(p, 'SELL')}
        />
      ),
    },
  ];

  return (
    <WidgetShell>
      {normalizedPositions.length === 0 ? (
        <EmptyState icon={<Wallet size={48} color={COLOR.text.muted} strokeWidth={1} />} message={accessToken ? 'No open positions' : 'Not connected'} subMessage={accessToken ? 'Open trades and their profit or loss will show up here.' : 'Connect Upstox to see your positions.'} />
      ) : (
        <>
          <DataTable
            data={normalizedPositions}
            columns={columns}
            rowHeight="relaxed"
            onRowMouseEnter={(_, idx) => setHoveredIndex(idx)}
            onRowMouseLeave={() => setHoveredIndex(null)}
          />
          <Frame variant="status" style={{ height: '32px', padding: '0 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
            <Text size="xs" color="muted" weight="bold" style={{ letterSpacing: '0.05em' }}>Total PnL</Text>
            <Change value={totalPnl} format="absolute" size="sm" weight="bold" />
          </Frame>
        </>
      )}
    </WidgetShell>
  );
};

export const OrdersWidget: React.FC = () => {
  const orders = useUpstoxStore((s) => s.orders);
  const prices = useUpstoxStore((s) => s.prices);
  const instrumentMeta = useUpstoxStore((s) => s.instrumentMeta);
  const { accessToken } = useUpstoxStore();
  const { addToast } = useToastStore();
  const { openModifyModal, openOrderDetails, openOrderModal } = useLayoutStore();
  const { setSelectedSymbol } = useSelectionStore();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const handleCancelAll = async () => {
      const pendingIds = orders
        .filter((o: any) => isCancellable({ status: String(o.status || '').toUpperCase() }))
        .map((o: any) => o.order_id);

      if (pendingIds.length === 0) {
          addToast('No open orders to cancel', 'info');
          return;
      }

      if (window.confirm(`Cancel ${pendingIds.length === 1 ? 'your open order' : `all ${pendingIds.length} open orders`}?`)) {
          let failed = 0;
          for (const id of pendingIds) {
              try {
                await upstoxApi.cancelOrder(accessToken!, id);
              } catch (e) {
                failed++;
                console.error('Cancel failed:', e);
              }
          }
          addToast(failed ? `${failed} of ${pendingIds.length} orders couldn't be cancelled` : 'Cancel requests sent', failed ? 'error' : 'success');
      }
  };

  const handleCancelOrder = async (order: any) => {
    if (!accessToken) return;
    try {
      const res = await upstoxApi.cancelOrder(accessToken, order.id);
      if (res.status === 'success') addToast('Cancel request sent', 'info');
      else addToast(`Couldn't cancel: ${res.errors?.[0]?.message}`, 'error');
    } catch (err: any) {
      addToast(err.response?.data?.errors?.[0]?.message || "Couldn't reach Upstox", 'error');
    }
  };

  const resolveSymbol = (order: any) => {
    const raw = order.raw || {};
    const key = String(raw.instrument_token || '');
    const meta = instrumentMeta[key] || { ticker: order.symbol, name: order.symbol, exchange: raw.exchange };
    return buildSymbolFromFeed(key, prices[key], meta);
  };

  const normalizedOrders = useMemo(
    () =>
      orders.map((o: any, index: number) => {
        const rawStatus = String(o?.status || '').toUpperCase();
        const status = rawStatus || 'PENDING';
        const statusVariant: 'status-pending' | 'status-executed' | 'status-cancelled' =
          status === 'COMPLETE' || status === 'EXECUTED'
            ? 'status-executed'
            : status === 'CANCELLED' || status === 'REJECTED'
              ? 'status-cancelled'
              : 'status-pending';

        return {
          id: String(o?.order_id || o?.guid || index),
          symbol: getDisplayTicker({
            ticker: instrumentMeta[String(o?.instrument_token || '')]?.ticker || o?.trading_symbol || o?.tradingsymbol || o?.symbol,
            name: instrumentMeta[String(o?.instrument_token || '')]?.name || o?.name,
            instrumentKey: String(o?.instrument_token || ''),
            fallback: '--',
          }) || '--',
          side: String(o?.transaction_type || o?.side || '').toUpperCase() === 'SELL' ? 'SELL' : 'BUY',
          quantity: toNumber(o?.quantity),
          price: toNumber(o?.average_price) || toNumber(o?.price),
          status,
          statusVariant,
          exchange: String(o?.exchange || '--'),
          time:
            String(o?.order_timestamp || '')
              .split(' ')
              .filter(Boolean)
              .pop() || '—',
          raw: o
        };
      }),
    [instrumentMeta, orders]
  );

  const isCancellable = (order: any) =>
    ['OPEN', 'PENDING', 'PUT ORDER REQ RECEIVED', 'TRIGGER PENDING', 'AFTER MARKET ORDER REQ RECEIVED'].includes(order.status);

  const columns = [
    {
      key: 'symbol',
      label: 'SYMBOL',
      width: 128,
      render: (_: any, o: any) => <Text preserveCase weight="bold" size="sm" color="primary">{o.symbol}</Text>,
    },
    {
      key: 'time',
      label: 'TIME',
      width: 60,
      render: (_: any, o: any) => <Text size="xs" color="muted" weight="bold">{o.time}</Text>,
    },
    {
      key: 'side',
      label: 'SIDE',
      width: 44,
      align: 'center' as const,
      render: (_: any, o: any) => (
        <Text size="xs" weight="black" style={{ color: o.side === 'BUY' ? COLOR.semantic.up : COLOR.semantic.down }}>
          {o.side === 'BUY' ? 'Buy' : 'Sell'}
        </Text>
      ),
    },
    {
      key: 'quantity',
      label: 'QTY',
      width: 56,
      align: 'right' as const,
      render: (_: any, o: any) => <Text size="sm" color="secondary">{o.quantity}</Text>,
    },
    {
      key: 'price',
      label: 'PRICE',
      width: 78,
      align: 'right' as const,
      render: (_: any, o: any) => <Text size="sm" color="primary">{o.price ? Number(o.price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}</Text>,
    },
    {
      key: 'status',
      label: 'STATUS',
      width: 140,
      align: 'right' as const,
      render: (_: any, o: any) => <Badge label={o.status} variant={o.statusVariant} />,
    },
    {
      key: 'actions',
      label: '',
      overlay: true,
      render: (_: any, o: any, idx: number) => (
        <HoverActions
          isVisible={hoveredIndex === idx}
          onInfo={() => openOrderDetails(o)}
          onBuy={() => { setSelectedSymbol(resolveSymbol(o)); setTimeout(() => openOrderModal('BUY'), 0); }}
          onSell={() => { setSelectedSymbol(resolveSymbol(o)); setTimeout(() => openOrderModal('SELL'), 0); }}
          extraActions={isCancellable(o) ? (
            <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setSelectedSymbol(resolveSymbol(o)); openModifyModal(o); }} style={{ padding: '0 4px', color: COLOR.text.primary }} title="Modify">
              <Edit2 size={14} />
            </Button>
          ) : undefined}
          onDelete={isCancellable(o) ? () => { void handleCancelOrder(o); } : undefined}
        />
      ),
    },
  ];

  return (
    <WidgetShell>
      {normalizedOrders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag size={48} color={COLOR.text.muted} strokeWidth={1} />}
          message={accessToken ? 'No orders today' : 'Not connected'}
          subMessage={accessToken ? 'Orders you place will show up here.' : 'Connect Upstox to see your orders.'}
        />
      ) : (
        <>
          <div style={{ height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0 6px', borderBottom: BORDER.standard, flexShrink: 0 }}>
            <Tooltip content="Cancel all orders" position="left">
              <Button size="sm" variant="ghost" onClick={handleCancelAll} style={{ color: COLOR.semantic.down, padding: '0 6px', width: 'auto' }}>
                Cancel all
              </Button>
            </Tooltip>
          </div>
          <DataTable
            data={normalizedOrders}
            columns={columns}
            rowHeight="default"
            stickyFirstColumn
            onRowMouseEnter={(_, idx) => setHoveredIndex(idx)}
            onRowMouseLeave={() => setHoveredIndex(null)}
          />
        </>
      )}
    </WidgetShell>
  );
};
