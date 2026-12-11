import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useSelectionStore, useLayoutStore, useWatchlistStore } from '../../store/useStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { useContextMenuStore } from '../../store/useContextMenuStore';
import { SymbolData } from '../../types';
import {
  COLOR,
  TYPE,
  ROW_HEIGHT,
  BORDER,
  Text,
  Badge,
  Price,
  Change,
  Button,
  DataTable,
  EmptyState,
  HoverActions,
  ActionWrapper,
  WidgetShell
} from '../../ds';
import { motion, AnimatePresence } from 'framer-motion';
import { buildSymbolFromFeed, getDisplayTicker } from '../../utils/liveSymbols';
import { useToastStore } from '../../components/ToastContainer';
import { Trash2, Plus, X, ArrowUpCircle, ArrowDownCircle, Info } from 'lucide-react';
import { WidgetSymbolSearch } from '../../components/WidgetSearch/WidgetSymbolSearch';

export function usePriceFlash(price: number) {
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);
  const prevPrice = useRef(price);
  useEffect(() => {
    if (price > prevPrice.current) setFlash('up');
    else if (price < prevPrice.current) setFlash('down');
    prevPrice.current = price;
    const t = setTimeout(() => setFlash(null), 600);
    return () => clearTimeout(t);
  }, [price]);
  return flash;
}

const PriceCell = ({ symbol }: { symbol: SymbolData }) => {
  const { prices } = useUpstoxStore();
  const livePrice = symbol.instrument_key ? prices[symbol.instrument_key]?.ltp : undefined;
  const price = livePrice !== undefined && livePrice !== null ? Number(livePrice) : Number(symbol.ltp || 0);
  const flash = usePriceFlash(price);
  return <Price value={price} currency="" size="md" flash={flash} weight="bold" />;
};

const shortNumber = (n: number) => !n ? '—' : n >= 1e7 ? `${(n / 1e7).toFixed(1)}Cr` : n >= 1e5 ? `${(n / 1e5).toFixed(1)}L` : n.toLocaleString('en-IN');

