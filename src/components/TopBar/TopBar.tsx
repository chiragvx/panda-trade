import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Model } from 'flexlayout-react';
import { motion, useAnimation } from 'framer-motion';
import { AppBar, Button, Separator, Toolbar as R95Toolbar, Tooltip as R95Tooltip } from 'react95';
import { useSelectionStore } from '../../store/useStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { WidgetDropdown } from '../WidgetDropdown/WidgetDropdown';
import { COLOR, LAYOUT, MetricWrapper, StatusWrapper, Text, TYPE, Z } from '../../ds';
import { Change } from '../../ds/components/Change';
import { Clock3, Map as MapIcon, MonitorCog, MoreHorizontal, Plus, RotateCcw, Save, Settings, ShieldAlert } from 'lucide-react';
import { LAYOUT_KEY } from '../../workspace';
import { useNavigate } from 'react-router-dom';
import { useToastStore } from '../ToastContainer';
import logoSvg from '../../../svg/Pandatrade.svg';
import { useContextMenuStore } from '../../store/useContextMenuStore';
import { useDisplayPropertiesStore } from '../../store/useDisplayPropertiesStore';

interface TopBarProps {
  model: Model;
}

const INDEX_ITEMS = [
  { sym: 'NIFTY 50', key: 'NSE_INDEX|Nifty 50' },
  { sym: 'BANK NIFTY', key: 'NSE_INDEX|Nifty Bank' },
  { sym: 'FINNIFTY', key: 'NSE_INDEX|Nifty Fin Service' },
  { sym: 'INDIA VIX', key: 'NSE_INDEX|India VIX' },
];

