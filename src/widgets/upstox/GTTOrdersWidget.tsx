import React, { useEffect, useState } from 'react';
import { TabNode } from 'flexlayout-react';
import { Button as R95Button } from 'react95';
import { Target, RefreshCw, X } from 'lucide-react';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { upstoxApi } from '../../services/upstoxApi';
import { useToastStore } from '../../components/ToastContainer';
import {
  COLOR, BORDER,
  WidgetShell,
  Text,
  Button,
  Badge,
  EmptyState,
  DataTable,
} from '../../ds';

interface GTTRule {
  strategy: 'ENTRY' | 'TARGET' | 'STOPLOSS';
  status: string;
  trigger_type: string;
  trigger_price: number;
  transaction_type: 'BUY' | 'SELL';
  trailing_gap?: number;
}

interface GTTOrder {
  gtt_order_id: string;
  type: 'SINGLE' | 'MULTIPLE';
  trading_symbol: string;
  exchange: string;
  quantity: number;
  product: string;
  rules: GTTRule[];
}

interface GTTWidgetProps {
  node?: TabNode;
}

const STATUS_TONE: Record<string, 'up' | 'down' | 'info' | 'muted'> = {
  TRIGGERED: 'up',
  CANCELLED: 'muted',
  FAILED: 'down',
  SCHEDULED: 'info',
};

// Surfaces GTT (conditional/algo) orders placed via ConditionalOrderModal or OrderEntryModal's
// GTT toggle — getGTTOrders existed in the service layer with nothing rendering it until this
// widget; without it, a placed GTT was invisible and uncancellable from inside the app.
export const GTTOrdersWidget: React.FC<GTTWidgetProps> = () => {
  const { accessToken, status } = useUpstoxStore();
  const { addToast } = useToastStore();
  const [orders, setOrders] = useState<GTTOrder[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchGTTs = async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = await upstoxApi.getGTTOrders(accessToken);
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch {
      addToast("Couldn't load conditional orders", 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (accessToken && status === 'connected') fetchGTTs();
  }, [accessToken, status]);

  const handleCancel = async (order: GTTOrder) => {
    if (!accessToken) return;
    try {
      await upstoxApi.cancelGTT(accessToken, order.gtt_order_id);
      addToast('Cancel request sent', 'info');
      setTimeout(fetchGTTs, 500);
    } catch {
      addToast("Couldn't cancel that order", 'error');
    }
  };

  const columns = [
    {
      key: 'trading_symbol',
      label: 'Symbol',
      sortable: true,
      render: (val: string, item: GTTOrder) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <Text preserveCase weight="bold" size="md" color="primary">{val}</Text>
          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            <Badge label={item.exchange} variant={item.exchange?.includes('NSE') ? 'exchange-nse' : 'exchange-bse'} />
            <Text size="xs" color="muted" weight="medium">{item.type === 'MULTIPLE' ? 'Entry, target and stop' : 'Entry'}</Text>
          </div>
        </div>
      ),
    },
    {
      key: 'quantity',
      label: 'Qty',
      align: 'right' as const,
      width: 70,
      sortable: true,
      render: (val: number) => <Text preserveCase weight="medium" size="sm">{val}</Text>,
    },
    {
      key: 'rules',
      label: 'Rules',
      width: 280,
      render: (rules: GTTRule[]) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', padding: '4px 0' }}>
          {rules.map((r, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Text size="xs" weight="bold" color={r.transaction_type === 'BUY' ? 'up' : 'down'} style={{ width: '58px' }}>
                {r.strategy}
              </Text>
              <Text size="xs" family="mono" color="secondary">
                {r.trigger_type} ₹{Number(r.trigger_price).toFixed(2)}
                {r.trailing_gap ? ` (trail ${r.trailing_gap})` : ''}
              </Text>
              <Badge label={r.status} variant={STATUS_TONE[r.status] || 'muted'} />
            </div>
          ))}
        </div>
      ),
    },
    {
      key: 'gtt_order_id',
      label: '',
      align: 'right' as const,
      width: 40,
      render: (_: string, item: GTTOrder) => (
        <R95Button variant="thin" square size="sm" onClick={() => handleCancel(item)} title="Cancel GTT" aria-label={`Cancel GTT for ${item.trading_symbol}`}>
          <X size={13} color={COLOR.semantic.down} />
        </R95Button>
      ),
    },
  ];

  return (
    <WidgetShell>
      {orders.length === 0 ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <EmptyState
            icon={<Target size={48} color={COLOR.text.muted} strokeWidth={1} />}
            message={accessToken ? 'No conditional orders' : 'Not connected'}
            subMessage={accessToken ? 'Use the target icon in Order Entry to place an order that waits for a price.' : 'Connect Upstox to see your conditional orders.'}
          />
        </div>
      ) : (
        <>
          <WidgetShell.Toolbar>
            <WidgetShell.Toolbar.Left>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Target size={14} color={COLOR.text.primary} />
                <Text size="xs" weight="bold" style={{ letterSpacing: '0.05em' }}>
                  Conditional Orders (GTT)
                </Text>
                <Badge label={orders.length.toString()} variant="muted" />
              </div>
            </WidgetShell.Toolbar.Left>
            <WidgetShell.Toolbar.Right>
              <Button variant="ghost" size="sm" onClick={fetchGTTs} title="Refresh">
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              </Button>
            </WidgetShell.Toolbar.Right>
          </WidgetShell.Toolbar>

          <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <DataTable data={orders} columns={columns} stickyFirstColumn />
          </div>
        </>
      )}

      {status !== 'connected' && orders.length > 0 && (
        <div style={{ height: '28px', padding: '0 12px', background: COLOR.bg.surface, borderTop: BORDER.standard, display: 'flex', alignItems: 'center' }}>
          <Text size="xs" color="down" weight="bold">Disconnected: this list may be out of date</Text>
        </div>
      )}
    </WidgetShell>
  );
};
