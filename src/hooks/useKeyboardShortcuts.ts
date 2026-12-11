import { useEffect } from 'react';
import { useLayoutStore } from '../store/useStore';

/** Shift+B / Shift+S open the order ticket, Space opens the command palette. */
export const useKeyboardShortcuts = () => {
  const openOrderModal = useLayoutStore((s) => s.openOrderModal);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el?.closest?.('input, textarea, select, [contenteditable="true"]')) {
        if (e.key === 'Escape') el.blur();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || window.location.pathname !== '/app') return;
      const key = e.key.toUpperCase();
      if (e.shiftKey && (key === 'B' || key === 'S')) {
        e.preventDefault();
        openOrderModal(key === 'B' ? 'BUY' : 'SELL');
      } else if ((e.key === ' ' && el === document.body) || e.key === '/') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('toggle-command-palette', { detail: e.key === '/' ? '/' : '' }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openOrderModal]);
};
