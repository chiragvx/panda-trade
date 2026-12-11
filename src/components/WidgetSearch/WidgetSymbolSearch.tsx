import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { TextInput, MenuList, MenuListItem, Frame } from 'react95';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { upstoxSearch, UpstoxSearchResult } from '../../services/upstoxSearch';
import { COLOR, TYPE } from '../../ds';
import { motion, AnimatePresence } from 'framer-motion';

interface WidgetSymbolSearchProps {
    onSelect: (result: UpstoxSearchResult) => void;
    placeholder?: string;
}

export const WidgetSymbolSearch: React.FC<WidgetSymbolSearchProps> = ({ onSelect, placeholder = "Search" }) => {
    const { accessToken } = useUpstoxStore();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<UpstoxSearchResult[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        if (query.trim().length < 2) {
            setResults([]);
            setIsOpen(false);
            return;
        }
        if (!accessToken) {
            setIsOpen(true);
            return;
        }

        const timer = setTimeout(async () => {
            setIsSearching(true);
            try {
                const hits = await upstoxSearch.searchSymbols(accessToken, query);
                setResults(hits);
                setIsOpen(true);
            } catch (err) {
                console.error('Search error:', err);
            } finally {
                setIsSearching(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [query, accessToken]);

    return (
        <div style={{ position: 'relative', width: '100%' }}>
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
            }}>
                <Search size={14} color={COLOR.text.muted} style={{ flexShrink: 0 }} />
                <TextInput
                    fullWidth
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    onFocus={() => setIsOpen(query.trim().length >= 2)}
                    onBlur={() => setTimeout(() => setIsOpen(false), 150)}
                    onKeyDown={e => {
                        if (e.key === 'Escape') { setQuery(''); e.currentTarget.blur(); }
                        if (e.key === 'Enter' && results[0]) { onSelect(results[0]); setQuery(''); setIsOpen(false); }
                    }}
                    placeholder={placeholder}
                />
                {query && (
                    <X size={12} color={COLOR.text.muted} onClick={() => setQuery('')} style={{ cursor: 'pointer', flexShrink: 0 }} />
                )}
            </div>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        style={{
                            position: 'absolute',
                            top: '100%',
                            left: 0,
                            minWidth: '280px',
                            zIndex: 1000,
                            maxHeight: '300px',
                            overflowY: 'auto',
                            marginTop: '6px',
                        }}
                        className="custom-scrollbar"
                    >
                        {results.length === 0 ? (
                            <Frame variant="window" shadow style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60px' }}>
                                <span style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted, fontWeight: TYPE.weight.bold }}>{!accessToken ? 'Connect Upstox to search' : isSearching ? 'Searching…' : 'Nothing found'}</span>
                            </Frame>
                        ) : (
                            <MenuList fullWidth shadow>
                                {results.map((res) => (
                                    <MenuListItem
                                        key={res.instrumentKey}
                                        onMouseDown={(e: React.MouseEvent) => e.preventDefault()}
                                        onClick={() => {
                                            onSelect(res);
                                            setQuery('');
                                            setIsOpen(false);
                                        }}
                                        style={{ justifyContent: 'flex-start', height: 'auto', lineHeight: 'normal', padding: '6px 10px' }}
                                    >
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                                            <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: 'inherit' }}>{res.ticker}</span>
                                            <span style={{ fontSize: TYPE.size.xs, color: 'inherit', opacity: 0.8 }}>{res.name !== res.ticker ? `${res.name} · ` : ''}{res.exchange}</span>
                                        </div>
                                    </MenuListItem>
                                ))}
                            </MenuList>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
