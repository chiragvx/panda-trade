import React from 'react';
import { Database } from 'lucide-react';
import { useSelectionStore } from '../../store/useStore';
import { EmptyState, Badge } from '../../ds';

export const GenericStub: React.FC<{ name: string; category: string }> = ({ name, category }) => {
  const { selectedSymbol } = useSelectionStore();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '12px' }}>
      <EmptyState
        icon={<Database size={24} />}
        message={`${category} / ${name}`}
        subMessage="No live API data stream connected."
        style={{ flex: 'none' }}
      />
      {selectedSymbol && (
        <Badge label={`Listening: ${selectedSymbol.ticker}`} variant="info" />
      )}
    </div>
  );
};

// Market Data Stubs
export const IndicesStub = () => <GenericStub name="Indices" category="Market Data" />;
export const DepthStub = () => <GenericStub name="Market Depth" category="Market Data" />;
export const ETFStub = () => <GenericStub name="ETF Scanner" category="Market Data" />;
export const HeatmapStub = () => <GenericStub name="Heatmap" category="Market Data" />;

// Analytics Stubs
export const OIGraphStub = () => <GenericStub name="OI Graph" category="Charts & Analytics" />;
export const IVChartStub = () => <GenericStub name="IV Chart" category="Charts & Analytics" />;
export const VolatilitySkewStub = () => <GenericStub name="Volatility Skew" category="Charts & Analytics" />;
export const TechnicalsStub = () => <GenericStub name="Technicals" category="Charts & Analytics" />;
export const VWapStub = () => <GenericStub name="VWAP" category="Charts & Analytics" />;

// Options Stubs
export const StraddleChainStub = () => <GenericStub name="Straddle Chain" category="Options" />;
export const FuturesChainStub = () => <GenericStub name="Futures Chain" category="Options" />;

// Account Stubs
export const NotificationsStub = () => <GenericStub name="Notifications" category="Account" />;

// Scalping Stubs
export const ScalperStub = () => <GenericStub name="Scalper" category="Scalping" />;
export const TimeSalesStub = () => <GenericStub name="Time & Sales" category="Scalping" />;

// Tools Stubs
export const CorpActionsStub = () => <GenericStub name="Corporate Actions" category="Tools" />;
export const FundamentalsStub = () => <GenericStub name="Fundamentals" category="Tools" />;