export const TopBar: React.FC<TopBarProps> = ({ model }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isWidgetDropdownOpen, setIsWidgetDropdownOpen] = useState(false);
  const widgetBtnRef = useRef<HTMLElement>(null);

  const { status, checkTokenValidity, prices, funds, positions, instrumentMeta } = useUpstoxStore();
  const { setSelectedSymbol } = useSelectionStore();
  const controls = useAnimation();
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    checkTokenValidity();
    return () => clearInterval(timer);
  }, [checkTokenValidity]);

  useEffect(() => {
    controls.start({
      x: ['0%', '-33.33%'],
      transition: {
        x: {
          repeat: Infinity,
          repeatType: 'loop',
          duration: 35,
          ease: 'linear',
        },
      },
    });
  }, [controls]);

  const liveIndices = useMemo(
    () =>
      INDEX_ITEMS.map((item) => {
        const live = prices[item.key];
        return {
          sym: item.sym,
          price: Number(live?.ltp ?? 0),
          pct: Number(live?.pChange ?? 0),
        };
      }),
    [prices]
  );

  const connected = status === 'connected';
  const margin = Number(funds?.available_margin ?? 0);
  const totalPnl = positions.reduce((sum: number, p: any) => sum + (Number(p.pnl) || 0), 0);
  const openCount = positions.filter((p: any) => Number(p.quantity) !== 0).length;
  const pnlFormatted = `${totalPnl >= 0 ? '+' : ''}${totalPnl.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const railSection: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    height: '100%',
    flexShrink: 0,
    padding: '0 14px',
  };

  return (
    <AppBar position="static" style={{ height: LAYOUT.topbarH, flexShrink: 0, zIndex: Z.topbar, userSelect: 'none' }}>
      <R95Toolbar noPadding className="tb-bar" style={{ height: '100%', width: '100%' }}>

        {/* Brand */}
        <div className="tb-brand" style={{ ...railSection, padding: '0 12px' }}>
          <Button variant="thin" size="sm" onClick={() => navigate('/app')} title="Go to app" aria-label="Go to app">
            <img src={logoSvg} alt="PandaTrade" style={{ height: '16px', objectFit: 'contain', display: 'block' }} />
          </Button>
        </div>

        <Separator orientation="vertical" size={24} />

        <div
          className="tb-ticker"
          style={{
            flex: 1,
            minWidth: 0,
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            overflow: 'hidden',
            height: '100%',
          }}
        >
          <motion.div
            animate={controls}
            drag="x"
            dragConstraints={{ left: -2000, right: 0 }}
            onDragStart={() => controls.stop()}
            onDragEnd={() => {
              controls.start({
                x: ['0%', '-33.33%'],
                transition: { repeat: Infinity, repeatType: 'loop', duration: 35, ease: 'linear' },
              });
            }}
            style={{
              display: 'flex',
              gap: '20px',
              padding: '0 12px',
              whiteSpace: 'nowrap',
              cursor: 'grab',
            }}
          >
            {[...liveIndices, ...liveIndices, ...liveIndices].map((item, i) => (
              <div
                key={`${item.sym}-${i}`}
                onClick={() => {
                  const meta = Object.values(instrumentMeta).find((m) => m.ticker === item.sym) || {
                    ticker: item.sym,
                    exchange: 'NSE',
                    name: item.sym,
                  };
                  setSelectedSymbol({
                    ticker: item.sym,
                    name: meta.name,
                    exchange: meta.exchange,
                    instrument_key: INDEX_ITEMS.find((idx) => idx.sym === item.sym)?.key || '',
                    ltp: item.price,
                    change: 0,
                    changePct: item.pct,
                    volume: 0,
                    open: 0,
                    high: 0,
                    low: 0,
                    close: 0,
                  });
                }}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', flexShrink: 0 }}
              >
                <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.medium, color: COLOR.text.muted }}>
                  {item.sym}
                </span>
                <Text size="xs" color="primary" weight="bold">
                  {item.price > 0 ? item.price.toFixed(2) : '—'}
                </Text>
                {item.price > 0 && <Change value={item.pct} format="percent" size="xs" weight="bold" />}
              </div>
            ))}
          </motion.div>
        </div>

        <Separator orientation="vertical" size={24} />

        {status === 'expired' && (
          <>
            <div
              style={{ ...railSection, padding: '0 12px', cursor: 'pointer' }}
              onClick={() => navigate('/api')}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/api'); } }}
              role="button"
              tabIndex={0}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldAlert size={12} color={COLOR.semantic.down} />
                <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.semantic.down }}>
                  Token expired
                </span>
              </div>
            </div>
            <Separator orientation="vertical" size={24} />
          </>
        )}

        {/* Live/Offline */}
        <div style={{ ...railSection, padding: '0 12px', flexShrink: 0 }}>
          <StatusWrapper
            label={status === 'connected' ? 'Live' : 'Offline'}
            tone={status === 'connected' ? 'up' : 'muted'}
            bare
          />
        </div>

        <Separator orientation="vertical" size={24} />

        {/* Clock */}
        <div className="tb-wide" style={{ ...railSection, padding: '0 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock3 size={12} color={COLOR.text.muted} />
            <Text size="xs" color="secondary" weight="bold">
              {currentTime.toLocaleTimeString([], { hour12: false })}
            </Text>
          </div>
        </div>

        <Separator className="tb-wide" orientation="vertical" size={24} />

        {/* Right data — bare metrics, boxed actions */}
        <div style={{ ...railSection, gap: '4px', padding: '0 10px', flexShrink: 0 }}>

          <div className="tb-mid" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {/* P&L */}
          <MetricWrapper
            bare
            label="P&L"
            value={
              <span style={{ color: !connected ? COLOR.text.muted : totalPnl >= 0 ? COLOR.semantic.up : COLOR.semantic.down }}>
                {connected ? pnlFormatted : '—'}
              </span>
            }
          />

          <Separator orientation="vertical" size={24} />

          {/* Open */}
          <MetricWrapper bare label="Open" value={connected ? String(openCount) : '—'} />

          <Separator orientation="vertical" size={24} />

          {/* Funds */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0 8px' }}>
            <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.text.muted, letterSpacing: TYPE.letterSpacing.caps }}>
              Funds
            </span>
            <span style={{ fontFamily: TYPE.family.mono, fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: COLOR.text.primary }}>
              {funds ? `₹${margin.toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : '—'}
            </span>
            <R95Tooltip text="Add funds" position="bottom">
              <Button
                variant="thin"
                size="sm"
                square
                onClick={() => window.open('https://pro.upstox.com/funds/securities/wallet', '_blank')}
                aria-label="Add funds"
              >
                <Plus size={11} />
              </Button>
            </R95Tooltip>
          </div>

          <Separator orientation="vertical" size={24} />
          </div>

          {/* Atlas */}
          <Button
            variant="thin"
            size="sm"
            onClick={() => (window as any).targetWidget?.('nifty-atlas', 'Nifty 100 Atlas')}
            title="Nifty 100 Atlas"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            <MapIcon size={11} />
            <span className="tb-label">Atlas</span>
          </Button>

          {/* Widgets */}
          <div ref={widgetBtnRef as React.RefObject<HTMLDivElement>} style={{ position: 'relative', flexShrink: 0 }}>
            <Button
              variant="thin"
              active={isWidgetDropdownOpen}
              size="sm"
              onClick={() => setIsWidgetDropdownOpen((p) => !p)}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
            >
              <Plus size={11} />
              <span className="tb-label">Widgets</span>
            </Button>
            <WidgetDropdown isOpen={isWidgetDropdownOpen} onOpenChange={setIsWidgetDropdownOpen} anchorEl={widgetBtnRef.current} />
          </div>

        </div>

        <Separator orientation="vertical" size={24} />

        {/* System controls */}
        <div style={{ ...railSection, padding: '0 8px' }}>
          <R95Tooltip text="Menu" position="bottom">
            <Button
              variant="thin"
              size="sm"
              square
              aria-label="Menu"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                useContextMenuStore.getState().openContextMenu(rect.left - 120, rect.bottom + 4, [
                  {
                    label: 'Connections',
                    icon: <Settings size={14} />,
                    onClick: () => navigate('/api'),
                  },
                  {
                    label: 'Display properties...',
                    icon: <MonitorCog size={14} />,
                    onClick: () => useDisplayPropertiesStore.getState().open(),
                  },
                  {
                    label: 'Reset layout',
                    icon: <RotateCcw size={14} />,
                    onClick: () => {
                      localStorage.removeItem(LAYOUT_KEY);
                      window.location.reload();
                    },
                  },
                  {
                    label: 'Save layout',
                    icon: <Save size={14} />,
                    onClick: () => {
                      localStorage.setItem(LAYOUT_KEY, JSON.stringify(model.toJson()));
                      useToastStore.getState().addToast('Layout saved', 'success');
                    },
                  },
                ]);
              }}
            >
              <MoreHorizontal size={14} />
            </Button>
          </R95Tooltip>
        </div>

      </R95Toolbar>
    </AppBar>
  );
};
