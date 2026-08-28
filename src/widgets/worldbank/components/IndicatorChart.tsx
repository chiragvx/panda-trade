import React, { useMemo } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area, Legend } from 'recharts';
import { WorldBankDataPoint } from '../../../services/worldBankApi';
import { COLOR, TYPE, BORDER } from '../../../ds';

interface Props {
  data: WorldBankDataPoint[];
  chartType?: 'line' | 'area';
}

// Multi-series line colors — sourced from design tokens (not raw hex) so they stay
// legible against the react95 "original" theme's light canvas. The previous palette
// included a pure white entry, which was invisible on the old dark canvas's opposite —
// now it would be invisible on this light one, so every entry here is a token that
// reads clearly on a white/light-grey Win95 field.
const COLORS = [
    COLOR.semantic.info,    // Win95 title-bar blue — primary accent
    COLOR.semantic.up,      // Green
    COLOR.semantic.down,    // Red
    COLOR.semantic.purple,  // Purple
    '#006666',              // Dark teal
    COLOR.semantic.warning, // Gold
];

export const IndicatorChart: React.FC<Props> = ({ data, chartType = 'line' }) => {
  const { chartData, regions } = useMemo(() => {
    const regionMap = new Map<string, any>();
    const allYears = new Set<string>();
    
    data.forEach(d => {
        if (isNaN(Number(d.OBS_VALUE))) return;
        allYears.add(d.TIME_PERIOD);
        
        const year = d.TIME_PERIOD;
        if (!regionMap.has(year)) {
            regionMap.set(year, { year });
        }
        regionMap.get(year)[d.REF_AREA] = Number(parseFloat(d.OBS_VALUE).toFixed(2));
    });

    const sortedYears = Array.from(allYears).sort((a, b) => Number(a) - Number(b));
    const finalData = sortedYears.map(year => regionMap.get(year));
    const activeRegions = Array.from(new Set(data.map(d => d.REF_AREA)));

    return { chartData: finalData, regions: activeRegions };
  }, [data]);

  if (chartData.length === 0) {
    // Chrome text, not tabular data — inherits ms_sans_serif from <body> rather
    // than hardcoding a fontFamily, matching EmptyState's convention elsewhere.
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: COLOR.text.muted, fontSize: TYPE.size.sm, fontWeight: TYPE.weight.bold }}>
        NO_CHART_DATA_FOR_SELECTION
      </div>
    );
  }

  const isMulti = regions.length > 1;

  return (
    <ResponsiveContainer width="100%" height="100%">
      {chartType === 'area' && !isMulti ? (
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={COLORS[0]} stopOpacity={0.3}/>
              <stop offset="95%" stopColor={COLORS[0]} stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={COLOR.bg.border} vertical={false} />
          <XAxis dataKey="year" stroke={COLOR.text.muted} fontSize={10} tickLine={false} axisLine={false} />
          <YAxis domain={['auto', 'auto']} stroke={COLOR.text.muted} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => val.toLocaleString()} />
          <Tooltip
            contentStyle={{ backgroundColor: COLOR.bg.elevated, border: BORDER.standard, borderRadius: '0px', fontFamily: TYPE.family.mono, fontSize: '11px' }}
            itemStyle={{ color: COLOR.text.primary }}
          />
          <Area type="monotone" dataKey={regions[0]} stroke={COLORS[0]} fillOpacity={1} fill="url(#colorValue)" />
        </AreaChart>
      ) : (
        <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLOR.bg.border} vertical={false} />
          <XAxis dataKey="year" stroke={COLOR.text.muted} fontSize={10} tickLine={false} axisLine={false} />
          <YAxis domain={['auto', 'auto']} stroke={COLOR.text.muted} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => val.toLocaleString()} />
          <Tooltip
            contentStyle={{ backgroundColor: COLOR.bg.elevated, border: BORDER.standard, borderRadius: '0px', fontFamily: TYPE.family.mono, fontSize: '11px' }}
            itemStyle={{ color: COLOR.text.primary }}
          />
          {isMulti && <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px', fontFamily: TYPE.family.mono }} />}
          {regions.map((r, i) => (
            <Line 
                key={r}
                type="monotone" 
                dataKey={r} 
                name={r}
                stroke={COLORS[i % COLORS.length]} 
                strokeWidth={isMulti ? 2 : 2.5} 
                dot={false} 
                activeDot={{ r: 4 }} 
            />
          ))}
        </LineChart>
      )}
    </ResponsiveContainer>
  );
};
