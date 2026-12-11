import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Window,
  WindowHeader,
  WindowContent,
  TextInput,
  Button,
  MenuList,
  MenuListItem,
  Separator,
  Frame,
} from 'react95';
import { useSelectionStore, useWatchlistStore } from '../../store/useStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { buildSymbolFromFeed } from '../../utils/liveSymbols';
import { upstoxSearch } from '../../services/upstoxSearch';
import type { SymbolData } from '../../types';
import { COLOR, SPACE, TYPE, Z } from '../../ds';
import { ArrowRight, Search, SlashSquare, TrendingUp, X, Zap } from 'lucide-react';
import { PaletteCommand, searchCommands } from './commands';

export const CommandPalette: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const { setSelectedSymbol } = useSelectionStore();
  const navigate = useNavigate();
  const { watchlists } = useWatchlistStore();
  const { prices, instrumentMeta, setInstrumentMeta, accessToken } = useUpstoxStore();
  const [found, setFound] = useState<SymbolData[]>([]);

  // Anything in the market, not only what's already in a watchlist.
  useEffect(() => {
    setFound([]);
    const q = query.trim();
    if (!isOpen || !accessToken || q.length < 2 || q.startsWith('/')) return;
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const hits = await upstoxSearch.searchSymbols(accessToken, q);
        if (!stale) setFound(hits.map((h) => buildSymbolFromFeed(h.instrumentKey, undefined, { ticker: h.ticker, name: h.name, exchange: h.exchange } as any)));
      } catch { /* the watchlist matches still show */ }
    }, 250);
    return () => { stale = true; clearTimeout(timer); };
  }, [query, accessToken, isOpen]);

  const symbols = useMemo(() => {
    const allKeys = Array.from(new Set(watchlists.flatMap((w) => w.keys)));
    return allKeys.map((key) => buildSymbolFromFeed(key, prices[key], instrumentMeta[key]));
  }, [watchlists, prices, instrumentMeta]);

  // Typing "/" switches the palette from symbol search into a command list — actions that
  // otherwise live scattered across TopBar's overflow menu, WidgetDropdown, and Display
  // Properties, now reachable without leaving the keyboard.
  const isCommandMode = query.startsWith('/');

  const parseCommand = (input: string) => {
    const parts = input.toUpperCase().trim().split(/\s+/);
    const first = parts[0];
    const symbol = symbols.find((s) => s.ticker === first);

    if (parts[1] === '<GO>' || parts[1] === 'GO') {
      if (first.toUpperCase() === 'API') navigate('/api');
      setIsOpen(false);
      return true;
    }

    if (symbol) {
      setSelectedSymbol(symbol);
      setIsOpen(false);
      return true;
    }

    return false;
  };

  const filtered = useMemo(() => {
    if (!query) return symbols.slice(0, 10);
    const q = query.trim().toLowerCase();
    const mine = symbols.filter((s) => s.ticker.toLowerCase().includes(q) || s.name.toLowerCase().includes(q));
    const have = new Set(mine.map((s) => s.instrument_key));
    return [...mine, ...found.filter((s) => !have.has(s.instrument_key))].slice(0, 12);
  }, [symbols, query, found]);

  const filteredCommands = useMemo(
    () => (isCommandMode ? searchCommands(query.slice(1)) : []),
    [isCommandMode, query]
  );

  const listLength = isCommandMode ? filteredCommands.length : filtered.length;

  useEffect(() => {
    const handleKeys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    const toggle = (e: Event) => { setQuery((e as CustomEvent).detail || ''); setIsOpen((prev) => !prev); };
    window.addEventListener('keydown', handleKeys);
    window.addEventListener('toggle-command-palette', toggle);
    return () => {
      window.removeEventListener('keydown', handleKeys);
      window.removeEventListener('toggle-command-palette', toggle);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) setQuery('');
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [isCommandMode]);

  const runCommand = (cmd: PaletteCommand) => {
    cmd.run({ navigate });
    setIsOpen(false);
  };

  const handleSelect = (index: number) => {
    if (isCommandMode) {
      const cmd = filteredCommands[index];
      if (cmd) runCommand(cmd);
      return;
    }
    const selected = filtered[index];
    if (!selected) return;
    if (selected.instrument_key && !instrumentMeta[selected.instrument_key]) {
      setInstrumentMeta({ [selected.instrument_key]: { ticker: selected.ticker, name: selected.name, exchange: selected.exchange } } as any);
    }
    setSelectedSymbol(selected);
    if (window.location.pathname !== '/app') navigate('/app');
    setIsOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (listLength > 0) setSelectedIndex((prev) => (prev + 1) % listLength);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (listLength > 0) setSelectedIndex((prev) => (prev - 1 + listLength) % listLength);
    } else if (e.key === 'Enter') {
      if (isCommandMode) { handleSelect(selectedIndex); return; }
      if (parseCommand(query)) return;
      handleSelect(selectedIndex);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: Z.modal,
            background: 'rgba(5,5,5,0.5)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            padding: SPACE[6],
            paddingTop: '15vh',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.16, ease: 'linear' }}
            onClick={(e) => e.stopPropagation()}
          >
            <Window shadow style={{ width: 'min(31.25rem, 92vw)', display: 'flex', flexDirection: 'column' }}>
              <WindowHeader active style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: SPACE[2] }}>
                  <Search size={14} />
                  Search
                </span>
                <Button square onClick={() => setIsOpen(false)} title="Close" aria-label="Close command palette">
                  <X size={12} />
                </Button>
              </WindowHeader>

              <WindowContent style={{ padding: 0, display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: SPACE[2] }}>
                  <TextInput
                    ref={inputRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder="Find a stock, or type / for commands"
                    fullWidth
                  />
                </div>

                <Separator />

                <div style={{ maxHeight: '25rem', overflowY: 'auto', padding: SPACE[2] }}>
                  <div
                    style={{
                      padding: `0 ${SPACE[2]} ${SPACE[2]} ${SPACE[2]}`,
                      fontSize: TYPE.size.xs,
                      color: COLOR.text.muted,
                      fontWeight: TYPE.weight.bold,
                      display: 'flex',
                      alignItems: 'center',
                      gap: SPACE[1],
                    }}
                  >
                    {isCommandMode && <SlashSquare size={11} />}
                    {isCommandMode ? 'Commands' : 'Symbols'}
                  </div>
                  {isCommandMode ? (
                    filteredCommands.length === 0 ? (
                      <div style={{ padding: SPACE[5], textAlign: 'center', color: COLOR.text.muted, fontSize: TYPE.size.xs }}>
                        No matching commands
                      </div>
                    ) : (
                      <MenuList fullWidth style={{ display: 'flex', flexDirection: 'column' }}>
                        {filteredCommands.map((cmd, idx) => {
                          const active = idx === selectedIndex;
                          return (
                            <MenuListItem
                              key={cmd.id}
                              onClick={() => handleSelect(idx)}
                              onMouseEnter={() => setSelectedIndex(idx)}
                              style={{
                                justifyContent: 'space-between',
                                height: 'auto',
                                lineHeight: 'normal',
                                padding: `${SPACE[2]} ${SPACE[3]}`,
                                background: active ? COLOR.interactive.selected : undefined,
                                color: active ? COLOR.interactive.selectedText : undefined,
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[3], minWidth: 0 }}>
                                <Frame
                                  variant="field"
                                  style={{ padding: `${SPACE[0.5]} ${SPACE[2]}`, fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, whiteSpace: 'nowrap' }}
                                >
                                  {cmd.category}
                                </Frame>
                                <span
                                  style={{
                                    fontSize: TYPE.size.sm,
                                    fontWeight: TYPE.weight.bold,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    color: 'inherit',
                                  }}
                                >
                                  {cmd.label}
                                </span>
                              </div>
                              {active && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2], color: 'inherit', flexShrink: 0 }}>
                                  <span style={{ fontSize: TYPE.size.xs }}>Run</span>
                                  <ArrowRight size={14} />
                                </div>
                              )}
                            </MenuListItem>
                          );
                        })}
                      </MenuList>
                    )
                  ) : filtered.length === 0 ? (
                    <div style={{ padding: SPACE[5], textAlign: 'center', color: COLOR.text.muted, fontSize: TYPE.size.xs }}>
                      {query.trim().length < 2 ? 'Type a company name' : accessToken ? 'Nothing found' : 'Connect Upstox to search every stock'}
                    </div>
                  ) : (
                    <MenuList fullWidth style={{ display: 'flex', flexDirection: 'column' }}>
                      {filtered.map((s, idx) => {
                        const active = idx === selectedIndex;
                        return (
                          <MenuListItem
                            key={`${s.instrument_key || s.ticker}-${idx}`}
                            onClick={() => handleSelect(idx)}
                            onMouseEnter={() => setSelectedIndex(idx)}
                            style={{
                              justifyContent: 'space-between',
                              height: 'auto',
                              lineHeight: 'normal',
                              padding: `${SPACE[2]} ${SPACE[3]}`,
                              background: active ? COLOR.interactive.selected : undefined,
                              color: active ? COLOR.interactive.selectedText : undefined,
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[3], minWidth: 0 }}>
                              <Frame
                                variant="field"
                                style={{ padding: `${SPACE[0.5]} ${SPACE[2]}`, fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, whiteSpace: 'nowrap' }}
                              >
                                {s.ticker || '--'}
                              </Frame>
                              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, textAlign: 'left' }}>
                                <span
                                  style={{
                                    fontSize: TYPE.size.md,
                                    fontWeight: TYPE.weight.bold,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    color: 'inherit',
                                  }}
                                >
                                  {s.name || s.ticker || '--'}
                                </span>
                                <span
                                  style={{
                                    fontSize: TYPE.size.xs,
                                    color: active ? COLOR.interactive.selectedText : COLOR.text.muted,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {s.exchange} • {s.instrument_key || '--'}
                                </span>
                              </div>
                            </div>
                            {active && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2], color: 'inherit', flexShrink: 0 }}>
                                <span style={{ fontSize: TYPE.size.xs }}>Select</span>
                                <ArrowRight size={14} />
                              </div>
                            )}
                          </MenuListItem>
                        );
                      })}
                    </MenuList>
                  )}
                </div>

                <Separator />

                <Frame variant="status" style={{ padding: `${SPACE[2]} ${SPACE[3]}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: SPACE[3] }}>
                  <div style={{ display: 'flex', gap: SPACE[3], alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[1] }}>
                      <TrendingUp size={12} color={COLOR.semantic.up} />
                      <span style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted, fontWeight: TYPE.weight.bold }}>Live data only</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[1] }}>
                      <Zap size={12} color={COLOR.semantic.info} />
                      <span style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted, fontWeight: TYPE.weight.bold }}>Ready</span>
                    </div>
                  </div>
                  <div style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted, display: 'flex', gap: SPACE[3], fontWeight: TYPE.weight.bold }}>
                    <span>↑↓ Navigate</span>
                    <span>↵ Select</span>
                    <span>ESC Close</span>
                  </div>
                </Frame>
              </WindowContent>
            </Window>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
