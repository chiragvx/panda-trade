import React, { useState, useEffect, useMemo } from 'react';
import { TabNode } from 'flexlayout-react';
import { NumberInput } from 'react95';
import { useSelectionStore, useLayoutStore } from '../../store/useStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { useConditionalOrderStore } from '../../store/useConditionalOrderStore';
import { upstoxApi } from '../../services/upstoxApi';
import { useToastStore } from '../../components/ToastContainer';
import { RotateCcw, Search, ArrowRight, Wallet, Target } from 'lucide-react';
import {
    COLOR, BORDER, SPACE, LAYOUT, ROW_HEIGHT,
    WidgetShell,
    Text,
    Select,
    Button,
    SegmentedControl,
    Price,
    Badge,
    FormField,
    ActionWrapper,
    KeyValue,
    HeaderStack,
} from '../../ds';
import { WidgetSymbolSearch } from '../../components/WidgetSearch/WidgetSymbolSearch';

interface OrderWidgetProps {
    node?: TabNode;
}

const CONTROL_H = ROW_HEIGHT.relaxed; // 36px — matches Button md, and react95's own NumberInput/TextInput field height

export const OrderEntryWidget: React.FC<OrderWidgetProps> = ({ node }) => {
    const { selectedSymbol, setSelectedSymbol } = useSelectionStore();
    const { orderMode, orderPrefill, editingOrder, closeOrderModal } = useLayoutStore();
    const { accessToken, status, prices, funds, setInstrumentMeta } = useUpstoxStore();
    const { addToast } = useToastStore();

    const [side, setSide] = useState<'BUY' | 'SELL'>(orderMode || 'BUY');
    const [productType, setProductType] = useState<'I' | 'D'>('I');
    const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT' | 'SL' | 'SL-M'>('MARKET');
    const [qty, setQty] = useState<number>(1);
    const [price, setPrice] = useState<string>('');
    const [triggerPrice, setTriggerPrice] = useState<string>('');
    const [validity, setValidity] = useState<'DAY' | 'IOC'>('DAY');
    const [executing, setExecuting] = useState(false);
    const [showSearch, setShowSearch] = useState(false);

    useEffect(() => {
        if (editingOrder) {
            const raw = editingOrder.raw;
            setSide(editingOrder.side as any);
            setQty(raw.quantity);
            setPrice(String(raw.price || 0));
            setTriggerPrice(String(raw.trigger_price || 0));
            setProductType(raw.product as any);
            setOrderType(raw.order_type as any);
            setValidity(raw.validity as any);
        } else if (selectedSymbol) {
            const ltp = prices[selectedSymbol.instrument_key || '']?.ltp || selectedSymbol.ltp || 0;
            setPrice(ltp > 0 ? Number(ltp).toFixed(2) : '');
            setTriggerPrice(ltp > 0 ? Number(ltp).toFixed(2) : '');
            setQty(1);
        }
    }, [selectedSymbol?.instrument_key, editingOrder]);

    // After the reset above, so a Buy or Exit button's own quantity wins.
    useEffect(() => {
        if (editingOrder) return;
        if (orderMode) setSide(orderMode);
        if (orderPrefill.key !== selectedSymbol?.instrument_key) return;
        if (orderPrefill.quantity) setQty(orderPrefill.quantity);
        if (orderPrefill.product) setProductType(orderPrefill.product);
    }, [orderMode, orderPrefill]);

    const currentLtp = useMemo(() => {
        if (!selectedSymbol) return 0;
        return prices[selectedSymbol.instrument_key || '']?.ltp || selectedSymbol.ltp || 0;
    }, [selectedSymbol, prices]);

    const isBuy = side === 'BUY';
    const isLive = status === 'connected' && !!accessToken;
    const availableMargin = Number(funds?.available_margin ?? 0);
    const totalValue = qty * (orderType === 'MARKET' ? currentLtp : parseFloat(price) || currentLtp);
    const marginReq = productType === 'I' ? totalValue / 5 : totalValue;
    // Only a buy needs the money up front: selling shares you own doesn't.
    const hasInsufficientFunds = isLive && isBuy && !editingOrder && !!funds && availableMargin < marginReq;
    const isIndex = !!selectedSymbol?.instrument_key?.includes('_INDEX');
    const needsPrice = orderType === 'LIMIT' || orderType === 'SL';
    const needsTrigger = orderType === 'SL' || orderType === 'SL-M';
    const changePct = prices[selectedSymbol?.instrument_key || '']?.pChange ?? selectedSymbol?.changePct ?? 0;
    const blocked = !isLive ? 'Connect Upstox to place orders'
        : !selectedSymbol?.instrument_key ? 'Pick a symbol first'
        : isIndex ? "An index can't be bought or sold directly"
        : needsPrice && !(parseFloat(price) > 0) ? 'Enter a price'
        : needsTrigger && !(parseFloat(triggerPrice) > 0) ? 'Enter a trigger price'
        : null;
    // A warning only: Upstox has the final say on margin.
    const notice = blocked || (hasInsufficientFunds ? 'This may need more funds than you have' : null);

    const handleExecute = async () => {
        if (!isLive || !selectedSymbol?.instrument_key) {
            addToast(blocked || 'Not connected', 'error');
            return;
        }
        setExecuting(true);
        try {
            const orderPayload = {
                quantity: qty,
                product: productType,
                validity,
                price: (orderType === 'MARKET' || orderType === 'SL-M') ? 0 : parseFloat(price),
                tag: 'PandaTrade',
                instrument_token: selectedSymbol.instrument_key,
                order_type: orderType,
                transaction_type: side,
                disclosed_quantity: 0,
                trigger_price: (orderType === 'SL' || orderType === 'SL-M') ? parseFloat(triggerPrice) : 0,
                is_amo: false,
            };

            const res = editingOrder
                ? await upstoxApi.modifyOrder(accessToken!, { ...orderPayload, order_id: editingOrder.id })
                : await upstoxApi.placeOrder(accessToken!, orderPayload as any);

            if (res.status === 'success') {
                addToast(editingOrder ? 'Order updated' : `${isBuy ? 'Buy' : 'Sell'} order sent: ${qty} ${selectedSymbol.ticker}`, 'success');
                if (editingOrder) closeOrderModal();
            } else {
                addToast(res.errors?.[0]?.message || 'Upstox rejected the order', 'error');
            }
        } catch (err: any) {
            console.error('Order failed:', err.response?.data);
            addToast(err.response?.data?.errors?.[0]?.message || err.response?.data?.message || err.message, 'error');
        } finally {
            setExecuting(false);
        }
    };

    return (
        <WidgetShell>
            {showSearch && (
                <div style={{ padding: SPACE[2], background: COLOR.bg.elevated, borderBottom: BORDER.standard }}>
                    <WidgetSymbolSearch onSelect={(res) => {
                        setSelectedSymbol({ ticker: res.ticker, name: res.name, exchange: res.exchange, instrument_key: res.instrumentKey, ltp: 0 } as any);
                        setInstrumentMeta({ [res.instrumentKey]: { ticker: res.ticker, name: res.name, exchange: res.exchange } });
                        setShowSearch(false);
                    }} />
                </div>
            )}

            {/* Header — two rows so nothing clips at narrow widths */}
            <WidgetShell.Toolbar height={LAYOUT.widgetHeaderH} style={{ padding: `0 ${SPACE[3]}` }}>
                <span style={{ flex: 1, minWidth: 0, fontWeight: 600, fontSize: '0.875rem', color: COLOR.text.primary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {editingOrder ? 'Change order: ' : ''}{selectedSymbol?.ticker || 'New order'}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[1], flexShrink: 0 }}>
                    <ActionWrapper
                        onClick={() => {
                            if (!selectedSymbol?.instrument_key) { addToast('Pick a symbol first', 'error'); return; }
                            useConditionalOrderStore.getState().open({
                                ticker: selectedSymbol.ticker,
                                instrumentKey: selectedSymbol.instrument_key,
                                side,
                                quantity: qty,
                                product: productType,
                                ltp: currentLtp,
                            });
                        }}
                        title="Conditional order (GTT)"
                        aria-label="Conditional order (GTT)"
                    >
                        <Target size={13} />
                    </ActionWrapper>
                    <ActionWrapper onClick={() => setShowSearch(!showSearch)} active={showSearch} title="Change symbol" aria-label="Change symbol">
                        <Search size={13} />
                    </ActionWrapper>
                    <ActionWrapper onClick={() => { setQty(1); setOrderType('MARKET'); }} title="Reset" aria-label="Reset">
                        <RotateCcw size={13} />
                    </ActionWrapper>
                </div>
            </WidgetShell.Toolbar>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `${SPACE[2]} ${SPACE[3]}`, borderBottom: BORDER.standard, gap: SPACE[2], flexShrink: 0 }}>
                <Text size="xs" color="muted" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                    {selectedSymbol?.name || 'Pick a symbol with the search icon'}
                </Text>
                <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[3], flexShrink: 0 }}>
                    {selectedSymbol && <Badge label={selectedSymbol.exchange} variant="info" />}
                    <div style={{ textAlign: 'right' }}>
                        <Price value={currentLtp} size="md" weight="black" />
                        {currentLtp > 0 && <Text size="xs" color={changePct > 0 ? 'up' : changePct < 0 ? 'down' : 'muted'} weight="black">
                            {changePct > 0 ? '+' : ''}{Number(changePct).toFixed(2)}%
                        </Text>}
                    </div>
                </div>
            </div>

            {/* Form body */}
            <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', display: 'flex', flexDirection: 'column', gap: SPACE[4], padding: `${SPACE[4]} ${SPACE[3]}` }}>

                <FormField label="Side">
                    <SegmentedControl
                        options={[{ label: 'Buy', value: 'BUY' }, { label: 'Sell', value: 'SELL' }]}
                        value={side}
                        onChange={(v) => setSide(v as any)}
                        style={{ height: CONTROL_H }}
                    />
                </FormField>

                <FormField label="Order type">
                    <SegmentedControl
                        options={[
                            { label: 'Market', value: 'MARKET' },
                            { label: 'Limit', value: 'LIMIT' },
                            { label: 'Stop loss', value: 'SL' },
                        ]}
                        value={orderType}
                        onChange={(v: any) => setOrderType(v)}
                        style={{ height: CONTROL_H }}
                    />
                </FormField>

                <FormField label="Product">
                    <SegmentedControl
                        options={[
                            { label: 'Intraday', value: 'I' },
                            { label: 'Delivery', value: 'D' },
                        ]}
                        value={productType}
                        onChange={(v: any) => setProductType(v)}
                        style={{ height: CONTROL_H }}
                    />
                </FormField>

                <FormField label="Quantity">
                    <NumberInput
                        value={qty}
                        min={1}
                        step={1}
                        onChange={(v) => setQty(Math.max(1, Math.round(Number.isFinite(v) ? v : 1)))}
                        width="100%"
                    />
                </FormField>

                <FormField label={orderType === 'MARKET' ? 'Estimated price' : 'Price'}>
                    <NumberInput
                        value={orderType === 'MARKET' ? Number(currentLtp.toFixed(2)) : (parseFloat(price) || 0)}
                        onChange={(v) => setPrice((Number.isFinite(v) ? v : 0).toFixed(2))}
                        step={0.05}
                        min={0}
                        disabled={orderType === 'MARKET'}
                        width="100%"
                    />
                </FormField>

                {orderType.startsWith('SL') && (
                    <FormField label="Trigger price">
                        <NumberInput
                            value={parseFloat(triggerPrice) || 0}
                            onChange={(v) => setTriggerPrice((Number.isFinite(v) ? v : 0).toFixed(2))}
                            step={0.05}
                            min={0}
                            width="100%"
                        />
                    </FormField>
                )}

                <FormField label="Validity">
                    <Select value={validity} onChange={e => setValidity(e.target.value as any)} selectSize="md" style={{ height: CONTROL_H, width: '100%' }}>
                        <option value="DAY">Day</option>
                        <option value="IOC">IOC</option>
                    </Select>
                </FormField>
            </div>

            {/* Footer */}
            <div style={{ borderTop: BORDER.standard, background: COLOR.bg.surface, flexShrink: 0 }}>
                <div style={{ padding: `${SPACE[2]} ${SPACE[3]}` }}>
                    <KeyValue
                        label="Approx. cost"
                        value={!(marginReq > 0) ? '—' : `₹${marginReq.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                        valueColor={hasInsufficientFunds ? 'down' : 'primary'}
                        divider={false}
                        style={{ paddingLeft: 0, paddingRight: 0 }}
                    />
                    <KeyValue
                        label="Available funds"
                        value={funds ? `₹${availableMargin.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}
                        valueColor="primary"
                        divider={false}
                        style={{ paddingLeft: 0, paddingRight: 0 }}
                    />
                </div>
                {notice && (
                    <div style={{ padding: `0 ${SPACE[3]}` }}>
                        <Text size="xs" color={hasInsufficientFunds ? 'down' : 'muted'}>{notice}</Text>
                    </div>
                )}
                <div style={{ display: 'flex', gap: SPACE[2], padding: `${SPACE[2]} ${SPACE[3]} ${SPACE[3]}` }}>
                    <Button
                        variant={isBuy ? 'buy' : 'sell'}
                        size="md"
                        disabled={executing || !!blocked}
                        onClick={handleExecute}
                        loading={executing}
                        style={{ flex: 1 }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2] }}>
                            <span>{editingOrder ? 'Update order' : (isBuy ? 'Buy' : 'Sell')}</span>
                            {!executing && <ArrowRight size={13} />}
                        </div>
                    </Button>
                    <Button
                        variant="secondary"
                        size="md"
                        onClick={() => window.open('https://pro.upstox.com/funds/securities/wallet', '_blank')}
                        style={{ width: CONTROL_H }}
                        title="Add funds"
                    >
                        <Wallet size={13} />
                    </Button>
                </div>
            </div>
        </WidgetShell>
    );
};
