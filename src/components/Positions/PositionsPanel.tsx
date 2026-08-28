import React, { useState } from 'react';
import { Package, Shield, Layers, Bell, Maximize2, ChevronUp, ChevronDown } from 'lucide-react';
import { Tabs, Tab, TabBody, Frame, Button, Counter } from 'react95';
import { COLOR, TYPE, SPACE, BORDER } from '../../ds';

const PieChartIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>
);

const TABS = [
  { name: 'Positions', icon: <Shield size={14} />, count: 0 },
  { name: 'Orders', icon: <Package size={14} />, count: 0 },
  { name: 'Portfolio', icon: <PieChartIcon size={14} />, count: 0 },
  { name: 'Notifications', icon: <Bell size={14} />, count: 0 },
];

export const PositionsPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState('Positions');
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div
      className="select-none transition-all duration-300 ease-in-out"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: isExpanded ? '12rem' : '2.5rem',
        overflow: 'hidden',
        flexShrink: 0,
        background: COLOR.bg.surface,
        borderTop: BORDER.standard,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: SPACE[3],
          padding: `${SPACE[1]} ${SPACE[2]} 0`,
          flexShrink: 0,
        }}
      >
        <Tabs
          value={activeTab}
          onChange={(value: string) => { setActiveTab(value); setIsExpanded(true); }}
        >
          {TABS.map(tab => (
            <Tab key={tab.name} value={tab.name}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: SPACE[1] }}>
                {tab.icon}
                <span>{tab.name}</span>
                {tab.count > 0 && <Counter value={tab.count} minLength={1} size="sm" />}
              </span>
            </Tab>
          ))}
        </Tabs>

        <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2], paddingBottom: SPACE[1] }}>
          <Frame
            variant="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: SPACE[1],
              height: '1.5rem',
              padding: `0 ${SPACE[2]}`,
            }}
          >
            <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.text.muted, whiteSpace: 'nowrap' }}>
              Total P&amp;L
            </span>
            <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.text.primary, fontFamily: TYPE.family.mono }}>
              ₹0.00
            </span>
          </Frame>
          <Button square size="sm" onClick={() => setIsExpanded(v => !v)} title={isExpanded ? 'Collapse' : 'Expand'}>
            {isExpanded ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
          </Button>
          <Button square size="sm" title="Maximize">
            <Maximize2 size={12} />
          </Button>
        </div>
      </div>

      {isExpanded && (
        <TabBody style={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: SPACE[2] }}>
            <Layers size={32} color={COLOR.text.muted} style={{ opacity: 0.5 }} />
            <div style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.text.muted, letterSpacing: TYPE.letterSpacing.caps }}>
              No Active {activeTab}
            </div>
            <div style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted, fontStyle: 'italic', maxWidth: '20rem' }}>
              Your portfolio strategy is currently in equilibrium. Initiate orders from the watchlist or charts to see data here.
            </div>
          </div>
        </TabBody>
      )}
    </div>
  );
};
