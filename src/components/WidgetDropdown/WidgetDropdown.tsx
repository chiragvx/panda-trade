import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  useFloating, autoUpdate, offset, flip, shift,
  useDismiss, useRole, useInteractions,
  FloatingPortal, FloatingFocusManager
} from '@floating-ui/react';
import autoAnimate from '@formkit/auto-animate';
import { motion, AnimatePresence } from 'framer-motion';
import { Window, TextInput, Button, Separator } from 'react95';
import { WIDGET_REGISTRY } from '../../widgets/registry';
import * as Icons from 'lucide-react';
import { COLOR, TYPE } from '../../ds/tokens';

interface WidgetDropdownProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  anchorEl: HTMLElement | null;
  tabsetId?: string; // the panel to add to; the main one if left out
}

const CATEGORIES = ['All', 'Market Data', 'Account', 'Institutional Intel', 'Charts & Analytics', 'Options', 'Tools', 'Take a Break'];

export const WidgetDropdown: React.FC<WidgetDropdownProps> = ({ isOpen, onOpenChange, anchorEl, tabsetId }) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const contentRef = useRef<HTMLDivElement>(null);

  const { x, y, strategy, refs, context } = useFloating({
    open: isOpen,
    onOpenChange,
    middleware: [offset(4), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
    elements: { reference: anchorEl }
  });

  const dismiss = useDismiss(context, { outsidePress: (e) => !(anchorEl && anchorEl.contains(e.target as Node)) });
  const role = useRole(context);
  const { getFloatingProps } = useInteractions([dismiss, role]);

  useEffect(() => {
    if (contentRef.current) {
      autoAnimate(contentRef.current, { duration: 150, easing: 'linear' });
    }
  }, [isOpen]);

  const filteredWidgets = useMemo(() => {
    // Word-by-word AND match, not a single substring test — "option chain" must find "Options
    // Chain" even though that exact phrase never appears verbatim (missing the 's').
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return Object.values(WIDGET_REGISTRY).filter(w => {
      const haystack = `${w.displayName} ${w.category}`.toLowerCase();
      const matchSearch = words.every((word) => haystack.includes(word));
      const matchCat = activeCategory === 'All' || w.category === activeCategory;
      return matchSearch && matchCat;
    });
  }, [search, activeCategory]);

  const sections = useMemo(() => {
    const grouped = filteredWidgets.reduce((acc, w) => {
      if (!acc[w.category]) acc[w.category] = [];
      acc[w.category].push(w);
      return acc;
    }, {} as Record<string, typeof filteredWidgets>);
    return Object.entries(grouped);
  }, [filteredWidgets]);

  const addWidget = (id: string) => {
    (window as any).targetWidget(id, undefined, tabsetId);
    setSearch('');
    onOpenChange(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <FloatingPortal>
          <FloatingFocusManager context={context} modal={false}>
            <motion.div
              ref={refs.setFloating}
              initial={{ opacity: 0, scale: 0.98, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -4 }}
              transition={{ duration: 0.1, ease: 'easeOut' }}
              style={{
                position: strategy, top: y ?? 0, left: x ?? 0,
                width: 'min(440px, calc(100vw - 16px))', zIndex: 10000, pointerEvents: 'auto'
              }}
              {...getFloatingProps()}
            >
              <Window shadow style={{ display: 'flex', flexDirection: 'column', maxHeight: 'min(480px, 75vh)', width: '100%', boxSizing: 'border-box' }}>
                {/* Search */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px' }}>
                  <Icons.Search size={14} color={COLOR.text.muted} />
                  <TextInput
                    autoFocus
                    fullWidth
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search widgets"
                  />
                </div>

                <Separator />

                {/* Categories */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', padding: '6px' }}>
                  {CATEGORIES.map(cat => (
                    <Button
                      key={cat}
                      variant="thin"
                      size="sm"
                      active={activeCategory === cat}
                      onClick={() => setActiveCategory(cat)}
                    >
                      {cat}
                    </Button>
                  ))}
                </div>

                <Separator />

                {/* Content */}
                <div ref={contentRef} style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
                  {sections.length === 0 ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60px' }}>
                      <span style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted, fontWeight: TYPE.weight.black }}>No widgets match</span>
                    </div>
                  ) : (
                    sections.map(([category, widgets]) => (
                      <div key={category} style={{ marginBottom: '12px' }}>
                        <div style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted, marginBottom: '6px', fontWeight: TYPE.weight.black }}>
                          {category}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px' }}>
                          {widgets.map(w => {
                            const Icon = (Icons as any)[w.icon] || Icons.Box;
                            return (
                              <Button
                                key={w.id}
                                size="sm"
                                fullWidth
                                onClick={() => addWidget(w.id)}
                                style={{ justifyContent: 'flex-start', gap: '8px' }}
                              >
                                <Icon size={14} />
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {w.displayName}
                                </span>
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Window>
            </motion.div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </AnimatePresence>
  );
};
