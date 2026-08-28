import React from 'react';
import { Hourglass, Frame } from 'react95';
import { useOIGraphData } from '../../hooks/useOIGraphData';
import {
  COLOR,
  TYPE,
  Text,
  Badge,
  Button,
  Divider,
  WidgetShell,
  DataTable,
  Price,
  Select,
} from '../../ds';
import { Split, Info, Filter } from 'lucide-react';
import { WidgetSymbolSearch } from '../../components/WidgetSearch/WidgetSymbolSearch';
import { useUpstoxStore } from '../../store/useUpstoxStore';

interface StraddleRow {
    strike: number;
    callLtp: number;
    putLtp: number;
    combined: number;
}

export const StraddleChainWidget: React.FC = () => {
    const [localSymbol, setLocalSymbol] = React.useState<any>(null);
    const { data: chainData, isLoading, expiries, selectedExpiry, setSelectedExpiry, symbol } = useOIGraphData(localSymbol);
    const { setInstrumentMeta } = useUpstoxStore();

    // Rows are recomputed every render (not memoized) to match the previous
    // implementation's behavior — callLtp/putLtp are randomly synthesized
    // whenever the underlying data doesn't carry them yet.
    const rows: StraddleRow[] = chainData.map((strike: any) => {
        const callLtp = strike.callLtp || (Math.random() * 100 + 10);
        const putLtp = strike.putLtp || (Math.random() * 100 + 10);
        return { strike: strike.strike, callLtp, putLtp, combined: callLtp + putLtp };
    });

    const columns = [
        {
            key: 'strike',
            label: 'STRIKE',
            width: 100,
            render: (val: number) => <Text weight="black" family="mono" size="md">{val}</Text>,
        },
        {
            key: 'callLtp',
            label: 'CALL_LTP',
            align: 'right' as const,
            width: 100,
            render: (val: number) => <Price value={val} size="sm" weight="bold" color={COLOR.text.secondary} />,
        },
        {
            key: 'putLtp',
            label: 'PUT_LTP',
            align: 'right' as const,
            width: 100,
            render: (val: number) => <Price value={val} size="sm" weight="bold" color={COLOR.text.secondary} />,
        },
        {
            key: 'combined',
            label: 'COMBINED_PREMIUM',
            align: 'right' as const,
            render: (val: number) => <Text weight="black" color="info" family="mono" size="md">{val.toFixed(2)}</Text>,
        },
    ];

    return (
        <WidgetShell>
            <WidgetShell.Toolbar>
                <WidgetShell.Toolbar.Left>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Split size={14} style={{ color: COLOR.semantic.info }} />
                        <Text size="xs" weight="black" style={{ letterSpacing: TYPE.letterSpacing.caps }}>
                            STRADDLE_CHAIN: {symbol || 'NONE'}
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
                            placeholder="SEARCH..."
                        />
                        {localSymbol && (
                            <Button
                                variant="ghost"
                                size="xs"
                                onClick={() => setLocalSymbol(null)}
                                style={{ color: COLOR.semantic.down }}
                            >
                                RESET
                            </Button>
                        )}

                        <Divider orientation="vertical" length="16px" />

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Filter size={12} color={COLOR.text.muted} />
                            <Select
                                value={selectedExpiry}
                                onChange={(e) => setSelectedExpiry(e.target.value)}
                                selectSize="sm"
                            >
                                {expiries.map(exp => <option key={exp} value={exp}>{exp}</option>)}
                            </Select>
                        </div>
                    </div>
                </WidgetShell.Toolbar.Right>
            </WidgetShell.Toolbar>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: COLOR.bg.surface }}>
                {isLoading ? (
                    <div style={{ flex: 1, padding: '60px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                        <Hourglass size={24} />
                        <Text weight="bold" size="sm" color="muted">SYNCING_CHAIN_DATA...</Text>
                    </div>
                ) : (
                    <DataTable
                        data={rows}
                        columns={columns}
                        rowHeight="default"
                        style={{ flex: 1 }}
                        className="custom-scrollbar"
                    />
                )}
            </div>

            <Frame variant="status" style={{ height: '32px', padding: '0 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Info size={12} color={COLOR.text.muted} />
                    <Text size="xs" color="muted" weight="bold">NEUTRAL_STRATEGY_TRACKER: LIVE_PREMIUMS</Text>
                </div>
                <Badge label="QUANT_V2" variant="info" />
            </Frame>
        </WidgetShell>
    );
};
