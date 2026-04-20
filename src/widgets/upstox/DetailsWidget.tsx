import React from 'react';
import { Info, Edit2, X } from 'lucide-react';
import { COLOR, TYPE, BORDER, Text, Badge, Change, WidgetShell, Button } from '../../ds';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { useLayoutStore, useSelectionStore } from '../../store/useStore';
import { upstoxApi } from '../../services/upstoxApi';
import { useToastStore } from '../../components/ToastContainer';
import { buildSymbolFromFeed, getDisplayTicker } from '../../utils/liveSymbols';

const toNum = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const fmt2 = (v: unknown) => toNum(v).toFixed(2);
const fmtPx = (v: unknown) => `₹${fmt2(v)}`;

const CANCELLABLE = ['open', 'put order req received', 'trigger pending', 'after market order req received', 'pending'];

// ─── layout helpers ───────────────────────────────────────────────────────────
const SectionLabel: React.FC<{ label: string }> = ({ label }) => (
  <div style={{ padding: '10px 0 4px', borderBottom: `1px solid ${COLOR.bg.border}`, marginBottom: 2 }}>
    <Text size="xs" weight="bold" color="muted" style={{ letterSpacing: '0.14em' }}>{label}</Text>
  </div>
);

const Row: React.FC<{ label: string; value: React.ReactNode; accent?: boolean }> = ({ label, value, accent }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0', borderBottom: `1px solid ${COLOR.bg.border}` }}>
    <Text size="xs" color="muted" weight="medium" style={{ letterSpacing: '0.06em' }}>{label}</Text>
    <span style={{ fontFamily: TYPE.family.mono, fontSize: TYPE.size.sm, color: accent ? COLOR.semantic.info : COLOR.text.primary, fontWeight: 600, textAlign: 'right', maxWidth: '60%', wordBreak: 'break-all' }}>
      {value ?? '—'}
    </span>
  </div>
);

