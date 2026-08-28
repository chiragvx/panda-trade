import React from 'react';
import { GroupBox, ScrollView } from 'react95';
import { Row } from '../../ds';
import { COLOR, TYPE, SPACE } from '../../ds/tokens';
import { useSelectionStore, useWatchlistStore } from '../../store/useStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { buildSymbolFromFeed, getDisplayTicker } from '../../utils/liveSymbols';

export const WatchlistPanel: React.FC = () => {
  const { watchlists, activeWatchlistId } = useWatchlistStore();
  const { prices, instrumentMeta } = useUpstoxStore();
  const { selectedSymbol, setSelectedSymbol } = useSelectionStore();

  const activeWatchlist = watchlists.find(w => w.id === activeWatchlistId) || watchlists[0];
  const symbols = (activeWatchlist?.keys || []).map((key) => buildSymbolFromFeed(key, prices[key], instrumentMeta[key]));

  return (
    <div
      className="select-none"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '320px',
        flexShrink: 0,
        background: COLOR.bg.surface,
      }}
    >
      <GroupBox
        label="Watchlist"
        style={{
          flex: 1,
          minHeight: 0,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          margin: SPACE[2],
        }}
      >
        <ScrollView style={{ flex: 1, minHeight: 0 }}>
          {symbols.length === 0 ? (
            <div style={{ padding: SPACE[3], fontSize: TYPE.size.xs, color: COLOR.text.muted, textAlign: 'center' }}>
              No live symbols available.
            </div>
          ) : (
            symbols.map((symbol) => {
              const isSelected = selectedSymbol?.ticker === symbol.ticker;
              const displaySymbol = getDisplayTicker({
                ticker: symbol.ticker,
                name: symbol.name,
                instrumentKey: symbol.instrument_key,
                fallback: '--',
              });
              return (
                <Row
                  key={symbol.instrument_key || symbol.ticker}
                  selected={isSelected}
                  onClick={() => setSelectedSymbol(symbol)}
                  style={{
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    justifyContent: 'center',
                    height: 'auto',
                    minHeight: '2.25rem',
                    gap: SPACE[0.5],
                    padding: `${SPACE[1]} ${SPACE[2]}`,
                  }}
                >
                  <span
                    style={{
                      fontSize: TYPE.size.xs,
                      fontWeight: TYPE.weight.bold,
                      color: isSelected ? COLOR.interactive.selectedText : COLOR.text.primary,
                      textTransform: 'uppercase',
                    }}
                  >
                    {displaySymbol}
                  </span>
                  <span
                    style={{
                      fontSize: TYPE.size.xs,
                      fontFamily: TYPE.family.mono,
                      color: isSelected ? COLOR.interactive.selectedText : COLOR.text.secondary,
                    }}
                  >
                    {symbol.ltp.toFixed(2)}
                  </span>
                </Row>
              );
            })
          )}
        </ScrollView>
      </GroupBox>
    </div>
  );
};
