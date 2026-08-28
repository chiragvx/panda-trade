import React, { useMemo } from 'react';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { Hourglass } from 'react95';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { useFearGreedData } from './useFearGreedData';
import { COLOR, TYPE, BORDER, SPACE, WidgetShell, EmptyState, Badge } from '../../ds';
import { AlertCircle } from 'lucide-react';

type BadgeVariant = React.ComponentProps<typeof Badge>['variant'];

const FearIndex: React.FC = () => {
  const { score, components, loading, error } = useFearGreedData();

  const getStatus = (s: number) => {
    if (s < 20) return { label: 'EXTREME FEAR', color: COLOR.semantic.down, variant: 'down' as BadgeVariant };
    if (s < 40) return { label: 'FEAR', color: COLOR.semantic.warning, variant: 'warning' as BadgeVariant };
    if (s < 60) return { label: 'NEUTRAL', color: COLOR.text.muted, variant: 'muted' as BadgeVariant };
    if (s < 80) return { label: 'GREED', color: COLOR.semantic.info, variant: 'info' as BadgeVariant };
    return { label: 'EXTREME GREED', color: COLOR.semantic.up, variant: 'up' as BadgeVariant };
  };

  const status = getStatus(score);
  const history = Array.from({ length: 7 }, () => ({ val: score }));

  if (loading) {
    return (
      <WidgetShell style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Hourglass size={24} />
      </WidgetShell>
    );
  }

  if (error) {
    return (
      <WidgetShell>
        <EmptyState
          icon={<AlertCircle size={48} color={COLOR.semantic.down} strokeWidth={1} />}
          message="CALCULATION_ERROR"
          subMessage={error}
        />
      </WidgetShell>
    );
  }

  const componentLabels: Record<string, string> = {
    volatility: 'India VIX Relative Scale',
    marketMomentum: 'Nifty 50 SMA Momentum',
    riskAppetite: 'Midcap vs Largecap Ratio',
    optionsSentiment: 'Nifty Put-Call Ratio (PCR)',
    safeHaven: 'Gold vs Equity flows'
  };

  return (
    <WidgetShell style={{ padding: SPACE[4], overflowY: 'auto' }}>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg viewBox="0 0 100 55" style={{ width: '80%', overflow: 'visible' }}>
          <path d="M10 50 A 40 40 0 0 1 90 50" fill="none" stroke={COLOR.bg.elevated} strokeWidth="10" />
          <path d="M10 50 A 40 40 0 0 1 90 50" fill="none" stroke={status.color} strokeWidth="10" strokeDasharray={`${(score / 100) * 125.6} 125.6`} style={{ transition: 'stroke-dasharray 1s ease-out' }} />
          <g
            style={{
              transform: `rotate(${(score / 100) * 180}deg)`,
              transformOrigin: '50px 50px',
              transition: 'transform 1s ease-out',
            }}
          >
            <line x1="50" y1="50" x2="10" y2="50" stroke={COLOR.text.primary} strokeWidth="1.5" />
            <circle cx="50" cy="50" r="2" fill={COLOR.text.primary} />
          </g>
        </svg>

        <div style={{ position: 'absolute', top: '45%', textAlign: 'center', left: '50%', transform: 'translateX(-50%)' }}>
          <div style={{ fontSize: '24px', fontWeight: TYPE.weight.bold, color: COLOR.text.primary, fontFamily: TYPE.family.mono, fontVariantNumeric: 'tabular-nums', margin: 0, lineHeight: 1 }}>
            {Math.round(score)}
          </div>
          <div style={{ marginTop: '4px', display: 'inline-block' }}>
            <Badge label={status.label} variant={status.variant} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: SPACE[2], marginTop: SPACE[6] }}>
        {Object.entries(components).map(([key, val]) => (
          <div key={key} style={{ padding: '6px 8px', borderLeft: `2px solid ${getStatus(val).color}`, background: COLOR.bg.surface }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.black, color: COLOR.text.muted,  letterSpacing: TYPE.letterSpacing.tight }}>{componentLabels[key] || key}</span>
              <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.black, color: COLOR.text.primary, fontFamily: TYPE.family.mono }}>{Math.round(val)}%</span>
            </div>
            <div style={{ height: '2px', background: COLOR.bg.elevated, width: '100%' }}>
              <div
                style={{
                  height: '100%',
                  background: getStatus(val).color,
                  width: `${val}%`,
                  transition: 'width 1s ease-out',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 'auto', paddingTop: SPACE[4], borderTop: BORDER.standard, height: '48px', minHeight: '48px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '-4px', right: 0, fontSize: TYPE.size.xs, fontWeight: TYPE.weight.black, color: COLOR.text.muted, background: COLOR.bg.canvas, padding: '0 4px',  letterSpacing: TYPE.letterSpacing.caps }}>
          LAST_7D_TREND
        </div>
        <ResponsiveContainer width="100%" height={48}>
          <AreaChart data={history}>
            <Area type="stepAfter" dataKey="val" stroke={status.color} strokeWidth={1} fill={status.color} fillOpacity={0.05} baseValue="dataMin" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </WidgetShell>
  );
};

export default FearIndex;