// ─── ORDER view ───────────────────────────────────────────────────────────────
const OrderView: React.FC<{ data: any }> = ({ data }) => {
  const { accessToken, prices, instrumentMeta } = useUpstoxStore();
  const { openOrderModal, openModifyModal, setDetailsItem } = useLayoutStore();
  const { setSelectedSymbol } = useSelectionStore();
  const { addToast } = useToastStore();

  // data might be raw Upstox order OR normalized order with .raw
  const raw = data.raw || data;
  const side = (raw.transaction_type || data.side || '').toUpperCase();
  const status = raw.status || data.status || '';
  const statusLower = status.toLowerCase();
  const isCancellable = CANCELLABLE.includes(statusLower);

  const key = String(raw.instrument_token || '');
  const meta = instrumentMeta[key] || { ticker: raw.trading_symbol, name: raw.trading_symbol, exchange: raw.exchange };
  const ticker = getDisplayTicker({ ticker: meta.ticker || raw.trading_symbol, name: meta.name, instrumentKey: key, fallback: raw.trading_symbol || '--' });
  const ltp = toNum(prices[key]?.ltp, toNum(raw.last_price));

  const statusColor: any = statusLower === 'complete' ? 'up' : statusLower === 'rejected' ? 'danger' : statusLower === 'cancelled' ? 'muted' : CANCELLABLE.includes(statusLower) ? 'info' : 'primary';

  const sym = buildSymbolFromFeed(key, prices[key], meta);

  const normalized = {
    id: raw.order_id || data.id,
    time: (raw.order_timestamp || data.time || '').split(' ')[1] || '--',
    symbol: ticker,
    side,
    quantity: toNum(raw.quantity || data.quantity),
    price: toNum(raw.average_price || raw.price || data.price),
    status: status.toUpperCase(),
    statusVariant: 'status-pending',
    exchange: raw.exchange || data.exchange,
    raw,
  };

  const handleCancel = async () => {
    if (!accessToken) return;
    try {
      const res = await upstoxApi.cancelOrder(accessToken, raw.order_id || data.id);
      if (res.status === 'success') { addToast('CANCEL REQUEST SENT', 'info'); setDetailsItem(null); }
      else addToast(`CANCEL FAILED: ${res.errors?.[0]?.message}`, 'error');
    } catch (err: any) {
      addToast(`ERROR: ${err.response?.data?.errors?.[0]?.message || 'Service unavailable'}`, 'error');
    }
  };

  return (
    <div style={{ padding: '12px 16px', flex: 1, overflowY: 'auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Text size="lg" weight="bold" color="primary">{ticker}</Text>
            <Badge label={raw.exchange || '--'} variant={(raw.exchange || '') === 'NSE' ? 'exchange-nse' : 'exchange-bse'} />
            <Text size="sm" weight="bold" color={side === 'BUY' ? 'up' : 'down'}>{side}</Text>
          </div>
          <Text size="xs" color="muted" style={{ marginTop: 3 }}>{raw.product} · {raw.order_type} · {raw.validity || 'DAY'}</Text>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
          <div style={{ width: 3, height: 12, background: (COLOR.semantic as any)[statusColor] }} />
          <Text size="xs" weight="bold" color={statusColor}>{status.charAt(0).toUpperCase()}{status.slice(1).toLowerCase()}</Text>
        </div>
      </div>

      <SectionLabel label="IDENTITY" />
      <Row label="ORDER ID" value={<Text size="xs" color="muted">{raw.order_id || data.id || '—'}</Text>} />
      <Row label="PLACED AT" value={(raw.order_timestamp || '').split(' ')[1] || '--'} />
      {raw.parent_order_id && <Row label="PARENT ID" value={<Text size="xs" color="muted">{raw.parent_order_id}</Text>} />}

      <SectionLabel label="EXECUTION" />
      <Row label="QUANTITY" value={toNum(raw.quantity || data.quantity)} />
      <Row label="FILLED QTY" value={toNum(raw.filled_quantity)} />
      <Row label="PENDING QTY" value={toNum(raw.pending_quantity)} />
      <Row label="DISCLOSED QTY" value={toNum(raw.disclosed_quantity) || '—'} />

      <SectionLabel label="PRICING" />
      <Row label="ORDER PRICE" value={toNum(raw.price) > 0 ? fmtPx(raw.price) : 'MARKET'} />
      <Row label="AVG PRICE" value={toNum(raw.average_price || data.price) > 0 ? fmtPx(raw.average_price || data.price) : '—'} />
      <Row label="TRIGGER PX" value={toNum(raw.trigger_price) > 0 ? fmtPx(raw.trigger_price) : '—'} />
      <Row label="LTP" value={ltp > 0 ? fmtPx(ltp) : '—'} />

      <SectionLabel label="FLAGS" />
      <Row label="AMO" value={raw.is_amo ? 'YES' : 'NO'} accent={!!raw.is_amo} />
      {raw.tag && <Row label="TAG" value={raw.tag} />}
      {raw.status_message && (
        <Row label="MESSAGE" value={<Text size="xs" color={statusLower === 'rejected' ? 'down' : 'secondary'}>{raw.status_message}</Text>} />
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: 6, marginTop: 16, flexWrap: 'wrap' }}>
        {isCancellable && (
          <>
            <Button variant="buy" style={{ flex: 1, minWidth: 70 }} onClick={() => { setSelectedSymbol(sym); setTimeout(() => openModifyModal(normalized), 0); }}>
              MODIFY
            </Button>
            <Button variant="danger" style={{ flex: 1, minWidth: 70 }} onClick={handleCancel}>
              CANCEL
            </Button>
          </>
        )}
        <Button variant="buy" style={{ flex: 1, minWidth: 60 }} onClick={() => { setSelectedSymbol(sym); setTimeout(() => openOrderModal('BUY'), 0); }}>BUY</Button>
        <Button variant="sell" style={{ flex: 1, minWidth: 60 }} onClick={() => { setSelectedSymbol(sym); setTimeout(() => openOrderModal('SELL'), 0); }}>SELL</Button>
      </div>
    </div>
  );
};

// ─── POSITION view ────────────────────────────────────────────────────────────
const PositionView: React.FC<{ data: any }> = ({ data }) => {
  const { prices, instrumentMeta } = useUpstoxStore();
  const { openOrderModal } = useLayoutStore();
  const { setSelectedSymbol } = useSelectionStore();

  const key = String(data.instrument_token || '');
  const meta = instrumentMeta[key] || { ticker: data.trading_symbol, name: data.trading_symbol, exchange: data.exchange };
  const ticker = getDisplayTicker({ ticker: meta.ticker || data.trading_symbol, name: meta.name, instrumentKey: key, fallback: data.trading_symbol || '--' });
  const sym = buildSymbolFromFeed(key, prices[key], meta);
  const ltp = toNum(prices[key]?.ltp, toNum(data.last_price));
  const avg = toNum(data.buy_price || data.average_price);
  const qty = toNum(data.quantity);
  const pnl = toNum(data.pnl, (ltp - avg) * qty);
  const pct = avg > 0 ? ((ltp - avg) / avg) * 100 : 0;

  return (
    <div style={{ padding: '12px 16px', flex: 1, overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Text size="lg" weight="bold" color="primary">{ticker}</Text>
            <Badge label={data.exchange || '--'} variant={(data.exchange || '') === 'NSE' ? 'exchange-nse' : 'exchange-bse'} />
          </div>
          <Text size="xs" color="muted" style={{ marginTop: 3 }}>{data.product} · Intraday Position</Text>
        </div>
        <div style={{ textAlign: 'right' }}>
          <Change value={pnl} format="absolute" size="sm" weight="bold" />
          <Change value={pct} format="percent" size="xs" />
        </div>
      </div>

      <SectionLabel label="QUANTITY" />
      <Row label="NET QTY" value={<span style={{ color: qty > 0 ? COLOR.semantic.up : qty < 0 ? COLOR.semantic.down : COLOR.text.muted, fontWeight: 800 }}>{qty > 0 ? `+${qty}` : qty}</span>} />
      <Row label="BUY QTY" value={toNum(data.day_buy_quantity || data.buy_quantity)} />
      <Row label="SELL QTY" value={toNum(data.day_sell_quantity || data.sell_quantity)} />
      <Row label="OVERNIGHT QTY" value={toNum(data.overnight_quantity)} />

      <SectionLabel label="PRICING" />
      <Row label="BUY AVG" value={avg > 0 ? fmtPx(avg) : '—'} />
      <Row label="SELL AVG" value={toNum(data.sell_price) > 0 ? fmtPx(data.sell_price) : '—'} />
      <Row label="CLOSE PRICE" value={toNum(data.close_price) > 0 ? fmtPx(data.close_price) : '—'} />
      <Row label="LTP" value={ltp > 0 ? fmtPx(ltp) : '—'} />

      <SectionLabel label="P&L" />
      <Row label="UNREALISED" value={<Change value={toNum(data.unrealised_profit, pnl)} format="absolute" size="xs" />} />
      <Row label="REALISED" value={<Change value={toNum(data.realised_profit)} format="absolute" size="xs" />} />
      <Row label="TOTAL P&L" value={<Change value={pnl} format="absolute" size="xs" weight="bold" />} />

      <SectionLabel label="VALUE" />
      <Row label="NET VALUE" value={fmtPx(ltp * qty)} />
      <Row label="MULTIPLIER" value={toNum(data.multiplier, 1)} />

      <div style={{ display: 'flex', gap: 6, marginTop: 16 }}>
        <Button variant="buy" style={{ flex: 1 }} onClick={() => { setSelectedSymbol(sym); setTimeout(() => openOrderModal('BUY'), 0); }}>ADD</Button>
        <Button variant="sell" style={{ flex: 1 }} onClick={() => { setSelectedSymbol(sym); setTimeout(() => openOrderModal('SELL'), 0); }}>EXIT</Button>
      </div>
    </div>
  );
};

// ─── HOLDING view ─────────────────────────────────────────────────────────────
const HoldingView: React.FC<{ data: any }> = ({ data }) => {
  const { prices, instrumentMeta } = useUpstoxStore();
  const { openOrderModal } = useLayoutStore();
  const { setSelectedSymbol } = useSelectionStore();

  const key = String(data.instrument_token || '');
  const meta = instrumentMeta[key] || { ticker: data.trading_symbol, name: data.trading_symbol, exchange: data.exchange };
  const ticker = getDisplayTicker({ ticker: meta.ticker || data.trading_symbol, name: meta.name, instrumentKey: key, fallback: data.trading_symbol || '--' });
  const sym = buildSymbolFromFeed(key, prices[key], meta);
  const ltp = toNum(prices[key]?.ltp, toNum(data.last_price));
  const qty = toNum(data.quantity);
  const avg = toNum(data.average_price);
  const pnl = toNum(data.pnl);
  const cost = avg * qty;
  const pct = cost > 0 ? (pnl / cost) * 100 : 0;
  const currentVal = ltp * qty;

  return (
    <div style={{ padding: '12px 16px', flex: 1, overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Text size="lg" weight="bold" color="primary">{ticker}</Text>
            <Badge label={data.exchange || '--'} variant={(data.exchange || '') === 'NSE' ? 'exchange-nse' : 'exchange-bse'} />
          </div>
          {data.company_name && <Text size="xs" color="muted" style={{ marginTop: 3 }}>{data.company_name}</Text>}
        </div>
        <div style={{ textAlign: 'right' }}>
          <Change value={pnl} format="absolute" size="sm" weight="bold" />
          <Change value={pct} format="percent" size="xs" />
        </div>
      </div>

      <SectionLabel label="QUANTITY" />
      <Row label="HELD QTY" value={qty} />
      <Row label="T1 QTY" value={<span style={{ color: toNum(data.t1_quantity) > 0 ? COLOR.semantic.info : COLOR.text.primary }}>{toNum(data.t1_quantity)}</span>} />
      <Row label="COLLATERAL QTY" value={toNum(data.collateral_quantity) || '—'} />

      <SectionLabel label="PRICING" />
      <Row label="AVG COST" value={avg > 0 ? fmtPx(avg) : '—'} />
      <Row label="LTP" value={ltp > 0 ? fmtPx(ltp) : '—'} />
      <Row label="CLOSE PRICE" value={toNum(data.close_price) > 0 ? fmtPx(data.close_price) : '—'} />
      <Row label="DAY CHANGE" value={<Change value={toNum(data.day_change_percentage)} format="percent" size="xs" />} />

      <SectionLabel label="VALUE" />
      <Row label="INVESTED" value={cost > 0 ? fmtPx(cost) : '—'} />
      <Row label="CURRENT VALUE" value={currentVal > 0 ? fmtPx(currentVal) : '—'} />
      <Row label="TOTAL P&L" value={<Change value={pnl} format="absolute" size="xs" weight="bold" />} />
      <Row label="RETURN %" value={<Change value={pct} format="percent" size="xs" weight="bold" />} />

      <SectionLabel label="IDENTITY" />
      <Row label="ISIN" value={<Text size="xs" color="muted">{data.isin || '—'}</Text>} />
      <Row label="PRODUCT" value={data.product || '—'} />

      <div style={{ display: 'flex', gap: 6, marginTop: 16 }}>
        <Button variant="buy" style={{ flex: 1 }} onClick={() => { setSelectedSymbol(sym); setTimeout(() => openOrderModal('BUY'), 0); }}>BUY MORE</Button>
        <Button variant="sell" style={{ flex: 1 }} onClick={() => { setSelectedSymbol(sym); setTimeout(() => openOrderModal('SELL'), 0); }}>EXIT</Button>
      </div>
    </div>
  );
};

// ─── MAIN WIDGET ──────────────────────────────────────────────────────────────
const DetailsWidget: React.FC = () => {
  const { detailsItem, setDetailsItem } = useLayoutStore();

  const typeLabel: Record<string, string> = { order: 'ORDER', position: 'POSITION', holding: 'HOLDING' };
  const typeBg: Record<string, string> = { order: COLOR.semantic.info, position: COLOR.semantic.up, holding: COLOR.semantic.warning };

  return (
    <WidgetShell>
      {/* Header bar */}
      <div style={{ height: 36, display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px', borderBottom: BORDER.strong, background: COLOR.bg.surface, flexShrink: 0 }}>
        {detailsItem ? (
          <>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: typeBg[detailsItem.type] }} />
            <Text size="xs" weight="bold" style={{ letterSpacing: '0.08em' }}>{typeLabel[detailsItem.type]} DETAILS</Text>
            <div style={{ flex: 1 }} />
            <button onClick={() => setDetailsItem(null)} style={{ background: 'none', border: 'none', color: COLOR.text.muted, cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 4 }} title="Clear">
              <X size={13} />
            </button>
          </>
        ) : (
          <>
            <Info size={13} color={COLOR.text.muted} />
            <Text size="xs" color="muted" weight="medium">Details Panel</Text>
          </>
        )}
      </div>

      {/* Content */}
      {!detailsItem ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 }}>
          <Info size={36} color={COLOR.text.muted} strokeWidth={1} />
          <Text size="sm" color="muted" style={{ textAlign: 'center', lineHeight: 1.6 }}>
            Click the <Info size={11} style={{ display: 'inline', verticalAlign: 'middle' }} /> info button on any order, position, or holding to see its full details here.
          </Text>
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          {detailsItem.type === 'order'    && <OrderView    data={detailsItem.data} />}
          {detailsItem.type === 'position' && <PositionView data={detailsItem.data} />}
          {detailsItem.type === 'holding'  && <HoldingView  data={detailsItem.data} />}
        </div>
      )}

      {/* Footer */}
      <div style={{ height: 26, padding: '0 12px', background: COLOR.bg.surface, borderTop: BORDER.strong, display: 'flex', alignItems: 'center', flexShrink: 0 }}>
        <Text size="xs" color="muted" weight="bold" style={{ marginLeft: 'auto', letterSpacing: '0.05em' }}>
          {detailsItem?.type === 'order' ? 'Upstox_OMS_v3' : detailsItem?.type === 'position' ? 'Upstox_POS_v2' : detailsItem ? 'Upstox_HOLD_v2' : 'Upstox_API_v2'}
        </Text>
      </div>
    </WidgetShell>
  );
};

export default DetailsWidget;
