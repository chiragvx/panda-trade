import React from 'react';
import { Info, X } from 'lucide-react';
import { GroupBox } from 'react95';
import { COLOR, BORDER, SPACE, Text, Badge, Change, WidgetShell, Button, KeyValue } from '../../ds';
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

// GroupBox gives each cluster of fields a proper Win95 fieldset notch-title —
// KeyValue rows inside stack naturally as block children, no extra flex needed.
const groupBoxStyle: React.CSSProperties = { marginBottom: SPACE[3] };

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

      <GroupBox label="Identity" style={groupBoxStyle}>
        <KeyValue label="Order ID" value={<Text size="xs" color="muted">{raw.order_id || data.id || '—'}</Text>} />
        <KeyValue label="Placed At" value={(raw.order_timestamp || '').split(' ')[1] || '--'} />
        {raw.parent_order_id && <KeyValue label="Parent ID" value={<Text size="xs" color="muted">{raw.parent_order_id}</Text>} />}
      </GroupBox>

      <GroupBox label="Execution" style={groupBoxStyle}>
        <KeyValue label="Quantity" value={toNum(raw.quantity || data.quantity)} />
        <KeyValue label="Filled Qty" value={toNum(raw.filled_quantity)} />
        <KeyValue label="Pending Qty" value={toNum(raw.pending_quantity)} />
        <KeyValue label="Disclosed Qty" value={toNum(raw.disclosed_quantity) || '—'} />
      </GroupBox>

      <GroupBox label="Pricing" style={groupBoxStyle}>
        <KeyValue label="Order Price" value={toNum(raw.price) > 0 ? fmtPx(raw.price) : 'MARKET'} />
        <KeyValue label="Avg Price" value={toNum(raw.average_price || data.price) > 0 ? fmtPx(raw.average_price || data.price) : '—'} />
        <KeyValue label="Trigger Px" value={toNum(raw.trigger_price) > 0 ? fmtPx(raw.trigger_price) : '—'} />
        <KeyValue label="LTP" value={ltp > 0 ? fmtPx(ltp) : '—'} divider={false} />
      </GroupBox>

      <GroupBox label="Flags" style={groupBoxStyle}>
        <KeyValue label="AMO" value={raw.is_amo ? 'YES' : 'NO'} valueColor={raw.is_amo ? 'info' : 'primary'} />
        {raw.tag && <KeyValue label="Tag" value={raw.tag} />}
        {raw.status_message && (
          <KeyValue label="Message" value={<Text size="xs" color={statusLower === 'rejected' ? 'down' : 'secondary'}>{raw.status_message}</Text>} divider={false} />
        )}
      </GroupBox>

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

      <GroupBox label="Quantity" style={groupBoxStyle}>
        <KeyValue label="Net Qty" value={qty > 0 ? `+${qty}` : qty} valueColor={qty > 0 ? 'up' : qty < 0 ? 'down' : 'muted'} />
        <KeyValue label="Buy Qty" value={toNum(data.day_buy_quantity || data.buy_quantity)} />
        <KeyValue label="Sell Qty" value={toNum(data.day_sell_quantity || data.sell_quantity)} />
        <KeyValue label="Overnight Qty" value={toNum(data.overnight_quantity)} divider={false} />
      </GroupBox>

      <GroupBox label="Pricing" style={groupBoxStyle}>
        <KeyValue label="Buy Avg" value={avg > 0 ? fmtPx(avg) : '—'} />
        <KeyValue label="Sell Avg" value={toNum(data.sell_price) > 0 ? fmtPx(data.sell_price) : '—'} />
        <KeyValue label="Close Price" value={toNum(data.close_price) > 0 ? fmtPx(data.close_price) : '—'} />
        <KeyValue label="LTP" value={ltp > 0 ? fmtPx(ltp) : '—'} divider={false} />
      </GroupBox>

      <GroupBox label="P&L" style={groupBoxStyle}>
        <KeyValue label="Unrealised" value={<Change value={toNum(data.unrealised_profit, pnl)} format="absolute" size="xs" />} />
        <KeyValue label="Realised" value={<Change value={toNum(data.realised_profit)} format="absolute" size="xs" />} />
        <KeyValue label="Total P&L" value={<Change value={pnl} format="absolute" size="xs" weight="bold" />} divider={false} />
      </GroupBox>

      <GroupBox label="Value" style={groupBoxStyle}>
        <KeyValue label="Net Value" value={fmtPx(ltp * qty)} />
        <KeyValue label="Multiplier" value={toNum(data.multiplier, 1)} divider={false} />
      </GroupBox>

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

      <GroupBox label="Quantity" style={groupBoxStyle}>
        <KeyValue label="Held Qty" value={qty} />
        <KeyValue label="T1 Qty" value={toNum(data.t1_quantity)} valueColor={toNum(data.t1_quantity) > 0 ? 'info' : 'primary'} />
        <KeyValue label="Collateral Qty" value={toNum(data.collateral_quantity) || '—'} divider={false} />
      </GroupBox>

      <GroupBox label="Pricing" style={groupBoxStyle}>
        <KeyValue label="Avg Cost" value={avg > 0 ? fmtPx(avg) : '—'} />
        <KeyValue label="LTP" value={ltp > 0 ? fmtPx(ltp) : '—'} />
        <KeyValue label="Close Price" value={toNum(data.close_price) > 0 ? fmtPx(data.close_price) : '—'} />
        <KeyValue label="Day Change" value={<Change value={toNum(data.day_change_percentage)} format="percent" size="xs" />} divider={false} />
      </GroupBox>

      <GroupBox label="Value" style={groupBoxStyle}>
        <KeyValue label="Invested" value={cost > 0 ? fmtPx(cost) : '—'} />
        <KeyValue label="Current Value" value={currentVal > 0 ? fmtPx(currentVal) : '—'} />
        <KeyValue label="Total P&L" value={<Change value={pnl} format="absolute" size="xs" weight="bold" />} />
        <KeyValue label="Return %" value={<Change value={pct} format="percent" size="xs" weight="bold" />} divider={false} />
      </GroupBox>

      <GroupBox label="Identity" style={groupBoxStyle}>
        <KeyValue label="ISIN" value={<Text size="xs" color="muted">{data.isin || '—'}</Text>} />
        <KeyValue label="Product" value={data.product || '—'} divider={false} />
      </GroupBox>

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
            <Button variant="ghost" size="xs" onClick={() => setDetailsItem(null)} title="Clear" style={{ padding: '0 6px' }}>
              <X size={13} />
            </Button>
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
