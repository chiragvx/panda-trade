import React from 'react';
import { useTechnicals } from '../../hooks/useTechnicals';
import { COLOR, TYPE, SPACE, Text, Price, EmptyState, Button, WidgetShell } from '../../ds';
import { Frame, Hourglass } from 'react95';
import { Cpu, Info, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { WidgetSymbolSearch } from '../../components/WidgetSearch/WidgetSymbolSearch';
import { useUpstoxStore } from '../../store/useUpstoxStore';

export const TechnicalsWidget: React.FC = () => {
    const [localSymbol, setLocalSymbol] = React.useState<any>(null);
    const { indicators, isLoading, symbol } = useTechnicals(localSymbol);
    const { setInstrumentMeta, accessToken } = useUpstoxStore();

    const getRSISentiment = (rsi: number) => {
        if (rsi >= 70) return { label: 'Overbought', color: 'down' as const };
        if (rsi <= 30) return { label: 'Oversold', color: 'up' as const };
        return { label: 'Neutral', color: 'muted' as const };
    };

    const getPriceRelation = (price: number, ma: number) => {
        if (price > ma) return { icon: <TrendingUp size={12} />, color: 'up' as const, label: 'Price above' };
        if (price < ma) return { icon: <TrendingDown size={12} />, color: 'down' as const, label: 'Price below' };
        return { icon: <Minus size={12} />, color: 'muted' as const, label: 'Price at' };
    };

    return (
        <WidgetShell>
            <WidgetShell.Toolbar>
                <WidgetShell.Toolbar.Left>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Cpu size={14} style={{ color: COLOR.semantic.info }} />
                        <Text size="xs" weight="black" style={{ letterSpacing: TYPE.letterSpacing.caps }}>
                            {symbol}
                        </Text>
                    </div>
                </WidgetShell.Toolbar.Left>
                
                <WidgetShell.Toolbar.Right>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <WidgetSymbolSearch 
                            onSelect={(res) => {
                                setLocalSymbol({ instrument_key: res.instrumentKey, ticker: res.ticker });
                                setInstrumentMeta({ [res.instrumentKey]: { ticker: res.ticker, name: res.name, exchange: res.exchange } });
                            }} 
                            placeholder="Search" 
                        />
                        {localSymbol && (
                            <Button
                                variant="ghost"
                                size="xs"
                                onClick={() => setLocalSymbol(null)}
                                style={{ color: COLOR.semantic.down }}
                            >
                                Reset
                            </Button>
                        )}
                    </div>
                </WidgetShell.Toolbar.Right>
            </WidgetShell.Toolbar>

            <div style={{ flex: 1, padding: SPACE[3], overflowY: 'auto' }} className="custom-scrollbar">
                {indicators ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: SPACE[4] }}>
                        {/* RSI SECTION */}
                        <Frame variant="field" style={{ padding: SPACE[3] }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: SPACE[2] }}>
                                <Text size="xs" weight="black" color="muted">RSI (14)</Text>
                                <Text size="xs" weight="bold" color={getRSISentiment(indicators.rsi).color}>
                                    {getRSISentiment(indicators.rsi).label}
                                </Text>
                            </div>
                            <div style={{ height: '4px', background: COLOR.bg.elevated, position: 'relative', marginBottom: SPACE[2] }}>
                                <div style={{
                                    position: 'absolute',
                                    left: '30%',
                                    right: '30%',
                                    top: 0,
                                    bottom: 0,
                                    background: COLOR.bg.border,
                                    borderLeft: `1px solid ${COLOR.bg.border}`,
                                    borderRight: `1px solid ${COLOR.bg.border}`
                                }} />
                                <div style={{
                                    position: 'absolute',
                                    left: `${indicators.rsi}%`,
                                    top: '-4px',
                                    width: '2px',
                                    height: '12px',
                                    background: COLOR.text.primary,
                                    
                                }} />
                            </div>
                            <Text family="mono" size="lg" weight="black">{indicators.rsi?.toFixed(2)}</Text>
                        </Frame>

                        {/* TREND SECTION */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: SPACE[2] }}>
                            <Text size="xs" weight="black" color="muted" style={{ letterSpacing: '0.1em' }}>Moving averages</Text>
                            {[
                                { label: 'SMA 20', val: indicators.sma20 },
                                { label: 'EMA 50', val: indicators.ema50 },
                                { label: 'EMA 200', val: indicators.ema200 },
                            ].filter(ma => ma.val != null).map(ma => {
                                const rel = getPriceRelation(indicators.lastPrice, ma.val);
                                return (
                                    <Frame key={ma.label} variant="field" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px' }}>
                                        <Text size="sm" weight="bold" color="secondary">{ma.label}</Text>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <Price value={ma.val} size="sm" weight="black" />
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', minWidth: '70px', justifyContent: 'flex-end' }}>
                                            <div style={{ color: COLOR.semantic[rel.color as keyof typeof COLOR.semantic] }}>{rel.icon}</div>
                                            <Text size="xs" weight="black" color={rel.color as any}>{rel.label}</Text>
                                            </div>
                                        </div>
                                    </Frame>
                                );
                            })}
                        </div>
                    </div>
                ) : !isLoading ? (
                    <EmptyState
                        style={{ height: '100%' }}
                        message={accessToken ? 'Not enough price history' : 'Not connected'}
                        subMessage={accessToken ? 'These need at least 50 trading days.' : 'Connect Upstox to see technicals.'}
                    />
                ) : (
                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', color: COLOR.text.muted }}>
                         <Hourglass size={16} />
                         <Text size="sm" weight="bold">Loading…</Text>
                    </div>
                )}
            </div>

            <Frame variant="status" style={{ height: '32px', padding: '0 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                   <Info size={12} color={COLOR.text.muted} />
                   <Text size="xs" color="muted" weight="bold">Based on daily closing prices</Text>
               </div>
            </Frame>
        </WidgetShell>
    );
};