export const WatchlistWidget: React.FC = () => {
  const { 
    watchlists, 
    activeWatchlistId, 
    visibleColumns, 
    setActiveWatchlist, 
    createWatchlist, 
    deleteWatchlist, 
    renameWatchlist,
    addKeyToActive,
    removeKeyFromActive
  } = useWatchlistStore();

  const { prices, instrumentMeta, setInstrumentMeta } = useUpstoxStore();
  const { selectedSymbol, setSelectedSymbol } = useSelectionStore();
  const { openOrderModal } = useLayoutStore();
  const { openContextMenu } = useContextMenuStore();
  const { addToast } = useToastStore();

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const activeWatchlist = useMemo(() => watchlists.find(w => w.id === activeWatchlistId) || watchlists[0], [watchlists, activeWatchlistId]);

  const symbols = useMemo(
    () => (activeWatchlist?.keys || []).map((key) => buildSymbolFromFeed(key, prices[key], instrumentMeta[key])),
    [activeWatchlist, prices, instrumentMeta]
  );

  const sortedAndFiltered = useMemo(() => {
    let result = symbols;
    if (sortCol) {
      result = [...result].sort((a, b) => {
        let valA: any, valB: any;
        switch (sortCol) {
          case 'SYMBOL': valA = a.ticker; valB = b.ticker; break;
          case 'LTP': valA = a.ltp; valB = b.ltp; break;
          case 'change': valA = a.change; valB = b.change; break;
          case 'changePct': valA = a.changePct; valB = b.changePct; break;
          case 'volume': valA = a.volume; valB = b.volume; break;
          case 'DELIVERY%': valA = a.deliveryPct; valB = b.deliveryPct; break;
          default: valA = 0; valB = 0;
        }
        if (typeof valA === 'string') {
          return sortDir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        return sortDir === 'asc' ? Number(valA || 0) - Number(valB || 0) : Number(valB || 0) - Number(valA || 0);
      });
    }
    return result;
  }, [symbols, sortCol, sortDir]);


  const handleSelectResult = (res: any) => {
    if (activeWatchlist?.keys.includes(res.instrumentKey)) { addToast(`${res.ticker} is already in ${activeWatchlist.name}`, 'info'); return; }
    addKeyToActive(res.instrumentKey);
    setInstrumentMeta({ [res.instrumentKey]: { ticker: res.ticker, name: res.name, exchange: res.exchange } });
    addToast(`Added ${res.ticker} to ${activeWatchlist.name}`, 'success');
  };

  const handleRightClick = (e: React.MouseEvent, symbol: SymbolData) => {
    e.preventDefault();
    setSelectedSymbol(symbol);

    const displayTicker = getDisplayTicker({
      ticker: symbol.ticker,
      name: symbol.name,
      instrumentKey: symbol.instrument_key,
      fallback: '--',
    });
    const isIndex = symbol.instrument_key?.includes('_INDEX') || symbol.instrument_key?.includes('VIX');

    const options = [
      { 
        label: 'Buy ' + displayTicker, 
        icon: <ArrowUpCircle size={14} />, 
        variant: 'info' as const,
        onClick: () => { openOrderModal('BUY'); } 
      },
      { 
        label: 'Sell ' + displayTicker, 
        icon: <ArrowDownCircle size={14} />, 
        variant: 'danger' as const,
        onClick: () => { openOrderModal('SELL'); } 
      },
      { 
        label: 'Fundamentals', 
        icon: <Info size={14} />, 
        variant: 'muted' as const,
        onClick: () => { 
            setSelectedSymbol(symbol); 
            (window as any).targetWidget?.('fundamentals');
        } 
      }
    ];

    const filteredOptions = isIndex ? options.filter(o => !o.label.startsWith('Buy') && !o.label.startsWith('Sell')) : options;
    openContextMenu(e.clientX, e.clientY, filteredOptions);
  };

  const columns = [
    {
      key: 'SYMBOL',
      label: 'SYMBOL',
      width: 128,
      sortable: true,
      render: (_: any, symbol: SymbolData, idx: number) => {
        const displaySymbol = getDisplayTicker({
          ticker: symbol.ticker,
          name: symbol.name,
          instrumentKey: symbol.instrument_key,
          fallback: '--',
        });
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', position: 'relative', width: '100%', height: '100%' }}>
            <Text weight="bold" size="sm" color="primary" block ellipsis style={{ maxWidth: '120px' }}>
                {displaySymbol}
            </Text>
            <Badge label={symbol.exchange} variant={symbol.exchange === 'NSE' ? 'exchange-nse' : 'exchange-bse'} />
          </div>
        );
      }
    },
    {
      key: 'LTP',
      label: 'LTP',
      width: 90,
      align: 'right' as const,
      sortable: true,
      render: (_: any, symbol: SymbolData) => <PriceCell symbol={symbol} />
    },
    {
      key: 'change',
      label: 'CHG',
      width: 80,
      align: 'right' as const,
      sortable: true,
      render: (_: any, s: SymbolData) => s.ltp ? <Change value={s.change || 0} format="absolute" size="xs" weight="medium" /> : <Text size="xs" color="muted">—</Text>
    },
    {
      key: 'changePct',
      label: '%CHG',
      width: 80,
      align: 'right' as const,
      sortable: true,
      render: (val: any, s: SymbolData) => s.ltp ? <Change value={val || 0} format="percent" size="sm" weight="medium" /> : <Text size="xs" color="muted">—</Text>
    },
    {
      key: 'volume',
      label: 'VOLUME',
      width: 90,
      align: 'right' as const,
      sortable: true,
      render: (val: any) => <Text size="xs" color="muted">{shortNumber(Number(val || 0))}</Text>
    },
    {
        key: 'actions',
        label: '',
        width: 140,
        render: (_: any, symbol: SymbolData, idx: number) => (
            <HoverActions 
                isVisible={hoveredIndex === idx}
                onBuy={symbol.instrument_key?.includes('_INDEX') ? undefined : () => { setSelectedSymbol(symbol); setTimeout(() => openOrderModal('BUY'), 0); }}
                onSell={symbol.instrument_key?.includes('_INDEX') ? undefined : () => { setSelectedSymbol(symbol); setTimeout(() => openOrderModal('SELL'), 0); }}
                onInfo={() => { setSelectedSymbol(symbol); (window as any).targetWidget?.('fundamentals'); }}
                onChart={() => { 
                    setSelectedSymbol(symbol); 
                    (window as any).targetWidget?.('chart'); 
                }}
                onDelete={() => removeKeyFromActive(symbol.instrument_key!)}
            />
        )
    }
  ];

  return (
    <WidgetShell>
      {/* Watchlist Tabs */}
      <div style={{ display: 'flex', alignItems: 'stretch', height: '32px', borderBottom: BORDER.standard, background: COLOR.bg.tabbar, overflowX: 'auto' }} className="no-scrollbar">
        {watchlists.map(w => (
          <div 
            key={w.id} 
            onClick={() => setActiveWatchlist(w.id)}
            title="Double-click to rename"
            onDoubleClick={() => { setEditingId(w.id); setEditValue(w.name); }}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '8px', padding: '0 12px', height: '32px',
              borderRight: BORDER.standard, cursor: 'pointer',
              background: activeWatchlistId === w.id ? COLOR.bg.surface : 'transparent',
              borderBottom: activeWatchlistId === w.id ? `2px solid ${COLOR.semantic.info}` : 'none',
              transition: 'all 0.1s linear',
              flexShrink: 0
            }}
          >
            {editingId === w.id ? (
              <input 
                autoFocus
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                onBlur={() => { if (editValue.trim()) renameWatchlist(w.id, editValue.trim()); setEditingId(null); }}
                onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); else if (e.key === 'Escape') { setEditValue(w.name); setEditingId(null); } }}
                style={{ background: COLOR.bg.surface, border: 'none', color: COLOR.text.primary, fontSize: TYPE.size.xs, width: '80px', outline: 'none', fontFamily: TYPE.family.mono }}
              />
            ) : (
              <Text
                size="xs"
                weight="bold"
                color={activeWatchlistId === w.id ? 'primary' : 'muted'}
                style={{ letterSpacing: '0.1em' }}
              >
                {w.name}
              </Text>
            )}
            {watchlists.length > 1 && activeWatchlistId === w.id && !editingId && (
                <span
                  title="Delete this watchlist"
                  onClick={(e) => { e.stopPropagation(); if (!w.keys.length || window.confirm(`Delete "${w.name}" and its ${w.keys.length} symbols?`)) deleteWatchlist(w.id); }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = COLOR.semantic.down; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = COLOR.text.muted; }}
                  style={{ display: 'inline-flex', color: COLOR.text.muted, cursor: 'pointer' }}
                >
                  <X size={10} />
                </span>
            )}
          </div>
        ))}
        <ActionWrapper
          onClick={() => createWatchlist(`Watchlist ${watchlists.length + 1}`)}
          title="New watchlist"
          style={{ alignSelf: 'center', margin: '0 4px' }}
        >
          <Plus size={14} />
        </ActionWrapper>
      </div>

      {/* Search Bar — uses shared WidgetSymbolSearch for consistent dropdown */}
      <div style={{ borderBottom: BORDER.standard }}>
        <WidgetSymbolSearch onSelect={handleSelectResult} placeholder="Add a symbol" />
      </div>

      {/* Data Table */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {sortedAndFiltered.length === 0 ? (
          <EmptyState message="This watchlist is empty" subMessage="Search above to add a stock, fund or index." />
        ) : <DataTable 
            data={sortedAndFiltered}
            columns={columns}
            onRowClick={(item) => setSelectedSymbol(item)}
            onRowContextMenu={handleRightClick}
            onRowMouseEnter={(_, idx) => setHoveredIndex(idx)}
            onRowMouseLeave={() => setHoveredIndex(null)}
            sortCol={sortCol}
            sortDir={sortDir}
            onSort={(col) => {
              if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
              else { setSortCol(col); setSortDir(col === 'SYMBOL' ? 'asc' : 'desc'); }
            }}
            stickyFirstColumn
            stickyLastColumn
        />}
      </div>
    </WidgetShell>
  );
};
