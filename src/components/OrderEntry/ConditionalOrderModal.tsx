import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { Window, WindowHeader, WindowContent, Button, TextInput, NumberInput, Checkbox } from 'react95';
import { Target, X } from 'lucide-react';
import { useConditionalOrderStore } from '../../store/useConditionalOrderStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { upstoxApi } from '../../services/upstoxApi';
import { useToastStore } from '../ToastContainer';
import { COLOR, SPACE, TYPE, Z } from '../../ds';
import { FormField } from '../../ds/components/FormField';
import { SegmentedControl } from '../../ds/components/SegmentedControl';

const captionStyle: React.CSSProperties = {
  fontSize: TYPE.size.xs,
  fontWeight: TYPE.weight.bold,
  color: COLOR.text.muted,
  marginBottom: SPACE[1],
  letterSpacing: '0.02em',
};

// GTT (Good Till Triggered) is Upstox's conditional-order primitive — a SINGLE entry trigger, or
// a MULTIPLE order made of an ENTRY plus up to 2 of {TARGET, STOPLOSS}, each evaluated
// server-side and only converted to a real order once its own trigger condition is met. This is
// the closest equivalent to a bracket order Upstox actually supports (native BO/CO products were
// discontinued broker-wide) — see placeGTT in services/upstoxApi.ts for the verified v3 schema.
export const ConditionalOrderModal: React.FC = () => {
  const { isOpen, prefill, close } = useConditionalOrderStore();
  const { accessToken } = useUpstoxStore();
  const { addToast } = useToastStore();
  const dragControls = useDragControls();

  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [quantity, setQuantity] = useState(1);
  const [product, setProduct] = useState<'I' | 'D'>('I');
  const [mode, setMode] = useState<'SINGLE' | 'MULTIPLE'>('SINGLE');

  const [entryDirection, setEntryDirection] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [entryPrice, setEntryPrice] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [stopPrice, setStopPrice] = useState('');
  const [trailing, setTrailing] = useState(false);
  const [trailingGap, setTrailingGap] = useState('');

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !prefill) return;
    setSide(prefill.side);
    setQuantity(prefill.quantity);
    setProduct(prefill.product);
    setMode('SINGLE');
    setEntryDirection(prefill.side === 'BUY' ? 'ABOVE' : 'BELOW');
    setEntryPrice(prefill.ltp ? prefill.ltp.toFixed(2) : '');
    setTargetPrice('');
    setStopPrice('');
    setTrailing(false);
    setTrailingGap('');
  }, [isOpen, prefill]);

  if (!prefill) return null;

  const handleSubmit = async () => {
    if (!accessToken) { addToast('Connect Upstox to place orders', 'error'); return; }
    const entry = parseFloat(entryPrice);
    if (!entry || entry <= 0) { addToast('Enter a trigger price', 'error'); return; }

    const rules: any[] = [
      { strategy: 'ENTRY', trigger_type: entryDirection, trigger_price: entry },
    ];

    if (mode === 'MULTIPLE') {
      const target = parseFloat(targetPrice);
      const stop = parseFloat(stopPrice);
      if (!target || !stop) { addToast('Enter both a target and a stop-loss price', 'error'); return; }
      rules.push({ strategy: 'TARGET', trigger_type: 'IMMEDIATE', trigger_price: target });
      const stopRule: any = { strategy: 'STOPLOSS', trigger_type: 'IMMEDIATE', trigger_price: stop };
      if (trailing) {
        const gap = parseFloat(trailingGap);
        if (!gap || gap <= 0) { addToast('Enter a trailing gap above zero', 'error'); return; }
        stopRule.trailing_gap = gap;
      }
      rules.push(stopRule);
    }

    setSubmitting(true);
    try {
      const res = await upstoxApi.placeGTT(accessToken, {
        type: mode,
        quantity,
        product,
        instrument_token: prefill.instrumentKey,
        transaction_type: side,
        rules,
      });
      if (res.status === 'success') {
        addToast(`Conditional ${side === 'BUY' ? 'buy' : 'sell'} placed: ${prefill.ticker}`, 'success');
        close();
      } else {
        addToast(res.errors?.[0]?.message || 'Upstox rejected the order', 'error');
      }
    } catch (err: any) {
      addToast(err.response?.data?.errors?.[0]?.message || "Couldn't reach Upstox", 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: Z.modal, pointerEvents: 'none' }}>
          <motion.div
            drag
            dragControls={dragControls}
            dragListener={false}
            dragMomentum={false}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            style={{
              position: 'absolute',
              left: 'max(8px, calc(50% - 220px))',
              top: 'min(18%, 120px)',
              width: 'min(440px, calc(100vw - 16px))',
              pointerEvents: 'auto',
            }}
          >
            <Window shadow style={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
              <WindowHeader
                active
                onPointerDown={(e) => dragControls.start(e)}
                style={{ cursor: 'move', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: SPACE[3] }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: SPACE[2] }}>
                  <Target size={14} />
                  Conditional order: {prefill.ticker}
                </span>
                <Button square size="sm" onClick={close} aria-label="Close">
                  <X size={12} />
                </Button>
              </WindowHeader>

              <WindowContent style={{ padding: SPACE[3], display: 'flex', flexDirection: 'column', gap: SPACE[3] }}>
                <div style={{ display: 'flex', gap: SPACE[3] }}>
                  <div>
                    <div style={captionStyle}>Side</div>
                    <div style={{ display: 'flex', gap: '2px' }}>
                      <Button variant="thin" active={side === 'BUY'} onClick={() => setSide('BUY')} style={{ color: COLOR.semantic.up, fontWeight: TYPE.weight.bold }}>Buy</Button>
                      <Button variant="thin" active={side === 'SELL'} onClick={() => setSide('SELL')} style={{ color: COLOR.semantic.down, fontWeight: TYPE.weight.bold }}>Sell</Button>
                    </div>
                  </div>
                  <div>
                    <div style={captionStyle}>Product</div>
                    <div style={{ display: 'flex', gap: '2px' }}>
                      <Button variant="thin" active={product === 'I'} onClick={() => setProduct('I')}>Intraday</Button>
                      <Button variant="thin" active={product === 'D'} onClick={() => setProduct('D')}>Delivery</Button>
                    </div>
                  </div>
                  <div>
                    <div style={captionStyle}>Qty</div>
                    <NumberInput value={quantity} min={1} onChange={(v) => setQuantity(Math.max(1, v || 1))} width={80} />
                  </div>
                </div>

                <FormField label="Type" hint={mode === 'SINGLE' ? 'Places the order once the entry trigger is hit.' : 'Adds a target and stop-loss leg, evaluated once the entry fills.'}>
                  <SegmentedControl
                    size="sm"
                    value={mode}
                    onChange={(v) => setMode(v as 'SINGLE' | 'MULTIPLE')}
                    options={[
                      { label: 'Entry only', value: 'SINGLE' },
                      { label: 'Entry, target and stop', value: 'MULTIPLE' },
                    ]}
                  />
                </FormField>

                <div style={{ display: 'flex', gap: SPACE[3], alignItems: 'flex-end' }}>
                  <FormField label="Buy or sell when price goes" style={{ flex: 1 }}>
                    <SegmentedControl
                      size="sm"
                      value={entryDirection}
                      onChange={(v) => setEntryDirection(v as 'ABOVE' | 'BELOW')}
                      options={[{ label: 'Above', value: 'ABOVE' }, { label: 'Below', value: 'BELOW' }]}
                    />
                  </FormField>
                  <TextInput value={entryPrice} onChange={(e) => setEntryPrice(e.target.value)} placeholder="Price" style={{ width: '110px' }} />
                </div>

                {mode === 'MULTIPLE' && (
                  <>
                    <FormField label="Target price" hint="Takes the profit at this price.">
                      <TextInput value={targetPrice} onChange={(e) => setTargetPrice(e.target.value)} placeholder="Price" style={{ width: '110px' }} />
                    </FormField>

                    <FormField label="Stop-loss price">
                      <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2] }}>
                        <TextInput value={stopPrice} onChange={(e) => setStopPrice(e.target.value)} placeholder="Price" style={{ width: '110px' }} />
                        <Checkbox checked={trailing} onChange={(e) => setTrailing(e.target.checked)} label="Trailing" />
                        {trailing && (
                          <TextInput value={trailingGap} onChange={(e) => setTrailingGap(e.target.value)} placeholder="Gap" style={{ width: '70px' }} />
                        )}
                      </div>
                    </FormField>
                  </>
                )}

                <Button
                  disabled={submitting}
                  onClick={handleSubmit}
                  style={{ height: '34px', fontWeight: TYPE.weight.bold, color: submitting ? undefined : (side === 'BUY' ? COLOR.semantic.up : COLOR.semantic.down) }}
                >
                  {submitting ? 'Placing…' : `Place conditional ${side === 'BUY' ? 'buy' : 'sell'}`}
                </Button>
              </WindowContent>
            </Window>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
